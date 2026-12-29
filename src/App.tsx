import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Step1Site from './steps/Step1Site';
import Step2Climate from './steps/Step2Climate';
import Step3Towers from './steps/Step3Towers';
import Step4Econ from './steps/Step4Econ';
import Step5Results from './steps/Step5Results';
import { newProject, loadAll, saveProject, deleteProject, exportJson, importJson } from './store';
import { computeProject } from './results';
import { Btn, fmt } from './ui/kit';
import { IconMap, IconCloud, IconFan, IconCoin, IconChart, IconCheck, IconArrowL, IconArrowR, IconSave, IconFolder, IconPlus, IconUpload, IconTrash, IconBolt, IconDownload } from './ui/icons';
import type { Project } from './types';
import { InstallButton, OnlineBadge } from './ui/InstallButton';

const STEPS = [
  { title: 'Tesis & Konum', desc: 'Etüt yapılan tesisi ve konumunu tanımlayın.', icon: IconMap },
  { title: 'İklim verisi', desc: 'Konuma ait saatlik yaş termometre verisini otomatik çekin veya MGM dosyası yükleyin.', icon: IconCloud },
  { title: 'Kule & Fan', desc: 'Sahada ölçtüğünüz fan gücünü ve kule çalışma bilgilerini girin.', icon: IconFan },
  { title: 'Ekonomik', desc: 'Elektrik fiyatı ve yatırım kalemlerini girin.', icon: IconCoin },
  { title: 'Sonuçlar', desc: 'Tasarruf, fizibilite ve rapora konacak çıktılar.', icon: IconChart },
];

function missingFor(p: Project): string[] {
  const m: string[] = [];
  if (!p.site.name) m.push('1|Tesis adı');
  if (p.site.lat == null || p.site.lon == null) m.push('1|Konum');
  if (!p.climate) m.push('2|İklim verisi');
  p.towers.forEach(t => {
    if (!(t.pMeasured > 0)) m.push(`3|${t.name}: ölçülen fan gücü`);
    if (!t.controlChosen) m.push(`3|${t.name}: mevcut kontrol şekli`);
    if (t.hours > 8760 || t.hours <= 0) m.push(`3|${t.name}: çalışma saati`);
  });
  if (!(p.econ.price > 0)) m.push('4|Elektrik fiyatı');
  return m;
}

export default function App() {
  const [p, setP] = useState<Project | null>(null);
  const [step, setStep] = useState(0);
  const [list, setList] = useState(loadAll());
  const set = (f: (p: Project) => Project) => setP(x => (x ? f(x) : x));
  useEffect(() => { if (p) { saveProject(p); setList(loadAll()); } }, [p]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step]);

  if (!p) return <Home list={list} open={x => { setP(x); setStep(0); }} refresh={() => setList(loadAll())} />;

  const missingRaw = missingFor(p);
  const missingByStep = (i: number) => missingRaw.filter(m => m.startsWith(`${i + 1}|`));
  const missing = missingRaw.map(m => { const [s, t] = m.split('|'); return `${s}. adım – ${t}`; });
  const S = STEPS[step];

  return (
    <div className="min-h-screen">
      <TopBar>
        <div className="hidden sm:block text-sm text-slate-300 truncate max-w-xs">{p.site.name || 'Adsız etüt'}</div>
        <Btn kind="ghost" icon={<IconSave className="w-4 h-4" />} onClick={() => exportJson(p)}>Dosyaya kaydet</Btn>
        <Btn kind="ghost" icon={<IconFolder className="w-4 h-4" />} onClick={() => setP(null)}>Etütlerim</Btn>
      </TopBar>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 lg:grid lg:grid-cols-[260px_1fr] gap-8">
        {/* Kenar çubuğu – adımlar */}
        <aside className="lg:sticky lg:top-6 self-start space-y-4 mb-6 lg:mb-0">
          <nav className="bg-white rounded-2xl ring-1 ring-slate-200/70 p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {STEPS.map((s, i) => {
              const done = i < 4 ? missingByStep(i).length === 0 : missingRaw.length === 0;
              const active = i === step;
              return (
                <button key={s.title} onClick={() => setStep(i)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition shrink-0 ${active ? 'bg-brand-50 text-brand-900' : 'hover:bg-slate-50 text-slate-600'}`}>
                  <span className={`grid place-items-center w-8 h-8 rounded-full text-sm font-semibold shrink-0 transition
                    ${active ? 'bg-brand-600 text-white' : done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {done && !active ? <IconCheck className="w-4 h-4" /> : i + 1}
                  </span>
                  <span className="hidden sm:block">
                    <span className="block text-sm font-medium">{s.title}</span>
                    <span className="block text-xs text-slate-400">{i === 4 ? (done ? 'Hazır' : 'Eksikler var') : done ? 'Tamamlandı' : `${missingByStep(i).length} eksik`}</span>
                  </span>
                </button>
              );
            })}
          </nav>
          <LiveSummary p={p} ready={missingRaw.length === 0} />
        </aside>

        {/* İçerik */}
        <main className="min-w-0 pb-28">
          <header className="mb-5 flex items-center gap-4 fade-up" key={step}>
            <span className="grid place-items-center w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25"><S.icon className="w-6 h-6" /></span>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">Adım {step + 1} / 5</div>
              <h1 className="text-2xl font-bold text-slate-900">{S.title}</h1>
              <p className="text-sm text-slate-500">{S.desc}</p>
            </div>
          </header>
          <div className="space-y-5" key={'c' + step}>
            {step === 0 && <Step1Site p={p} set={set} />}
            {step === 1 && <Step2Climate p={p} set={set} />}
            {step === 2 && <Step3Towers p={p} set={set} />}
            {step === 3 && <Step4Econ p={p} set={set} />}
            {step === 4 && <Step5Results p={p} missing={missing} goTo={setStep} />}
          </div>
        </main>
      </div>

      {/* Alt gezinme çubuğu */}
      <footer className="fixed bottom-0 inset-x-0 bg-white/90 backdrop-blur border-t border-slate-200 z-20">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center gap-4">
          <Btn kind="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} icon={<IconArrowL className="w-4 h-4" />}>Geri</Btn>
          <div className="flex-1 hidden sm:block">
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-brand-500 transition-all duration-500" style={{ width: `${((step + 1) / 5) * 100}%` }} /></div>
            <div className="text-xs text-slate-400 mt-1">Değişiklikler otomatik kaydedilir</div>
          </div>
          {step < 4
            ? <Btn size="lg" onClick={() => setStep(step + 1)}>{step === 3 ? 'Sonuçları gör' : 'İleri'} <IconArrowR className="w-4 h-4" /></Btn>
            : <Btn size="lg" kind="soft" onClick={() => setStep(0)}>Başa dön</Btn>}
        </div>
      </footer>
    </div>
  );
}

