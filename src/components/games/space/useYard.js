import { useCallback, useRef, useState } from 'react';
import { GIFTS, canFly, nextKind, openGift, partOf, putOn, readYard, waiting, writeYard } from './rocketParts.js';
import { PICK, YARD } from './spaceWords.js';

const askFor = (design) => {
  const next = nextKind(design);
  return next ? PICK[next] : YARD.ready;
};

// What happens in the rocket yard: he puts a part on, changes one, or opens a present.
export function useYard({ playerId, firstLog, world, open, tell, soon, playSfx }) {
  const [yard, setYard] = useState(() => readYard(playerId, firstLog)),
    now = useRef(yard),
    [kind, setKind] = useState(() => nextKind(yard.design) ?? 'body'),
    [gift, setGift] = useState(null),
    been = useRef(firstLog),
    tray = useRef(null);
  const keep = (next) => {
    now.current = next;
    setYard(next);
    writeYard(playerId, next);
  };
  // The picture leaves room for the tray, wherever the tray stands.
  const measure = useCallback(() => {
    const box = tray.current?.getBoundingClientRect(),
      all = tray.current?.closest('.wp-stage')?.getBoundingClientRect();
    if (!world.current) return;
    if (!box || !all) world.current.room({ bottom: 0, right: 0 });
    else if (box.width > all.width * 0.7) world.current.room({ bottom: all.bottom - box.top, right: 0 });
    else world.current.room({ bottom: 0, right: all.right - box.left });
  }, [world]);
  const trayRef = useCallback(
    (el) => {
      tray.current = el;
      if (!el) return undefined;
      const watcher = new ResizeObserver(measure);
      watcher.observe(el);
      watcher.observe(el.closest('.wp-stage'));
      measure();
      return () => watcher.disconnect();
    },
    [measure],
  );

  const enter = useCallback(
    (log, lines = []) => {
      been.current = log;
      const { design } = now.current,
        present = canFly(design) ? (waiting(now.current, log)[0] ?? null) : null;
      setGift(present);
      setKind(nextKind(design) ?? 'body');
      world.current.yard(design, Boolean(present));
      if (present) world.current.room({ bottom: 0, right: 0 });
      else measure();
      const ask = [present ? YARD.gift : askFor(design)];
      open('build', ask, true);
      tell([...lines, ...ask]);
    },
    [measure, open, tell, world],
  );
  const put = (which, id) => {
    const was = now.current.design,
      first = !was[which],
      next = putOn(now.current, which, id);
    keep(next);
    world.current.fitPart(next.design, which);
    playSfx?.(which === 'paint' || which === 'badge' ? 'pop' : 'clack');
    const after = nextKind(next.design),
      line = partOf(which, id).say;
    // The next empty kind opens by itself only while he is building for the first time.
    if (first) setKind(after ?? which);
    const ask = askFor(next.design);
    open('build', [ask], true);
    tell(first ? [line, ask] : [line]);
  };
  const look = (which) => {
    playSfx?.('tap');
    setKind(which);
    const ask = now.current.design[which] ? askFor(now.current.design) : PICK[which];
    open('build', [ask], true);
    if (!now.current.design[which]) tell([ask]);
  };
  const unwrap = () => {
    if (!gift || !world.current.openGift()) return;
    const next = openGift(now.current, gift),
      { kind: which, id } = GIFTS[gift];
    playSfx?.('levelup-big');
    keep(next);
    open('build', [YARD.ready], true);
    const more = waiting(next, been.current)[0];
    tell([YARD.open, partOf(which, id).say, more ? null : YARD.ready].filter(Boolean));
    soon(700, () => {
      world.current?.fitPart(next.design, which);
      setKind(which);
      if (!more) {
        world.current?.unpacked();
        setGift(null);
        return;
      }
      // Another planet has a present for him too.
      soon(2600, () => {
        world.current?.yard(next.design, true);
        setGift(more);
        open('build', [YARD.gift], true);
        tell([YARD.gift]);
      });
    });
  };
  const ready = canFly(yard.design);
  return {
    yard,
    kind,
    gift,
    ready,
    trayRef,
    enter,
    put,
    look,
    unwrap,
    // He has never seen the yard, or his rocket is not finished, or a present is waiting.
    startsHere: (log) => Boolean(yard.fresh) || !ready || waiting(yard, log).length > 0,
    waits: (log) => waiting(now.current, log).length > 0,
    design: () => now.current.design,
  };
}
