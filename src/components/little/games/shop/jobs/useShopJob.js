import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { petFor } from '../shopPlan.js';
import { jobKind, planJob } from './jobPlan.js';
import { JOB_SAY } from './jobWords.js';

const EARLY = 700; // a finger that is still tapping coins does not start the job

// The other jobs of the shop: his fingers on the table, the hand that helps, and the end.
// `world`: the 3D shop. `onDone()`: the job is finished. `onLeft()`: the table is away, the next one may come.
export function useShopJob({ luck = 0, world, on, big, paused, say, sayTime, playSfx, soon, onDone, onLeft, touched }) {
  const [job, setJob] = useState(null),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    mark = useRef(null),
    began = useRef(0),
    finger = useRef(null),
    done = useRef(false);

  const begin = useCallback(
    (save) => {
      const { kind, plan } = planJob(save, big, jobKind(save, luck), luck),
        pets = Array.from({ length: 4 }, (_, i) => petFor(save.served + luck + i));
      done.current = false;
      finger.current = null;
      began.current = performance.now();
      setHint(0);
      const [line] = world.current.job.begin(kind, plan, pets);
      setJob({ kind, line });
      say(line);
    },
    [big, luck, say, world],
  );
  // What the table has to tell.
  const hear = useRef(null);
  useEffect(() => {
    hear.current = (name, what) => {
      if (name === 'sfx') playSfx?.(what);
      if (name === 'say') say(what[0]);
      if (name === 'missed') {
        say(what);
        setHint((n) => Math.max(n, 1));
      }
      if (name === 'finished' && !done.current) {
        done.current = true;
        playSfx?.('levelup-big');
        world.current?.party();
        say(what.line);
        onDone();
        soon(sayTime(what.line) + 500, () => {
          world.current?.job.leave();
          setJob(null);
          onLeft();
        });
      }
    };
  });
  const event = useCallback((name, what) => hear.current?.(name, what), []);

  // First he hears it once more, and then a hand shows him where. It never does the job for him.
  const active = on && job && !paused;
  useEffect(() => {
    if (!active || hint > 1) return undefined;
    const timer = setTimeout(
      () => {
        const table = world.current?.job;
        if (hint === 0 && table && !done.current) say(table.ask()[0]);
        setHint((n) => n + 1);
      },
      hint === 0 ? (big ? 9000 : 6500) : big ? 6000 : 3600,
    );
    return () => clearTimeout(timer);
  }, [active, big, hint, say, touches, world]);
  useEffect(() => {
    if (!active) return undefined;
    const put = () => {
      const [one] = world.current?.job.targets() ?? [];
      if (!mark.current) return;
      mark.current.hidden = !one;
      if (one) Object.assign(mark.current.style, { left: `${one.x}px`, top: `${one.y}px` });
    };
    put();
    const timer = setInterval(put, 100);
    return () => clearInterval(timer);
  }, [active, world]);

  const table = useMemo(() => {
    const at = (event) => {
      const r = event.currentTarget.getBoundingClientRect();
      return [event.clientX - r.left, event.clientY - r.top];
    };
    const used = () => {
      touched();
      setHint(0);
      setTouches((n) => n + 1);
    };
    const ok = () => performance.now() - began.current > EARLY && !done.current;
    const lift = (event) => {
      if (finger.current !== event.pointerId) return;
      finger.current = null;
      world.current?.job.up();
    };
    return {
      onPointerDown(event) {
        if (event.button || finger.current !== null || !ok()) return;
        finger.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* the finger already left */
        }
        used();
        world.current?.job.down(...at(event));
      },
      onPointerMove(event) {
        if (finger.current === event.pointerId) world.current?.job.move(...at(event));
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      onLostPointerCapture: lift,
      onKeyDown(event) {
        if (!['Enter', ' '].includes(event.key) || !ok()) return;
        event.preventDefault();
        used();
        world.current?.job.step();
      },
    };
  }, [touched, world]);

  const again = useCallback(() => {
    touched();
    setHint(1);
    say(world.current?.job.ask()[0] ?? JOB_SAY.scales);
  }, [say, touched, world]);
  return { begin, event, job, table, mark, again, pointing: Boolean(active && hint > 1) };
}
