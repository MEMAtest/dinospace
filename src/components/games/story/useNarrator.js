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
    moveOn = useRef(null),
    loud = useRef(soundOn);
  const hush = useCallback(() => {
    turn.current += 1;
    jobs.current.forEach(clearTimeout);
    jobs.current = [];
    player.current?.pause();
    player.current = null;
    moveOn.current = null;
    stopGuide();
    setAt(-1);
  }, []);
  useEffect(() => {
    loud.current = soundOn;
    if (!soundOn) {
      player.current?.pause();
      stopGuide();
      moveOn.current?.();
    }
  }, [soundOn]);
  useEffect(() => hush, [hush]);

  // Calls `onWord` as each word begins, and `onEnd` when it is over. Every piece waits until
  // the one before it has really ended, so the storyteller never talks over themselves.
  const read = useCallback(
    async (pageId, story, { onWord, onEnd } = {}) => {
      hush();
      const mine = turn.current,
        live = () => mine === turn.current,
        later = (seconds, run) => jobs.current.push(setTimeout(() => live() && run(), seconds * 1000));
      // A page of a film, or any list of sentences.
      const pieces = Array.isArray(pageId) ? pageId : piecesOf(pageId, story),
        clips = pieces.map((text) => getOfflineVoiceClip(text, 'en-US')),
        whole = clips.every(Boolean),
        long = whole ? await Promise.all(clips.map(lengthOf)) : [];
      if (!live()) return;
      const tell = (i, first) => {
        if (i === pieces.length) {
          later(0.25, () => {
            setAt(-1);
            onEnd?.();
          });
          return;
        }
        const text = pieces[i],
          list = wordsIn(text),
          takes = long[i] || guess(text);
        let reached = -1,
          started = false,
          over = false;
        // Lights a word, and any the voice skipped on the way to it.
        const reach = (n) => {
          while (reached < n) {
            reached += 1;
            setAt(first + reached);
            onWord?.(first + reached);
          }
        };
        const begin = () => {
          if (started || !live()) return;
          started = true;
          const size = list.reduce((n, word) => n + word.length + 2, 0);
          let gone = 0;
          list.forEach((word, n) => {
            later(takes * 0.94 * (gone / size), () => !over && reach(n));
            gone += word.length + 2;
          });
        };
        const next = () => {
          if (over || !live()) return;
          reach(list.length - 1);
          over = true;
          player.current?.pause();
          tell(i + 1, first + list.length);
        };
        moveOn.current = next;
        const inSilence = () => {
          begin();
          later(takes, next);
        };
        if (!loud.current) inSilence();
        else if (whole) {
          const audio = new Audio(clips[i]);
          player.current = audio;
          audio.onplaying = begin;
          audio.onended = next;
          audio.play().catch(() => live() && inSilence());
          // Should a recording never start, or never say that it ended, the film goes on.
          later(1.2, begin);
          later(takes + 2.5, next);
        } else {
          const how = speakGuide(text, { onStart: begin, onAt: (at) => reach(wordsIn(text.slice(0, at)).length), onEnd: next });
          if (how !== 'device') inSilence();
          else {
            later(1.5, begin);
            later(takes * 2.5 + 4, next);
          }
        }
      };
      tell(0, 0);
    },
    [hush],
  );
  return useMemo(() => ({ at, read, hush }), [at, hush, read]);
}
