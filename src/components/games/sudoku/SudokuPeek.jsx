import { colOf, rowOf } from './sudokuSolve.js';
import './sudokuBig.css';

const SAMPLE = '530608027070019004802070500406300970090854060027006308005703206700960040640500819';
// The stone board behind the first page: his own game when one is waiting, or else a pretty one.
export default function SudokuPeek({ game }) {
  const cells = game?.cells ?? [...SAMPLE].map(Number);
  return (
    <div className="sb-peek" aria-hidden="true">
      <div className="sb-frame">
        <div className="sb-board">
          {cells.map((v, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              disabled
              data-given={!game || game.given[i] ? '' : undefined}
              data-at={(!game && i === 40) || undefined}
              data-right={(colOf(i) % 3 === 2 && colOf(i) < 8) || undefined}
              data-foot={(rowOf(i) % 3 === 2 && rowOf(i) < 8) || undefined}
            >
              {v ? <b>{v}</b> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
