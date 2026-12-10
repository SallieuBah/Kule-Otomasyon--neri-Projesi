import { useEffect, useState } from 'react';

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BIPEvent | null = null;
const subs = new Set<() => void>();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as BIPEvent; subs.forEach(f => f()); });
window.addEventListener('appinstalled', () => { deferred = null; subs.forEach(f => f()); });

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

/** Kurulum durumu: 'ready' = tek tıkla kurulabilir, 'manual' = tarayıcı menüsünden, 'installed' */
export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force(x => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const state: 'ready' | 'manual' | 'installed' = isStandalone() ? 'installed' : deferred ? 'ready' : 'manual';
  const install = async () => { if (!deferred) return false; await deferred.prompt(); const r = await deferred.userChoice; deferred = null; force(x => x + 1); return r.outcome === 'accepted'; };
  return { state, install };
}
