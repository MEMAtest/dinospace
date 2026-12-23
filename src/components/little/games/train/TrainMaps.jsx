import { useEffect, useRef } from 'react';
import { LANDS } from './track.js';
import { LAND_NAMES } from './trainWords.js';

// Eight places to build. A tick means everyone there has been taken home.
export default function TrainMaps({ at, done, onPick, onClose }) {
  const box = useRef(null);
  useEffect(() => { box.current?.querySelector('[aria-current]')?.focus({ preventScroll: true }); }, []);
  return <div ref={box} className="tb-maps" role="dialog" aria-label="Choose a map" onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
    <button type="button" className="tb-shut" onClick={onClose} aria-label="Close the maps">✕</button>
    <div className="tb-atlas">
      {LANDS.map(({ id }, i) => <button key={id} type="button" onClick={() => onPick(i)} aria-current={i === at || undefined} aria-label={`${LAND_NAMES[id]}${done[id] ? ', everyone is home' : ''}`}>
        <img src={`/art/train/map-${id}.webp`} alt="" draggable={false} /><b aria-hidden="true">{LAND_NAMES[id]}</b>{done[id] && <i aria-hidden="true">✓</i>}
      </button>)}
    </div>
  </div>;
}
