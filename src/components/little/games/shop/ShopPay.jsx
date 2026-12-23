import { price, sum } from './money.js';
import { slotsLeft } from './shopPlan.js';
import { coinSize } from './shopModels.js';

export const Coin = ({ value, pictures, size = coinSize(value) }) => <img className="sh-coin" src={pictures[`coin-${value}`]} alt="" draggable={false} style={{ width: `${size * 100}%` }} />;

// Askia's side: one empty shape for each thing, filled by its own coin.
export function Slots({ round, pictures }) {
  const { slots, wants } = round.customer, left = slotsLeft(round).length, filled = slots.length - left;
  return <div className="sh-slots" data-tell="match" role="img" aria-label={`${filled} of ${slots.length} coins`}>{slots.map((value, i) => <span key={i} data-full={i < filled || undefined}><Coin value={value} pictures={pictures} size={0.94} /><img className="sh-thing" src={pictures[`good-${wants[i]}`]} alt="" /></span>)}</div>;
}

// Amari's side: a line from nothing to the price, or from the price up to
// what the customer gave. The coins fill it up.
export function Count({ round, pictures, reveal }) {
  const { customer, paid } = round, { kind, total, given, wants, tags } = customer, now = sum(paid), change = kind === 'change', all = change ? given : total, at = change ? total + now : now;
  const hidden = kind === 'add' && !reveal && now < total;
  // While the total is a secret the line must not give it away.
  const far = hidden ? Math.min(92, 100 * now / (Math.ceil(total * 1.35 / 10) * 10)) : 100 * at / all;
  return <div className="sh-count" data-tell="count" role="img" aria-label={change ? `${price(at)} of ${price(given)}` : hidden ? `${price(now)} so far` : `${price(now)} of ${price(total)}`}>
    {kind === 'add' && <span className="sh-plus">{wants.map((name, i) => <span key={name}>{i > 0 && <i>+</i>}<img src={pictures[`good-${name}`]} alt="" /><em>{price(tags[name])}</em></span>)}<i>=</i></span>}
    <span className="sh-line">{change && <u style={{ width: `${100 * total / given}%` }}>{now > 0 && total / given >= 0.2 && price(total)}</u>}<s style={{ left: change ? `${100 * total / given}%` : 0, width: `${change ? 100 * now / given : far}%` }} /><b style={{ left: `clamp(var(--half), ${far}%, calc(100% - var(--half)))` }}>{price(at)}</b></span>
    {change ? <span className="sh-end is-coin"><Coin value={given} pictures={pictures} size={1} /></span> : <span className="sh-end"><em>{hidden ? '?' : price(total)}</em></span>}
  </div>;
}
