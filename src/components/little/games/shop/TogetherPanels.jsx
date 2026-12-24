import { price } from './money.js';
import { slotsLeft } from './shopPlan.js';
import { goodName } from './shopWords.js';
import { MOST, wantedNow } from './togetherPlan.js';
import { Coin, Count } from './ShopPay.jsx';
import { Icon } from './ShopIcons.jsx';

// What the boy whose turn it is can see and touch, one step at a time.
// `help` is { key, level }: the right thing shines at 3, the rest fade at 2.

const Tag = ({ name, tags, keeper, pictures }) => (keeper === 'amari' ? <em>{price(tags[name])}</em> : <span className="tg-onecoin"><Coin value={tags[name]} pictures={pictures} size={1} /></span>);
const shade = (help, key, right) => ({ 'data-key': key, 'data-shine': (help.level >= 3 && help.key === key) || (help.level >= 1 && help.level < 3 && help.key === key && 'soft') || undefined, 'data-faint': (help.level >= 2 && !right) || undefined });

function Shelf({ view, names, tags, pictures, help, hold }) {
  const finding = view.phase === 'find', left = finding ? wantedNow(view) : names;
  return <div className="tg-shelf" data-many={names.length}>{names.map((name) => <button key={name} type="button" className="tg-good" aria-label={finding && view.keeper === 'amari' ? `${goodName(name)}, ${price(tags[name])}` : goodName(name)} {...shade(help, `good-${name}`, left.includes(name))} {...hold('good', name)}>
    <img src={pictures[`good-${name}`]} alt="" draggable={false} />{finding && <Tag name={name} tags={tags} keeper={view.keeper} pictures={pictures} />}</button>)}</div>;
}

export function Choose({ view, names, pictures, help, hold, onRemove, onReady }) {
  return <>
    <div className="tg-top">
      <div className="tg-order" role="group" aria-label={`${view.order.length} of ${MOST} things chosen`}>{Array.from({ length: MOST }, (_, i) => { const name = view.order[i]; return name
        ? <button key={i} type="button" onClick={() => onRemove(i)} aria-label={`Put back the ${goodName(name)}`}><img src={pictures[`good-${name}`]} alt="" draggable={false} /></button>
        : <span key={i} />; })}</div>
      <button type="button" className="tg-go" disabled={!view.order.length} onClick={onReady} aria-label="That is all I want" {...shade(help, 'ready', true)}><b aria-hidden="true">✓</b></button>
    </div>
    <Shelf view={view} names={names} pictures={pictures} help={help} hold={hold} />
  </>;
}

export function Find({ view, names, tags, pictures, help, hold }) {
  const got = [...view.bag];
  return <>
    <div className="tg-order is-list" role="img" aria-label={`Find: ${view.order.map(goodName).join(', ')}`}>{view.order.map((name, i) => { const at = got.indexOf(name), done = at >= 0; if (done) got.splice(at, 1); return <span key={i} data-on={done || undefined}><img src={pictures[`good-${name}`]} alt="" draggable={false} /></span>; })}</div>
    <Shelf view={view} names={names} tags={tags} pictures={pictures} help={help} hold={hold} />
  </>;
}

const coinButton = (value, pictures, help, hold, faint) => <button key={value} type="button" className="tg-coin" aria-label={price(value)} {...shade(help, `coin-${value}`, !faint)} {...hold('coin', value)}><Coin value={value} pictures={pictures} /></button>;

export function Money({ view, pictures, help, hold, onUndo }) {
  const { round } = view, { customer } = round;
  if (customer.kind === 'match') {
    const left = slotsLeft(round), filled = customer.slots.length - left.length;
    return <>
      <div className="tg-slots" role="img" aria-label={`${filled} of ${customer.slots.length} notes`}>{customer.slots.map((value, i) => <span key={i} data-full={i < filled || undefined}><Coin value={value} pictures={pictures} size={1} /></span>)}</div>
      <div className="tg-coins">{customer.coins.map((value) => coinButton(value, pictures, help, hold, !left.includes(value)))}</div>
    </>;
  }
  const left = customer.target - round.paid.reduce((sum, coin) => sum + coin, 0);
  return <>
    <Count round={round} pictures={pictures} reveal />
    <div className="tg-paying">
      <div className="tg-coins" data-many={customer.coins.length}>{customer.coins.map((value) => coinButton(value, pictures, help, hold, value > left))}</div>
      <button type="button" className="sh-undo" disabled={!round.paid.length} onClick={onUndo} aria-label="Take the last coin back"><Icon id="undo" /><b aria-hidden="true">Undo</b></button>
    </div>
  </>;
}