function LiveSummary({ p, ready }: { p: Project; ready: boolean }) {
  const R = useMemo(() => (p.climate && p.towers.every(t => t.pMeasured > 0 && t.controlChosen) ? computeProject(p) : null), [p]);
  return (
    <div className="hidden lg:block rounded-2xl p-5 text-white bg-gradient-to-br from-brand-700 to-brand-900 shadow-lg">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-200"><IconBolt className="w-4 h-4" /> Canlı özet</div>
      {R ? (
        <div className="mt-3 space-y-3">
          <div><div className="text-3xl font-bold">%{fmt(R.savingPct * 100)}</div><div className="text-xs text-brand-200">enerji tasarrufu</div></div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><div className="font-semibold">{fmt(R.saving)}</div><div className="text-[11px] text-brand-200">kWh/yıl</div></div>
            <div><div className="font-semibold">{p.econ.price > 0 ? fmt(R.finance.savingTl) : '–'}</div><div className="text-[11px] text-brand-200">TL/yıl</div></div>
            <div><div className="font-semibold">{p.econ.price > 0 && R.investment > 0 ? fmt(R.finance.payback, 1) : '–'}</div><div className="text-[11px] text-brand-200">yıl geri ödeme</div></div>
            <div><div className="font-semibold">{fmt(R.finance.co2, 1)}</div><div className="text-[11px] text-brand-200">ton CO₂/yıl</div></div>
          </div>
          {!ready && <div className="text-[11px] text-brand-200">Bazı girdiler eksik — ön hesap</div>}
        </div>
      ) : <p className="mt-3 text-sm text-brand-100/80 leading-relaxed">İklim verisi, fan gücü ve kontrol şekli girildiğinde tasarruf burada anlık görünür.</p>}
    </div>
  );
}

const TopBar = ({ children }: { children?: ReactNode }) => (
  <header className="bg-brand-900 text-white">
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-500/30 ring-1 ring-brand-200/30"><IconFan className="w-5 h-5" /></span>
      <div className="mr-auto leading-tight">
        <div className="font-semibold">Kule Fan Otomasyonu</div>
        <div className="text-[11px] text-brand-200">VAT Enerji · VFD tasarruf hesaplayıcı</div>
      </div>
      <OnlineBadge />
      <InstallButton />
      <div className="flex items-center gap-2 [&_button]:!bg-white/10 [&_button]:!text-white [&_button]:!ring-white/20 [&_button:hover]:!bg-white/20">{children}</div>
    </div>
  </header>
);

