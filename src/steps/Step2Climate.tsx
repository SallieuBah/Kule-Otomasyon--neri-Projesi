import { useState } from 'react';
import { fetchClimate, parseMgmCsv } from '../climate';
import { BINS } from '../calc';
import { Card, Btn, Alert, fmt } from '../ui/kit';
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
    <Card className="space-y-5">
      <h2 className="text-lg font-semibold">2. İklim verisi (yaş termometre)</h2>
      <div className="grid md:grid-cols-2 gap-5">
        <div className="space-y-3 border rounded-lg p-4">
          <h3 className="font-medium">A) Otomatik — Open-Meteo (ERA5)</h3>
          {!hasLoc && <Alert level="warn">Önce 1. adımda konum seçin.</Alert>}
          <div className="flex items-center gap-3 text-sm">
            <label>Yıl&nbsp;
              <select value={year} onChange={e => setYear(+e.target.value)} className="border rounded px-2 py-1">
                {Array.from({ length: 15 }, (_, i) => lastFull - i).map(y => <option key={y}>{y}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={avg5} onChange={e => setAvg5(e.target.checked)} />
              5 yıllık ortalama ({year - 4}–{year})</label>
          </div>
          <Btn onClick={load} disabled={!hasLoc || busy}>{busy ? 'Veri indiriliyor…' : 'İklim verisini çek'}</Btn>
        </div>
        <div className="space-y-3 border rounded-lg p-4">
          <h3 className="font-medium">B) MGM CSV yükle</h3>
          <p className="text-xs text-slate-600">Saatlik veri; başlıkta <b>Sıcaklık</b> (°C) ve <b>Nem</b> (%) sütunları olmalı.
            Yaş termometre Stull (2011) formülüyle hesaplanır.</p>
          <input type="file" accept=".csv,.txt" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} className="text-sm" />
        </div>
      </div>
      {err && <Alert level="error">{err}</Alert>}
      {p.climate && (
        <div className="space-y-3">
          <Alert level="ok">Veri kaynağı: {p.climate.source}</Alert>
          <BinHistogram hours={p.climate.binHours} />
          <div className="overflow-x-auto">
            <table className="text-xs w-full">
              <thead><tr className="bg-slate-100">{BINS.map(b => <th key={b.label} className="px-1 py-1 font-medium">{b.label}</th>)}<th>Toplam</th></tr></thead>
              <tbody><tr>{p.climate.binHours.map((h, i) => <td key={i} className="text-center py-1">{fmt(h)}</td>)}
                <td className="text-center font-semibold">{fmt(p.climate.binHours.reduce((a, b) => a + b, 0))}</td></tr></tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}
