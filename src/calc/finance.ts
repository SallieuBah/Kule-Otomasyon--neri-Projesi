export interface FinanceInput {
  savingKwh: number; price: number; investment: number;
  discountRate: number; lifeYears: number; priceEscalation: number; emissionFactor: number; // tCO2/MWh
}

export function calcFinance(f: FinanceInput) {
  const savingTl = f.savingKwh * f.price;
  const payback = savingTl > 0 ? f.investment / savingTl : Infinity;
  let npv = -f.investment;
  const cashflows: number[] = [];
  for (let y = 1; y <= f.lifeYears; y++) {
    const cf = savingTl * Math.pow(1 + f.priceEscalation, y - 1);
    cashflows.push(cf);
    npv += cf / Math.pow(1 + f.discountRate, y);
  }
  const co2 = f.savingKwh / 1000 * f.emissionFactor;
  return { savingTl, payback, npv, co2, cashflows };
}

/** ±%20 duyarlılık: tasarruf kWh, fiyat, yatırım */
export function sensitivity(f: FinanceInput, delta = 0.2) {
  const run = (o: Partial<FinanceInput>) => calcFinance({ ...f, ...o });
  return (['savingKwh', 'price', 'investment'] as const).map(k => ({
    param: k,
    low: run({ [k]: f[k] * (1 - delta) }),
    high: run({ [k]: f[k] * (1 + delta) }),
  }));
}
