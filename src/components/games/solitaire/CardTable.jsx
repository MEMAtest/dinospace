import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import CardFace from './CardFace.jsx';
import { BACK, INK, SUIT_PATHS } from './cardArt.js';
import { layCards, placeUnder } from './cardLayout.js';
import { cardsOf, KINDS, whereIs } from './cardRules.js';
import { nameOf } from './solitairePlan.js';

const BACK_PICTURE = `url("data:image/svg+xml,${encodeURIComponent(BACK)}")`,
  FAR = 7; // so far a finger moves before it is a pull and not a tap
const css = (x, y) => `translate(${x}px, ${y}px)`;

// The leather table with all its cards. `peek`: only to look at, behind the first page.
export default function CardTable({ kind, table, hint = null, still = false, peek = false, onTap, onPut, onTurn }) {
  const host = useRef(null),
    nodes = useRef(new Map()),
    places = useRef(new Map()),
    hold = useRef(null),
    dealt = useRef(false),
    [size, setSize] = useState(null),
    cards = useMemo(() => cardsOf(KINDS[kind]), [kind]),
    plan = useMemo(() => size && layCards(kind, table, size.w, size.h), [kind, size, table]);
  useLayoutEffect(() => {
    const box = host.current,
      fit = () => {
        const { clientWidth: w, clientHeight: h } = box;
        setSize((was) => (was?.w === w && was?.h === h ? was : { w, h }));
      },
      eye = new ResizeObserver(fit);
    fit();
    eye.observe(box);
    return () => eye.disconnect();
  }, []);

  // ---- every card goes to its place. Those on their way fly above the others. ------------------------------
  useLayoutEffect(() => {
    if (!plan) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      old = places.current,
      fresh = !dealt.current;
    dealt.current = true;
    let n = 0;
    plan.at.forEach(({ x, y, z, up }, card) => {
      const node = nodes.current.get(card),
        was = old.get(card);
      if (!node) return;
      node.style.transform = css(x, y);
      node.style.zIndex = z;
      old.set(card, { x, y, z });
      if (calm || peek) return;
      const inColumn = plan.piles.some((pile) => pile.x === x && y >= pile.y);
      if (fresh) {
        // At the beginning they are dealt out from the pile.
        if (!inColumn) return;
        const late = 60 + (n += 1) * 26;
        node.style.zIndex = 300 + n;
        node.animate([{ transform: css(plan.stock.x, plan.stock.y) }, { transform: css(x, y) }], {
          duration: 300,
          delay: late,
          easing: 'cubic-bezier(.2,.8,.3,1)',
          fill: 'backwards',
        }).onfinish = () => (node.style.zIndex = old.get(card).z);
      } else if (was && (Math.abs(was.x - x) > 1 || Math.abs(was.y - y) > 1)) {
        const from = hold.current?.at?.get(card) ?? was;
        node.style.zIndex = 300 + z;
        node.animate([{ transform: css(from.x, from.y) }, { transform: css(x, y) }], {
          duration: hold.current?.at?.has(card) ? 140 : up ? 230 : 260,
          easing: 'cubic-bezier(.25,.8,.3,1)',
        }).onfinish = () => (node.style.zIndex = old.get(card).z);
      }
    });
    hold.current?.group.forEach((card) => delete nodes.current.get(card)?.dataset.held);
    hold.current = null;
  }, [peek, plan]);

  // ---- his finger ----------------------------------------------------------------------------------------------
  const letGo = useCallback((back) => {
    const held = hold.current;
    if (!held) return;
    held.group.forEach((card) => {
      const node = nodes.current.get(card),
        at = places.current.get(card),
        now = held.at.get(card);
      if (!node) return;
      delete node.dataset.held;
      if (!back) return;
      node.style.transform = css(at.x, at.y);
      node.animate([{ transform: css(now.x, now.y) }, { transform: css(at.x, at.y) }], {
        duration: 200,
        easing: 'cubic-bezier(.25,.8,.3,1)',
      }).onfinish = () => (node.style.zIndex = at.z);
    });
    if (back) hold.current = null;
  }, []);
  // When the table changes under his finger, he holds nothing any more.
  useEffect(() => () => letGo(false), [letGo, table]);
  const shake = (card) =>
    nodes.current.get(card)?.firstElementChild?.animate(
      [0, -5, 5, -3, 3, 0].map((x) => ({ transform: `${x ? `translateX(${x}px) ` : ''}rotateY(0)` })),
      { duration: 260 },
    );
  const down = (event, card) => {
    if (still || hold.current || event.button > 0) return;
    const was = whereIs(table, card);
    if (!was) return;
    const group = typeof was.from === 'number' ? table.up[was.from].slice(was.at) : [card];
    event.currentTarget.setPointerCapture?.(event.pointerId);
    hold.current = { id: event.pointerId, card, group, x: event.clientX, y: event.clientY, moved: false, at: new Map() };
  };
  const drag = (event) => {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    if (!held.moved && Math.hypot(dx, dy) < FAR) return;
    held.moved = true;
    held.group.forEach((card, i) => {
      const node = nodes.current.get(card),
        { x, y } = places.current.get(card);
      held.at.set(card, { x: x + dx, y: y + dy });
      node.dataset.held = '';
      node.style.zIndex = 400 + i;
      node.style.transform = css(x + dx, y + dy);
    });
  };
  const up = (event) => {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    if (!held.moved) {
      hold.current = null;
      if (!onTap(held.card)) shake(held.card);
      return;
    }
    const { x, y } = held.at.get(held.card),
      went = placeUnder(plan, held.card, x, y).some((to) => onPut(held.card, to));
    if (!went) letGo(true);
  };
  const cancel = (event) => {
    if (hold.current?.id !== event.pointerId) return;
    if (hold.current.moved) letGo(true);
    else hold.current = null;
  };

  const free = new Set([table.waste.at(-1), ...table.up.flat(), ...table.homes.map((n, s) => (n ? s * 13 + n - 1 : null))]),
    shines = (to) => hint?.to === to || undefined,
    spot = ({ x, y }) => ({ transform: css(x, y) });
  return (
    <div
      ref={host}
      className="sc-table"
      data-kind={KINDS[kind].id}
      style={plan ? { '--cw': `${plan.w}px`, '--ch': `${plan.h}px`, '--back': BACK_PICTURE } : undefined}
    >
      {plan && (
        <>
          <button
            type="button"
            className="sc-spot sc-stock"
            style={{ ...spot(plan.stock), zIndex: 90 }}
            data-empty={!table.stock.length || undefined}
            data-shine={hint?.turn || undefined}
            disabled={peek || still || (!table.stock.length && !table.waste.length)}
            onClick={onTurn}
            aria-label={table.stock.length ? `New cards, ${table.stock.length} left` : 'Turn the cards over again'}
          >
            {!table.stock.length && table.waste.length > 0 && <RotateCcw aria-hidden="true" />}
          </button>
          {plan.homes.map((at, s) => (
            <i key={s} className="sc-spot sc-home" style={spot(at)} aria-hidden="true">
              <svg viewBox="0 0 100 100" fill={INK[s % 2]}>
                <path d={SUIT_PATHS[s]} />
              </svg>
            </i>
          ))}
          {plan.piles.map((at, c) => (
            <i
              key={c}
              className="sc-spot"
              data-shine={(!table.up[c].length && shines(c)) || undefined}
              style={spot(at)}
              aria-hidden="true"
            />
          ))}
          {cards.map((card) => {
            const { up: open } = plan.at.get(card),
              on = open && free.has(card),
              col = hint && typeof hint.to === 'number' ? table.up[hint.to].at(-1) : null;
            return (
              <div
                key={card}
                ref={(node) => {
                  if (node) nodes.current.set(card, node);
                  else nodes.current.delete(card);
                }}
                className="sc-card"
                data-up={open || undefined}
                data-free={(on && !peek) || undefined}
                data-shine={hint?.card === card || undefined}
                data-here={card === col || undefined}
                role={on && !peek ? 'button' : undefined}
                tabIndex={on && !peek ? 0 : undefined}
                aria-label={on ? nameOf(card) : undefined}
                aria-hidden={on ? undefined : true}
                onPointerDown={on ? (event) => down(event, card) : undefined}
                onPointerMove={drag}
                onPointerUp={up}
                onPointerCancel={cancel}
                onKeyDown={(event) => {
                  if (!on || still || (event.key !== 'Enter' && event.key !== ' ')) return;
                  event.preventDefault();
                  if (!onTap(card)) shake(card);
                }}
              >
                <span>
                  <b>
                    <CardFace card={card} plain={kind === 0} />
                  </b>
                  <u />
                </span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
