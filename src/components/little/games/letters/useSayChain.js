// Says several things one after another: letter sounds (their own files) and
// lines through the app's narrator. A new chain, or leaving, stops the old one.
import { useCallback, useEffect, useRef } from 'react';

export default function useSayChain({ speak, cancelNarration, soundOn }) {
  const job = useRef({ turn: 0, timer: null, audio: null });
  const props = useRef({ speak, cancelNarration, soundOn });
  useEffect(() => { props.current = { speak, cancelNarration, soundOn }; });

  const stop = useCallback(() => {
    const now = job.current;
    now.turn += 1;
    clearTimeout(now.timer);
    now.audio?.pause();
    now.audio = null;
    props.current.cancelNarration?.();
  }, []);

  // items: { sound } | { line } | { run } — `run` happens when its turn comes.
  const say = useCallback((items) => {
    stop();
    const mine = job.current.turn;
    const list = items.filter(Boolean);
    const step = (index) => {
      if (mine !== job.current.turn || index >= list.length) return;
      const { sound, line, run, wait = 160 } = list[index];
      run?.();
      let done = false;
      const next = () => {
        if (done || mine !== job.current.turn) return;
        done = true;
        clearTimeout(job.current.timer);
        job.current.timer = setTimeout(() => step(index + 1), wait);
      };
      const loud = props.current.soundOn;
      if (loud && sound && typeof Audio !== 'undefined') {
        const audio = new Audio(sound);
        job.current.audio = audio;
        audio.onended = next;
        audio.onerror = next;
        job.current.timer = setTimeout(next, 1800);
        audio.play()?.catch(next);
      } else if (loud && line) {
        job.current.timer = setTimeout(next, 500 + line.length * 90);
        props.current.speak?.(line, { onPlaybackEnd: next });
      } else {
        job.current.timer = setTimeout(next, sound || line ? 500 : 0);
      }
    };
    step(0);
  }, [stop]);

  useEffect(() => { if (!soundOn) stop(); }, [soundOn, stop]);
  useEffect(() => stop, [stop]);
  return { say, stop };
}
