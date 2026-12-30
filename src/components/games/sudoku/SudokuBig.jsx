import { useEffect, useMemo, useRef } from 'react';
import {
  Check,
  Clock,
  Eraser,
  Home,
  Lightbulb,
  NotebookPen,
  Pencil,
  Play,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { LEVELS, clock } from './sudokuPlan.js';
import { SEES, clashesIn, colOf, rowOf } from './sudokuSolve.js';
import { useSudoku } from './useSudoku.js';
import '../../shared/fine/fine.css';
import './sudokuBig.css';

const NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9],
  WAYS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 };

// The big Sudoku, for grown-ups and for children who have grown into it.
export default function SudokuBig({ playerId, level, help, soundOn, onToggleSound, playSfx, onHome }) {
  const table = useSudoku({ playerId, level, help, playSfx }),
    { game, secs, answer, at, noting, tip, end, soft } = table,
    board = useRef(null);
  const wrong = useMemo(
      () => (help ? new Set(game.cells.flatMap((v, i) => (v && v !== answer[i] ? [i] : []))) : clashesIn(game.cells)),
      [answer, game.cells, help],
    ),
    look = useMemo(() => new Set(tip ? tip.look : []), [tip]),
    push = useMemo(() => new Set(!tip && soft?.put ? (soft.where ? soft.look : soft.at) : []), [soft, tip]),
    left = useMemo(() => NINE.map((n) => 9 - game.cells.filter((v) => v === n).length), [game.cells]),
    number = at === null ? 0 : game.cells[at],
    steady = useSteadyTaps(`${Boolean(end)}`);
  useEffect(() => board.current?.focus({ preventScroll: true }), []);
  const keys = (event) => {
    if (end || event.metaKey || event.ctrlKey || event.altKey) return;
    const { key } = event;
    if (/^[1-9]$/.test(key)) table.number(Number(key));
    else if (key === 'Backspace' || key === 'Delete' || key === '0') table.erase();
    else if (key.toLowerCase() === 'n') table.flip();
    else if (key.toLowerCase() === 'z') table.undo();
    else if (key.toLowerCase() === 'h') table.hint();
    else if (WAYS[key]) {
      const next = at === null ? 40 : at + WAYS[key],
        stays = at === null || (next >= 0 && next < 81 && (Math.abs(WAYS[key]) === 9 || rowOf(next) === rowOf(at)));
      if (stays) table.pick(next);
    } else return;
    event.preventDefault();
  };
  const words = tip ? tip.words : help && !end ? table.nudge : '';
  return (
    <div className="sb-game" data-board-focus="" data-open="big" data-fine="" onKeyDown={keys} {...steady}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onHome} label="Back to the start" />
        <h1 className="sr-only">Sudoku</h1>
        <button
          type="button"
          className="sb-round"
          onClick={onToggleSound}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <main className="sb-table">
        <div className="sb-frame">
          <div ref={board} className="sb-board" role="grid" aria-label="Sudoku" tabIndex={0}>
            {game.cells.map((v, i) => (
              <button
                key={i}
                type="button"
                role="gridcell"
                tabIndex={-1}
                data-given={game.given[i] ? '' : undefined}
                data-at={i === at || undefined}
                data-near={(at !== null && !tip && SEES[at].includes(i)) || undefined}
                data-same={(number && v === number && i !== at) || undefined}
                data-wrong={wrong.has(i) || undefined}
                data-look={look.has(i) || undefined}
                data-push={push.has(i) || undefined}
                data-tip={tip?.at.includes(i) || undefined}
                data-right={(colOf(i) % 3 === 2 && colOf(i) < 8) || undefined}
                data-foot={(rowOf(i) % 3 === 2 && rowOf(i) < 8) || undefined}
                style={end ? { animationDelay: `${(rowOf(i) + colOf(i)) * 45}ms` } : undefined}
                aria-label={`Row ${rowOf(i) + 1}, column ${colOf(i) + 1}, ${v || 'empty'}`}
                onClick={() => {
                  if (end) return;
                  playSfx?.('tap');
                  table.pick(i === at ? null : i);
                }}
              >
                {v ? (
                  <b key={v}>{v}</b>
                ) : tip?.put?.i === i ? (
                  <em>{tip.put.n}</em>
                ) : game.notes[i] ? (
                  <span aria-hidden="true">
                    {NINE.map((n) => (
                      <u key={n} data-same={(number === n && Boolean(game.notes[i] & (1 << (n - 1)))) || undefined}>
                        {game.notes[i] & (1 << (n - 1)) ? n : ''}
                      </u>
                    ))}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
        <aside className="sb-side">
          <div className="sb-head">
            {words ? (
              <div className="sb-words" role="status">
                <Lightbulb aria-hidden="true" />
                {tip ? (
                  <p>{words}</p>
                ) : (
                  <button type="button" className="sb-more" onClick={table.hint}>
                    {words}
                  </button>
                )}
                {tip && (
                  <span>
                    <button type="button" className="sb-yes" onClick={table.follow}>
                      <Check aria-hidden="true" />
                      {tip.wrong ? 'Take it out' : tip.put ? `Put in ${tip.put.n}` : 'Show the notes'}
                    </button>
                    <button type="button" onClick={table.shut} aria-label="Close">
                      <X aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>
            ) : (
              <h2 aria-hidden="true">Sudoku</h2>
            )}
          </div>
          <div className="sb-facts">
            <b>{LEVELS[level]}</b>
            <span>
              <Clock aria-hidden="true" />
              {clock(secs)}
            </span>
            <button type="button" className="sb-hint" onClick={table.hint} disabled={Boolean(end)}>
              <Lightbulb aria-hidden="true" />
              Hint
            </button>
          </div>
          <hr />
          <div className="sb-keys" role="group" aria-label="Numbers" data-noting={noting || undefined}>
            {NINE.map((n) => (
              <button
                key={n}
                type="button"
                data-now={number === n || undefined}
                disabled={left[n - 1] <= 0 && number !== n}
                onClick={() => table.number(n)}
                aria-label={`${n}, ${Math.max(0, left[n - 1])} left`}
              >
                <b>{n}</b>
                <i aria-hidden="true">{Math.max(0, left[n - 1])}</i>
              </button>
            ))}
          </div>
          <hr />
          <div className="sb-tools" role="group" aria-label="Tools">
            <button type="button" aria-pressed={noting} onClick={table.flip}>
              <Pencil aria-hidden="true" />
              Notes
            </button>
            <button type="button" onClick={table.fill} disabled={Boolean(end)}>
              <NotebookPen aria-hidden="true" />
              All notes
            </button>
            <button type="button" onClick={table.erase} disabled={at === null || Boolean(game.given[at])}>
              <Eraser aria-hidden="true" />
              Erase
            </button>
            <button type="button" onClick={table.undo} disabled={!game.past.length || Boolean(end)}>
              <Undo2 aria-hidden="true" />
              Undo
            </button>
          </div>
        </aside>
        {end && (
          <section className="sb-end" aria-label="Finished">
            <Trophy aria-hidden="true" />
            <h2>{end.record ? 'A new best time!' : 'Well done!'}</h2>
            <dl>
              <div>
                <dt>{LEVELS[level]}</dt>
                <dd>{clock(end.secs)}</dd>
              </div>
              <div>
                <dt>Best</dt>
                <dd>{clock(end.best)}</dd>
              </div>
              <div>
                <dt>Solved</dt>
                <dd>{end.done}</dd>
              </div>
            </dl>
            <button type="button" className="sb-again" onClick={table.again}>
              <Play aria-hidden="true" />
              Another one
            </button>
            <button type="button" className="sb-home" onClick={onHome} aria-label="Choose another game">
              <Home aria-hidden="true" />
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
