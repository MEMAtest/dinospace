import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speakGuide, stopGuide } from '../../../data/guideVoice.js';
import { getGermanAudioPath } from '../../../data/germanAudio.js';
import { sayTime } from './garageWords.js';

const GERMAN_TIME = 1150;
const timeOf = (part) => (part.de ? GERMAN_TIME : sayTime(part));

// One voice at a time. A list can mix English lines (text) and German words ({ de: 'Rot' }).
// German always comes from the recordings, never from the device's own voice.
export function useGarageVoice(soundOn, onGerman) {
  const [shown, setShown] = useState([]),
    sound = useRef(soundOn),
    german = useRef(onGerman),
    player = useRef(null),
    pump = useRef(null),
    ends = useRef(0),
    jobs = useRef(new Set());
  const hush = useCallback(() => {
    clearTimeout(pump.current);
    player.current?.pause();
    player.current = null;
    stopGuide();
  }, []);
  useEffect(() => {
    german.current = onGerman;
  });
  useEffect(() => {
    sound.current = soundOn;
    if (!soundOn) {
      player.current?.pause();
      stopGuide();
    }
  }, [soundOn]);
  // Says every part in turn. Whatever was being said stops.
  const tell = useCallback(
    (parts) => {
      hush();
      const list = [...parts];
      setShown(list);
      ends.current = performance.now() + list.reduce((n, part) => n + timeOf(part), 0);
      const next = () => {
        const part = list.shift();
        if (!part) return;
        if (part.de) {
          stopGuide();
          german.current?.(part.de);
          if (sound.current) {
            player.current = new Audio(getGermanAudioPath(part.de));
            player.current.play().catch(() => {});
          }
        } else speakGuide(part, { soundOn: sound.current });
        if (list.length) pump.current = setTimeout(next, timeOf(part));
      };
      next();
    },
    [hush],
  );
  const left = useCallback(() => Math.max(0, ends.current - performance.now()), []);
  const soon = useCallback((ms, run) => {
    const job = setTimeout(() => {
      jobs.current.delete(job);
      run();
    }, ms);
    jobs.current.add(job);
  }, []);
  const stop = useCallback(() => {
    jobs.current.forEach(clearTimeout);
    jobs.current.clear();
    ends.current = 0;
    hush();
  }, [hush]);
  useEffect(() => stop, [stop]);
  return useMemo(() => ({ tell, left, soon, stop, shown }), [left, shown, soon, stop, tell]);
}
