import { calcTower, calcFinance, sensitivity, validateTower } from './calc';
import type { Project } from './types';

export function computeProject(p: Project) {
  if (!p.climate) return null;
  const towers = p.towers.map(t => {
    const r = calcTower(t, p.climate!.binHours);
    return { t, r, warns: validateTower(t, r.savingPct) };
  });
  const eCurrent = towers.reduce((a, x) => a + x.r.eCurrent, 0);
  const eVfd = towers.reduce((a, x) => a + x.r.eVfd, 0);
  const saving = eCurrent - eVfd;
  const investment = p.econ.items.reduce((a, b) => a + (b.amount || 0), 0);
  const fin = { savingKwh: saving, price: p.econ.price, investment, discountRate: p.econ.discountRate,
    lifeYears: p.econ.lifeYears, priceEscalation: p.econ.priceEscalation, emissionFactor: p.econ.emissionFactor };
  return { towers, eCurrent, eVfd, saving, savingPct: eCurrent ? saving / eCurrent : 0, investment,
    finance: calcFinance(fin), sens: sensitivity(fin) };
}
