import { useMemo, useRef } from 'react';
import { Check, Delete, Lightbulb, Volume2 } from 'lucide-react';
import { lettersFor } from './juniorGrid.js';

const art = (word) => `/art/things/${word.toLowerCase()}.webp`;
// Beside the little crossword: the picture of the word, all the pictures, and a few letters.
export default function PictureSide({ it, level, help, onHear }) {
  const { slots, slot, now, game, grid } = it,
    keys = useRef(null),
    letters = useMemo(() => lettersFor(slot.word, level, game.n), [game.n, level, slot.word]);
  const press = (ch, node) => {
    if (it.press(ch)) return;
    node.animate(
      [0, -7, 7, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 280 },
    );
  };
  return (
    <aside className="fs-side cw-pictures">
      <button type="button" className="cw-big" onClick={() => onHear(slot.word)} aria-label="Hear the word">
        <img key={slot.word} src={art(slot.word)} alt="" draggable={false} />
        <Volume2 aria-hidden="true" />
      </button>
      <div className="cw-all" role="group" aria-label="The words">
        {slots.map((s, k) => {
          const ready = s.cells.every((i) => game.cells[i] === grid[i]);
          return (
            <button
              key={`${s.way}-${s.n}`}
              type="button"
              data-now={k === now || undefined}
              data-ready={ready || undefined}
              onClick={() => {
                it.choose(k);
                if (help) onHear(s.word);
              }}
              aria-label={`Word ${k + 1}${ready ? ', done' : ''}`}
            >
              <img src={art(s.word)} alt="" draggable={false} />
              {ready && <Check aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div ref={keys} className="cw-letters" role="group" aria-label="Letters" data-n={letters.length}>
        {letters.map((ch) => (
          <button key={ch} type="button" onClick={(event) => press(ch, event.currentTarget)} disabled={Boolean(it.end)}>
            {ch}
          </button>
        ))}
      </div>
      <div className="fs-tools">
        {!help && (
          <button type="button" onClick={it.erase} disabled={Boolean(it.end)} aria-label="Rub out">
            <Delete aria-hidden="true" />
          </button>
        )}
        <button type="button" className="fs-dark" onClick={it.hint} disabled={Boolean(it.end)}>
          <Lightbulb aria-hidden="true" />
          Hint
        </button>
      </div>
    </aside>
  );
}
