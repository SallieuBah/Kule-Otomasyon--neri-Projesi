export interface FinanceInput {
  savingKwh: number; price: number; investment: number; emissionFactor: number; // tCO2/MWh
}

export function calcFinance(f: FinanceInput) {
  const savingTl = f.savingKwh * f.price;
  const payback = savingTl > 0 ? f.investment / savingTl : Infinity;
  const co2 = f.savingKwh / 1000 * f.emissionFactor;
  return { savingTl, payback, co2 };
}

/** ±%20 duyarlılık (basit geri ödeme): tasarruf kWh, fiyat, yatırım */
export function sensitivity(f: FinanceInput, delta = 0.2) {
  const run = (o: Partial<FinanceInput>) => calcFinance({ ...f, ...o });
  return (['savingKwh', 'price', 'investment'] as const).map(k => ({
    param: k,
    low: run({ [k]: f[k] * (1 - delta) }),
    high: run({ [k]: f[k] * (1 + delta) }),
  }));
}
