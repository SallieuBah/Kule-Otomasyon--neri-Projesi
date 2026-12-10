import { BINS } from './bins';

export type ControlMode = 'continuous' | 'thermostat';

export interface TowerInput {
  name: string;
  pMeasured: number;      // kW
  pNameplate?: number;    // kW
  hours: number;          // h/yıl
  tSet: number;           // °C
  twbDesign?: number;     // °C
  aDesign: number;        // K (varsayılan 4.5)
  lf: number;             // ısıl yük oranı (1.0)
  control: ControlMode;
  x: number; n: number; nMin: number; etaVfd: number;
}

export const DEFAULTS = { aDesign: 4.5, lf: 1.0, x: 0.6, n: 2.7, nMin: 0.3, etaVfd: 0.97 };

export interface BinRow {
  label: string; twb: number; hours8760: number; hours: number;
  approach: number; F: number; N: number; D: number;
  pCurrent: number; pVfd: number; eCurrent: number; eVfd: number; saving: number;
}

export interface TowerResult {
  rows: BinRow[]; eCurrent: number; eVfd: number; saving: number; savingPct: number;
}

export function calcTower(t: TowerInput, binHours8760: number[]): TowerResult {
  const totalH = binHours8760.reduce((a, b) => a + b, 0) || 8760;
  const scale = t.hours / totalH;
  const rows = BINS.map((b, i) => {
    const twb = b.mid;
    const A = t.tSet - twb;
    const F = A <= 0 ? 1 : Math.min(1, t.lf * Math.pow(t.aDesign / A, t.x));
    const N = Math.max(F, t.nMin);
    const D = Math.min(1, F / t.nMin);
    const pVfd = (t.pMeasured * Math.pow(N, t.n) / t.etaVfd) * D;
    const pCurrent = t.control === 'continuous' ? t.pMeasured : t.pMeasured * F;
    const h = binHours8760[i] * scale;
    const eCurrent = pCurrent * h, eVfd = pVfd * h;
    return { label: b.label, twb, hours8760: binHours8760[i], hours: h, approach: A, F, N, D,
      pCurrent, pVfd, eCurrent, eVfd, saving: eCurrent - eVfd };
  });
  const eCurrent = sum(rows.map(r => r.eCurrent));
  const eVfd = sum(rows.map(r => r.eVfd));
  const saving = eCurrent - eVfd;
  return { rows, eCurrent, eVfd, saving, savingPct: eCurrent > 0 ? saving / eCurrent : 0 };
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
