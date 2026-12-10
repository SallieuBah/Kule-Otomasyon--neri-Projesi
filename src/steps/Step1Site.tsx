import { useState } from 'react';
import { searchPlace, type Place } from '../climate';
import { Card, TextField, Field, Btn, Alert, SectionTitle } from '../ui/kit';
import { IconSearch, IconMap } from '../ui/icons';
import type { Project } from '../types';

export default function Step1Site({ p, set }: { p: Project; set: (f: (p: Project) => Project) => void }) {
  const [q, setQ] = useState(p.site.place);
  const [res, setRes] = useState<Place[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const site = (o: Partial<Project['site']>) => set(x => ({ ...x, site: { ...x.site, ...o }, climate: 'lat' in o || 'lon' in o ? null : x.climate }));

  const search = async () => {
    setErr(''); setBusy(true);
    try { const r = await searchPlace(q); setRes(r); if (!r.length) setErr('Sonuç bulunamadı. İlçe adını deneyin veya enlem-boylamı elle girin.'); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
    <Card>
      <SectionTitle sub="Raporun başlığında ve dosya adlarında kullanılır.">Tesis bilgileri</SectionTitle>
      <div className="grid md:grid-cols-2 gap-4">
        <TextField label="Tesis adı" required value={p.site.name} onChange={v => site({ name: v })} placeholder="ör. Tristone Çerkezköy" />
        <TextField label="Etüt tarihi" type="date" value={p.site.date} onChange={v => site({ date: v })} />
      </div>
    </Card>
    <Card className="space-y-5">
      <SectionTitle sub="İklim verisi bu koordinat için çekilecek. İl/ilçe adını yazıp aratın veya koordinatı elle girin.">Konum</SectionTitle>
      <div>
        <div className="flex gap-2">
          <div className="flex-1 flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 transition">
            <IconSearch className="w-5 h-5 ml-3 text-slate-400" />
            <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && search()}
              placeholder="İl veya ilçe adı, ör. Çerkezköy" className="flex-1 px-3 py-2.5 text-[15px] bg-transparent outline-none placeholder:text-slate-300" />
          </div>
          <Btn size="lg" onClick={search} disabled={busy || q.length < 2}>{busy ? 'Aranıyor…' : 'Ara'}</Btn>
        </div>
        {res.length > 0 && (
          <ul className="mt-2 rounded-xl ring-1 ring-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm fade-up">
            {res.map((r, i) => (
              <li key={i}><button className="w-full flex items-center gap-2 text-left px-4 py-2.5 hover:bg-brand-50 text-sm" onClick={() => {
                site({ place: [r.name, r.admin2, r.admin1].filter(Boolean).join(', '), lat: +r.latitude.toFixed(4), lon: +r.longitude.toFixed(4) });
                setQ(r.name); setRes([]);
              }}><IconMap className="w-4 h-4 text-brand-500" /><b className="font-medium">{r.name}</b> <span className="text-slate-500">{[r.admin2, r.admin1].filter(Boolean).join(', ')}</span></button></li>
            ))}
          </ul>
        )}
        {err && <div className="mt-2"><Alert level="warn">{err}</Alert></div>}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Enlem" unit="°K" tip="Arama ile otomatik dolar; elle de girilebilir." range="36–42" value={p.site.lat}
          onChange={v => site({ lat: v ?? null })} error={p.site.lat != null && (p.site.lat < 35 || p.site.lat > 43)} />
        <Field label="Boylam" unit="°D" tip="Arama ile otomatik dolar; elle de girilebilir." range="26–45" value={p.site.lon}
          onChange={v => site({ lon: v ?? null })} error={p.site.lon != null && (p.site.lon < 25 || p.site.lon > 45)} />
      </div>
      {p.site.place && <Alert level="ok">Seçilen konum: {p.site.place} ({p.site.lat}N, {p.site.lon}E)</Alert>}
      {p.site.lat != null && (p.site.lat < 35 || p.site.lat > 43 || (p.site.lon ?? 0) < 25 || (p.site.lon ?? 0) > 45) &&
        <Alert level="warn">Koordinat Türkiye dışında görünüyor — enlem ve boylamın yer değiştirmediğini kontrol edin.</Alert>}
    </Card>
    </>
  );
}
