import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { ITEMS, finishTrace, itemAt, nextItem, readTrace, writeTrace } from './bigTrace.js';
import { soundClip } from './letterData.js';
import { PRAISE } from './letterWords.js';
import TracePaper from './TracePaper.jsx';
import useSayChain from './useSayChain.js';
import './bigTrace.css';

const STAR_EVERY = 3;
// The sound of a letter if it has a recording, otherwise its picture's name.
const voiceOf = (item) => {
  if (item.kind !== 'letter') return [{ line: item.line }];
  const clip = soundClip(item.letter);
  return clip ? [{ sound: clip, wait: 260 }, { line: item.picture.line }] : [{ line: (item.picture.example ?? item.picture).line }];
};
const badge = (item) => (item.kind === 'letter' ? (soundClip(item.letter) ? item.picture : item.picture.example ?? item.picture).emoji : item.vehicle);

const thumb = (item) => {
  if (item.kind !== 'letter') return null;
  return <b>{item.id}</b>;
};
const Shape = ({ item }) => {
  const points = item.strokes.flat(), xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const left = Math.min(...xs), top = Math.min(...ys), w = Math.max(...xs) - left || 1, h = Math.max(...ys) - top || 1;
  const side = Math.max(w, h), pad = side * 0.14;
  return <svg viewBox={`${left - (side - w) / 2 - pad} ${top - (side - h) / 2 - pad} ${side + 2 * pad} ${side + 2 * pad}`} aria-hidden="true">
    {item.strokes.map((stroke, i) => <polyline key={i} points={stroke.join(' ')} fill="none" stroke="currentColor" strokeWidth={side * 0.11} strokeLinecap="round" strokeLinejoin="round" />)}
  </svg>;
};

const BigTrace = ({ playerId, soundOn, onToggleSound, speak, cancelNarration, onBack, onCelebrate, onPhaseChange }) => {
  const [save, setSave] = useState(() => readTrace(playerId));
  const [at, setAt] = useState(save.at);
  const [turn, setTurn] = useState(0); // a fresh sheet of the same picture
  const [stroke, setStroke] = useState(0);
  const [done, setDone] = useState(false);
  const saved = useRef(save), finished = useRef(0), row = useRef(null);
  const { say, stop } = useSayChain({ speak, cancelNarration, soundOn });
  const item = ITEMS[itemAt(at)];

  const keep = useCallback((next) => { saved.current = next; setSave(next); writeTrace(playerId, next); }, [playerId]);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => { say([{ wait: 200 }, ...voiceOf(ITEMS[itemAt(at)])]); }, [at, turn, say]);

  // Keep the chosen picture in the middle of the row, without moving the page.
  useEffect(() => {
    const list = row.current, chosen = list?.querySelector('[aria-pressed=true]');
    if (chosen) list.scrollLeft = chosen.offsetLeft - (list.clientWidth - chosen.offsetWidth) / 2;
  }, [at]);

  const open = (id) => {
    setAt(id);
    setStroke(0);
    setDone(false);
    setTurn((n) => n + 1);
    keep({ ...saved.current, at: id });
  };

  const onStroke = (strokes) => {
    if (stroke + 1 < strokes) { setStroke(stroke + 1); return; }
    setDone(true);
    keep(finishTrace(saved.current, item.id));
    finished.current += 1;
    say([{ line: PRAISE[finished.current % PRAISE.length] }, item.kind === 'letter' && soundClip(item.letter) && { sound: soundClip(item.letter) }]);
    if (finished.current % STAR_EVERY === 0) onCelebrate?.('Great tracing!', 1, 0, undefined, { quiet: true, rewardToken: rewardClaimToken('bigtrace', `${playerId}-${Date.now()}`) });
  };

  const leave = () => { stop(); onBack?.(); };

  return <div className="bt">
    <main className="bt-stage" data-kind={item.id} data-wide={item.kind === 'line' || undefined}>
      <TracePaper key={`${at}-${turn}`} item={item} stroke={stroke} done={done} onStroke={onStroke} />
      <div className="bt-back"><GameBackButton onClick={leave} label="Back" /></div>
      <button type="button" className="bt-badge" onClick={() => say(voiceOf(item))} aria-label="Hear it again">
        <span aria-hidden="true">{badge(item)}</span><Volume2 aria-hidden="true" />
      </button>
      <button type="button" className="bt-sound" onClick={onToggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 size={28} /> : <VolumeX size={28} />}</button>
      {done && <div className="bt-cheer">
        <div className="bt-stars" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--x': `${5 + i * 10}%`, animationDelay: `${(i % 5) * 90}ms` }}>⭐</i>)}</div>
        <button type="button" className="bt-next" data-keep-going="round" onClick={() => open(nextItem(at).id)} aria-label="Next picture">▶</button>
      </div>}
    </main>
    <nav ref={row} className="bt-row" aria-label="Pictures to trace">
      {ITEMS.map((each) => <button key={each.id} type="button" aria-pressed={each.id === at} data-kind={each.kind} onClick={() => open(each.id)}
        aria-label={each.kind === 'letter' ? `${each.id === each.letter ? 'Small' : 'Big'} ${each.letter}` : each.id}>
        {thumb(each) ?? <Shape item={each} />}
        {each.kind === 'line' && <em aria-hidden="true">{each.vehicle}</em>}
        {save.done[each.id] && <i aria-hidden="true">⭐</i>}
      </button>)}
    </nav>
  </div>;
};

export default BigTrace;
