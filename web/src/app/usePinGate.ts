import { useEffect, useState } from 'react';
import { applyPinReset, BACKGROUND_LOCK_MS, loadPin } from '../lib/pin';

/** Bloqueia ao abrir a app e após 5 minutos em segundo plano. */
export function usePinGate(uid: string | undefined) {
  const [unlocked, setUnlocked] = useState<string | null>(null);
  const [checked, setChecked] = useState<string | null>(null);

  if (uid && checked !== uid) {
    applyPinReset(uid);
    setChecked(uid);
    setUnlocked(loadPin(uid).enabled ? null : uid);
  }

  useEffect(() => {
    if (!uid) {
      setChecked(null);
      return;
    }
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= BACKGROUND_LOCK_MS && loadPin(uid).enabled) setUnlocked(null);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [uid]);

  return { locked: Boolean(uid) && unlocked !== uid, unlock: () => setUnlocked(uid ?? null) };
}
