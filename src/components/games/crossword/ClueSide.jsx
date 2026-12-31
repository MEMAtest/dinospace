import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Delete, Lightbulb } from 'lucide-react';
import { clock } from '../sudoku/sudokuPlan.js';
import { SIZES, clueOf } from './crosswordPlan.js';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
// What stands beside the big crossword: the clue, all the clues, and the letters.
export default function ClueSide({ it, level, help }) {
  const { slots, slot, now, game, grid } = it,
    list = useRef(null);
  useEffect(() => {
    // The clue he is at stays in sight.
    const box = list.current,
      one = box?.querySelector('[data-now]');
    if (!one) return;
    const pane = one.closest('ol'),
      y = one.offsetTop;
    if (y < pane.scrollTop || y + one.offsetHeight > pane.scrollTop + pane.clientHeight)
      pane.scrollTo({ top: y - pane.clientHeight / 3, behavior: 'smooth' });
  }, [now]);
  return (
    <aside className="fs-side cw-side">
      <div className="cw-clue">
        <button type="button" onClick={() => it.choose(now - 1)} aria-label="The clue before">
          <ArrowLeft aria-hidden="true" />
        </button>
        <p aria-live="polite">
          <small>
            {slot.n} {slot.way}
          </small>
          {clueOf(slot.word)} <em>({slot.word.length})</em>
        </p>
        <button type="button" onClick={() => it.choose(now + 1)} aria-label="The next clue">
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
      <div ref={list} className="cw-lists">
        {['across', 'down'].map((way) => (
          <section key={way} aria-label={way}>
            <h3>{way}</h3>
            <ol>
              {slots.map((s, k) =>
                s.way === way ? (
                  <li key={`${way}-${s.n}`}>
                    <button
                      type="button"
                      data-now={k === now || undefined}
                      data-full={s.cells.every((i) => (help ? game.cells[i] === grid[i] : game.cells[i])) || undefined}
                      onClick={() => it.choose(k)}
                    >
                      <b>{s.n}</b>
                      <span>{clueOf(s.word)}</span>
                    </button>
                  </li>
                ) : null,
              )}
            </ol>
          </section>
        ))}
      </div>
      <div className="cw-tools">
        {/* Every square is full, but it is not the end yet: he is told so. */}
        {it.full && !it.end ? (
          <span className="cw-not" role="status">
            {it.wrong.size ? `${it.wrong.size} to change` : 'Not quite right yet'}
          </span>
        ) : (
          <>
            <span className="cw-size">{game.day ? 'Today' : SIZES[level]}</span>
            <span>
              <Clock aria-hidden="true" />
              {clock(it.secs)}
            </span>
          </>
        )}
        {!help && (
          <button
            type="button"
            data-now={(it.full && !it.wrong.size && !it.end) || undefined}
            onClick={it.check}
            disabled={Boolean(it.end) || !game.cells.some((v) => v && v !== '.')}
          >
            <Check aria-hidden="true" />
            Check
          </button>
        )}
        <button type="button" className="fs-dark" onClick={it.hint} disabled={Boolean(it.end)}>
          <Lightbulb aria-hidden="true" />
          Hint
        </button>
      </div>
      <div className="cw-keys" role="group" aria-label="Letters">
        {ROWS.map((row, r) => (
          <div key={row}>
            {[...row].map((ch) => (
              <button key={ch} type="button" onClick={() => it.press(ch)}>
                {ch}
              </button>
            ))}
            {r === 2 && (
              <button type="button" className="cw-rub" onClick={it.erase} aria-label="Rub out">
                <Delete aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
