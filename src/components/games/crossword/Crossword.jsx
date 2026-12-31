import { useCallback, useEffect, useState } from 'react';
import DoneCard from '../../shared/fine/DoneCard.jsx';
import FineTop from '../../shared/fine/FineTop.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { isGrown } from '../../../data/players.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useTalk } from '../dinos/useTalk.js';
import PlayMenu from '../gamestable/PlayMenu.jsx';
import { readModes, writeMode } from '../gamestable/playModes.js';
import { clock } from '../sudoku/sudokuPlan.js';
import { today } from '../solitaire/solitairePlan.js';
import ClueSide from './ClueSide.jsx';
import PictureSide from './PictureSide.jsx';
import WordBoard from './WordBoard.jsx';
import { DAILY, SIZES, gridOf, inOrder, keepGame, newGame, readWords, waiting, writeWords } from './crosswordPlan.js';
import { CROSSWORD_LINES, SAY, nameLine } from './crosswordWords.js';
import { slotsOf } from './gridRules.js';
import { useCrossword } from './useCrossword.js';
import './crossword.css';

const EASY = ['Easy', 'Medium', 'Hard'],
  ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
// A little picture of a crossword for its card.
const tile = (x, y, ch) =>
  `<rect x='${x}' y='${y}' width='19' height='19' rx='3' fill='${ch === '#' ? '#54443a' : '#fbf4ea'}'/>${ch === '#' || !ch ? '' : `<text x='${x + 9.5}' y='${y + 15}'>${ch}</text>`}`;
const BIG = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect x='4' y='4' width='92' height='92' rx='11' fill='#5d3a25'/><rect x='9' y='9' width='82' height='82' rx='5' fill='#c9b49a'/><g font-family='Georgia,serif' font-size='15' font-weight='700' text-anchor='middle' fill='#2b211a'>${[
    '#C## ',
    'WORD',
    '#R#A',
    '#K##',
  ]
    .map((row, r) => [...row.trim().padEnd(4, '#')].map((ch, c) => tile(10.5 + c * 20, 10.5 + r * 20, ch)).join(''))
    .join('')}</g></svg>`,
)}`;

// Something to look at behind the menu before the first game.
function sample(who, level) {
  const grid = gridOf(newGame(readWords(null, null), who, level, { random: () => 0.4 }));
  // A few whole words, so that it is plain what it will be.
  const words = new Set(slotsOf(grid).flatMap(({ cells }, k) => (k % 3 ? [] : cells)));
  return { grid, cells: [...grid].map((v, i) => (v === '.' || words.has(i) ? v : '')) };
}

function Play({ playerId, who, level, day, help, soundOn, onToggleSound, playSfx, onCelebrate, onGameEvent, onHome }) {
  const junior = who === 'junior',
    talk = useTalk(soundOn),
    { say, then } = talk;
  const won = useCallback(
    (game, done) => {
      if (junior) then(SAY.won);
      if (isGrown(playerId)) return;
      onGameEvent?.('crossword', 'round_completed', { level: level + 1 });
      onCelebrate?.('All the words are there!', junior ? 1 : 2, 0, 'crossword', {
        quiet: true,
        rewardToken: rewardClaimToken('crossword', `${who}-${level}-${game.n}-${done}`),
      });
    },
    [junior, level, onCelebrate, onGameEvent, playerId, then, who],
  );
  const it = useCrossword({
      playerId,
      who,
      level,
      day,
      help,
      playSfx,
      onWon: won,
      onWord: junior ? (word) => say(nameLine(word)) : null,
    }),
    { game, grid, slots, slot, end } = it,
    steady = useSteadyTaps(`${Boolean(end)}`);
  const [first] = useState(() => slot.word);
  useEffect(() => {
    if (junior) queueMicrotask(() => say(SAY.begin, nameLine(first)));
  }, [first, junior, say]);
  const keys = (event) => {
    if (end || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[a-z]$/i.test(event.key)) it.press(event.key.toUpperCase());
    else if (event.key === 'Backspace' || event.key === 'Delete') it.erase();
    else if (ARROWS[event.key]) it.step(...ARROWS[event.key]);
    else if (event.key === 'Tab') it.choose(it.now + (event.shiftKey ? -1 : 1));
    else return;
    event.preventDefault();
  };
  useEffect(() => {
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });
  return (
    <div className="fine-game cw-game" data-board-focus="" data-fine="" data-who={who} {...steady}>
      <FineTop title="Crossword" label="Back to the start" onBack={onHome} soundOn={soundOn} onToggleSound={onToggleSound} />
      <main>
        <WordBoard
          grid={grid}
          cells={game.cells}
          slots={slots}
          slot={slot}
          at={it.at}
          wrong={it.wrong}
          told={game.told}
          done={Boolean(end)}
          junior={junior}
          onPick={it.pick}
        />
        {junior ? (
          <PictureSide it={it} level={level} help={help} onHear={(word) => say(nameLine(word))} />
        ) : (
          <ClueSide it={it} level={level} help={help} />
        )}
        {end && (
          <DoneCard
            title={end.record ? 'A new best time!' : 'Well done!'}
            facts={[
              [junior ? EASY[level] : SIZES[level], clock(end.secs)],
              ['Best', clock(end.best)],
              ['Solved', end.done],
            ]}
            onAgain={it.again}
            onHome={onHome}
          />
        )}
      </main>
    </div>
  );
}

