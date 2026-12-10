import { BINS } from '../calc';
import { fmt } from './kit';

/** Basit, bağımlılıksız SVG çubuk grafik (PNG dışa aktarmaya uygun) */
export function Bars({ series, title, unit, id }: {
  series: { name: string; color: string; values: number[] }[]; title: string; unit: string; id?: string;
}) {
  const W = 760, H = 300, L = 56, B = 40, T = 30;
  const n = BINS.length, gw = (W - L - 10) / n, bw = (gw * 0.8) / series.length;
  const max = Math.max(1, ...series.flatMap(s => s.values));
  const nice = Math.pow(10, Math.floor(Math.log10(max))); const top = Math.ceil(max / nice) * nice;
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  return (
    <svg id={id} viewBox={`0 0 ${W} ${H}`} className="w-full bg-white" fontFamily="Arial, sans-serif">
      <text x={W / 2} y={18} textAnchor="middle" fontSize="14" fontWeight="bold" fill="#1e293b">{title}</text>
      {[0, 0.25, 0.5, 0.75, 1].map(f => (
        <g key={f}><line x1={L} x2={W - 10} y1={y(top * f)} y2={y(top * f)} stroke="#e2e8f0" />
          <text x={L - 6} y={y(top * f) + 4} textAnchor="end" fontSize="10" fill="#64748b">{fmt(top * f)}</text></g>
      ))}
      <text x={12} y={(H - B + T) / 2} fontSize="11" fill="#475569" transform={`rotate(-90 12 ${(H - B + T) / 2})`} textAnchor="middle">{unit}</text>
      {BINS.map((b, i) => (
        <g key={b.label}>
          {series.map((s, j) => (
            <rect key={s.name} x={L + i * gw + gw * 0.1 + j * bw} y={y(s.values[i])} width={bw - 1}
              height={Math.max(0, y(0) - y(s.values[i]))} fill={s.color}><title>{`${b.label} °C – ${s.name}: ${fmt(s.values[i])} ${unit}`}</title></rect>
          ))}
          <text x={L + i * gw + gw / 2} y={H - B + 14} textAnchor="middle" fontSize="10" fill="#475569">{b.label}</text>
        </g>
      ))}
      <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#475569">Yaş termometre bini (°C)</text>
      {series.length > 1 && series.map((s, j) => (
        <g key={s.name} transform={`translate(${W - 220 + j * 110}, 6)`}>
          <rect width="12" height="12" fill={s.color} /><text x="16" y="10" fontSize="11" fill="#334155">{s.name}</text></g>
      ))}
    </svg>
  );
}

export const BinHistogram = ({ hours }: { hours: number[] }) =>
  <Bars id="chart-hist" title="Yaş termometre bin saatleri (yıllık, 8760 bazlı)" unit="saat" series={[{ name: 'Saat', color: '#0284c7', values: hours }]} />;
