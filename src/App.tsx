import { useEffect, useRef, useState } from 'react';
import Step1Site from './steps/Step1Site';
import Step2Climate from './steps/Step2Climate';
import Step3Towers from './steps/Step3Towers';
import Step4Econ from './steps/Step4Econ';
import Step5Results from './steps/Step5Results';
import { newProject, loadAll, saveProject, deleteProject, exportJson, importJson } from './store';
import { Btn } from './ui/kit';
import type { Project } from './types';

const STEPS = ['Tesis & Konum', 'İklim verisi', 'Kule & Fan', 'Ekonomik', 'Sonuçlar'];

function missingFor(p: Project): string[] {
  const m: string[] = [];
  if (!p.site.name) m.push('1. adım: tesis adı');
  if (p.site.lat == null || p.site.lon == null) m.push('1. adım: konum');
  if (!p.climate) m.push('2. adım: iklim verisi');
  p.towers.forEach(t => {
    if (!(t.pMeasured > 0)) m.push(`3. adım: ${t.name} ölçülen güç`);
    if (!t.controlChosen) m.push(`3. adım: ${t.name} mevcut kontrol şekli`);
    if (t.hours > 8760 || t.hours <= 0) m.push(`3. adım: ${t.name} çalışma saati`);
  });
  if (!(p.econ.price > 0)) m.push('4. adım: elektrik fiyatı');
  return m;
}

export default function App() {
  const [p, setP] = useState<Project | null>(null);
  const [step, setStep] = useState(0);
  const [list, setList] = useState(loadAll());
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (f: (p: Project) => Project) => setP(x => (x ? f(x) : x));

  useEffect(() => { if (p) { saveProject(p); setList(loadAll()); } }, [p]);   // otomatik kayıt

  if (!p) return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="max-w-3xl mx-auto p-6 space-y-4">
        <div className="flex gap-2">
          <Btn onClick={() => { setP(newProject()); setStep(0); }}>+ Yeni etüt</Btn>
          <Btn kind="ghost" onClick={() => fileRef.current?.click()}>Dosyadan aç (.json)</Btn>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            try { setP(await importJson(f)); setStep(0); } catch (er) { alert((er as Error).message); }
          }} />
        </div>
        <h2 className="font-semibold text-slate-700">Kayıtlı etütler (bu tarayıcıda)</h2>
        {!list.length && <p className="text-sm text-slate-500">Henüz kayıt yok.</p>}
        <ul className="space-y-2">{list.map(x => (
          <li key={x.id} className="bg-white border rounded-lg p-3 flex justify-between items-center">
            <button className="text-left" onClick={() => { setP(x); setStep(0); }}>
              <div className="font-medium">{x.site.name || '(adsız)'}</div>
              <div className="text-xs text-slate-500">{x.site.place} · {x.towers.length} kule · {new Date(x.updatedAt).toLocaleString('tr-TR')}</div>
            </button>
            <Btn kind="danger" onClick={() => { if (confirm('Bu etüt silinsin mi?')) { deleteProject(x.id); setList(loadAll()); } }}>Sil</Btn>
          </li>))}
        </ul>
      </main>
    </div>
  );

  const missing = missingFor(p);
  return (
    <div className="min-h-screen bg-slate-50">
      <Header right={<>
        <Btn kind="ghost" onClick={() => exportJson(p)}>Kaydet (.json)</Btn>
        <Btn kind="ghost" onClick={() => setP(null)}>Etütler</Btn></>} />
      <nav className="max-w-5xl mx-auto px-6 pt-4">
        <ol className="flex gap-1">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <button onClick={() => setStep(i)} className={`w-full text-xs md:text-sm py-2 rounded-md border ${i === step ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>
                <b>{i + 1}</b> {s}</button>
            </li>))}
        </ol>
      </nav>
      <main className="max-w-5xl mx-auto p-6 space-y-4">
        {step === 0 && <Step1Site p={p} set={set} />}
        {step === 1 && <Step2Climate p={p} set={set} />}
        {step === 2 && <Step3Towers p={p} set={set} />}
        {step === 3 && <Step4Econ p={p} set={set} />}
        {step === 4 && <Step5Results p={p} missing={missing} />}
        <div className="flex justify-between pt-2">
          <Btn kind="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>← Geri</Btn>
          {step < 4 && <Btn onClick={() => setStep(step + 1)}>İleri →</Btn>}
        </div>
        <p className="text-xs text-slate-400 text-right">Değişiklikler otomatik olarak bu tarayıcıya kaydedilir.</p>
      </main>
    </div>
  );
}

const Header = ({ right }: { right?: React.ReactNode }) => (
  <header className="bg-slate-800 text-white">
    <div className="max-w-5xl mx-auto px-6 py-3 flex justify-between items-center">
      <div><div className="font-bold">Soğutma Kulesi Fan Otomasyonu — Tasarruf Hesaplayıcı</div>
        <div className="text-xs text-slate-300">VAT Enerji · Etüt aracı · Bin yöntemi</div></div>
      <div className="flex gap-2">{right}</div>
    </div>
  </header>
);