// Crosswords: with pictures for the little ones, and with clues for grown-ups.
export default function Crossword(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, onBack, onPhaseChange, daily = false } = props,
    grown = isGrown(playerId),
    [mode, setMode] = useState(() => readModes(playerId, !bigKid).words),
    [playing, setPlaying] = useState(daily ? 'day' : null),
    who = grown || daily ? 'big' : mode.who,
    { level } = mode,
    talk = useTalk(soundOn),
    { say } = talk;
  const change = (part) => {
    playSfx?.('tap');
    setMode(writeMode(playerId, !bigKid, 'words', part));
  };
  useEffect(() => onPhaseChange?.('play'), [onPhaseChange]);
  useEffect(() => (grown ? undefined : keepVoices(CROSSWORD_LINES)), [grown]);
  useEffect(() => {
    if (!playing && !grown) queueMicrotask(() => say(SAY.menu));
  }, [grown, playing, say]);
  const waits = playing ? null : waiting(readWords(playerId), who, level),
    begun = Boolean(waits?.cells.some((v) => v && v !== '.')),
    behind = begun ? { grid: gridOf(waits), cells: waits.cells } : sample(who, level);
  const begin = (fresh) => {
    playSfx?.('pop');
    say();
    if (fresh) writeWords(playerId, keepGame(readWords(playerId), who, level, null));
    setPlaying('on');
  };
  if (playing) {
    const day = playing === 'day' ? today() : null;
    return (
      <Play
        key={`${who}-${level}-${playing}`}
        {...props}
        who={who}
        level={day ? DAILY : level}
        day={day}
        help={mode.help}
        onHome={daily ? onBack : () => setPlaying(null)}
      />
    );
  }
  return (
    <div className="fine-game cw-game" data-board-focus="" data-fine="" data-who={who}>
      <FineTop title="Crossword" label="Back" onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} />
      <main className="cw-first">
        <WordBoard grid={behind.grid} cells={behind.cells} slots={inOrder(behind.grid)} junior={who === 'junior'} peek />
        <PlayMenu
          title="Crossword"
          games={
            grown
              ? []
              : [
                  { id: 'junior', name: 'Junior', picture: ['cat', 'sun', 'bee', 'car'].map((id) => `/art/things/${id}.webp`) },
                  { id: 'big', name: 'Grown-ups', picture: BIG },
                ]
          }
          value={mode.who}
          onGame={(next) => change({ who: next })}
          levels={who === 'junior' ? EASY : SIZES}
          level={level}
          onLevel={(next) => change({ level: next })}
          help={mode.help}
          helpNames={['Shows mistakes', 'On my own']}
          onHelp={(help) => change({ help })}
          resume={begun}
          onPlay={() => begin(false)}
          onNew={() => begin(true)}
        />
      </main>
    </div>
  );
}
