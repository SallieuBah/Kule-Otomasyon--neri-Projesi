import { Card, Field, Btn, Alert, fmt, SectionTitle } from '../ui/kit';
import { IconPlus, IconTrash } from '../ui/icons';
import { uid, type Project } from '../types';

export default function Step4Econ({ p, set }: { p: Project; set: (f: (p: Project) => Project) => void }) {
  const e = p.econ;
  const upd = (o: Partial<Project['econ']>) => set(x => ({ ...x, econ: { ...x.econ, ...o } }));
  const total = e.items.reduce((a, b) => a + (b.amount || 0), 0);
  return (
    <>
    <Card>
      <SectionTitle sub="Son faturalardan, vergiler dahil ortalama birim fiyat.">Enerji fiyatı</SectionTitle>
      <div className="grid md:grid-cols-3 gap-4">
        <Field required label="Elektrik birim fiyatı" unit="TL/kWh" tip="Tesisin son faturalarından, vergiler dahil ortalama aktif enerji birim fiyatı." range="3–6 TL/kWh"
          value={e.price || undefined} onChange={v => upd({ price: v ?? 0 })} error={!(e.price > 0)} />
      </div>
    </Card>
    <Card>
      <SectionTitle sub="Varsayılanlarla bırakılabilir; NBD ve CO₂ hesabında kullanılır.">Finansal varsayımlar</SectionTitle>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Field label="İskonto oranı" unit="%" percent assumed={e.discountRate === 0.1} tip="NBD hesabında kullanılan yıllık reel iskonto oranı." range="%8–15"
          value={e.discountRate} onChange={v => upd({ discountRate: v ?? 0 })} />
        <Field label="Ekonomik ömür" unit="yıl" assumed={e.lifeYears === 10} tip="VFD ve otomasyon sisteminin ekonomik ömrü." range="10–15 yıl"
          value={e.lifeYears} onChange={v => upd({ lifeYears: Math.max(1, Math.round(v ?? 10)) })} />
        <Field label="Yıllık elektrik fiyat artışı" unit="%" percent assumed={e.priceEscalation === 0} tip="Reel fiyat artışı. 0 = sabit fiyat (muhafazakâr)." range="%0–10"
          value={e.priceEscalation} onChange={v => upd({ priceEscalation: v ?? 0 })} />
        <Field label="Emisyon faktörü" unit="tCO₂/MWh" assumed={e.emissionFactor === 0.442} tip="Şebeke elektriği emisyon faktörü (ETKB güncel değerini kontrol edin)." range="0,40–0,50"
          value={e.emissionFactor} onChange={v => upd({ emissionFactor: v ?? 0 })} />
      </div>
    </Card>
    <Card className="space-y-4">
      <SectionTitle sub="Tedarikçi tekliflerine göre doldurun; satır ekleyip silebilirsiniz.">Yatırım kalemleri</SectionTitle>
      <div>
        <div className="space-y-2">
          {e.items.map(it => (
            <div key={it.id} className="flex gap-2 items-center">
              <input value={it.name} onChange={ev => upd({ items: e.items.map(x => x.id === it.id ? { ...x, name: ev.target.value } : x) })}
                className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2.5 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
              <input type="number" value={it.amount || ''} placeholder="0" onChange={ev => upd({ items: e.items.map(x => x.id === it.id ? { ...x, amount: parseFloat(ev.target.value) || 0 } : x) })}
                className="w-44 border border-slate-300 rounded-lg px-3.5 py-2.5 text-right outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
              <span className="text-sm text-slate-600 w-8">TL</span>
              <button onClick={() => upd({ items: e.items.filter(x => x.id !== it.id) })} className="p-2 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50" aria-label="Sil"><IconTrash className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100">
          <Btn kind="soft" icon={<IconPlus className="w-4 h-4" />} onClick={() => upd({ items: [...e.items, { id: uid(), name: 'Yeni kalem', amount: 0 }] })}>Kalem ekle</Btn>
          <div className="text-right"><div className="text-xs text-slate-500">Toplam yatırım</div><div className="text-xl font-bold text-slate-900">{fmt(total)} TL</div></div>
        </div>
      </div>
      {!(e.price > 0) && <Alert level="error">Elektrik fiyatı girilmeden finansal sonuç hesaplanamaz.</Alert>}
      {total <= 0 && <Alert level="warn">Yatırım tutarı girilmedi; geri ödeme süresi hesaplanamaz.</Alert>}
    </Card>
    </>
  );
}
