import ExcelJS from 'exceljs';
import { BINS, DEFAULTS } from '../calc';
import type { Project } from '../types';

/* ---------- Biçimler ---------- */
type Fill = ExcelJS.Fill;
const fill = (argb: string): Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const THIN = { style: 'thin' as const, color: { argb: 'FF000000' } };
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };
const HEAD: Partial<ExcelJS.Style> = { font: { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Times New Roman' }, fill: fill('FF4472C4'),
  alignment: { horizontal: 'center', vertical: 'middle', wrapText: true }, border: BORDER };
const INPUT_FILL = fill('FFFFF2CC');
const CALC_FILL = fill('FFF2F2F2');
const TITLE: Partial<ExcelJS.Font> = { bold: true, size: 14, name: 'Times New Roman', color: { argb: 'FF1F3864' } };
const F = (formula: string) => ({ formula });

function styleSheet(ws: ExcelJS.Worksheet) {
  ws.eachRow(r => r.eachCell(c => { c.font = { name: 'Times New Roman', size: 11, ...c.font, ...(c.font?.name ? {} : {}) }; }));
}
function input(c: ExcelJS.Cell, numFmt?: string) { c.fill = INPUT_FILL; c.border = BORDER; if (numFmt) c.numFmt = numFmt; }
function calc(c: ExcelJS.Cell, numFmt?: string) { c.fill = CALC_FILL; c.border = BORDER; if (numFmt) c.numFmt = numFmt; }
function head(row: ExcelJS.Row) { row.eachCell(c => (c.style = { ...HEAD })); row.height = 32; }
const col = (i: number) => String.fromCharCode(67 + i);   // 0 → C

/* ---------- Varsayılan örnek (Tristone etüdü) ---------- */
const TRISTONE_BINS = [400, 600, 800, 850, 800, 750, 750, 750, 800, 850, 800, 450, 130, 30];

interface Tw { name: string; on: boolean; p: number; pn?: number; h: number; tset: number; twbd?: number; ctrl: string;
  a: number; lf: number; x: number; n: number; nmin: number; eta: number }

/**
 * Tüm hesap fonksiyonlarını içeren, kendi başına çalışan Excel hesap çalışması.
 * p verilirse etüt değerleriyle doldurulur; verilmezse Tristone örneğiyle boş şablon üretilir.
 */
export async function buildWorkbook(p?: Project) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'VAT Enerji – Kule VFD Hesaplayıcı';
  wb.calcProperties.fullCalcOnLoad = true;

  const towers: Tw[] = p
    ? p.towers.map(t => ({ name: t.name, on: true, p: t.pMeasured, pn: t.pNameplate, h: t.hours, tset: t.tSet, twbd: t.twbDesign,
        ctrl: t.control === 'continuous' ? 'sürekli' : 'termostatlı', a: t.aDesign, lf: t.lf, x: t.x, n: t.n, nmin: t.nMin, eta: t.etaVfd }))
    : [{ name: 'Kule 1', on: true, p: 4.21, h: 7200, tset: 24, ctrl: 'sürekli', a: DEFAULTS.aDesign, lf: DEFAULTS.lf, x: DEFAULTS.x, n: DEFAULTS.n, nmin: DEFAULTS.nMin, eta: DEFAULTS.etaVfd }];
  while (towers.length < 3) towers.push({ name: `Kule ${towers.length + 1}`, on: false, p: 0, h: 8760, tset: 24, ctrl: 'sürekli',
    a: DEFAULTS.aDesign, lf: DEFAULTS.lf, x: DEFAULTS.x, n: DEFAULTS.n, nmin: DEFAULTS.nMin, eta: DEFAULTS.etaVfd });
  const NT = towers.length;
  const binHours = p?.climate?.binHours ?? TRISTONE_BINS;
  const items = p ? p.econ.items : [{ name: 'VFD (sürücü)', amount: 35000 }, { name: 'Sıcaklık sensörü', amount: 5000 }, { name: 'Pano / montaj', amount: 20000 }];

  /* ===== 1. Kullanım ===== */
  const u = wb.addWorksheet('Kullanım', { properties: { tabColor: { argb: 'FF1F3864' } } });
  u.columns = [{ width: 4 }, { width: 110 }];
  u.getCell('B1').value = 'Soğutma Kulesi Fan Otomasyonu (VFD) – Tasarruf Hesap Çalışması'; u.getCell('B1').font = TITLE;
  [
    'Bu dosya, VAT Enerji Kule VFD uygulamasındaki hesabın tamamını Excel formülleriyle yapar. Hiçbir makro yoktur.',
    '',
    'RENKLER:  Sarı hücreler = girdi (değiştirilebilir).  Gri hücreler = formül (değiştirmeyin).  Mavi = başlık.',
    '',
    'ADIMLAR',
    '1) "Girdiler" sayfası: tesis bilgileri, her kule için ölçülen fan gücü, çalışma saati, set değeri ve kontrol şekli; elektrik fiyatı.',
    '   Kullanılmayan kulelerde "Hesaba dahil" = Hayır seçin. En fazla ' + NT + ' kule.',
    '2) "İklim" sayfası (isteğe bağlı): 8760 saatlik veriyi yapıştırın. Sıcaklık (°C) + bağıl nem (%) girerseniz yaş termometre',
    '   Stull (2011) formülüyle hesaplanır; yaş termometre doğrudan varsa E sütununa yapıştırın (öncelikli kullanılır).',
    '3) "Binler" sayfası: B2 hücresinden bin saati kaynağını seçin: "Saatlik veri" (İklim sayfasından sayılır) veya "Elle giriş" (G sütunu).',
    '4) "Kule 1…" sayfaları bin bazında hesabı gösterir; "Fizibilite" sayfasına yatırım kalemlerini girin.',
    '',
    'HESAP YÖNTEMİ (bin yöntemi)',
    'Her yaş termometre bini için (Twb = bin orta değeri):',
    '   Yaklaşma            A = Tset − Twb',
    '   Hava debisi oranı   F = 1  (A ≤ 0 ise),  aksi halde  min(1 ; LF × (A_tasarım / A)^x)',
    '   Fan hızı            N = max(F ; Nmin)',
    '   Görev oranı         D = min(1 ; F / Nmin)        (Nmin altında fan aç-kapa çalışır)',
    '   VFD\'li güç          P_vfd = P_ölçülen × N^n / η_vfd × D',
    '   Mevcut güç          sürekli → P_ölçülen ;  termostatlı → P_ölçülen × F',
    '   Bin saati           h = bin saati × çalışma saati / toplam bin saati',
    '   Tasarruf            (P_mevcut − P_vfd) × h',
    'Basit geri ödeme = toplam yatırım / yıllık parasal tasarruf.   CO₂ = tasarruf (MWh) × emisyon faktörü.',
    '',
    'Varsayılanlar: x = 0,6 ; n = 2,7 ; Nmin = %30 ; η_vfd = %97 ; LF = 1,0 ; A_tasarım = 4,5 K. Uç binler −2 °C ve 26 °C ile temsil edilir.',
    p ? `Bu dosya "${p.site.name}" etüdünden üretilmiştir.` : 'Dosya, örnek olarak Tristone etüdü değerleriyle doldurulmuştur (beklenen: ≈20.734 kWh/yıl tasarruf, ≈0,7 yıl geri ödeme).',
  ].forEach((t, i) => { const c = u.getCell(`B${i + 3}`); c.value = t; if (/^(ADIMLAR|HESAP|RENKLER)/.test(t)) c.font = { bold: true }; });

  /* ===== 2. Girdiler ===== */
  const g = wb.addWorksheet('Girdiler', { properties: { tabColor: { argb: 'FFFFC000' } } });
  g.columns = [{ width: 34 }, { width: 14 }, ...towers.map(() => ({ width: 16 })), { width: 4 }, { width: 60 }];
  g.getCell('A1').value = 'Girdiler'; g.getCell('A1').font = TITLE;
  const info: [string, string][] = [['Tesis', p?.site.name ?? 'Tristone (örnek)'], ['Konum', p ? `${p.site.place} (${p.site.lat}N, ${p.site.lon}E)` : ''],
    ['Etüt tarihi', p?.site.date ?? ''], ['İklim veri kaynağı', p?.climate?.source ?? 'Tristone etüdü bin saatleri']];
  info.forEach(([l, v], i) => { g.getCell(`A${3 + i}`).value = l; g.getCell(`A${3 + i}`).font = { bold: true }; g.mergeCells(`C${3 + i}:${col(NT - 1)}${3 + i}`); g.getCell(`C${3 + i}`).value = v; input(g.getCell(`C${3 + i}`)); });

  head(g.getRow(8)); // başlık
  const hdr = g.getRow(8); hdr.getCell(1).value = 'Kule parametresi'; hdr.getCell(2).value = 'Birim';
  towers.forEach((_, i) => (hdr.getCell(3 + i).value = `Kule ${i + 1}`)); hdr.getCell(3 + NT + 1).value = 'Açıklama / tipik aralık';
  head(hdr);
  const R = { name: 9, on: 10, p: 11, pn: 12, h: 13, tset: 14, twbd: 15, ctrl: 16, a: 17, lf: 18, x: 19, n: 20, nmin: 21, eta: 22, warn: 23 };
  const rows: [keyof typeof R, string, string, string, string?][] = [
    ['name', 'Kule adı', '', 'Raporda görünecek ad'],
    ['on', 'Hesaba dahil', 'Evet/Hayır', 'Kullanılmayan kule için Hayır'],
    ['p', 'Ölçülen fan gücü', 'kW', 'Tam devirde enerji analizörüyle ölçülen aktif güç (1–75 kW)', '0.00'],
    ['pn', 'Motor etiket gücü', 'kW', 'Motor plakası; kontrol amaçlı', '0.0'],
    ['h', 'Yıllık çalışma saati', 'h/yıl', '2000–8760', '#,##0'],
    ['tset', 'Soğuk su set değeri', '°C', 'Kule çıkış suyu hedefi (22–32 °C)', '0.0'],
    ['twbd', 'Tasarım yaş termometre', '°C', 'Kule seçimi tasarım Twb (21–25 °C); kontrol amaçlı', '0.0'],
    ['ctrl', 'Mevcut kontrol şekli', 'liste', 'sürekli = sürekli tam devir; termostatlı = aç-kapa'],
    ['a', 'Tasarım yaklaşması (A_tas)', 'K', 'VARSAYIM 4,5 (3–6 K)', '0.0'],
    ['lf', 'Isıl yük oranı (LF)', '–', 'VARSAYIM 1,0 (0,5–1,0)', '0.00'],
    ['x', 'Yaklaşma üssü (x)', '–', 'VARSAYIM 0,6 (0,4–0,8)', '0.00'],
    ['n', 'Fan güç üssü (n)', '–', 'VARSAYIM 2,7 (2,5–3,0)', '0.00'],
    ['nmin', 'Minimum fan hızı (Nmin)', '%', 'VARSAYIM %30 (%20–40)', '0%'],
    ['eta', 'VFD verimi (η)', '%', 'VARSAYIM %97 (%95–98)', '0%'],
  ];
  rows.forEach(([k, l, unit, note, fmt]) => {
    const r = g.getRow(R[k]); r.getCell(1).value = l; r.getCell(2).value = unit; r.getCell(3 + NT + 1).value = note;
    r.getCell(1).border = BORDER; r.getCell(2).border = BORDER; r.getCell(2).alignment = { horizontal: 'center' };
    towers.forEach((t, i) => {
      const c = r.getCell(3 + i);
      const v: Record<string, unknown> = { name: t.name, on: t.on ? 'Evet' : 'Hayır', p: t.p, pn: t.pn ?? null, h: t.h, tset: t.tset, twbd: t.twbd ?? null,
        ctrl: t.ctrl, a: t.a, lf: t.lf, x: t.x, n: t.n, nmin: t.nmin, eta: t.eta };
      c.value = v[k] as ExcelJS.CellValue; input(c, fmt); c.alignment = { horizontal: 'center' };
      if (k === 'on') c.dataValidation = { type: 'list', allowBlank: false, formulae: ['"Evet,Hayır"'] };
      if (k === 'ctrl') c.dataValidation = { type: 'list', allowBlank: false, formulae: ['"sürekli,termostatlı"'] };
    });
  });
  // Uyarılar
  const wr = g.getRow(R.warn); wr.getCell(1).value = 'Kontrol / uyarı'; wr.getCell(1).font = { bold: true }; wr.getCell(1).border = BORDER;
  towers.forEach((_, i) => {
    const C = col(i);
    const c = wr.getCell(3 + i);
    c.value = F(`IF(${C}${R.on}<>"Evet","–",IF(${C}${R.p}<=0,"Güç girin",IF(${C}${R.h}>8760,"Saat>8760",IF(AND(${C}${R.pn}<>"",${C}${R.p}>${C}${R.pn}),"Güç>etiket",IF(AND(${C}${R.twbd}<>"",${C}${R.tset}<${C}${R.twbd}),"Tset<Twb_tas",IF('Kule ${i + 1}'!M20>0.75,"Tasarruf>%75 kontrol","OK"))))))`);
    calc(c); c.alignment = { horizontal: 'center', wrapText: true };
  });
  wr.getCell(3 + NT + 1).value = 'Mantıksız değerlerde uyarı verir';
  // Ekonomi
  g.getCell('A26').value = 'Ekonomik girdiler'; g.getCell('A26').font = { bold: true, size: 12 };
  const eco: [string, string, number, string, string][] = [
    ['Elektrik birim fiyatı', 'TL/kWh', p?.econ.price ?? 4.13, '0.00', 'Vergiler dahil ortalama aktif enerji fiyatı'],
    ['Emisyon faktörü', 'tCO₂/MWh', p?.econ.emissionFactor ?? 0.442, '0.000', 'Şebeke elektriği (ETKB güncel değerini kontrol edin)'],
  ];
  eco.forEach(([l, unit, v, fmt, note], i) => {
    const r = g.getRow(27 + i); r.getCell(1).value = l; r.getCell(2).value = unit; r.getCell(3).value = v; input(r.getCell(3), fmt);
    r.getCell(1).border = BORDER; r.getCell(2).border = BORDER; r.getCell(3 + NT + 1).value = note;
  });
  g.views = [{ state: 'frozen', xSplit: 2, ySplit: 8 }];

  /* ===== 3. İklim (saatlik veri) ===== */
  const ik = wb.addWorksheet('İklim', { properties: { tabColor: { argb: 'FF70AD47' } } });
  ik.columns = [{ width: 8 }, { width: 20 }, { width: 14 }, { width: 14 }, { width: 18 }, { width: 18 }];
  ik.getCell('A1').value = 'Saatlik iklim verisi (isteğe bağlı)'; ik.getCell('A1').font = TITLE;
  ik.getCell('A2').value = 'C ve D sütunlarına saatlik sıcaklık ve bağıl nemi YA DA E sütununa doğrudan yaş termometreyi yapıştırın. F sütunu otomatik hesaplanır (Stull 2011). Binler!B2 = "Saatlik veri" seçin.';
  ik.getCell('A2').alignment = { wrapText: true }; ik.mergeCells('A2:F2'); ik.getRow(2).height = 32;
  const ih = ik.getRow(4); ['Sıra', 'Tarih / saat', 'Sıcaklık T (°C)', 'Bağıl nem RH (%)', 'Twb doğrudan (°C)', 'Twb kullanılan (°C)'].forEach((t, i) => (ih.getCell(i + 1).value = t)); head(ih);
  const I0 = 5, IN = I0 + 8784 - 1;   // artık yıl dahil
  for (let r = I0; r <= IN; r++) {
    const row = ik.getRow(r);
    row.getCell(1).value = r - I0 + 1;
    row.getCell(6).value = F(`IF(E${r}<>"",E${r},IF(AND(ISNUMBER(C${r}),ISNUMBER(D${r})),C${r}*ATAN(0.151977*SQRT(D${r}+8.313659))+ATAN(C${r}+D${r})-ATAN(D${r}-1.676331)+0.00391838*D${r}^1.5*ATAN(0.023101*D${r})-4.686035,""))`);
    row.getCell(6).numFmt = '0.0';
  }
  ik.views = [{ state: 'frozen', ySplit: 4 }];

  /* ===== 4. Binler ===== */
  const bn = wb.addWorksheet('Binler', { properties: { tabColor: { argb: 'FF5B9BD5' } } });
  bn.columns = [{ width: 14 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }];
  bn.getCell('A1').value = 'Yaş termometre binleri'; bn.getCell('A1').font = TITLE;
  bn.getCell('A2').value = 'Bin saati kaynağı:'; bn.getCell('A2').font = { bold: true };
  bn.getCell('B2').value = p?.climate ? 'Elle giriş' : 'Elle giriş'; input(bn.getCell('B2'));
  bn.mergeCells('B2:C2');
  bn.getCell('B2').dataValidation = { type: 'list', allowBlank: false, formulae: ['"Elle giriş,Saatlik veri"'] };
  bn.getCell('D2').value = '← "Saatlik veri" seçilirse İklim sayfasındaki saatler sayılır; "Elle giriş" seçilirse G sütunu kullanılır.';
  const bh = bn.getRow(4); ['Twb bini (°C)', 'Alt (°C)', 'Üst (°C)', 'Orta (°C)', 'Saatlik veriden sayım', 'Saatlik (8760 bazlı)', 'Elle giriş (8760 bazlı)', 'Kullanılan bin saati'].forEach((t, i) => (bh.getCell(i + 1).value = t)); head(bh);
  const B0 = 5, BN = B0 + BINS.length - 1, BT = BN + 1;
  const tw = `İklim!$F$${I0}:$F$${IN}`;
  BINS.forEach((b, i) => {
    const r = B0 + i, row = bn.getRow(r);
    row.getCell(1).value = b.label; row.getCell(2).value = b.lo; row.getCell(3).value = b.hi; row.getCell(4).value = b.mid;
    [1, 2, 3].forEach(k => { row.getCell(k).border = BORDER; row.getCell(k).alignment = { horizontal: 'center' }; });
    input(row.getCell(4), '0'); row.getCell(4).alignment = { horizontal: 'center' };
    row.getCell(5).value = F(b.lo == null ? `COUNTIFS(${tw},"<"&C${r})` : b.hi == null ? `COUNTIFS(${tw},">="&B${r})` : `COUNTIFS(${tw},">="&B${r},${tw},"<"&C${r})`);
    row.getCell(6).value = F(`IF($E$${BT}>0,E${r}/$E$${BT}*8760,0)`);
    row.getCell(7).value = Math.round(binHours[i] * 10) / 10; input(row.getCell(7), '#,##0');
    row.getCell(8).value = F(`IF($B$2="Saatlik veri",F${r},G${r})`);
    calc(row.getCell(5), '#,##0'); calc(row.getCell(6), '#,##0'); calc(row.getCell(8), '#,##0');
  });
  const btr = bn.getRow(BT); btr.getCell(1).value = 'Toplam'; btr.font = { bold: true };
  ['E', 'F', 'G', 'H'].forEach(c => { const cell = bn.getCell(`${c}${BT}`); cell.value = F(`SUM(${c}${B0}:${c}${BN})`); calc(cell, '#,##0'); cell.font = { bold: true }; });
  bn.getCell(`A${BT + 2}`).value = 'Not: Uç binler (< 0 ve > 24) temsil değeri D sütunundadır (−2 °C ve 26 °C).';

  /* ===== 5. Kule sayfaları ===== */
  towers.forEach((_, ti) => {
    const ws = wb.addWorksheet(`Kule ${ti + 1}`, { properties: { tabColor: { argb: 'FF4472C4' } } });
    const C = col(ti), gi = (k: keyof typeof R) => `Girdiler!$${C}$${R[k]}`;
    ws.columns = [14, 10, 12, 12, 12, 12, 10, 10, 13, 13, 14, 14, 14].map(w => ({ width: w }));
    ws.getCell('A1').value = F(`"Kule "&${ti + 1}&" – "&${gi('name')}`); ws.getCell('A1').font = TITLE;
    ws.getCell('A2').value = F(`"Hesaba dahil: "&${gi('on')}&"   |   Kontrol: "&${gi('ctrl')}&"   |   P = "&TEXT(${gi('p')},"0.00")&" kW   |   "&TEXT(${gi('h')},"#,##0")&" h/yıl"`);
    const hr = ws.getRow(4);
    ['Twb bini (°C)', 'Orta Twb (°C)', 'Bin saati (8760)', 'Çalışma saati (h)', 'Yaklaşma A (K)', 'Hava oranı F', 'Hız N', 'Görev D', 'P mevcut (kW)', 'P VFD (kW)', 'E mevcut (kWh)', 'E VFD (kWh)', 'Tasarruf (kWh)'].forEach((t, i) => (hr.getCell(i + 1).value = t));
    head(hr);
    const K0 = 5, KN = K0 + BINS.length - 1, KT = KN + 1;
    BINS.forEach((_, i) => {
      const n = K0 + i, b = B0 + i, row = ws.getRow(n);
      row.getCell(1).value = F(`Binler!A${b}`);
      row.getCell(2).value = F(`Binler!D${b}`);
      row.getCell(3).value = F(`Binler!H${b}`);
      row.getCell(4).value = F(`IF(Binler!$H$${BT}>0,C${n}*${gi('h')}/Binler!$H$${BT},0)`);
      row.getCell(5).value = F(`${gi('tset')}-B${n}`);
      row.getCell(6).value = F(`IF(E${n}<=0,1,MIN(1,${gi('lf')}*(${gi('a')}/E${n})^${gi('x')}))`);
      row.getCell(7).value = F(`MAX(F${n},${gi('nmin')})`);
      row.getCell(8).value = F(`MIN(1,F${n}/${gi('nmin')})`);
      row.getCell(9).value = F(`IF(${gi('ctrl')}="sürekli",${gi('p')},${gi('p')}*F${n})`);
      row.getCell(10).value = F(`${gi('p')}*G${n}^${gi('n')}/${gi('eta')}*H${n}`);
      row.getCell(11).value = F(`I${n}*D${n}`);
      row.getCell(12).value = F(`J${n}*D${n}`);
      row.getCell(13).value = F(`K${n}-L${n}`);
      const fm = ['@', '0', '#,##0', '#,##0', '0.0', '0.00', '0%', '0.00', '0.00', '0.00', '#,##0', '#,##0', '#,##0'];
      for (let k = 1; k <= 13; k++) { calc(row.getCell(k), fm[k - 1]); row.getCell(k).alignment = { horizontal: 'center' }; }
    });
    const tr = ws.getRow(KT); tr.getCell(1).value = 'Toplam'; tr.font = { bold: true };
    ['C', 'D', 'K', 'L', 'M'].forEach(c => { const cell = ws.getCell(`${c}${KT}`); cell.value = F(`SUM(${c}${K0}:${c}${KN})`); calc(cell, '#,##0'); cell.font = { bold: true }; cell.alignment = { horizontal: 'center' }; });
    ws.getCell(`A${KT + 1}`).value = 'Tasarruf oranı'; ws.getCell(`A${KT + 1}`).font = { bold: true };
    ws.getCell(`M${KT + 1}`).value = F(`IF(K${KT}>0,M${KT}/K${KT},0)`); calc(ws.getCell(`M${KT + 1}`), '0.0%'); ws.getCell(`M${KT + 1}`).font = { bold: true };
    ws.getCell(`A${KT + 3}`).value = 'Negatif tasarruf: fanın tam devirde çalışmak zorunda olduğu saatlerde VFD kaybından (η) kaynaklanır; fiziksel olarak beklenir.';
    ws.getCell(`A${KT + 3}`).font = { italic: true, color: { argb: 'FF7F7F7F' } };
    ws.views = [{ state: 'frozen', ySplit: 4 }];
  });
  // Kule sayfalarında toplam satırı 19, oran satırı 20 (uyarı formülü M20'yi kullanır)

  /* ===== 6. Fizibilite ===== */
  const fz = wb.addWorksheet('Fizibilite', { properties: { tabColor: { argb: 'FFC00000' } } });
  fz.columns = [{ width: 40 }, { width: 18 }, { width: 14 }, { width: 4 }, { width: 30 }, { width: 18 }, { width: 18 }];
  fz.getCell('A1').value = 'Fizibilite özeti'; fz.getCell('A1').font = TITLE;
  const on = (i: number) => `IF(Girdiler!$${col(i)}$${R.on}="Evet",1,0)`;
  const sumT = (c: string) => towers.map((_, i) => `'Kule ${i + 1}'!${c}19*${on(i)}`).join('+');
  head(fz.getRow(3)); fz.getCell('A3').value = 'Parametre'; fz.getCell('B3').value = 'Değer'; fz.getCell('C3').value = 'Birim'; head(fz.getRow(3));
  const fr: [string, ExcelJS.CellValue, string, string][] = [
    ['Mevcut yıllık tüketim', F(sumT('K')), 'kWh/yıl', '#,##0'],                     // B4
    ["VFD'li yıllık tüketim", F(sumT('L')), 'kWh/yıl', '#,##0'],                      // B5
    ['Yıllık enerji tasarrufu', F('B4-B5'), 'kWh/yıl', '#,##0'],                      // B6
    ['Tasarruf oranı', F('IF(B4>0,B6/B4,0)'), '%', '0.0%'],                           // B7
    ['Elektrik birim fiyatı', F('Girdiler!C27'), 'TL/kWh', '0.00'],                   // B8
    ['Yıllık parasal tasarruf', F('B6*B8'), 'TL/yıl', '#,##0'],                        // B9
    ['Toplam yatırım', F('B25'), 'TL', '#,##0'],                                      // B10
    ['Basit geri ödeme süresi', F('IF(B9>0,B10/B9,"–")'), 'yıl', '0.00'],             // B11
    ['CO₂ azaltımı', F('B6/1000*Girdiler!C28'), 'ton/yıl', '0.0'],                     // B12
  ];
  fr.forEach(([l, v, unit, fmt], i) => {
    const r = fz.getRow(4 + i); r.getCell(1).value = l; r.getCell(2).value = v; r.getCell(3).value = unit;
    r.getCell(1).border = BORDER; r.getCell(3).border = BORDER; calc(r.getCell(2), fmt); r.getCell(2).alignment = { horizontal: 'center' }; r.getCell(3).alignment = { horizontal: 'center' };
  });
  fz.getRow(11).font = { bold: true };
  fz.getCell('B13').value = F('IF(B7>0.75,"⚠ Tasarruf oranı %75 üzerinde – varsayımları kontrol edin","")'); fz.getCell('B13').font = { color: { argb: 'FFC00000' }, bold: true };

  // Duyarlılık (E3:G6)
  const sh = fz.getRow(3); sh.getCell(5).value = 'Duyarlılık (±%20)'; sh.getCell(6).value = 'Geri ödeme −%20 (yıl)'; sh.getCell(7).value = 'Geri ödeme +%20 (yıl)';
  ['E3', 'F3', 'G3'].forEach(a => (fz.getCell(a).style = { ...HEAD })); fz.getRow(3).height = 32;
  const sens: [string, string, string][] = [
    ['Enerji tasarrufu', 'IF(B9>0,B10/(B9*0.8),"–")', 'IF(B9>0,B10/(B9*1.2),"–")'],
    ['Elektrik fiyatı', 'IF(B9>0,B10/(B9*0.8),"–")', 'IF(B9>0,B10/(B9*1.2),"–")'],
    ['Yatırım tutarı', 'IF(B9>0,B10*0.8/B9,"–")', 'IF(B9>0,B10*1.2/B9,"–")'],
  ];
  sens.forEach(([l, lo, hi], i) => {
    const r = fz.getRow(4 + i); r.getCell(5).value = l; r.getCell(5).border = BORDER;
    r.getCell(6).value = F(lo); r.getCell(7).value = F(hi); calc(r.getCell(6), '0.00'); calc(r.getCell(7), '0.00');
    r.getCell(6).alignment = { horizontal: 'center' }; r.getCell(7).alignment = { horizontal: 'center' };
  });

  // Yatırım kalemleri (A15:B25)
  const ih2 = fz.getRow(15); ih2.getCell(1).value = 'Yatırım kalemi'; ih2.getCell(2).value = 'Tutar (TL)'; head(ih2);
  for (let i = 0; i < 9; i++) {
    const r = fz.getRow(16 + i), it = items[i];
    r.getCell(1).value = it?.name ?? ''; r.getCell(2).value = it ? it.amount : null;
    input(r.getCell(1)); input(r.getCell(2), '#,##0');
  }
  fz.getCell('A25').value = 'Toplam yatırım'; fz.getCell('A25').font = { bold: true }; fz.getCell('A25').border = BORDER;
  fz.getCell('B25').value = F('SUM(B16:B24)'); calc(fz.getCell('B25'), '#,##0'); fz.getCell('B25').font = { bold: true };

  // Kule bazında özet (A28…)
  const kh = fz.getRow(28); ['Kule', 'Dahil', 'Mevcut (kWh/yıl)', '', "VFD'li (kWh/yıl)", 'Tasarruf (kWh/yıl)', 'Tasarruf oranı'].forEach((t, i) => (kh.getCell(i + 1).value = t));
  [1, 2, 3, 5, 6, 7].forEach(i => (kh.getCell(i).style = { ...HEAD })); kh.height = 32;
  towers.forEach((_, i) => {
    const r = fz.getRow(29 + i), C = col(i);
    r.getCell(1).value = F(`Girdiler!${C}${R.name}`); r.getCell(2).value = F(`Girdiler!${C}${R.on}`);
    r.getCell(3).value = F(`'Kule ${i + 1}'!K19`); r.getCell(5).value = F(`'Kule ${i + 1}'!L19`); r.getCell(6).value = F(`'Kule ${i + 1}'!M19`); r.getCell(7).value = F(`'Kule ${i + 1}'!M20`);
    [1, 2, 3, 5, 6, 7].forEach(k => { calc(r.getCell(k), k === 7 ? '0.0%' : '#,##0'); r.getCell(k).alignment = { horizontal: 'center' }; });
  });

  [u, g, ik, bn, fz].forEach(styleSheet);
  wb.eachSheet(ws => styleSheet(ws));
  return wb;
}

async function save(wb: ExcelJS.Workbook, name: string) {
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = name; a.click();
}

/** Etüt değerleriyle doldurulmuş hesap çalışması */
export async function downloadXlsx(p: Project) {
  await save(await buildWorkbook(p), `${p.site.name || 'etut'}_kule_VFD_hesap.xlsx`);
}

/** Boş hesap şablonu (Tristone örneğiyle) */
export async function downloadTemplate() {
  await save(await buildWorkbook(), 'Kule_VFD_hesap_sablonu.xlsx');
}
