import { useEffect, useRef } from 'react';
import { GUIDE_LINES, speakGuide, stopGuide } from '../../data/guideVoice.js';

// Reads one welcome line shortly after a free-play screen opens, and stops
// when the child leaves or plays something else that talks.
export const useGuide = (id, { speak, soundOn, enabled = true }) => {
  const latest = useRef({ speak, soundOn });
  useEffect(() => { latest.current = { speak, soundOn }; });
  useEffect(() => {
    if (!enabled || !GUIDE_LINES[id]) return undefined;
    const timer = setTimeout(() => speakGuide(GUIDE_LINES[id], latest.current), 500);
    return () => { clearTimeout(timer); stopGuide(); };
  }, [id, enabled]);
};
