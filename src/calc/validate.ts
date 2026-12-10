import type { TowerInput } from './tower';

export interface Warning { level: 'error' | 'warn'; msg: string }

export function validateTower(t: TowerInput, savingPct?: number): Warning[] {
  const w: Warning[] = [];
  if (!(t.pMeasured > 0)) w.push({ level: 'error', msg: 'Ölçülen fan gücü 0’dan büyük olmalı.' });
  if (t.pNameplate && t.pMeasured > t.pNameplate)
    w.push({ level: 'warn', msg: 'Ölçülen güç motor etiket gücünden büyük — ölçümü kontrol edin.' });
  if (t.hours > 8760) w.push({ level: 'error', msg: 'Yıllık çalışma saati 8760’ı aşamaz.' });
  if (t.twbDesign !== undefined && t.tSet < t.twbDesign)
    w.push({ level: 'warn', msg: 'Soğuk su set değeri tasarım yaş termometreden düşük — fiziksel olarak ulaşılamaz.' });
  if (savingPct !== undefined && savingPct > 0.75)
    w.push({ level: 'warn', msg: 'Tasarruf oranı %75’in üzerinde — varsayımları kontrol edin.' });
  return w;
}
