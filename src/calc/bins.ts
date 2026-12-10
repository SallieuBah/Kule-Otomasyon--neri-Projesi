/** 2 °C'lik yaş termometre binleri: <0, 0–2, …, 22–24, >24 */
export interface Bin { label: string; lo: number | null; hi: number | null; mid: number }

export const BINS: Bin[] = [
  { label: '< 0', lo: null, hi: 0, mid: -2 },
  ...Array.from({ length: 12 }, (_, i) => ({
    label: `${2 * i}–${2 * i + 2}`, lo: 2 * i, hi: 2 * i + 2, mid: 2 * i + 1,
  })),
  { label: '> 24', lo: 24, hi: null, mid: 26 },
];

/** Saatlik Twb serisini bin saatlerine ayırır. Bin sınırı alttan kapalı: [lo, hi) */
export function binHours(twb: number[]): number[] {
  const out = new Array(BINS.length).fill(0);
  for (const t of twb) {
    if (!Number.isFinite(t)) continue;
    if (t < 0) out[0]++;
    else if (t >= 24) out[BINS.length - 1]++;
    else out[1 + Math.floor(t / 2)]++;
  }
  return out;
}

/** Stull (2011) yaş termometre, T [°C], RH [%] */
export function stullWetBulb(T: number, RH: number): number {
  return T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH)
    - Math.atan(RH - 1.676331) + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;
}
