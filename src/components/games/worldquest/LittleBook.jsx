import { useRef, useState } from 'react';
import HandHint from '../../little/HandHint.jsx';
import { PLACE_IDS } from './questPlan.js';
import { Icon } from './QuestIcons.jsx';
import { useIdle } from './useIdle.js';

// Every friend he can help. Tap a sticker to hear about it, or a shadow to go
// and earn it.
export function StickerBook({ kind, save, pictures, onHear, onPlay, onClose }) {
  const [at, setAt] = useState(null);
  return <div className="wq-book is-stickers" role="dialog" aria-label="My stickers">
    <button type="button" className="wq-shut" onClick={onClose} aria-label="Close">✕</button>
    <div className="wq-sheet">{PLACE_IDS.flatMap((place) => kind.inPlace(place)).map(({ id, place }, i) => { const got = save.done[id], { title, facts } = kind.talk[id]; return <button key={id} type="button" data-place={place} data-got={got ? '' : undefined} data-on={at?.id === id || undefined} style={{ '--turn': `${[-5, 4, -2, 6, -4][i % 5]}deg` }} aria-label={got ? title : `${title}, not yet. Tap to help`}
      onClick={() => { if (!got) { onPlay(id); return; } setAt({ id }); onHear(facts[0]); }}><img src={pictures[kind.keep[id]]} alt="" /></button>; })}</div>
  </div>;
}

// The dance, then his sticker, then one big green button.
export function LittleReport({ picture, place, stamped, onNext }) {
  const go = useRef(null), idle = useIdle(stamped, 4500);
  return <div className="wq-report is-little" data-place={place} role="dialog" aria-label="You did it!">
    {stamped && <div className="wq-prize" aria-hidden="true"><img src={picture} alt="" /></div>}
    {stamped && <button ref={go} type="button" className="wq-go" data-keep-going="" onClick={onNext} aria-label="Help somebody else"><Icon id="globe" /><Icon id="next" /></button>}
    <HandHint show={idle} mode="tap" from={() => go.current} />
  </div>;
}