function Home({ list, open, refresh }: { list: Project[]; open: (p: Project) => void; refresh: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="min-h-screen">
      <TopBar />
      <div className="bg-gradient-to-b from-brand-900 to-brand-700 text-white">
        <div className="max-w-5xl mx-auto px-6 pt-10 pb-24">
          <h1 className="text-3xl md:text-4xl font-bold max-w-2xl leading-tight">Soğutma kulesi fanlarında VFD tasarrufunu dakikalar içinde hesaplayın</h1>
          <p className="mt-3 text-brand-100 max-w-2xl">Saha ölçümlerinizi 5 adımda girin; iklim verisi otomatik gelir, bin yöntemiyle tasarruf, fizibilite ve rapora hazır Excel / Word çıktıları üretilir.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn size="lg" kind="soft" icon={<IconPlus className="w-5 h-5" />} onClick={() => open(newProject())}>Yeni etüt başlat</Btn>
            <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-[15px] font-medium ring-1 ring-white/30 hover:bg-white/10 transition"><IconUpload className="w-5 h-5" /> Dosyadan aç (.json)</button>
            <button onClick={async () => (await import('./export/xlsx')).downloadTemplate()} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-[15px] font-medium ring-1 ring-white/30 hover:bg-white/10 transition"><IconDownload className="w-5 h-5" /> Excel hesap şablonu</button>
            <input ref={fileRef} type="file" accept=".json" hidden onChange={async e => {
              const f = e.target.files?.[0]; if (!f) return;
              try { open(await importJson(f)); } catch (er) { alert((er as Error).message); }
            }} />
          </div>
        </div>
      </div>
      <main className="max-w-5xl mx-auto px-6 -mt-14 pb-16 space-y-8">
        <div className="grid md:grid-cols-3 gap-4">
          {[[IconCloud, 'Otomatik iklim verisi', 'ERA5 saatlik yaş termometre, tek tıkla'], [IconChart, 'Doğrulanmış hesap', 'Bin yöntemi, referans etütle test edildi'], [IconSave, 'Rapora hazır çıktı', 'Formüllü Excel, Word metni, PNG grafik']].map(([I, t, d]) => {
            const Ic = I as typeof IconCloud;
            return <div key={t as string} className="bg-white rounded-2xl p-5 ring-1 ring-slate-200/70 shadow-sm">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-brand-50 text-brand-600"><Ic /></span>
              <div className="mt-3 font-semibold">{t as string}</div><div className="text-sm text-slate-500">{d as string}</div></div>;
          })}
        </div>
        <section>
          <h2 className="text-lg font-semibold mb-3">Etütlerim <span className="text-sm font-normal text-slate-400">· bu tarayıcıda kayıtlı</span></h2>
          {!list.length ? (
            <div className="bg-white rounded-2xl ring-1 ring-dashed ring-slate-300 p-10 text-center">
              <IconFolder className="w-10 h-10 mx-auto text-slate-300" />
              <p className="mt-2 text-slate-500">Henüz etüt yok. “Yeni etüt başlat” ile ilk etüdünüzü oluşturun.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">{list.map(x => {
              const R = x.climate && x.towers.every(t => t.pMeasured > 0 && t.controlChosen) ? computeProject(x) : null;
              return (
                <div key={x.id} className="group bg-white rounded-2xl ring-1 ring-slate-200/70 p-4 hover:ring-brand-300 hover:shadow-md transition flex gap-4">
                  <button className="flex-1 text-left min-w-0" onClick={() => open(x)}>
                    <div className="font-semibold truncate group-hover:text-brand-700">{x.site.name || 'Adsız etüt'}</div>
                    <div className="text-xs text-slate-500 truncate">{x.site.place || 'Konum yok'} · {x.towers.length} kule</div>
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      {R ? <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">%{fmt(R.savingPct * 100)} · {fmt(R.saving)} kWh/yıl</span>
                         : <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">Devam ediyor</span>}
                      <span className="text-slate-400">{new Date(x.updatedAt).toLocaleDateString('tr-TR')}</span>
                    </div>
                  </button>
                  <button aria-label="Sil" className="self-start p-2 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50"
                    onClick={() => { if (confirm(`“${x.site.name || 'Adsız etüt'}” silinsin mi?`)) { deleteProject(x.id); refresh(); } }}><IconTrash className="w-4 h-4" /></button>
                </div>);
            })}</div>
          )}
        </section>
      </main>
    </div>
  );
}
