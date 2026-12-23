import { useEffect, useRef, useState } from 'react';
import { SHOPS } from './shopPlan.js';
import { DECOR_NAMES, PAINT_NAMES, SHOP_NAMES, goodName } from './shopWords.js';
import { PAINT_POTS } from './shopModels.js';
import { Icon } from './ShopIcons.jsx';

const word = ({ type, id }) => (type === 'good' ? goodName(id) : type === 'decor' ? DECOR_NAMES[id] : type === 'shop' ? SHOP_NAMES[id] : PAINT_NAMES[id]);

// The day's takings buy one of three things. Left alone, the first is chosen.
export function Treats({ list, pictures, paint, onPick }) {
  const [ready, setReady] = useState(false), first = useRef(null);
  useEffect(() => { const timer = setTimeout(() => setReady(true), 7000); first.current?.focus({ preventScroll: true }); return () => clearTimeout(timer); }, []);
  return <div className="sh-over" role="dialog" aria-label="Choose something new for your shop">
    <div className="sh-cards" data-treats="">{list.map((treat, i) => <button key={`${treat.type}${treat.id}`} ref={i ? undefined : first} type="button" onClick={() => onPick(treat)} data-keep-going={ready && !i ? '' : undefined} aria-label={treat.type === 'paint' ? `Paint the walls: ${word(treat)}` : word(treat)}>
      {treat.type === 'paint' ? <span className="sh-pot" style={{ '--pot': (PAINT_POTS[treat.id] ?? [paint])[0] }}><Icon id="paint" /></span> : <img src={pictures[`${treat.type}-${treat.id}`]} alt="" draggable={false} />}
      <b aria-hidden="true">{word(treat)}</b></button>)}</div>
  </div>;
}

export function Shops({ at, open, pictures, onPick, onLocked, onClose }) {
  const here = useRef(null);
  useEffect(() => { here.current?.focus({ preventScroll: true }); }, []);
  return <div className="sh-over" role="dialog" aria-label="Your shops" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
    <div className="sh-cards">{SHOPS.map((id) => { const locked = !open.includes(id); return <button key={id} ref={id === at ? here : undefined} type="button" aria-current={id === at || undefined} data-locked={locked || undefined} aria-label={`${SHOP_NAMES[id]}${locked ? ', not open yet' : ''}`} onClick={() => (locked ? onLocked() : onPick(id))}>
      <img src={pictures[`shop-${id}`]} alt="" draggable={false} /><b aria-hidden="true">{SHOP_NAMES[id]}</b>{locked && <i aria-hidden="true"><Icon id="lock" /></i>}</button>; })}</div>
    <button type="button" className="sh-shut" onClick={onClose} aria-label="Back to the shop">✕</button>
  </div>;
}
