import { useCallback, useEffect, useRef, useState } from 'react';
import { getGermanAudioPath } from '../../../data/germanAudio.js';

// German words come one after another from their own clips. An English
// instruction can go first, in the app's voice.
export default function useGermanAudio({ soundOn, speak, cancelNarration }) {
  const [failed, setFailed] = useState(false);
  const audioRef = useRef(null);
  const generation = useRef(0);
  const waiting = useRef(null);

  const stop = useCallback(() => {
    generation.current += 1;
    clearTimeout(waiting.current);
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try { audio.pause(); audio.currentTime = 0; } catch { /* detached media */ }
    }
    cancelNarration?.();
  }, [cancelNarration]);

  const play = useCallback((terms) => {
    stop();
    setFailed(false);
    if (!soundOn || !Array.isArray(terms) || !terms.length) return;
    const turn = generation.current;
    let index = 0;
    const next = () => {
      if (generation.current !== turn || index >= terms.length) return;
      const path = getGermanAudioPath(terms[index]);
      index += 1;
      if (!path) { setFailed(true); return; }
      const audio = new Audio(path);
      audioRef.current = audio;
      const current = () => generation.current === turn && audioRef.current === audio;
      audio.onended = () => { if (current()) { audioRef.current = null; next(); } };
      const broke = () => { if (current()) { audioRef.current = null; setFailed(true); } };
      audio.onerror = broke;
      audio.play().catch(broke);
    };
    next();
  }, [soundOn, stop]);

  const instruct = useCallback((line, terms) => {
    stop();
    if (!soundOn) return;
    speak?.(line);
    waiting.current = setTimeout(() => play(terms), 1700);
  }, [play, soundOn, speak, stop]);

  useEffect(() => { if (!soundOn) stop(); }, [soundOn, stop]);
  useEffect(() => () => stop(), [stop]);
  return { play, instruct, stop, failed };
}
