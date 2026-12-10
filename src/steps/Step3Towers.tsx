import { DEFAULTS, validateTower, type ControlMode } from '../calc';
import { newTower } from '../store';
import { Card, Field, TextField, Btn, Alert } from '../ui/kit';
import { IconPlus, IconTrash, IconFan } from '../ui/icons';
import type { Project } from '../types';

type T = Project['towers'][number];

export default function Step3Towers({ p, set }: { p: Project; set: (f: (p: Project) => Project) => void }) {
  const upd = (id: string, o: Partial<T>) => set(x => ({ ...x, towers: x.towers.map(t => t.id === id ? { ...t, ...o } : t) }));
  return (
    <div className="space-y-5">
      {p.towers.map((t, i) => {
        const warns = validateTower(t);
        const isDef = (k: keyof typeof DEFAULTS) => t[k] === DEFAULTS[k];
        return (
          <Card key={t.id} className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="flex items-center gap-2 text-base font-semibold"><span className="grid place-items-center w-8 h-8 rounded-lg bg-brand-50 text-brand-600"><IconFan className="w-4 h-4" /></span>{t.name || `Kule ${i + 1}`}</h3>
              {p.towers.length > 1 && <Btn kind="danger" icon={<IconTrash className="w-4 h-4" />} onClick={() => { if (confirm(`${t.name} silinsin mi?`)) set(x => ({ ...x, towers: x.towers.filter(y => y.id !== t.id) })); }}>Sil</Btn>}
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <TextField label="Kule adı" value={t.name} onChange={v => upd(t.id, { name: v })} />
              <Field label="Ölçülen fan gücü" required unit="kW" tip="Fan tam devirde çalışırken enerji analizörü ile ölçülen aktif güç." range="1–75 kW"
                value={t.pMeasured || undefined} onChange={v => upd(t.id, { pMeasured: v ?? 0 })} error={!(t.pMeasured > 0)} />
              <Field label="Motor etiket gücü" unit="kW" tip="Motor plakasındaki nominal güç. Ölçülen gücün kontrolü için." range="ölçülen gücün 1,0–1,4 katı"
                value={t.pNameplate} onChange={v => upd(t.id, { pNameplate: v })} />
              <Field label="Yıllık çalışma saati" unit="h/yıl" tip="Kulenin (soğutma ihtiyacının) yılda çalıştığı saat." range="2000–8760"
                value={t.hours} onChange={v => upd(t.id, { hours: v ?? 0 })} error={t.hours > 8760 || t.hours <= 0} />
              <Field label="Soğuk su set değeri" unit="°C" tip="Kuleden çıkan suyun hedef sıcaklığı (otomasyonun takip edeceği değer)." range="22–32 °C"
                value={t.tSet} onChange={v => upd(t.id, { tSet: v ?? 0 })} />
              <Field label="Tasarım yaş termometre" unit="°C" tip="Kule seçimindeki tasarım Twb (katalog/etiket). Bilinmiyorsa boş bırakılabilir." range="21–25 °C (Türkiye)"
                value={t.twbDesign} onChange={v => upd(t.id, { twbDesign: v })} />
            </div>

            <div>
              <span className="text-sm font-medium text-slate-700">Fan şu an nasıl çalışıyor?<span className="text-rose-500 ml-0.5">*</span></span>
              <div className="mt-2 grid md:grid-cols-2 gap-3">
                {([['continuous', 'Sürekli tam devir', 'Fan, hava koşulundan bağımsız sürekli tam hızda çalışıyor.'],
                   ['thermostat', 'Termostatlı aç-kapa', 'Fan, su sıcaklığına göre devreye girip çıkıyor.']] as [ControlMode, string, string][]).map(([v, l, d]) => (
                  <button key={v} type="button" onClick={() => upd(t.id, { control: v, controlChosen: true })}
                    className={`relative text-left rounded-xl p-4 transition ring-2 ${t.controlChosen && t.control === v ? 'ring-brand-500 bg-brand-50' : 'ring-slate-200 hover:ring-slate-300 bg-white'}`}>
                    <span className={`absolute top-4 right-4 w-5 h-5 rounded-full ring-2 ${t.controlChosen && t.control === v ? 'ring-brand-600 bg-brand-600 shadow-[inset_0_0_0_3px_white]' : 'ring-slate-300'}`} />
                    <div className="font-semibold pr-8">{l}</div><div className="text-sm text-slate-500 mt-0.5">{d}</div>
                  </button>
                ))}
              </div>
              {!t.controlChosen && <div className="mt-2"><Alert level="error">Kontrol şeklini seçmeden sonuç gösterilmez.</Alert></div>}
              {t.controlChosen && t.control === 'thermostat' && <div className="mt-2"><Alert level="info">
                Termostatlı aç-kapa mevcut durumda da fan serin havalarda kısmen durduğu için, VFD'nin getireceği tasarruf sürekli çalışmaya göre daha düşük hesaplanır.</Alert></div>}
            </div>

            <details className="rounded-xl bg-slate-50 ring-1 ring-slate-200 p-4 group/d">
              <summary className="cursor-pointer text-sm font-medium text-slate-700 select-none">Hesap varsayımları <span className="text-slate-400 font-normal">— emin değilseniz değiştirmeyin; varsayılanlar referans etütle doğrulanmıştır</span></summary>
              <div className="grid md:grid-cols-3 gap-4 mt-3">
                <Field label="Tasarım yaklaşması" unit="K" assumed={isDef('aDesign')} tip="Tasarım koşulunda soğuk su – yaş termometre farkı." range="3–6 K"
                  value={t.aDesign} onChange={v => upd(t.id, { aDesign: v ?? DEFAULTS.aDesign })} />
                <Field label="Isıl yük oranı (LF)" unit="–" assumed={isDef('lf')} tip="Gerçek ısıl yükün tasarım yüküne oranı. 1,0 = tam yük (muhafazakâr değil; düşük yükte tasarruf artar)." range="0,5–1,0"
                  value={t.lf} onChange={v => upd(t.id, { lf: v ?? DEFAULTS.lf })} error={t.lf <= 0 || t.lf > 1.2} />
                <Field label="Yaklaşma üssü (x)" unit="–" assumed={isDef('x')} tip="Hava debisi – yaklaşma ilişkisi üssü." range="0,4–0,8"
                  value={t.x} onChange={v => upd(t.id, { x: v ?? DEFAULTS.x })} />
                <Field label="Fan güç üssü (n)" unit="–" assumed={isDef('n')} tip="Benzerlik yasası teorik 3; pratikte 2,5–2,8." range="2,5–3,0"
                  value={t.n} onChange={v => upd(t.id, { n: v ?? DEFAULTS.n })} />
                <Field label="Minimum fan hızı" unit="%" percent assumed={isDef('nMin')} tip="Motor soğutması/titreşim için VFD alt hız sınırı. Altında fan aç-kapa çalışır." range="%20–40"
                  value={t.nMin} onChange={v => upd(t.id, { nMin: v ?? DEFAULTS.nMin })} />
                <Field label="VFD verimi" unit="%" percent assumed={isDef('etaVfd')} tip="Sürücü kayıpları." range="%95–98"
                  value={t.etaVfd} onChange={v => upd(t.id, { etaVfd: v ?? DEFAULTS.etaVfd })} />
              </div>
            </details>
            {warns.map((w, k) => <Alert key={k} level={w.level}>{w.msg}</Alert>)}
          </Card>
        );
      })}
      <button onClick={() => set(x => ({ ...x, towers: [...x.towers, newTower(x.towers.length + 1)] }))}
        className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 py-5 text-slate-500 hover:border-brand-400 hover:text-brand-700 hover:bg-brand-50/40 transition font-medium">
        <IconPlus className="w-5 h-5" /> Başka bir kule ekle</button>
    </div>
  );
}
