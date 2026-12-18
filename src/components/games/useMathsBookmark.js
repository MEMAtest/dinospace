import { useEffect, useRef, useState } from 'react';
import { readBookmark, storeBookmark } from '../../data/mathsBookmark.js';

export default function useMathsBookmark({ playerId, game, phase, ready, unlocked, start, restore, run, state }) {
  const recent = useRef([]);
  const opened = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (phase !== 'start' || !ready || opened.current) return;
    opened.current = true;
    const saved = readBookmark(playerId, game, unlocked);
    if (saved) {
      recent.current = saved.recent;
      restore(saved);
    } else start(unlocked);
  });
  useEffect(() => {
    if (phase === 'done') {
      storeBookmark(playerId, game, null);
      return;
    }
    if (phase !== 'play' || !run.length) return;
    const value = { ...state, recent: recent.current, ids: run.map((q) => q.id) };
    setFailed(!storeBookmark(playerId, game, value));
  }, [playerId, game, phase, state, run]);
  return { recent, failed };
}
