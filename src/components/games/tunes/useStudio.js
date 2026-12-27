import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClock } from './clock.js';
import { FIRST, STEP, STEPS, addNotes, beatAt, boxFor, canJoin, isEmpty, pitchOf, recordFrom, songAt } from './studioPlan.js';

const AWAY = Object.freeze({ on: false, step: 0, count: 0, recording: false, armed: false });
// The band that goes round and round. `keep` saves the song each time it changes.
export function useStudio({ first, sound, world, keep, onAdded, onNothing }) {
  const [song, setSong] = useState(first),
    [now, setNow] = useState(AWAY),
    [past, setPast] = useState([]);
  const live = useRef({ song: first, take: null }),
    tell = useRef({}),
    timer = useRef(null);
  useEffect(() => {
    tell.current = { keep, onAdded, onNothing };
  });

  const show = useCallback((next) => {
    live.current.song = next;
    setSong(next);
  }, []);
  // One change he made. It is saved, and Undo can take it back.
  const change = useCallback(
    (next) => {
      const was = live.current.song;
      if (next === was) return;
      setPast((all) => [...all.slice(-19), was]);
      show(next);
      tell.current.keep?.(next);
    },
    [show],
  );
  const finish = useCallback(() => {
    const { take, song: was } = live.current;
    live.current.take = null;
    if (!take) return;
    if (!take.notes.length) {
      tell.current.onNothing?.();
      return;
    }
    const first = !was.parts[take.sound];
    change(addNotes(was, take.sound, take.notes));
    tell.current.onAdded?.(take.sound, first);
  }, [change]);

  useEffect(() => {
    let raf = 0;
    const clock = createClock({
        every: STEP,
        now: () => sound.current?.now() ?? 0,
        sound: ({ step, time }) => {
          const box = sound.current,
            { song: tune, take } = live.current,
            at = step % STEPS;
          const waiting = take && step < take.from;
          if (waiting && step >= take.from - 8 && step % 2 === 0) box?.play('wood', 0, time);
          if (step < STEPS) return;
          for (const { who, note } of beatAt(tune.beat, at)) box?.play(who, note, time);
          // With no beat, a soft tick keeps him in time while he records.
          if (take && !waiting && !tune.beat && step % 2 === 0) box?.play('tick', 0, time);
          for (const { sound: who, key } of songAt(tune, at)) box?.play(who, pitchOf(who, key), time);
          // What he has just played comes round straight away.
          if (take && step >= take.from + STEPS)
            for (const [s, key] of take.notes) if (s === at) box?.play(take.sound, pitchOf(take.sound, key), time);
        },
        look: ({ step }) => {
          const { song: tune, take } = live.current,
            waiting = take && step < take.from;
          if (step >= STEPS) for (const { sound: who } of songAt(tune, step % STEPS)) world.current?.jump(who, 0.62);
          setNow({
            on: true,
            step: step % STEPS,
            count: waiting && step >= take.from - 8 ? Math.ceil((take.from - step) / 2) : 0,
            recording: Boolean(take && !waiting),
            armed: Boolean(take),
          });
          if (take && step >= take.from + STEPS) {
            finish();
            setNow((was) => ({ ...was, recording: false, armed: false }));
          }
        },
      }),
      job = setInterval(clock.tick, 30),
      draw = () => {
        raf = requestAnimationFrame(draw);
        clock.frame();
      };
    timer.current = clock;
    raf = requestAnimationFrame(draw);
    return () => {
      clearInterval(job);
      cancelAnimationFrame(raf);
      clock.stop();
      timer.current = null;
    };
  }, [finish, sound, world]);

  // Whatever he has played so far is his: ending early keeps it.
  const enough = useCallback(() => {
    if (live.current.take?.notes.length) finish();
    live.current.take = null;
    setNow((was) => ({ ...was, count: 0, recording: false, armed: false }));
  }, [finish]);
  const halt = useCallback(() => {
    live.current.take = null;
    timer.current?.stop();
    sound.current?.hush();
    world.current?.dance(null);
    setNow(AWAY);
  }, [sound, world]);
  const stop = useCallback(() => {
    enough();
    halt();
  }, [enough, halt]);
  // An empty song has nothing to play on with.
  const settle = useCallback(() => {
    if (isEmpty(live.current.song)) halt();
  }, [halt]);
  const begin = useCallback(
    (step) => {
      sound.current?.wake();
      timer.current?.start(step, (sound.current?.now() ?? 0) + 0.08);
      world.current?.dance(STEP * 2);
      setNow({ ...AWAY, on: true });
    },
    [sound, world],
  );
  const play = useCallback(() => begin(STEPS), [begin]);
  const record = useCallback(
    (who) => {
      if (live.current.take || !canJoin(live.current.song, who)) return false;
      const at = timer.current?.busy() ? timer.current.at() : null;
      live.current.take = { sound: who, from: recordFrom(at), notes: [] };
      if (at === null) begin(FIRST);
      setNow((was) => ({ ...was, armed: true }));
      return true;
    },
    [begin],
  );
  // A key he pressed. It only counts while the light is red.
  const press = useCallback((key) => {
    const { take } = live.current;
    if (!take || !timer.current?.busy()) return;
    const box = boxFor(timer.current.at(), take.from);
    if (box !== null) take.notes.push([box, key]);
  }, []);
  const open = useCallback(
    (next) => {
      halt();
      setPast([]);
      show(next);
    },
    [halt, show],
  );
  const undo = useCallback(() => {
    const was = past.at(-1);
    if (!was) return;
    setPast(past.slice(0, -1));
    show(was);
    tell.current.keep?.(was);
  }, [past, show]);
  return useMemo(
    () => ({
      song,
      now,
      change,
      open,
      play,
      press,
      record,
      enough,
      settle,
      stop,
      undo,
      canUndo: past.length > 0,
      empty: isEmpty(song),
      take: () => live.current.take,
    }),
    [change, enough, now, open, past.length, play, press, record, settle, song, stop, undo],
  );
}
