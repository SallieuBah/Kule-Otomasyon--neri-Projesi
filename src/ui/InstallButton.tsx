import { useEffect, useState } from 'react';
import { useInstall } from '../pwa';
import { IconDownload } from './icons';

export function InstallButton() {
  const { state, install } = useInstall();
  const [help, setHelp] = useState(false);
  if (state === 'installed') return null;
  return (
    <span className="relative">
      <button onClick={async () => { if (state === 'ready') await install(); else setHelp(!help); }}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-cyan-300 text-brand-900 hover:bg-cyan-200 transition shadow-sm">
        <IconDownload className="w-4 h-4" /> Uygulamayı yükle
      </button>
      {help && (
        <div className="absolute right-0 top-12 z-50 w-80 rounded-xl bg-white text-slate-700 shadow-2xl ring-1 ring-slate-200 p-4 text-sm fade-up">
          <div className="font-semibold text-slate-900 mb-2">Bilgisayara uygulama olarak yükleme</div>
          <ul className="space-y-2">
            <li><b>Chrome / Edge:</b> adres çubuğunun sağındaki <b>“Yükle”</b> simgesine (ekran + ok) tıklayın veya menü (⋮) → <b>Uygulamayı yükle</b>.</li>
            <li><b>Safari (Mac):</b> menüden <b>Dosya → Dock'a Ekle</b>.</li>
            <li><b>Firefox:</b> uygulama yüklemeyi desteklemez; Chrome veya Edge kullanın.</li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">Yüklendikten sonra masaüstünden / başlat menüsünden ayrı bir pencerede açılır.</p>
          <button onClick={() => setHelp(false)} className="mt-3 text-brand-700 font-medium text-xs">Kapat</button>
        </div>
      )}
    </span>
  );
}

export function OnlineBadge() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const u = () => setOn(navigator.onLine);
    window.addEventListener('online', u); window.addEventListener('offline', u);
    return () => { window.removeEventListener('online', u); window.removeEventListener('offline', u); };
  }, []);
  if (on) return null;
  return <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-300 text-amber-950" title="İklim verisi indirme ve konum arama için internet gerekir; diğer her şey çalışır.">Çevrimdışı</span>;
}
