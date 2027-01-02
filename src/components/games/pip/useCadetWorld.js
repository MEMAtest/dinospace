// Puts the 3D world on the screen inside `hostRef`, and takes it away again.
import { useEffect, useMemo, useState } from 'react';
import { createCadetWorld } from './cadetWorld.js';

export function useCadetWorld(hostRef) {
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [world, setWorld] = useState(null),
    [broken, setBroken] = useState(false);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'cc-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hostRef.current.prepend(canvas);
    let made = null;
    try {
      made = createCadetWorld(canvas, { reduced, onLost: () => setBroken(true) });
      canvas.cadets = made;
      queueMicrotask(() => setWorld(() => made));
    } catch (error) {
      console.warn('Code Cadets needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      setWorld(null);
      made.dispose();
      delete canvas.cadets;
      canvas.remove();
    };
  }, [hostRef, reduced]);
  return { world, broken };
}
