import { useState } from 'react';
import { fetchClimate, parseMgmCsv } from '../climate';
import { BINS } from '../calc';
import { Card, Btn, Alert, fmt, SectionTitle } from '../ui/kit';
import { IconCloud, IconUpload } from '../ui/icons';
import { BinHistogram } from '../ui/charts';
import type { Project } from '../types';

const lastFull = new Date().getFullYear() - 1;

export default function Step2Climate({ p, set }: { p: Project; set: (f: (p: Project) => Project) => void }) {
  const [year, setYear] = useState(lastFull);
  const [avg5, setAvg5] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const hasLoc = p.site.lat != null && p.site.lon != null;

  const load = async () => {
    setErr(''); setBusy(true);
    try {
      const years = avg5 ? [0, 1, 2, 3, 4].map(i => year - 4 + i) : [year];
      const c = await fetchClimate(p.site.lat!, p.site.lon!, years);
      set(x => ({ ...x, climate: c }));
    } catch (e) { setErr((e as Error).message + ' — İnternet bağlantısını kontrol edin veya MGM CSV yükleyin.'); }
    finally { setBusy(false); }
  };
  const upload = async (f: File) => {
    setErr('');
    try { const c = parseMgmCsv(await f.text(), f.name); set(x => ({ ...x, climate: c })); }
    catch (e) { setErr((e as Error).message); }
  };

  return (
    <>
    <Card className="space-y-5">
      <div className="grid md:grid-cols-2 gap-5">
        <div className="space-y-4 rounded-xl ring-2 ring-brand-200 bg-brand-50/40 p-5 relative">
          <span className="absolute -top-2.5 left-4 px-2 py-0.5 text-[10px] font-bold tracking-wide rounded-full bg-brand-600 text-white">ÖNERİLEN</span>
          <div className="flex items-center gap-3"><span className="grid place-items-center w-10 h-10 rounded-xl bg-white text-brand-600 ring-1 ring-brand-200"><IconCloud /></span>
            <div><h3 className="font-semibold">Otomatik indir</h3><p className="text-xs text-slate-500">Open-Meteo · ERA5 reanaliz, saatlik</p></div></div>
          {!hasLoc && <Alert level="warn">Önce 1. adımda konum seçin.</Alert>}
          {!navigator.onLine && <Alert level="warn">Çevrimdışısınız — otomatik indirme için internet gerekir. MGM dosyası yükleyebilirsiniz.</Alert>}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">Yıl
              <select value={year} onChange={e => setYear(+e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2 bg-white">
                {Array.from({ length: 15 }, (_, i) => lastFull - i).map(y => <option key={y}>{y}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={avg5} onChange={e => setAvg5(e.target.checked)} />
              5 yıllık ortalama ({year - 4}–{year})</label>
          </div>
          <Btn size="lg" onClick={load} disabled={!hasLoc || busy}>{busy ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> İndiriliyor…</> : 'İklim verisini çek'}</Btn>
        </div>
        <div className="space-y-4 rounded-xl ring-1 ring-slate-200 p-5">
          <div className="flex items-center gap-3"><span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-200"><IconUpload /></span>
            <div><h3 className="font-semibold">MGM dosyası yükle</h3><p className="text-xs text-slate-500">Saatlik sıcaklık + nem (CSV)</p></div></div>
          <p className="text-xs text-slate-600">Saatlik veri; başlıkta <b>Sıcaklık</b> (°C) ve <b>Nem</b> (%) sütunları olmalı.
            Yaş termometre Stull (2011) formülüyle hesaplanır.</p>
          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-slate-300 hover:border-brand-400 hover:bg-brand-50/30 transition p-4 text-center text-sm text-slate-500">
            <span className="font-medium text-brand-700">Dosya seçin</span> (.csv)
            <input type="file" accept=".csv,.txt" hidden onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
        </div>
      </div>
      {err && <Alert level="error">{err}</Alert>}
    </Card>
      {p.climate && (
        <Card className="space-y-4">
          <SectionTitle sub="Saatlik yaş termometre değerlerinin 2 °C aralıklara göre yıllık dağılımı.">Yüklenen veri</SectionTitle>
          <Alert level="ok">Veri kaynağı: {p.climate.source}</Alert>
          <BinHistogram hours={p.climate.binHours} />
          <div className="overflow-x-auto">
            <table className="text-xs w-full">
              <thead><tr className="bg-slate-50 text-slate-500">{BINS.map(b => <th key={b.label} className="px-1 py-1 font-medium">{b.label}</th>)}<th>Toplam</th></tr></thead>
              <tbody><tr>{p.climate.binHours.map((h, i) => <td key={i} className="text-center py-1">{fmt(h)}</td>)}
                <td className="text-center font-semibold">{fmt(p.climate.binHours.reduce((a, b) => a + b, 0))}</td></tr></tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
