import { describe, it, expect } from 'vitest';
import { calcTower, calcFinance, DEFAULTS, binHours, stullWetBulb, validateTower } from './index';

const H = [400, 600, 800, 850, 800, 750, 750, 750, 800, 850, 800, 450, 130, 30];
const tristone = { name: 'Tristone', pMeasured: 4.21, hours: 7200, tSet: 24, control: 'continuous' as const, ...DEFAULTS };

describe('Tristone referans vakası', () => {
  const r = calcTower(tristone, H);
  it('mevcut ≈ 30.312 kWh', () => expect(r.eCurrent).toBeCloseTo(30312, 0));
  it('VFD’li ≈ 9.578 kWh', () => expect(Math.round(r.eVfd)).toBe(9578));
  it('tasarruf ≈ 20.734 kWh (%68)', () => {
    expect(Math.round(r.saving)).toBe(20734);
    expect(Math.round(r.savingPct * 100)).toBe(68);
  });
  it('≈ 85.631 TL/yıl, geri ödeme ≈ 0,7 yıl', () => {
    const f = calcFinance({ savingKwh: r.saving, price: 4.13, investment: 60000, discountRate: 0.1,
      lifeYears: 10, priceEscalation: 0, emissionFactor: 0.442 });
    expect(Math.abs(f.savingTl - 85631)).toBeLessThan(5);
    expect(f.payback).toBeCloseTo(0.7, 1);
  });
  it('termostatlı kontrolde tasarruf daha düşük', () => {
    expect(calcTower({ ...tristone, control: 'thermostat' }, H).saving).toBeLessThan(r.saving);
  });
});

describe('yardımcılar', () => {
  it('bin ayırma', () => {
    const b = binHours([-5, 0, 1.99, 2, 23.9, 24, 30]);
    expect(b[0]).toBe(1); expect(b[1]).toBe(2); expect(b[2]).toBe(1); expect(b[12]).toBe(1); expect(b[13]).toBe(2);
  });
  it('Stull: 20 °C, %50 → ≈13.7 °C', () => expect(stullWetBulb(20, 50)).toBeCloseTo(13.7, 0));
  it('uyarılar', () => {
    const w = validateTower({ ...tristone, pNameplate: 4, hours: 9000 }, 0.8);
    expect(w.length).toBe(3);
  });
});
