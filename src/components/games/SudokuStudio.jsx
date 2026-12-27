import { useCallback, useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import { KIDOKU_ICONS, generatePuzzle, isBoardSolved, isValidMove } from '../../data/sudokuEngine.js';
import './sudokuStudio.css';

const KIDOKU_MODES = [
  { id: 'kidoku4_pic', label: '🦖 Pictures 4×4', desc: 'Great for ages 3–6' },
  { id: 'kidoku4_num', label: '🔢 Numbers 4×4', desc: 'Starter numbers' },
  { id: 'kidoku6', label: '⭐ Junior 6×6', desc: 'Step-up challenge' },
];

const SUDOKU_MODES = [
  { id: 'sudoku_easy', label: '🌱 Easy 9×9', desc: 'Classic Sudoku' },
  { id: 'sudoku_medium', label: '🚀 Medium 9×9', desc: 'Brain workout' },
  { id: 'sudoku_hard', label: '👑 Hard 9×9', desc: 'Master level' },
];

// The next square to fill, so a tap on a picture always has somewhere to go.
const nextEmpty = (board, [r, c] = [0, -1]) => {
  const size = board.length;
  for (let i = 1; i <= size * size; i += 1) {
    const at = (r * size + c + i) % (size * size);
    if (!board[Math.floor(at / size)][at % size]) return [Math.floor(at / size), at % size];
  }
  return null;
};

const formatTime = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

export default function SudokuStudio({
  playerId = 'amari', playSfx, soundOn = true, onToggleSound, onBack, onCelebrate, onPhaseChange,
}) {
  const little = playerId === 'askia'; // pictures only, nothing to choose or read
  const [family, setFamily] = useState('kidoku'); // 'kidoku' | 'sudoku'
  const [modeId, setModeId] = useState('kidoku4_pic');
  const [game, setGame] = useState(() => generatePuzzle('kidoku4_pic'));
  const [board, setBoard] = useState(() => game.board.map((r) => [...r]));
  const [notes, setNotes] = useState(() => game.board.map((r) => r.map(() => new Set())));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(() => nextEmpty(game.board)); // [r, c]
  const [noteMode, setNoteMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [solved, setSolved] = useState(false);
  const [banner, setBanner] = useState('');

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  useEffect(() => {
    if (solved) return undefined;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [solved]);

  const startNew = useCallback((nextModeId = modeId) => {
    const fresh = generatePuzzle(nextModeId);
    setModeId(nextModeId);
    setGame(fresh);
    setBoard(fresh.board.map((r) => [...r]));
    setNotes(fresh.board.map((r) => r.map(() => new Set())));
    setHistory([]);
    setSelected(nextEmpty(fresh.board));
    setNoteMode(false);
    setMistakes(0);
    setElapsed(0);
    setSolved(false);
    setBanner('');
    playSfx?.('pop');
  }, [modeId, playSfx]);

  const switchFamily = (nextFamily) => {
    setFamily(nextFamily);
    const firstMode = nextFamily === 'kidoku' ? 'kidoku4_pic' : 'sudoku_easy';
    startNew(firstMode);
  };

  const renderSymbol = useCallback((val) => {
    if (!val) return '';
    return game.symbols === 'pictures' ? KIDOKU_ICONS[val - 1] : String(val);
  }, [game.symbols]);

  const placeValue = useCallback((val) => {
    if (!selected || solved) return;
    const [r, c] = selected;
    if (game.given[r][c]) return;

    if (noteMode && val > 0) {
      setNotes((prev) => prev.map((row, ri) => row.map((set, ci) => {
        if (ri !== r || ci !== c) return set;
        const next = new Set(set);
        if (next.has(val)) next.delete(val);
        else next.add(val);
        return next;
      })));
      playSfx?.('tap');
      return;
    }

    setHistory((h) => [...h.slice(-29), board.map((row) => [...row])]);
    const nextBoard = board.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? val : v)));
    setBoard(nextBoard);
    if (val > 0) {
      setNotes((prev) => prev.map((row, ri) => row.map((set, ci) => (ri === r && ci === c ? new Set() : set))));
      const valid = isValidMove(nextBoard, r, c, val, game.size, game.boxR, game.boxC);
      if (!valid) {
        setMistakes((m) => m + 1);
        playSfx?.('boing');
        setBanner('Already in this line or box. Try another!');
      } else {
        setBanner('');
        playSfx?.('chime');
        if (family === 'kidoku') setSelected(nextEmpty(nextBoard, [r, c]) ?? [r, c]);
        if (isBoardSolved(nextBoard, game.solution)) {
          setSolved(true);
          playSfx?.('success');
          const stars = family === 'sudoku' ? 8 : 5;
          onCelebrate?.(`🎉 ${family === 'sudoku' ? 'Sudoku' : 'Kidoku'} Master!`, stars, 120, 'sudoku');
        }
      }
    } else {
      playSfx?.('tap');
    }
  }, [selected, solved, game, noteMode, board, playSfx, family, onCelebrate]);

  const handleUndo = () => {
    if (!history.length || solved) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev);
    setBanner('');
    playSfx?.('tap');
  };

  const handleHint = () => {
    if (solved) return;
    // Prefer currently selected empty/wrong cell, else first empty/wrong cell
    let target = null;
    if (selected && !game.given[selected[0]][selected[1]] && board[selected[0]][selected[1]] !== game.solution[selected[0]][selected[1]]) {
      target = selected;
    } else {
      for (let r = 0; r < game.size && !target; r += 1) {
        for (let c = 0; c < game.size && !target; c += 1) {
          if (board[r][c] !== game.solution[r][c]) target = [r, c];
        }
      }
    }
    if (!target) return;
    const [r, c] = target;
    const answer = game.solution[r][c];
    const nextBoard = board.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? answer : v)));
    setSelected([r, c]);
    setBoard(nextBoard);
    setBanner(`💡 Hint: ${renderSymbol(answer)} goes here!`);
    playSfx?.('sparkle');
    if (isBoardSolved(nextBoard, game.solution)) {
      setSolved(true);
      onCelebrate?.(`🎉 ${family === 'sudoku' ? 'Sudoku' : 'Kidoku'} Complete!`, 5, 120, 'sudoku');
    }
  };

  // Keyboard support for desktop play (1–9, Backspace/Delete, Arrow keys)
  useEffect(() => {
    const onKey = (e) => {
      if (solved) return;
      const num = Number(e.key);
      if (num >= 1 && num <= game.size) { placeValue(num); return; }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { placeValue(0); return; }
      if (!selected) return;
      const [r, c] = selected;
      if (e.key === 'ArrowUp') setSelected([Math.max(0, r - 1), c]);
      else if (e.key === 'ArrowDown') setSelected([Math.min(game.size - 1, r + 1), c]);
      else if (e.key === 'ArrowLeft') setSelected([r, Math.max(0, c - 1)]);
      else if (e.key === 'ArrowRight') setSelected([r, Math.min(game.size - 1, c + 1)]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game.size, placeValue, selected, solved]);

  const selectedVal = selected ? board[selected[0]][selected[1]] : 0;
  const activeModes = family === 'kidoku' ? KIDOKU_MODES : SUDOKU_MODES;
  const digits = useMemo(() => Array.from({ length: game.size }, (_, i) => i + 1), [game.size]);

  return (
    <div className="sk-game">
      <header className="sk-header">
        <GameBackButton label="Back" onClick={() => onBack?.()} />
        <span className="sk-title">🧩 {family === 'kidoku' ? 'Picture Sudoku' : 'Classic Sudoku'}</span>
        <div className="sk-stats">
          {family === 'sudoku' && <span className="sk-stat-pill">⏱ {formatTime(elapsed)}</span>}
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      {!little && <div className="sk-top-tabs" role="tablist" aria-label="Choose Kidoku or Sudoku">
        <button type="button" role="tab" className="sk-family-tab" aria-selected={family === 'kidoku'} onClick={() => switchFamily('kidoku')}>
          🦖 Kidoku <small>(4×4 &amp; 6×6)</small>
        </button>
        <button type="button" role="tab" className="sk-family-tab" aria-selected={family === 'sudoku'} onClick={() => switchFamily('sudoku')}>
          🧠 Classic Sudoku <small>(9×9)</small>
        </button>
      </div>}

      <div className="sk-submodes" role="group" aria-label="Puzzle size and difficulty">
        {!little && activeModes.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`sk-mode-pill ${modeId === m.id ? 'is-active' : ''}`}
            onClick={() => startNew(m.id)}
          >
            {m.label}
          </button>
        ))}
        <button type="button" className="sk-mode-pill" onClick={() => startNew(modeId)}>🔄 New Puzzle</button>
      </div>

      <main className="sk-main">
        {banner && <div className="sk-banner" role="status">{banner}</div>}

        <div
          className={`sk-board sk-board--${game.size}`}
          style={{ gridTemplateColumns: `repeat(${game.size}, minmax(0, 1fr))` }}
          role="grid"
          aria-label={`${family === 'kidoku' ? 'Kidoku' : 'Sudoku'} ${game.size} by ${game.size} board`}
        >
          {board.map((row, r) => row.map((val, c) => {
            const isGiven = game.given[r][c];
            const isSelected = selected && selected[0] === r && selected[1] === c;
            const sameLine = selected && (
              selected[0] === r || selected[1] === c ||
              (Math.floor(selected[0] / game.boxR) === Math.floor(r / game.boxR) &&
                Math.floor(selected[1] / game.boxC) === Math.floor(c / game.boxC))
            );
            const sameVal = selectedVal > 0 && val === selectedVal;
            const conflict = val > 0 && !isValidMove(board, r, c, val, game.size, game.boxR, game.boxC);
            const thickRight = (c + 1) % game.boxC === 0 && c < game.size - 1;
            const thickBottom = (r + 1) % game.boxR === 0 && r < game.size - 1;
            const cellNotes = notes[r][c];

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={[
                  'sk-cell',
                  isGiven ? 'is-given' : 'is-user',
                  isSelected ? 'is-selected' : '',
                  sameLine && !isSelected ? 'is-peer' : '',
                  sameVal && !isSelected ? 'is-same' : '',
                  conflict ? 'is-error' : '',
                  thickRight ? 'is-box-r' : '',
                  thickBottom ? 'is-box-b' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => { setSelected([r, c]); playSfx?.('tap'); }}
                aria-label={`Row ${r + 1} Column ${c + 1} ${val ? renderSymbol(val) : 'empty'}`}
              >
                {val > 0 ? (
                  <span className="sk-val">{renderSymbol(val)}</span>
                ) : cellNotes.size > 0 ? (
                  <span className="sk-notes">
                    {digits.map((d) => <i key={d}>{cellNotes.has(d) ? renderSymbol(d) : ''}</i>)}
                  </span>
                ) : null}
              </button>
            );
          }))}
        </div>

        <div className="sk-controls">
          <div className="sk-pad" role="group" aria-label="Choose a symbol">
            {digits.map((d) => (
              <button key={d} type="button" className="sk-pad-btn" onClick={() => placeValue(d)}>
                {renderSymbol(d)}
              </button>
            ))}
          </div>
          <div className="sk-tools">
            <button type="button" className="sk-tool-btn" onClick={handleUndo} disabled={!history.length}>↩ Undo</button>
            <button type="button" className="sk-tool-btn" onClick={() => placeValue(0)}>🧽 Erase</button>
            {family === 'sudoku' && <button type="button" className={`sk-tool-btn ${noteMode ? 'is-on' : ''}`} onClick={() => setNoteMode((n) => !n)}>
              ✏️ Notes: {noteMode ? 'On' : 'Off'}
            </button>}
            <button type="button" className="sk-tool-btn is-hint" onClick={handleHint}>💡 Hint</button>
          </div>
        </div>

        {solved && (
          <div className="sk-win-overlay" role="status">
            <h2>🏆 Brilliant! Puzzle Solved!</h2>
            <p>Finished in <strong>{formatTime(elapsed)}</strong> with <strong>{mistakes}</strong> mistake{mistakes === 1 ? '' : 's'}.</p>
            <button type="button" className="sk-win-btn" onClick={() => startNew(modeId)}>
              🔄 Play Another Puzzle!
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
