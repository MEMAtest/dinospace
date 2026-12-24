import { countUp, isNote, price, sum } from './money.js';
import { slotsLeft } from './shopPlan.js';
import { coinSize } from './shopModels.js';

export const Coin = ({ value, pictures, size = coinSize(value) }) => <img className="sh-coin" data-note={isNote(value) || undefined} src={pictures[`coin-${value}`]} alt="" draggable={false} style={{ width: `${size * 100}%` }} />;

// Askia's side: one empty shape for each thing, filled by its own coin.
export function Slots({ round, pictures }) {
  const { slots, wants } = round.customer, left = slotsLeft(round).length, filled = slots.length - left;
  return <div className="sh-slots" data-tell="match" role="img" aria-label={`${filled} of ${slots.length} coins`}>{slots.map((value, i) => <span key={i} data-full={i < filled || undefined}><Coin value={value} pictures={pictures} size={0.94} /><img className="sh-thing" src={pictures[`good-${wants[i]}`]} alt="" /></span>)}</div>;
}

// Amari's side: a line from nothing to the price, or from the price up to the
// note the customer gave. The coins fill it up, and each one lands on a number.
export function Count({ round, pictures, reveal }) {
  const { customer, paid } = round, { kind, total, given, wants, tags, money = [given] } = customer, now = sum(paid), change = kind === 'change', all = change ? given : total, at = change ? total + now : now;
  const hidden = kind === 'add' && !reveal && now < total;
  // While the total is a secret the line must not give it away.
  const far = hidden ? Math.min(92, 100 * now / (Math.ceil(total * 1.35 / 10) * 10)) : 100 * at / all;
  // The answer, written down as the sum he has just worked out.
  if (change && round.phase === 'done') return <div className="sh-count is-sum" data-tell="count" role="img" aria-label={`${price(given)} take away ${price(total)} is ${price(now)}`}>{money.map((note, i) => <Coin key={i} value={note} pictures={pictures} size={0.12} />)}<i>−</i><em>{price(total)}</em><i>=</i><em className="is-answer">{price(now)}</em></div>;
  const pounds = change ? Array.from({ length: Math.ceil(given / 100) - 1 }, (_, i) => (i + 1) * 100) : [];
  return <div className="sh-count" data-tell="count" role="img" aria-label={change ? `${price(at)} of ${price(given)}` : hidden ? `${price(now)} so far` : `${price(now)} of ${price(total)}`}>
    {kind === 'add' && <span className="sh-plus">{wants.map((name, i) => <span key={name}>{i > 0 && <i>+</i>}<img src={pictures[`good-${name}`]} alt="" /><em>{price(tags[name])}</em></span>)}<i>=</i></span>}
    <span className="sh-line" data-change={change || undefined}>
      {change && <u style={{ width: `${100 * total / given}%` }}>{now > 0 && total / given >= 0.2 && price(total)}</u>}
      {change ? countUp(total, paid).map(({ from, coin }, i) => <s key={i} data-hop="" style={{ left: `${100 * from / given}%`, width: `${100 * coin / given}%` }}>{i < paid.length - 1 && coin / given >= 0.09 && `+${price(coin)}`}</s>) : <s style={{ left: 0, width: `${far}%` }} />}
      {pounds.map((one) => <i key={one} style={{ left: `${100 * one / given}%` }} />)}
      <b style={{ left: `clamp(var(--half), ${far}%, calc(100% - var(--half)))` }}>{price(at)}</b></span>
    {change ? money.map((note, i) => <span key={i} className="sh-end is-coin"><Coin value={note} pictures={pictures} size={1} /></span>) : <span className="sh-end"><em>{hidden ? '?' : price(total)}</em></span>}
  </div>;
}
