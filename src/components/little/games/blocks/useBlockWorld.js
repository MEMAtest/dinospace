import { useEffect, useRef, useState } from 'react';
import { stopGuide } from '../../../../data/guideVoice.js';
import { PIECE, SHELVES } from './blockCatalog.js';
import { bundle } from './blockBundles.js';
import { createHand } from './blockHand.js';
import { createBlockWorld } from './blockWorld.js';

// Puts the 3D board on the screen. `act` always holds the newest version of what each event should do.
export function useBlockWorld(host, act, size, { turntable = false, open = false } = {}) {
  const world = useRef(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'bk-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Your blocks. Tap to add one.');
    host.current.prepend(canvas);
    const call =
      (name) =>
      (...args) =>
        act.current[name]?.(...args);
    const hand = createHand({
      now: call('now'),
      change: call('change'),
      setPicks: call('picks'),
      sound: call('sound'),
      touched: call('touched'),
    });
    let made = null;
    try {
      made = createBlockWorld(canvas, {
        size,
        turntable,
        open,
        onGrab: call('grab'),
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        onFinger: open ? call('finger') : hand,
        onDrop: call('drop'),
        onPress: call('press'),
        onRide: call('ride'),
        onHorn: call('horn'),
        onStation: call('station'),
        onCouple: call('couple'),
        onFolk: call('folk'),
        onRing: call('ring'),
        onClose: call('close'),
        onBeat: call('beat'),
        onLost: () => setBroken(true),
      });
      world.current = made;
    } catch (error) {
      console.warn('Block Builder needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => {
      world.current = null;
      made?.dispose();
      canvas.remove();
      stopGuide();
    };
  }, [host, act, size, turntable, open]);
  return { world, broken };
}

// Little pictures of the pieces on show, each drawn once in each colour.
export const iconOf = (colour, hand) => (p) => `${p.id}.${p.fixed ?? colour}.${hand?.k === p.id ? hand.r : 0}`;
export function useIcons(world, pieces, colour, hand) {
  const [icons, setIcons] = useState({});
  const drawn = useRef({});
  useEffect(() => {
    if (!world.current) return;
    const name = iconOf(colour, hand);
    const want = pieces.map((p) => [
      name(p),
      p.cells
        ? bundle([], p.id, [4, 0, 4], colour, 12, hand?.k === p.id ? hand.r : 0)
        : [{ k: p.id, x: 0, y: 0, z: 0, c: p.fixed ?? colour, r: hand?.k === p.id ? hand.r : 0 }],
    ]);
    for (const { id, show } of SHELVES) want.push([id, [{ k: show, x: 0, y: 0, z: 0, c: PIECE[show].fixed ?? 'purple', r: 0 }]]);
    const missing = want.filter(([key]) => !drawn.current[key]);
    if (missing.length) {
      const urls = world.current.pictures(
        missing.map(([, list]) => list),
        96,
      );
      drawn.current = { ...drawn.current, ...Object.fromEntries(missing.map(([key], i) => [key, urls[i]])) };
    }
    setIcons(drawn.current);
  }, [world, pieces, colour, hand]);
  return icons;
}
