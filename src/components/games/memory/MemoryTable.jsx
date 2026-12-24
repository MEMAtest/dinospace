import { useEffect, useRef, useState } from 'react';
import { memoryCardLabel } from '../../../data/memoryMatchContent.js';
import { cardArt } from './memoryArt.js';
import { bestColumns } from './memoryTable.js';

// The cards, as big as the table allows.
export default function MemoryTable({ themeId, deck, showAll, miss, won, onFlip }) {
  const table = useRef(null);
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

  return <div className="mm-table" ref={table}>
    <div className={`mm-grid ${won ? 'mm-won' : ''}`} style={{ '--cols': fit.columns, '--size': `${fit.size}px` }}>
      {deck.map((card, index) => {
        const up = card.flipped || card.matched || showAll;
        const art = cardArt(card.emoji, themeId);
        const name = memoryCardLabel(card.emoji, themeId);
        return <button key={card.id} type="button" className="mm-card" data-card={index} data-up={up || undefined}
          data-matched={card.matched || undefined} data-miss={miss.includes(index) || undefined} style={{ animationDelay: `${index * 35}ms` }}
          aria-label={up ? `${name} card${card.matched ? ', matched' : ''}` : `Face-down memory card ${index + 1}`} onClick={() => onFlip(index)}>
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
