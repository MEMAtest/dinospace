import { useMemo, useState } from 'react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import ConsolidatedHub from '../../shared/ConsolidatedHub.jsx';
import DinoJigsaw from './DinoJigsaw.jsx';
import PuzzlePlay from '../../games/PuzzlePlay.jsx';

const PICTURES = [
  { id: 'meadow', name: 'Rocket Meadow', src: '/art/blocks/world-meadow.webp' },
  { id: 'dino', name: 'Dino Island', src: '/art/blocks/world-dino.webp' },
  { id: 'river', name: 'River Valley', src: '/art/blocks/world-river.webp' },
  { id: 'moon', name: 'Moon Base', src: '/art/blocks/world-moon.webp' },
];

const LEVELS = [
  { grid: 2, label: '4 pieces (Starter)' },
  { grid: 3, label: '9 pieces (Easy)' },
  { grid: 4, label: '16 pieces (Medium)' },
  { grid: 5, label: '25 pieces (Hard)' },
  { grid: 6, label: '36 pieces (Pro)' },
  { grid: 8, label: '64 pieces (Master)' },
  { grid: 10, label: '100 pieces (Mega!)' },
];

function shuffleTiles(count) {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((v, i) => v === i) && arr.length > 1) [arr[0], arr[1]] = [arr[1], arr[0]];
  return arr;
}

function MegaPicturePuzzle({ onBack, playSfx, onCelebrate }) {
  const [picIdx, setPicIdx] = useState(0);
  const [grid, setGrid] = useState(3);
  const [tiles, setTiles] = useState(() => shuffleTiles(9));
  const [picked, setPicked] = useState(null);
  const [peek, setPeek] = useState(false);

  const pic = PICTURES[picIdx];
  const total = grid * grid;
  const correctCount = useMemo(() => tiles.filter((v, i) => v === i).length, [tiles]);
  const solved = correctCount === total;

  const startBoard = (nextGrid, nextPicIdx = picIdx) => {
    setGrid(nextGrid);
    setPicIdx(nextPicIdx);
    setTiles(shuffleTiles(nextGrid * nextGrid));
    setPicked(null);
    setPeek(false);
    playSfx?.('pop');
  };

  const handleTileTap = (slotIdx) => {
    if (solved) return;
    if (picked === null) {
      setPicked(slotIdx);
      playSfx?.('tap');
      return;
    }
    if (picked === slotIdx) {
      setPicked(null);
      return;
    }
    const next = [...tiles];
    [next[picked], next[slotIdx]] = [next[slotIdx], next[picked]];
    setTiles(next);
    setPicked(null);
    const done = next.every((v, i) => v === i);
    if (done) {
      playSfx?.('complete');
      onCelebrate?.(`Solved a ${total}-piece puzzle!`, Math.min(6, Math.max(2, Math.floor(grid / 2) + 1)), 0, 'puzzlestudio', { quiet: true });
    } else if (next[slotIdx] === slotIdx || next[picked] === picked) {
      playSfx?.('chime');
    } else {
      playSfx?.('click');
    }
  };

  return (
    <section className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 p-3 text-white sm:p-4">
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
        <GameBackButton label="Back" onClick={onBack} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-black backdrop-blur">
            🧩 {correctCount} / {total} in place
          </span>
          <button type="button" onClick={() => setPeek((p) => !p)} className="rounded-full bg-white px-3 py-1 text-sm font-black text-amber-900 shadow">
            {peek ? '🙈 Hide Picture' : '👁️ Peek Picture'}
          </button>
          <button type="button" onClick={() => startBoard(grid, picIdx)} className="rounded-full bg-yellow-300 px-3 py-1 text-sm font-black text-amber-950 shadow">
            🔀 Shuffle
          </button>
        </div>
      </header>

      <div className="mx-auto mt-2 flex w-full max-w-5xl flex-wrap items-center justify-center gap-1.5">
        {PICTURES.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => startBoard(grid, idx)}
            className={`rounded-full px-3 py-1 text-xs font-black ${picIdx === idx ? 'bg-white text-orange-700 shadow' : 'bg-white/20 text-white'}`}
          >
            {p.name}
          </button>
        ))}
        <span className="mx-1 opacity-50">|</span>
        {LEVELS.map((lvl) => (
          <button
            key={lvl.grid}
            type="button"
            onClick={() => startBoard(lvl.grid, picIdx)}
            className={`rounded-full px-2.5 py-1 text-xs font-black ${grid === lvl.grid ? 'bg-yellow-300 text-amber-950 shadow' : 'bg-black/25 text-white'}`}
          >
            {lvl.grid * lvl.grid} pcs
          </button>
        ))}
      </div>

      <div className="relative mx-auto my-auto flex w-full max-w-4xl flex-1 items-center justify-center p-2 min-h-0">
        {solved && (
          <div className="absolute top-3 z-20 rounded-full border-4 border-white bg-emerald-500 px-6 py-2 text-lg font-black shadow-xl">
            🎉 Amazing! {total}-piece puzzle complete!
          </div>
        )}
        <div
          className="relative aspect-[16/9] max-h-full w-full max-w-[780px] overflow-hidden rounded-2xl border-4 border-white bg-slate-900 shadow-2xl"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${grid}, 1fr)`,
            gridTemplateRows: `repeat(${grid}, 1fr)`,
            gap: solved ? 0 : grid >= 8 ? 1 : 2,
          }}
        >
          {peek ? (
            <img src={pic.src} alt={pic.name} className="col-span-full row-span-full h-full w-full object-cover" />
          ) : (
            tiles.map((pieceIndex, slotIdx) => {
              const col = pieceIndex % grid;
              const row = Math.floor(pieceIndex / grid);
              const isSelected = picked === slotIdx;
              const isCorrect = pieceIndex === slotIdx;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  aria-label={`Tile ${slotIdx + 1}`}
                  onClick={() => handleTileTap(slotIdx)}
                  style={{
                    backgroundImage: `url(${pic.src})`,
                    backgroundSize: `${grid * 100}% ${grid * 100}%`,
                    backgroundPosition: `${grid > 1 ? (col / (grid - 1)) * 100 : 0}% ${grid > 1 ? (row / (grid - 1)) * 100 : 0}%`,
                    outline: isSelected ? '3px solid #facc15' : isCorrect ? '1px solid #4ade8099' : 'none',
                    zIndex: isSelected ? 5 : 1,
                    transform: isSelected ? 'scale(0.94)' : 'none',
                  }}
                />
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

const MODES = [
  { id: 'megapuzzle', emoji: '🖼️', title: 'Mega Picture Puzzle (4 → 100 pcs)', desc: 'Pick a scene and scale from 4 pieces all the way up to 100 pieces!', component: MegaPicturePuzzle },
  { id: 'dinojigsaw', emoji: '🦕', title: 'Dino Jigsaw', desc: 'Drag big colourful dinosaur pieces into place!', component: DinoJigsaw },
  { id: 'puzzle', emoji: '🧩', title: 'Picture Pop', desc: 'Snap picture tiles together to reveal the scene!', component: PuzzlePlay },
];

export default function PuzzleStudio(props) {
  return (
    <ConsolidatedHub
      title="🧩 Picture Puzzle Studio"
      subtitle="Start with 4 pieces or challenge yourself up to 100 pieces!"
      gradient="from-amber-400 via-orange-500 to-rose-500"
      modes={MODES}
      props={props}
    />
  );
}
