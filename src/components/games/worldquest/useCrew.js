import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speakGuide, stopGuide } from '../../../data/guideVoice.js';
import { sayTime } from './questWords.js';

// One voice at a time, and small jobs that stop when the scene changes.
export function useCrew(soundOn) {
  const [line, setLine] = useState(''), sound = useRef(soundOn), until = useRef(0), queue = useRef([]), jobs = useRef(new Set()), pump = useRef(null);
  useEffect(() => { sound.current = soundOn; if (!soundOn) stopGuide(); }, [soundOn]);
  const stop = useCallback(() => { jobs.current.forEach(clearTimeout); jobs.current.clear(); clearTimeout(pump.current); queue.current = []; until.current = 0; }, []);
  const soon = useCallback((ms, run) => { const job = setTimeout(() => { jobs.current.delete(job); run(); }, ms); jobs.current.add(job); return job; }, []);
  const say = useCallback((text, { keep = true } = {}) => { queue.current = []; clearTimeout(pump.current); if (keep) setLine(text); until.current = performance.now() + sayTime(text); speakGuide(text, { soundOn: sound.current }); }, []);
  const next = useRef(null);
  useEffect(() => { next.current = () => { const one = queue.current.shift(); if (!one) return; setLine(one.text); until.current = performance.now() + sayTime(one.text); speakGuide(one.text, { soundOn: sound.current }); one.run?.(); if (queue.current.length) pump.current = setTimeout(() => next.current(), sayTime(one.text)); }; });
  // Waits for whatever is being said, then says this.
  const then = useCallback((text, run) => { queue.current.push({ text, run }); if (queue.current.length === 1) { clearTimeout(pump.current); pump.current = setTimeout(() => next.current(), Math.max(0, until.current - performance.now())); } }, []);
  // How long until the talking stops.
  const left = useCallback(() => Math.max(0, until.current - performance.now()) + queue.current.reduce((n, { text }) => n + sayTime(text), 0), []);
  useEffect(() => () => { stop(); stopGuide(); }, [stop]);
  return useMemo(() => ({ line, say, then, left, soon, stop }), [left, line, say, soon, stop, then]);
}
