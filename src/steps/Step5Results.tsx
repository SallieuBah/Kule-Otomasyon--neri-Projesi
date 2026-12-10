import { useState, type ReactNode } from 'react';
import { computeProject } from '../results';
import { Card, Alert, fmt, SectionTitle, Btn } from '../ui/kit';
import { Bars, BinHistogram } from '../ui/charts';
import { svgToPng } from '../export/png';
import { copyReport, buildReportHtml, mvParagraph } from '../export/report';
import { IconBolt, IconCoin, IconClock, IconLeaf, IconDownload, IconCopy, IconImage, IconArrowR, IconAlert } from '../ui/icons';
import type { Project } from '../types';

const Stat = ({ l, v, u, icon }: { l: string; v: string; u: string; icon: ReactNode }) => (
  <div className="rounded-2xl bg-white/10 ring-1 ring-white/15 p-4 backdrop-blur">
    <div className="flex items-center gap-2 text-xs text-brand-100">{icon}{l}</div>
    <div className="mt-1 text-2xl md:text-3xl font-bold tracking-tight">{v}</div>
    <div className="text-xs text-brand-200">{u}</div>
  </div>
);
const Mini = ({ l, v, u }: { l: string; v: string; u: string }) => (
  <div className="bg-white rounded-xl ring-1 ring-slate-200/70 p-4">
    <div className="text-xs text-slate-500">{l}</div>
    <div className="text-lg font-semibold text-slate-900">{v} <span className="text-xs font-normal text-slate-400">{u}</span></div>
  </div>
);

