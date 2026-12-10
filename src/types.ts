import type { TowerInput } from './calc';

export interface InvestmentItem { id: string; name: string; amount: number }

export interface ClimateData {
  source: string;          // ör. "ERA5 reanaliz, Open-Meteo, 2025, 41.26N 27.92E"
  binHours: number[];      // 8760 bazlı (veya 5 yıl ortalaması)
}

export interface Project {
  id: string;
  site: { name: string; place: string; lat: number | null; lon: number | null; date: string };
  climate: ClimateData | null;
  towers: (TowerInput & { id: string; controlChosen: boolean })[];
  econ: {
    price: number; items: InvestmentItem[]; discountRate: number; lifeYears: number;
    priceEscalation: number; emissionFactor: number;
  };
  updatedAt: string;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
