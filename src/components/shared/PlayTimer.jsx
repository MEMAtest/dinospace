import { useEffect, useRef, useState } from 'react';
import { addToPlayLog } from '../../data/playLog.js';
import { readPlayLength, readSitting, restState, saveSitting } from '../../data/playTime.js';
import { GUIDE_LINES, speakGuide } from '../../data/guideVoice.js';
import { artUrl } from '../little/littleArt.js';
import './playTimer.css';

const TICK = 5; // seconds
const IDLE = 90 * 1000; // nobody has touched it: that is not playing
const HOLD = 2000;

const RestScreen = ({ onBye, onMore }) => {
  const [held, setHeld] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = (event) => { event.preventDefault(); setHeld(true); clearTimeout(timer.current); timer.current = setTimeout(onMore, HOLD); };
  const letGo = () => { clearTimeout(timer.current); setHeld(false); };
  return <div className="rest" role="dialog" aria-modal="true" aria-label="Time for a rest">
    <div className="rest-sky" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <span className="rest-moon" aria-hidden="true" />
    <img src={artUrl('detective-bronto')} alt="" className="rest-dino" />
    <h2>Time for a rest!</h2>
    <button type="button" className="rest-bye" onClick={onBye}><span aria-hidden="true">👋</span> Bye bye!</button>
    <button type="button" className="rest-more" data-held={held || undefined} onPointerDown={press} onPointerUp={letGo} onPointerLeave={letGo} onPointerCancel={letGo}
      onContextMenu={(event) => event.preventDefault()} onKeyDown={(event) => { if (event.key === 'Enter' && !event.repeat) press(event); }} onKeyUp={letGo}>
      <span>Grown-ups: hold for 5 more minutes</span>
    </button>
  </div>;
};

// Keeps the grown-ups' diary (what was played, for how long) and says when it
// is time for a rest. It waits for the end of a round before it does.
export default function PlayTimer({ playerId, gameId, between, soundOn, onBye }) {
  const [state, setState] = useState('play');
  const live = useRef({ playerId, gameId, between, soundOn });
  useEffect(() => { live.current = { playerId, gameId, between, soundOn }; });
  const sitting = useRef(null);
  const touchedAt = useRef(0);

  useEffect(() => {
    sitting.current = readSitting();
    touchedAt.current = Date.now();
    const touch = () => { touchedAt.current = Date.now(); };
    let due = 0;
    const timer = setInterval(() => {
      const now = live.current;
      if (document.visibilityState !== 'visible' || !now.gameId || Date.now() - touchedAt.current > IDLE) return;
      sitting.current = { ...sitting.current, s: sitting.current.s + TICK };
      saveSitting(sitting.current);
      due += TICK;
      if (due >= 15) { addToPlayLog(now.playerId, now.gameId, { s: due }); due = 0; }
    }, TICK * 1000);
    window.addEventListener('pointerdown', touch, true);
    window.addEventListener('keydown', touch, true);
    return () => { clearInterval(timer); window.removeEventListener('pointerdown', touch, true); window.removeEventListener('keydown', touch, true); };
  }, []);

  useEffect(() => { if (gameId) addToPlayLog(playerId, gameId, { n: 1 }); }, [gameId, playerId]);

  useEffect(() => {
    const look = () => setState((was) => (was === 'rest' ? was
      : restState({ seconds: sitting.current?.s ?? 0, more: sitting.current?.more, minutes: readPlayLength(), between: live.current.between })));
    look();
    const timer = setInterval(look, 2000);
    return () => clearInterval(timer);
  }, [between]);

  useEffect(() => {
    if (state === 'last') speakGuide(GUIDE_LINES.lastGo, { soundOn: live.current.soundOn });
    if (state === 'rest') speakGuide(GUIDE_LINES.rest, { soundOn: live.current.soundOn });
  }, [state]);

  const start = (next) => { sitting.current = next; saveSitting(next); setState('play'); };
  if (state === 'last') return <span className="last-go" role="status" aria-label="Last go, then a rest" />;
  if (state !== 'rest') return null;
  return <RestScreen onBye={() => { start({ s: 0, more: 0 }); onBye(); }}
    onMore={() => start({ s: sitting.current.s, more: sitting.current.s - readPlayLength() * 60 + 300 })} />;
}
