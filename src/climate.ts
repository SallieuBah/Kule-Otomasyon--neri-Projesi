import { binHours, stullWetBulb, BINS } from './calc';

export interface Place { name: string; admin1?: string; admin2?: string; latitude: number; longitude: number }

export async function searchPlace(q: string): Promise<Place[]> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=tr&countryCode=TR`);
  if (!r.ok) throw new Error('Konum servisine ulaşılamadı');
  return (await r.json()).results ?? [];
}

async function fetchYear(lat: number, lon: number, year: number): Promise<number[]> {
  const u = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}` +
    `&start_date=${year}-01-01&end_date=${year}-12-31` +
    `&hourly=temperature_2m,relative_humidity_2m,wet_bulb_temperature_2m&timezone=Europe%2FIstanbul`;
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${year} yılı iklim verisi alınamadı (${r.status})`);
  const h = (await r.json()).hourly;
  // Twb doğrudan yoksa T+RH'den Stull ile hesapla
  return h.time.map((_: string, i: number) => {
    const wb = h.wet_bulb_temperature_2m?.[i];
    if (wb != null) return wb;
    const T = h.temperature_2m[i], RH = h.relative_humidity_2m[i];
    return T != null && RH != null ? stullWetBulb(T, RH) : NaN;
  });
}

/** years: tek yıl veya çok yıl → bin saatleri 8760'a normalize edilmiş ortalama */
export async function fetchClimate(lat: number, lon: number, years: number[]) {
  const all = await Promise.all(years.map(y => fetchYear(lat, lon, y)));
  const acc = new Array(BINS.length).fill(0);
  for (const s of all) {
    const b = binHours(s); const tot = b.reduce((a, c) => a + c, 0) || 1;
    b.forEach((v, i) => (acc[i] += (v / tot) * 8760 / all.length));
  }
  const yrs = years.length > 1 ? `${years[0]}–${years[years.length - 1]} ortalaması` : `${years[0]}`;
  return {
    binHours: acc,
    source: `ERA5 reanaliz, Open-Meteo, ${yrs}, ${lat.toFixed(2)}N ${lon.toFixed(2)}E`,
  };
}

/** MGM CSV: sütunlarda sıcaklık ve nem (ayraç ; veya ,). Ondalık virgül desteklenir. */
export function parseMgmCsv(text: string, fileName: string) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const sep = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const head = lines[0].split(sep).map(s => s.trim().toLocaleLowerCase('tr'));
  const ti = head.findIndex(h => /sıcak|sicak|temp|^t$/.test(h));
  const hi = head.findIndex(h => /nem|rh|humid/.test(h));
  if (ti < 0 || hi < 0) throw new Error('CSV başlığında "Sıcaklık" ve "Nem" sütunları bulunamadı.');
  const num = (s: string) => parseFloat((s ?? '').trim().replace(',', '.'));
  const wb: number[] = [];
  for (const l of lines.slice(1)) {
    const c = l.split(sep); const T = num(c[ti]), RH = num(c[hi]);
    if (Number.isFinite(T) && Number.isFinite(RH)) wb.push(stullWetBulb(T, RH));
  }
  if (wb.length < 1000) throw new Error(`Yalnızca ${wb.length} geçerli saat okundu; en az yaklaşık bir yıllık saatlik veri gerekir.`);
  const b = binHours(wb); const tot = wb.length;
  return { binHours: b.map(v => (v / tot) * 8760), source: `MGM ölçüm verisi (${fileName}, ${tot} saat), Twb: Stull 2011` };
}