export default function Step5Results({ p, missing, goTo }: { p: Project; missing: string[]; goTo: (s: number) => void }) {
  const [toast, setToast] = useState<{ ok: boolean; m: string } | null>(null);
  const [preview, setPreview] = useState(false);

  if (missing.length) return (
    <Card className="text-center py-12">
      <span className="grid place-items-center w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600"><IconAlert className="w-7 h-7" /></span>
      <h3 className="mt-4 text-lg font-semibold">Sonuçlar için birkaç bilgi eksik</h3>
      <p className="text-sm text-slate-500">Aşağıdakilerden birine tıklayarak ilgili adıma gidin.</p>
      <ul className="mt-5 max-w-md mx-auto space-y-2 text-left">{missing.map(m => (
        <li key={m}><button onClick={() => goTo(+m[0] - 1)} className="w-full flex items-center justify-between gap-2 rounded-lg ring-1 ring-slate-200 px-4 py-2.5 text-sm hover:bg-brand-50 hover:ring-brand-300 transition">
          {m}<IconArrowR className="w-4 h-4 text-brand-600" /></button></li>))}
      </ul>
    </Card>
  );

  const R = computeProject(p)!, F = R.finance;
  const safe = (p.site.name || 'etut').replace(/[^\wğüşıöçĞÜŞİÖÇ-]+/g, '_');
  const run = async (f: () => unknown, m: string) => {
    try { await f(); setToast({ ok: true, m }); } catch (e) { setToast({ ok: false, m: 'Hata: ' + (e as Error).message }); }
    setTimeout(() => setToast(null), 3500);
  };
  const sensName = { savingKwh: 'Enerji tasarrufu', price: 'Elektrik fiyatı', investment: 'Yatırım tutarı' };
  const th = 'px-3 py-2 text-right font-medium first:text-left whitespace-nowrap';
  const td = 'px-3 py-1.5 text-right first:text-left tabular-nums';

  return (
    <>
      {/* Kahraman bandı */}
      <section className="rounded-3xl p-6 md:p-8 text-white bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 shadow-xl shadow-brand-900/20 fade-up">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-sm text-brand-100">{p.site.name} · {p.towers.length} kule</div>
            <div className="mt-1 text-4xl md:text-5xl font-extrabold tracking-tight">%{fmt(R.savingPct * 100)} <span className="text-2xl font-semibold text-brand-100">enerji tasarrufu</span></div>
          </div>
          <div className="text-right text-sm text-brand-100">{fmt(R.eCurrent)} → <b className="text-white">{fmt(R.eVfd)}</b> kWh/yıl</div>
        </div>
        <div className="mt-4 h-3 rounded-full bg-white/15 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-cyan-200" style={{ width: `${Math.min(100, R.savingPct * 100)}%` }} /></div>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat icon={<IconBolt className="w-4 h-4" />} l="Enerji tasarrufu" v={fmt(R.saving)} u="kWh/yıl" />
          <Stat icon={<IconCoin className="w-4 h-4" />} l="Parasal tasarruf" v={fmt(F.savingTl)} u="TL/yıl" />
          <Stat icon={<IconClock className="w-4 h-4" />} l="Geri ödeme" v={R.investment > 0 ? fmt(F.payback, 1) : '–'} u="yıl" />
          <Stat icon={<IconLeaf className="w-4 h-4" />} l="CO₂ azaltımı" v={fmt(F.co2, 1)} u="ton/yıl" />
        </div>
      </section>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Mini l="Mevcut tüketim" v={fmt(R.eCurrent)} u="kWh/yıl" />
        <Mini l="VFD'li tüketim" v={fmt(R.eVfd)} u="kWh/yıl" />
        <Mini l="Toplam yatırım" v={fmt(R.investment)} u="TL" />
        <Mini l={`NBD (${p.econ.lifeYears} yıl)`} v={fmt(F.npv)} u="TL" />
      </div>

      {R.towers.flatMap(x => x.warns.map((w, i) => <Alert key={x.t.id + i} level={w.level}>{x.t.name}: {w.msg}</Alert>))}
      {R.towers.some(x => x.t.control === 'thermostat') && <Alert level="info">Termostatlı aç-kapa kontrolü olan kulelerde mevcut tüketim fan çalışma oranıyla azaltılarak hesaplanmıştır; bu nedenle VFD tasarrufu daha düşüktür.</Alert>}

      {/* Dışa aktarma */}
      <Card>
        <SectionTitle sub="Etüt raporuna eklenecek dosyalar">Rapora aktar</SectionTitle>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            { i: IconDownload, t: 'Excel', d: 'Formüllü hesap tablosu', f: async () => (await import('../export/xlsx')).downloadXlsx(p), m: 'Excel dosyası indirildi.', main: true },
            { i: IconCopy, t: 'Rapor metnini kopyala', d: "Word'e Ctrl+V ile yapıştırın", f: () => copyReport(p), m: "Rapor metni panoya kopyalandı — Word'de Ctrl+V ile yapıştırın.", main: true },
            { i: IconDownload, t: 'Word dosyası', d: 'Rapor metni + tablolar (.docx)', f: async () => (await import('../export/docx')).downloadDocx(p), m: 'Word dosyası indirildi.' },
            { i: IconImage, t: 'Grafikler (PNG)', d: 'Tüm grafikleri indir', f: async () => { await svgToPng('chart-hist', `${safe}_bin_saatleri.png`); for (const { t } of R.towers) await svgToPng(`chart-energy-${t.id}`, `${safe}_${t.name}_enerji.png`); }, m: 'Grafikler indirildi.' },
          ].map(x => (
            <button key={x.t} onClick={() => run(x.f, x.m)}
              className={`text-left rounded-xl p-4 transition ring-1 hover:-translate-y-0.5 hover:shadow-md ${x.main ? 'bg-brand-600 text-white ring-brand-600 hover:bg-brand-700' : 'bg-white ring-slate-200 hover:ring-brand-300'}`}>
              <x.i className={`w-6 h-6 ${x.main ? 'text-brand-100' : 'text-brand-600'}`} />
              <div className="mt-3 font-semibold">{x.t}</div>
              <div className={`text-xs ${x.main ? 'text-brand-100' : 'text-slate-500'}`}>{x.d}</div>
            </button>
          ))}
        </div>
        <div className="mt-4"><Btn kind="soft" onClick={() => setPreview(!preview)}>{preview ? 'Rapor önizlemeyi kapat' : 'Rapor metnini önizle'}</Btn></div>
        {preview && <div className="mt-4 rounded-xl ring-1 ring-slate-200 p-6 bg-white max-h-[70vh] overflow-auto [&_table]:my-2 [&_p]:my-2 [&_h3]:text-lg [&_h3]:font-bold" dangerouslySetInnerHTML={{ __html: buildReportHtml(p) }} />}
      </Card>

      {R.towers.map(({ t, r }) => (
        <Card key={t.id} className="space-y-4">
          <SectionTitle sub={`Mevcut ${fmt(r.eCurrent)} kWh → VFD'li ${fmt(r.eVfd)} kWh · tasarruf %${fmt(r.savingPct * 100)}`}>{t.name}</SectionTitle>
          <Bars id={`chart-energy-${t.id}`} title={`${t.name}: bin bazında enerji tüketimi`} unit="kWh/yıl"
            series={[{ name: 'Mevcut', color: '#94a3b8', values: r.rows.map(x => x.eCurrent) }, { name: "VFD'li", color: '#0e7490', values: r.rows.map(x => x.eVfd) }]} />
          <details className="rounded-xl ring-1 ring-slate-200 overflow-hidden">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium bg-slate-50 select-none">Bin tablosunu göster</summary>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500"><tr>{['Twb bini (°C)', 'Orta', 'Saat', 'A (K)', 'F', 'Hız N', 'Görev D', 'P mevcut kW', 'P VFD kW', 'E mevcut kWh', 'E VFD kWh', 'Tasarruf kWh'].map(h => <th key={h} className={th}>{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {r.rows.map(x => (
                    <tr key={x.label} className="hover:bg-brand-50/40">
                      <td className={td}>{x.label}</td><td className={td}>{x.twb}</td><td className={td}>{fmt(x.hours)}</td>
                      <td className={td}>{fmt(x.approach, 1)}</td><td className={td}>{fmt(x.F, 2)}</td>
                      <td className={td}><span className="inline-flex items-center gap-1.5"><span className="w-10 h-1.5 bg-slate-100 rounded-full overflow-hidden inline-block"><span className="block h-full bg-brand-500" style={{ width: `${x.N * 100}%` }} /></span>{fmt(x.N * 100)}%</span></td>
                      <td className={td}>{fmt(x.D, 2)}</td><td className={td}>{fmt(x.pCurrent, 2)}</td><td className={td}>{fmt(x.pVfd, 2)}</td>
                      <td className={td}>{fmt(x.eCurrent)}</td><td className={td}>{fmt(x.eVfd)}</td>
                      <td className={`${td} font-medium ${x.saving < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{fmt(x.saving)}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold bg-slate-50"><td className={td} colSpan={9}>Toplam</td>
                    <td className={td}>{fmt(r.eCurrent)}</td><td className={td}>{fmt(r.eVfd)}</td><td className={td}>{fmt(r.saving)}</td></tr>
                </tbody>
              </table>
            </div>
            {r.rows.some(x => x.saving < 0) && <p className="px-4 py-3 text-xs text-slate-500 border-t border-slate-100">Kırmızı (negatif) değerler: fanın tam devirde çalışmak zorunda olduğu sıcak saatlerde VFD'nin kendi kaybından (η) kaynaklanır; fiziksel olarak beklenen bir sonuçtur.</p>}
          </details>
        </Card>
      ))}

      <Card><BinHistogram hours={p.climate!.binHours} /></Card>
      <div className="grid xl:grid-cols-2 gap-5">
        <Card>
          <SectionTitle sub="Parametre %20 değiştiğinde geri ödeme ve NBD">Duyarlılık analizi</SectionTitle>
          <table className="w-full text-sm">
            <thead className="text-slate-500 text-xs"><tr><th className="text-left py-2">Parametre</th><th className="text-right">Geri ödeme (yıl)<br />−%20 / +%20</th><th className="text-right">NBD (TL)<br />−%20 / +%20</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{R.sens.map(s => (
              <tr key={s.param}><td className="py-2.5 font-medium">{sensName[s.param]}</td>
                <td className="text-right tabular-nums">{fmt(s.low.payback, 2)} / {fmt(s.high.payback, 2)}</td>
                <td className="text-right tabular-nums">{fmt(s.low.npv)} / {fmt(s.high.npv)}</td></tr>))}
            </tbody>
          </table>
        </Card>
        <Card className="text-sm space-y-2">
          <SectionTitle>Varsayımlar ve veri kaynağı</SectionTitle>
          <p><span className="text-slate-500">Veri kaynağı:</span> {p.climate!.source}</p>
          <ul className="space-y-1.5 text-slate-700">
            {R.towers.map(({ t }) => <li key={t.id}><b>{t.name}:</b> P={fmt(t.pMeasured, 2)} kW, {fmt(t.hours)} h/yıl, Tset={t.tSet} °C, A_tas={t.aDesign} K, LF={t.lf}, x={t.x}, n={t.n}, Nmin=%{fmt(t.nMin * 100)}, η_VFD=%{fmt(t.etaVfd * 100)}, {t.control === 'continuous' ? 'sürekli tam devir' : 'termostatlı aç-kapa'}</li>)}
            <li><b>Ekonomi:</b> {fmt(p.econ.price, 2)} TL/kWh, iskonto %{fmt(p.econ.discountRate * 100, 1)}, ömür {p.econ.lifeYears} yıl, fiyat artışı %{fmt(p.econ.priceEscalation * 100, 1)}, emisyon {p.econ.emissionFactor} tCO₂/MWh</li>
            <li><b>Yöntem:</b> 2 °C'lik yaş termometre binleri; uç binler −2 °C ve 26 °C ile temsil edilmiştir.</li>
          </ul>
        </Card>
      </div>
        <Card className="text-sm">
          <SectionTitle sub="IPMVP Opsiyon B">Ölçüm ve doğrulama (M&V) önerisi</SectionTitle>
          <p className="text-slate-700 leading-relaxed">{mvParagraph(p)}</p>
        </Card>

      {toast && <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium fade-up ${toast.ok ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white'}`}>{toast.ok ? '✓ ' : ''}{toast.m}</div>}
    </>
  );
}
