import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { memoryCardLabel } from '../../../data/memoryMatchContent.js';
import { cardArt } from './memoryArt.js';
import { bestColumns } from './memoryTable.js';

// The cards, as big as the table allows. `shadows`: one card of each pair shows only the shadow until the pair is found.
export default function MemoryTable({ themeId, deck, shadows, back, showAll, miss, won, onFlip }) {
  const table = useRef(null);
  // The cards stay where they are in the page and only their place in the grid changes, so that one that moves can slide.
  const [line] = useState(() => deck.map(({ id }) => id));
  const places = useRef(null);
  const [fit, setFit] = useState({ columns: 4, size: 100 });
  useEffect(() => {
    const measure = () => {
      const box = table.current;
      if (box) setFit(bestColumns(deck.length, box.clientWidth, box.clientHeight - 6));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(table.current);
    return () => watch.disconnect();
  }, [deck.length]);

  useLayoutEffect(() => {
    const before = places.current,
      now = Object.fromEntries(deck.map(({ id }, i) => [id, i]));
    places.current = now;
    if (!before || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const step = fit.size + 8;
    for (const card of table.current.querySelectorAll('.mm-card')) {
      const from = before[card.dataset.id], to = now[card.dataset.id];
      if (from === to) continue;
      const x = ((from % fit.columns) - (to % fit.columns)) * step, y = (Math.floor(from / fit.columns) - Math.floor(to / fit.columns)) * step;
      card.style.zIndex = 3;
      card.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${y / 2}px) scale(1.16)` }, { transform: 'none' }],
        { duration: 1000, delay: 450, fill: 'backwards', easing: 'ease-in-out' }).onfinish = () => { card.style.zIndex = ''; };
    }
  }, [deck, fit]);

  return <div className="mm-table" ref={table}>
    <div className={`mm-grid ${won ? 'mm-won' : ''}`} data-back={back} style={{ '--cols': fit.columns, '--size': `${fit.size}px` }}>
      {line.map((id) => {
        const index = deck.findIndex((one) => one.id === id), card = deck[index];
        const up = card.flipped || card.matched || showAll;
        const art = cardArt(card.emoji, themeId);
        const shade = shadows && !card.matched && card.id.endsWith('-b');
        const name = memoryCardLabel(card.emoji, themeId);
        return <button key={card.id} type="button" className="mm-card" data-card={index} data-id={card.id} data-up={up || undefined}
          data-matched={card.matched || undefined} data-miss={miss.includes(index) || undefined} data-shade={shade || undefined}
          style={{ order: index, animationDelay: `${index * 35}ms` }}
          aria-label={up ? `${name}${shade ? ' shadow' : ''} card${card.matched ? ', matched' : ''}` : `Face-down memory card ${index + 1}`} onClick={() => onFlip(index)}>
          <span className="mm-turn">
            <span className="mm-side mm-back" aria-hidden="true" />
            <span className="mm-side mm-front" aria-hidden="true">
              {up && (art ? <img className={art.className} src={art.src} alt="" draggable="false" decoding="async" /> : card.emoji)}
            </span>
          </span>
        </button>;
      })}
    </div>
  </div>;
}
