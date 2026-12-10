import ExcelJS from 'exceljs';
import { BINS } from '../calc';
import { computeProject } from '../results';
import type { Project } from '../types';

const HEAD = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } } } as const;
const INPUT = { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF9C3' } } } as const;
const f = (formula: string, result?: number) => ({ formula, result });

export async function buildWorkbook(p: Project) {
  const R = computeProject(p)!;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'VAT Enerji – Kule VFD Hesaplayıcı';

  // --- Girdiler / bilgi
  const info = wb.addWorksheet('Bilgi');
  info.columns = [{ width: 32 }, { width: 70 }];
  [['Tesis', p.site.name], ['Konum', `${p.site.place} (${p.site.lat}N, ${p.site.lon}E)`], ['Etüt tarihi', p.site.date],
   ['İklim veri kaynağı', p.climate!.source], ['Yöntem', "2 °C'lik yaş termometre bin yöntemi; uç binler −2 °C ve 26 °C"],
   ['Not', 'Sarı hücreler girdidir; değiştirildiğinde tüm hesaplar formüllerle güncellenir.']]
    .forEach(r => info.addRow(r).getCell(1).font = { bold: true });

  const totalRefs: string[] = [];
  R.towers.forEach(({ t, r }, ti) => {
    const ws = wb.addWorksheet(`Kule${ti + 1}`.slice(0, 31));
    ws.columns = [14, 10, 12, 12, 12, 12, 10, 10, 13, 13, 14, 14, 14].map(w => ({ width: w }));
    ws.addRow([t.name]).font = { bold: true, size: 14 };
    const inputs: [string, number | string, string][] = [
      ['Ölçülen fan gücü', t.pMeasured, 'kW'], ['Yıllık çalışma saati', t.hours, 'h'], ['Soğuk su set (Tset)', t.tSet, '°C'],
      ['Tasarım yaklaşması', t.aDesign, 'K'], ['Isıl yük oranı LF', t.lf, '–'], ['Yaklaşma üssü x', t.x, '–'], ['Fan güç üssü n', t.n, '–'],
      ['Minimum hız Nmin', t.nMin, '–'], ['VFD verimi η', t.etaVfd, '–'], ['Mevcut kontrol', t.control === 'continuous' ? 'sürekli' : 'termostatlı', 'sürekli / termostatlı'],
    ];
    inputs.forEach(([l, v, u]) => { const row = ws.addRow([l, v, u]); row.getCell(2).style = INPUT; });
    // B2..B11
    ws.addRow([]);
    ws.addRow([]);
    const hr = ws.addRow(['Twb bini (°C)', 'Orta (°C)', 'Saat (8760)', 'Saat (çalışma)', 'Yaklaşma A', 'Hava oranı F', 'Hız N', 'Görev D', 'P mevcut kW', 'P VFD kW', 'E mevcut kWh', 'E VFD kWh', 'Tasarruf kWh']);
    hr.eachCell(c => (c.style = HEAD)); // row 14
    const first = 15, last = first + BINS.length - 1;
    r.rows.forEach((x, i) => {
      const n = first + i;
      const row = ws.addRow([x.label, x.twb, x.hours8760,
        f(`C${n}*$B$3/SUM($C$${first}:$C$${last})`, x.hours), f(`$B$4-B${n}`, x.approach),
        f(`IF(E${n}<=0,1,MIN(1,$B$6*($B$5/E${n})^$B$7))`, x.F), f(`MAX(F${n},$B$9)`, x.N), f(`MIN(1,F${n}/$B$9)`, x.D),
        f(`IF($B$11="sürekli",$B$2,$B$2*F${n})`, x.pCurrent), f(`$B$2*G${n}^$B$8/$B$10*H${n}`, x.pVfd),
        f(`I${n}*D${n}`, x.eCurrent), f(`J${n}*D${n}`, x.eVfd), f(`K${n}-L${n}`, x.saving)]);
      row.getCell(3).style = INPUT;
    });
    const tot = ws.addRow(['Toplam', '', f(`SUM(C${first}:C${last})`, r.rows.reduce((a, b) => a + b.hours8760, 0)), f(`SUM(D${first}:D${last})`, t.hours),
      '', '', '', '', '', '', f(`SUM(K${first}:K${last})`, r.eCurrent), f(`SUM(L${first}:L${last})`, r.eVfd), f(`SUM(M${first}:M${last})`, r.saving)]);
    tot.font = { bold: true };
    ws.addRow(['Tasarruf oranı', '', '', '', '', '', '', '', '', '', '', '', f(`M${last + 1}/K${last + 1}`, r.savingPct)]).getCell(13).numFmt = '0.0%';
    for (let n = first; n <= last + 1; n++) {
      ['D', 'K', 'L', 'M', 'C'].forEach(c => (ws.getCell(`${c}${n}`).numFmt = '#,##0'));
      ['E'].forEach(c => (ws.getCell(`${c}${n}`).numFmt = '0.0'));
      ['F', 'G', 'H', 'I', 'J'].forEach(c => (ws.getCell(`${c}${n}`).numFmt = '0.00'));
    }
    totalRefs.push(`${ws.name}!K${last + 1}`, `${ws.name}!L${last + 1}`);
  });

  // --- Fizibilite
  const fz = wb.addWorksheet('Fizibilite');
  fz.columns = [{ width: 36 }, { width: 18 }, { width: 14 }, { width: 18 }, { width: 18 }];
  const sumOf = (k: number) => totalRefs.filter((_, i) => i % 2 === k).join('+');
  const F = R.finance;
  const rows: [string, unknown, string, boolean?][] = [
    ['Mevcut tüketim', f(sumOf(0), R.eCurrent), 'kWh/yıl'],          // B2
    ["VFD'li tüketim", f(sumOf(1), R.eVfd), 'kWh/yıl'],              // B3
    ['Yıllık enerji tasarrufu', f('B2-B3', R.saving), 'kWh/yıl'],    // B4
    ['Elektrik birim fiyatı', p.econ.price, 'TL/kWh', true],         // B5
    ['Toplam yatırım', 0, 'TL'],                                     // B6 (aşağıda formül)
    ['İskonto oranı', p.econ.discountRate, '', true],                // B7
    ['Ekonomik ömür', p.econ.lifeYears, 'yıl', true],                // B8
    ['Yıllık fiyat artışı', p.econ.priceEscalation, '', true],       // B9
    ['Emisyon faktörü', p.econ.emissionFactor, 'tCO₂/MWh', true],    // B10
    ['Yıllık parasal tasarruf', f('B4*B5', F.savingTl), 'TL/yıl'],   // B11
    ['Basit geri ödeme', f('IF(B11>0,B6/B11,"–")', F.payback), 'yıl'],// B12
    ['CO₂ azaltımı', f('B4/1000*B10', F.co2), 'ton/yıl'],            // B13
    ['Net bugünkü değer (NBD)', 0, 'TL'],                            // B14
  ];
  fz.addRow(['Parametre', 'Değer', 'Birim']).eachCell(c => (c.style = HEAD));
  rows.forEach(([l, v, u, inp]) => { const r = fz.addRow([l, v, u]); if (inp) r.getCell(2).style = INPUT; });
  // Yatırım kalemleri
  fz.addRow([]);
  fz.addRow(['Yatırım kalemi', 'Tutar (TL)']).eachCell(c => (c.style = HEAD)); // row 17
  const it0 = 18;
  p.econ.items.forEach(it => (fz.addRow([it.name, it.amount]).getCell(2).style = INPUT));
  const itN = it0 + p.econ.items.length - 1;
  fz.getCell('B6').value = p.econ.items.length ? f(`SUM(B${it0}:B${itN})`, R.investment) : 0;
  // Nakit akışı
  fz.addRow([]);
  const cfHead = itN + 2;
  fz.addRow(['Yıl', 'Tasarruf (TL)', 'İskonto çarpanı', 'Bugünkü değer (TL)']).eachCell(c => (c.style = HEAD));
  const c0 = cfHead + 1;
  F.cashflows.forEach((cf, i) => {
    const n = c0 + i, y = i + 1, df = 1 / Math.pow(1 + p.econ.discountRate, y);
    fz.addRow([y, f(`$B$11*(1+$B$9)^(A${n}-1)`, cf), f(`1/(1+$B$7)^A${n}`, df), f(`B${n}*C${n}`, cf * df)]);
  });
  const cN = c0 + F.cashflows.length - 1;
  fz.getCell('B14').value = f(`SUM(D${c0}:D${cN})-B6`, F.npv);
  ['B2', 'B3', 'B4', 'B6', 'B11', 'B14'].forEach(a => (fz.getCell(a).numFmt = '#,##0'));
  ['B7', 'B9'].forEach(a => (fz.getCell(a).numFmt = '0.0%'));
  fz.getCell('B12').numFmt = '0.00'; fz.getCell('B13').numFmt = '0.0';
  for (let n = c0; n <= cN; n++) { fz.getCell(`B${n}`).numFmt = '#,##0'; fz.getCell(`D${n}`).numFmt = '#,##0'; fz.getCell(`C${n}`).numFmt = '0.000'; }
  fz.addRow([]);
  fz.addRow(['Not: Duyarlılık (±%20) için sarı girdileri değiştirin; tüm sonuçlar formüllerle yeniden hesaplanır.']);

  return wb;
}

export async function downloadXlsx(p: Project) {
  const wb = await buildWorkbook(p);
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `${p.site.name || 'etut'}_kule_VFD.xlsx`; a.click();
}
