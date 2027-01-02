// His own maze: he paints it, then programs Pip through it. His brother can try it too.
import { useEffect, useRef, useState } from 'react';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { Icon } from './cadetIcons.jsx';
import { Top } from './CadetTop.jsx';
import { BRUSHES, mazeBoard, mazePuzzle, newMaze, paintMaze } from './pipPlan.js';
import { SAY } from './pipWords.js';
import { PLACES } from './cadetThemes.js';
import { useCadetWorld } from './useCadetWorld.js';
import './cadetPlay.css';

const WORDS = { tree: 'Rock', sea: 'Water', ground: 'Floor', battery: 'Battery', pip: 'Pip', plug: 'Plug' };
// A picture for each thing that he can put down.
const ART = {
  tree: (
    <path d="M6 38 L10 22 L22 10 L34 16 L42 30 L40 38 Z" fill="#868db4" stroke="#5d6490" strokeWidth="3" strokeLinejoin="round" />
  ),
  sea: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="9" fill="#5aa7e6" />
      <path d="M11 18 q6 -6 12 0 t12 0 M13 31 q6 -6 12 0 t12 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  ground: <rect x="6" y="6" width="36" height="36" rx="8" fill="#f2e0c2" stroke="#d3b98e" strokeWidth="4" />,
  battery: (
    <>
      <rect x="18" y="3" width="12" height="7" rx="2" fill="#2b2a5e" />
      <rect x="11" y="8" width="26" height="37" rx="7" fill="#4be37c" />
      <path d="M26 14 L17 28 H23 L21 39 L31 24 H25 Z" fill="#fff" />
    </>
  ),
  pip: (
    <>
      <path d="M24 12 V5" stroke="#3a4677" strokeWidth="3" />
      <circle cx="24" cy="5" r="4" fill="#ffb21f" />
      <rect x="6" y="11" width="36" height="31" rx="13" fill="#f7eddc" stroke="#3a4677" strokeWidth="3" />
      <rect x="11" y="18" width="26" height="17" rx="8" fill="#161d42" />
      <path d="M15 29 q4 -7 8 0 M26 29 q4 -7 8 0" fill="none" stroke="#6fd0ff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  plug: (
    <>
      <circle cx="24" cy="24" r="21" fill="#24305c" />
      <circle cx="24" cy="24" r="16" fill="#ffc93a" />
      <path d="M27 10 L16 27 H23 L20 39 L33 21 H26 Z" fill="#fff" />
    </>
  ),
};

export default function CadetMaze({ maze, hat, mate, talk, playSfx, onPaint, onPlay, onVisit, onBack, soundOn, onSound }) {
  const host = useRef(null);
  const { world, broken } = useCadetWorld(host);
  const [brush, setBrush] = useState('tree'),
    p = maze ?? newMaze();
  const { say, stop } = talk;
  useEffect(() => {
    say(SAY.maze);
    return stop;
  }, [say, stop]);
  useEffect(() => {
    const shown = maze ?? newMaze();
    world?.lay({ mode: 'edit', board: mazeBoard(shown), commands: [] }, { place: PLACES[2], hat });
  }, [world, maze, hat]);
  const taps = useWholeTaps(
      'maze',
      (x, y) => {
        const box = host.current.getBoundingClientRect(),
          cell = world?.cellAt(x - box.left, y - box.top);
        if (cell === null || cell === undefined) return;
        const next = paintMaze(p, brush, cell);
        playSfx?.(next === p ? 'wrong' : 'pop');
        if (next !== p) onPaint(next);
      },
      { settle: 300 },
    ),
    steady = useSteadyTaps('maze', 600, true);
  const play = () => {
    if (!mazePuzzle(p)) {
      playSfx?.('wrong');
      say(SAY.mazeBad);
      return;
    }
    playSfx?.('launch');
    onPlay();
  };
  return (
    <div className="cc-play cc-maze" {...steady}>
      <Top title="My maze" onBack={onBack} soundOn={soundOn} onSound={onSound} />
      <main ref={host} className="cc-world" aria-label="My maze" {...taps}>
        {broken && (
          <p className="cc-broken" role="alert">
            The maze cannot be drawn just now. Go back and try again.
          </p>
        )}
      </main>
      <section className="cc-panel">
        <div className="cc-panel-top">
          <h2>Pick, then touch a square</h2>
        </div>
        <div className="cc-brushes">
          {BRUSHES.map((id) => (
            <button
              key={id}
              type="button"
              data-brush={id}
              aria-pressed={brush === id}
              onClick={() => {
                playSfx?.('tap');
                setBrush(id);
              }}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true">
                {ART[id]}
              </svg>
              {WORDS[id]}
            </button>
          ))}
        </div>
        <div className="cc-go">
          <button type="button" className="cc-run" data-key="play-maze" onClick={play}>
            <Icon name="play" />
            Play my maze
          </button>
          {mate && (
            <button type="button" className="cc-step" data-key="visit" onClick={onVisit}>
              Brother’s maze
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
