import { useState } from 'react';
import FineTop from '../../shared/fine/FineTop.jsx';
import PlayMenu from '../gamestable/PlayMenu.jsx';
import { readModes, writeMode } from '../gamestable/playModes.js';
import SudokuBig from '../sudoku/SudokuBig.jsx';
import SudokuPeek from '../sudoku/SudokuPeek.jsx';
import { LEVELS, keepGame, readBig, writeBig } from '../sudoku/sudokuPlan.js';

// The Sudoku of the games room: only the big one.
export default function RoomSudoku({ playerId, soundOn, onToggleSound, playSfx, onBack }) {
  const [mode, setMode] = useState(() => readModes(playerId, false).grid),
    [playing, setPlaying] = useState(false),
    { level, help } = mode,
    change = (part) => {
      playSfx?.('tap');
      setMode(writeMode(playerId, false, 'grid', part));
    };
  const top = { soundOn, onToggleSound };
  if (playing)
    return (
      <SudokuBig {...top} playerId={playerId} level={level} help={help} playSfx={playSfx} onHome={() => setPlaying(false)} />
    );
  const waits = readBig(playerId).games[level];
  const begin = (fresh) => {
    playSfx?.('pop');
    if (fresh) writeBig(playerId, keepGame(readBig(playerId), level, null));
    setPlaying(true);
  };
  return (
    <div className="fine-game" data-board-focus="" data-fine="">
      <FineTop title="Sudoku" label="Back" onBack={onBack} {...top} />
      <main>
        <SudokuPeek game={waits} />
        <PlayMenu
          title="Sudoku"
          games={[]}
          levels={LEVELS}
          level={level}
          onLevel={(next) => change({ level: next })}
          help={help}
          helpNames={['Shows mistakes', 'On my own']}
          onHelp={(next) => change({ help: next })}
          resume={Boolean(waits)}
          onPlay={() => begin(false)}
          onNew={() => begin(true)}
        />
      </main>
    </div>
  );
}
