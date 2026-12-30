import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speakGuide, stopGuide } from '../../../data/guideVoice.js';

// Says things one after another. Each one waits until the one before it has really ended.
// An item is a line, or { sound: a clip, words: what to show with the sound off }, or { run: something to do }, or { wait: seconds }.
// With the sound off, `words` is the line he would have heard, to be shown instead.
export function useTalk(soundOn) {
  const [words, setWords] = useState('');
  const loud = useRef(soundOn),
    queue = useRef([]),
    now = useRef(null),
    player = useRef(null),
    jobs = useRef(new Set());
  const go = useRef(() => {});
  // Lets go of whatever is being said, without going on to the next.
  const drop = useCallback(() => {
    if (now.current) {
      now.current.over = true;
      clearTimeout(now.current.limit);
      now.current = null;
    }
    player.current?.pause();
    player.current = null;
    stopGuide();
  }, []);
  useEffect(() => {
    go.current = () => {
      const item = queue.current.shift();
      if (!item) {
        now.current = null;
        return;
      }
      const mine = { over: false, limit: null };
      now.current = mine;
      const next = () => {
        if (mine.over) return;
        mine.over = true;
        clearTimeout(mine.limit);
        go.current();
      };
      const within = (seconds) => {
        clearTimeout(mine.limit);
        mine.limit = setTimeout(next, seconds * 1000);
      };
      if (item.run) {
        item.run();
        // It may have stopped everything, or started something new.
        next();
        return;
      }
      if (item.wait) {
        within(item.wait);
        return;
      }
      const long = item.sound ? 1 : item.split(/\s+/).length;
      if (!loud.current) {
        const text = item.words ?? (item.sound ? '' : item);
        if (text) setWords(text);
        within(item.words ? 1.6 : item.sound ? 0.5 : 0.5 + long * 0.26);
        return;
      }
      // A recording that never says it has ended must not hold up the game.
      within(item.sound ? 2.5 : 3 + long * 0.75);
      if (item.sound) {
        const audio = new Audio(item.sound);
        player.current = audio;
        audio.onended = next;
        audio.onerror = next;
        audio.play().catch(next);
      } else if (speakGuide(item, { onEnd: next }) === 'silent') within(0.5 + long * 0.26);
    };
  }, []);
  const then = useCallback((...items) => {
    queue.current.push(...items.filter(Boolean));
    if (!now.current) go.current();
  }, []);
  const say = useCallback(
    (...items) => {
      // Something new is said at once. What was waiting to happen still happens, after it.
      const jobsLeft = queue.current.filter((item) => item.run);
      queue.current = [];
      drop();
      // Nothing to say: the old words go away too.
      if (!items.length) setWords('');
      then(...items, ...jobsLeft);
    },
    [drop, then],
  );
  // Small jobs that stop when the scene changes.
  const soon = useCallback((ms, run) => {
    const job = setTimeout(() => {
      jobs.current.delete(job);
      run();
    }, ms);
    jobs.current.add(job);
  }, []);
  const stop = useCallback(() => {
    queue.current = [];
    drop();
    setWords('');
    jobs.current.forEach(clearTimeout);
    jobs.current.clear();
  }, [drop]);
  useEffect(() => {
    loud.current = soundOn;
    // Turned off in the middle of a line: go on to the next thing at once.
    if (!soundOn && now.current) {
      drop();
      go.current();
    }
  }, [drop, soundOn]);
  useEffect(() => stop, [stop]);
  return useMemo(() => ({ say, then, soon, stop, words }), [say, soon, stop, then, words]);
}
