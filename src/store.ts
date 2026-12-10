import { DEFAULTS } from './calc';
import { uid, type Project } from './types';

const KEY = 'kule-vfd-projeler';

export function newTower(i = 1) {
  return { id: uid(), name: `Kule ${i}`, pMeasured: 0, pNameplate: undefined, hours: 8760, tSet: 24,
    twbDesign: undefined, control: 'continuous' as const, controlChosen: false, ...DEFAULTS };
}

export function newProject(): Project {
  return {
    id: uid(),
    site: { name: '', place: '', lat: null, lon: null, date: new Date().toISOString().slice(0, 10) },
    climate: null,
    towers: [newTower()],
    econ: {
      price: 0, discountRate: 0.10, lifeYears: 10, priceEscalation: 0.0, emissionFactor: 0.442,
      items: [
        { id: uid(), name: 'VFD (sürücü)', amount: 0 },
        { id: uid(), name: 'Sıcaklık sensörü', amount: 0 },
        { id: uid(), name: 'Pano / montaj', amount: 0 },
      ],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function loadAll(): Project[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function saveProject(p: Project) {
  const all = loadAll().filter(x => x.id !== p.id);
  localStorage.setItem(KEY, JSON.stringify([{ ...p, updatedAt: new Date().toISOString() }, ...all]));
}
export function deleteProject(id: string) {
  localStorage.setItem(KEY, JSON.stringify(loadAll().filter(x => x.id !== id)));
}
export function exportJson(p: Project) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${p.site.name || 'proje'}_kule-vfd.json`;
  a.click();
}
export async function importJson(file: File): Promise<Project> {
  const p = JSON.parse(await file.text()) as Project;
  if (!p.site || !p.towers || !p.econ) throw new Error('Geçersiz proje dosyası');
  return { ...p, id: uid() };
}
