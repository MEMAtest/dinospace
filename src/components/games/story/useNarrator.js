import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getOfflineVoiceClip } from '../../../data/offlineVoice.js';
import { speakGuide, stopGuide } from '../../../data/guideVoice.js';
import { piecesOf, wordsIn } from './storyWords.js';

const guess = (text) => 0.5 + wordsIn(text).length * 0.34;
// How long a recording lasts. It is asked once, and never waited for long.
const known = new Map();
function lengthOf(url) {
  if (known.has(url)) return Promise.resolve(known.get(url));
  return new Promise((done) => {
    const audio = new Audio();
    const end = (value) => {
      if (value) known.set(url, value);
      done(value);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => end(Number.isFinite(audio.duration) ? audio.duration : 0);
    audio.onerror = () => end(0);
    setTimeout(() => done(known.get(url) ?? 0), 1200);
    audio.src = url;
  });
}
// Reads a page aloud, and says which word it has got to, so that word can light up.
export function useNarrator(soundOn) {
  const [at, setAt] = useState(-1);
  const turn = useRef(0),
    jobs = useRef([]),
    player = useRef(null),
    loud = useRef(soundOn);
  const hush = useCallback(() => {
    turn.current += 1;
    jobs.current.forEach(clearTimeout);
    jobs.current = [];
    player.current?.pause();
    player.current = null;
    stopGuide();
    setAt(-1);
  }, []);
  useEffect(() => {
    loud.current = soundOn;
    if (!soundOn) {
      player.current?.pause();
      stopGuide();
    }
  }, [soundOn]);
  useEffect(() => hush, [hush]);

  // Calls `onWord` as each word begins, and `onEnd` when it is over.
  const read = useCallback(
    async (pageId, story, { onWord, onEnd } = {}) => {
      hush();
      const mine = turn.current,
        later = (seconds, run) =>
          jobs.current.push(
            setTimeout(() => {
              if (mine === turn.current) run();
            }, seconds * 1000),
          );
      const pieces = piecesOf(pageId, story),
        clips = pieces.map((text) => getOfflineVoiceClip(text, 'en-US')),
        whole = clips.every(Boolean),
        long = whole ? await Promise.all(clips.map(lengthOf)) : [];
      if (mine !== turn.current) return;
      let time = 0,
        count = 0;
      pieces.forEach((text, i) => {
        const takes = long[i] ? Math.max(0.35, long[i] - 0.12) : guess(text),
          list = wordsIn(text),
          size = list.reduce((n, word) => n + word.length + 2, 0);
        let gone = 0;
        later(time, () => {
          if (!loud.current) return;
          if (whole) {
            const audio = new Audio(clips[i]);
            player.current = audio;
            audio.play().catch(() => {});
          } else speakGuide(text, { soundOn: true });
        });
        for (const word of list) {
          const here = count;
          later(time + takes * 0.94 * (gone / size), () => {
            setAt(here);
            onWord?.(here);
          });
          gone += word.length + 2;
          count += 1;
        }
        time += takes;
      });
      later(time + 0.25, () => {
        setAt(-1);
        onEnd?.();
      });
    },
    [hush],
  );
  return useMemo(() => ({ at, read, hush }), [at, hush, read]);
}
