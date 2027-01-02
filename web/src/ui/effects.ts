import { useEffect } from 'react';

/**
 * Luz e inclinação que seguem o rato. Só com rato (nunca em ecrãs táteis)
 * e nunca com "reduzir movimento" ativo.
 */
export function usePointerLight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    let active: HTMLElement | null = null;
    const reset = () => {
      active?.style.removeProperty('--rx');
      active?.style.removeProperty('--ry');
      active = null;
    };
    const move = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>('.lit') : null;
      if (el !== active) reset();
      if (!el) return;
      active = el;
      const box = el.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      el.style.setProperty('--mx', `${Math.round(x * 100)}%`);
      el.style.setProperty('--my', `${Math.round(y * 100)}%`);
      el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => {
      document.removeEventListener('pointermove', move);
      reset();
    };
  }, []);
}
