import { computeProject } from '../results';
import { Card, Alert, fmt } from '../ui/kit';
import { Bars, BinHistogram } from '../ui/charts';
import type { Project } from '../types';
import { useState } from 'react';

import { svgToPng } from '../export/png';
import { copyReport, downloadDoc, buildReportHtml, mvParagraph } from '../export/report';
import { Btn } from '../ui/kit';

const Kpi = ({ l, v, u }: { l: string; v: string; u: string }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-4">
    <div className="text-xs text-slate-500">{l}</div>
    <div className="text-2xl font-bold text-slate-800">{v} <span className="text-sm font-normal text-slate-500">{u}</span></div>
  </div>
);

export default function Step5Results({ p, missing }: { p: Project; missing: string[] }) {
  if (missing.length) return <Card className="space-y-2"><h2 className="text-lg font-semibold">5. Sonuçlar</h2>
    <Alert level="error">Sonuçlar için eksik bilgiler var:</Alert>
    <ul className="list-disc pl-6 text-sm">{missing.map(m => <li key={m}>{m}</li>)}</ul></Card>;
  const [msg, setMsg] = useState('');
  const [preview, setPreview] = useState(false);
  const R = computeProject(p)!;
  const safe = (p.site.name || 'etut').replace(/[^\wğüşıöçĞÜŞİÖÇ-]+/g, '_');
  const run = async (f: () => unknown, ok: string) => { try { await f(); setMsg(ok); } catch (e) { setMsg('Hata: ' + (e as Error).message); } };
  const F = R.finance;
  const sensName = { savingKwh: 'Enerji tasarrufu', price: 'Elektrik fiyatı', investment: 'Yatırım tutarı' };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi l="Yıllık enerji tasarrufu" v={fmt(R.saving)} u={`kWh (%${fmt(R.savingPct * 100)})`} />
        <Kpi l="Yıllık parasal tasarruf" v={fmt(F.savingTl)} u="TL/yıl" />
        <Kpi l="Basit geri ödeme" v={fmt(F.payback, 1)} u="yıl" />
        <Kpi l="CO₂ azaltımı" v={fmt(F.co2, 1)} u="ton/yıl" />
        <Kpi l="Mevcut tüketim" v={fmt(R.eCurrent)} u="kWh/yıl" />
        <Kpi l="VFD'li tüketim" v={fmt(R.eVfd)} u="kWh/yıl" />
        <Kpi l="Toplam yatırım" v={fmt(R.investment)} u="TL" />
        <Kpi l={`NBD (${p.econ.lifeYears} yıl)`} v={fmt(F.npv)} u="TL" />
      </div>

      {R.towers.flatMap(x => x.warns.map((w, i) => <Alert key={x.t.id + i} level={w.level}>{x.t.name}: {w.msg}</Alert>))}
      {R.towers.some(x => x.t.control === 'thermostat') && <Alert level="info">Termostatlı aç-kapa kontrolü olan kulelerde mevcut tüketim fan çalışma oranıyla azaltılarak hesaplanmıştır; bu nedenle VFD tasarrufu daha düşüktür.</Alert>}

      {R.towers.map(({ t, r }) => (
        <Card key={t.id} className="space-y-3">
          <h3 className="font-semibold">{t.name} — bin tablosu</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-100"><tr>{['Twb bini (°C)', 'Orta (°C)', 'Saat', 'Yaklaşma A (K)', 'Hava oranı F', 'Hız N', 'Görev D', 'P mevcut (kW)', 'P VFD (kW)', 'E mevcut (kWh)', 'E VFD (kWh)', 'Tasarruf (kWh)'].map(h => <th key={h} className="px-2 py-1 text-right first:text-left">{h}</th>)}</tr></thead>
              <tbody>
                {r.rows.map(x => (
                  <tr key={x.label} className="border-t">
                    <td className="px-2 py-1">{x.label}</td><td className="text-right px-2">{x.twb}</td><td className="text-right px-2">{fmt(x.hours)}</td>
                    <td className="text-right px-2">{fmt(x.approach, 1)}</td><td className="text-right px-2">{fmt(x.F, 2)}</td><td className="text-right px-2">{fmt(x.N, 2)}</td>
                    <td className="text-right px-2">{fmt(x.D, 2)}</td><td className="text-right px-2">{fmt(x.pCurrent, 2)}</td><td className="text-right px-2">{fmt(x.pVfd, 2)}</td>
                    <td className="text-right px-2">{fmt(x.eCurrent)}</td><td className="text-right px-2">{fmt(x.eVfd)}</td>
                    <td className={`text-right px-2 ${x.saving < 0 ? 'text-red-600' : ''}`}>{fmt(x.saving)}</td>
                  </tr>
                ))}
                <tr className="border-t-2 font-semibold"><td className="px-2 py-1" colSpan={9}>Toplam</td>
                  <td className="text-right px-2">{fmt(r.eCurrent)}</td><td className="text-right px-2">{fmt(r.eVfd)}</td><td className="text-right px-2">{fmt(r.saving)}</td></tr>
              </tbody>
            </table>
          </div>
          {r.rows.some(x => x.saving < 0) && <p className="text-xs text-slate-500">Not: Kırmızı (negatif) değerler, fanın tam devirde çalışmak zorunda olduğu sıcak saatlerde VFD'nin kendi kaybından (η) kaynaklanır; fiziksel olarak beklenen bir sonuçtur.</p>}
          <Bars id={`chart-energy-${t.id}`} title={`${t.name}: bin bazında enerji tüketimi`} unit="kWh/yıl"
            series={[{ name: 'Mevcut', color: '#94a3b8', values: r.rows.map(x => x.eCurrent) }, { name: "VFD'li", color: '#0284c7', values: r.rows.map(x => x.eVfd) }]} />
        </Card>
      ))}

      <Card><BinHistogram hours={p.climate!.binHours} /></Card>

      <Card className="space-y-2">
        <h3 className="font-semibold">Duyarlılık analizi (±%20)</h3>
        <table className="w-full text-sm">
          <thead className="bg-slate-100"><tr><th className="text-left px-2 py-1">Parametre</th><th className="text-right px-2">Geri ödeme −%20 (yıl)</th><th className="text-right px-2">Geri ödeme +%20 (yıl)</th><th className="text-right px-2">NBD −%20 (TL)</th><th className="text-right px-2">NBD +%20 (TL)</th></tr></thead>
          <tbody>{R.sens.map(s => (
            <tr key={s.param} className="border-t"><td className="px-2 py-1">{sensName[s.param]}</td>
              <td className="text-right px-2">{fmt(s.low.payback, 2)}</td><td className="text-right px-2">{fmt(s.high.payback, 2)}</td>
              <td className="text-right px-2">{fmt(s.low.npv)}</td><td className="text-right px-2">{fmt(s.high.npv)}</td></tr>))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-2 text-sm">
        <h3 className="font-semibold">Kullanılan varsayımlar ve veri kaynağı</h3>
        <p><b>Veri kaynağı:</b> {p.climate!.source}</p>
        <ul className="list-disc pl-6">
          {R.towers.map(({ t }) => <li key={t.id}>{t.name}: P={fmt(t.pMeasured, 2)} kW, {fmt(t.hours)} h/yıl, Tset={t.tSet} °C, A_tas={t.aDesign} K, LF={t.lf}, x={t.x}, n={t.n}, Nmin=%{fmt(t.nMin * 100)}, η_VFD=%{fmt(t.etaVfd * 100)}, kontrol: {t.control === 'continuous' ? 'sürekli tam devir' : 'termostatlı aç-kapa'}</li>)}
          <li>Elektrik {fmt(p.econ.price, 2)} TL/kWh, iskonto %{fmt(p.econ.discountRate * 100, 1)}, ömür {p.econ.lifeYears} yıl, fiyat artışı %{fmt(p.econ.priceEscalation * 100, 1)}, emisyon {p.econ.emissionFactor} tCO₂/MWh</li>
          <li>Yöntem: 2 °C'lik yaş termometre binleri; uç binler −2 °C ve 26 °C ile temsil edilmiştir.</li>
        </ul>
      </Card>
      <Card className="space-y-3">
        <h3 className="font-semibold">Dışa aktarma</h3>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => run(async () => (await import('../export/xlsx')).downloadXlsx(p), 'Excel dosyası indirildi.')}>Excel (.xlsx, formüllü)</Btn>
          <Btn onClick={() => run(() => copyReport(p), "Rapor metni ve tablolar panoya kopyalandı — Word'de Ctrl+V ile yapıştırın.")}>Rapor metnini kopyala (Word)</Btn>
          <Btn kind="ghost" onClick={() => run(() => downloadDoc(p), 'Word dosyası indirildi.')}>Word dosyası (.doc)</Btn>
          <Btn kind="ghost" onClick={() => run(() => svgToPng('chart-hist', `${safe}_bin_saatleri.png`), 'Grafik indirildi.')}>PNG: bin saatleri</Btn>
          {R.towers.map(({ t }) => <Btn key={t.id} kind="ghost" onClick={() => run(() => svgToPng(`chart-energy-${t.id}`, `${safe}_${t.name}_enerji.png`), 'Grafik indirildi.')}>PNG: {t.name} enerji</Btn>)}
          <Btn kind="ghost" onClick={() => setPreview(!preview)}>{preview ? 'Önizlemeyi kapat' : 'Rapor önizleme'}</Btn>
        </div>
        {msg && <Alert level={msg.startsWith('Hata') ? 'error' : 'ok'}>{msg}</Alert>}
        <div className="text-sm border-t pt-3">
          <h4 className="font-medium mb-1">Ölçüm ve doğrulama (M&V) önerisi — IPMVP Opsiyon B</h4>
          <p className="text-slate-700">{mvParagraph(p)}</p>
        </div>
        {preview && <div className="border rounded p-4 bg-white prose max-w-none" dangerouslySetInnerHTML={{ __html: buildReportHtml(p) }} />}
      </Card>
    </div>
  );
}
