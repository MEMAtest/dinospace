import { useCallback, useEffect, useRef, useState } from 'react';
import { copyGap, copyPress, copyRound } from './studioPlan.js';
import { midiOf } from './tunesPlan.js';

// Copy the band. It waits for his tap before each tune, and it never plays by itself.
export function useCopy({ big, sound, world, voice, hit, onTurn, onMiss, onDone }) {
  const [state, setState] = useState({ round: null, stage: 'wait' });
  const jobs = useRef([]),
    live = useRef(state),
    tell = useRef({});
  useEffect(() => {
    tell.current = { voice, hit, onTurn, onMiss, onDone };
  });
  const put = useCallback((next) => {
    live.current = { ...live.current, ...next };
    setState(live.current);
  }, []);
  const quiet = useCallback(() => {
    jobs.current.forEach(clearTimeout);
    jobs.current = [];
  }, []);
  useEffect(() => quiet, [quiet]);
  const later = useCallback((ms, run) => jobs.current.push(setTimeout(run, ms)), []);

  const ring = useCallback(
    (key, how) => {
      sound.current?.play(tell.current.voice, midiOf(key));
      world.current?.jump(key, how);
      tell.current.hit(key);
    },
    [sound, world],
  );
  const hear = useCallback(
    (wait = 500) => {
      const { round } = live.current,
        gap = copyGap(big) * 1000;
      if (!round) return;
      quiet();
      sound.current?.wake();
      put({ stage: 'hear', round: { ...round, at: 0 } });
      round.notes.forEach((key, i) => later(wait + i * gap, () => ring(key, 1.1)));
      later(wait + round.notes.length * gap + 150, () => {
        put({ stage: 'turn' });
        if (!round.wrong) tell.current.onTurn();
      });
    },
    [big, later, put, quiet, ring, sound],
  );
  const start = useCallback(
    (level, wait) => {
      const round = copyRound(level, big);
      world.current?.setKeys(round.keys);
      put({ round });
      hear(wait);
    },
    [big, hear, put, world],
  );
  const strike = useCallback(
    (key) => {
      const { round, stage } = live.current;
      if (stage !== 'turn') return;
      ring(key);
      const next = copyPress(round, key);
      put({ round: next.round });
      if (next.done) {
        put({ stage: 'done' });
        world.current?.party();
        tell.current.onDone(next.round.wrong);
      } else if (!next.ok) {
        put({ stage: 'miss' });
        world.current?.no(key);
        tell.current.onMiss();
        later(500, () => hear(2300));
      }
    },
    [hear, later, put, ring, world],
  );
  const reset = useCallback(() => {
    quiet();
    put({ round: null, stage: 'wait' });
  }, [put, quiet]);
  const { round, stage } = state;
  // After one mistake the keys glow, so nobody gets stuck.
  const want = stage === 'turn' && round.wrong ? round.notes[round.at] : undefined;
  return { round, stage, want, start, hear, strike, reset };
}
