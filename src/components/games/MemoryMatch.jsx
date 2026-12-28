import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Grid2x2, Hand, RotateCcw, Save } from 'lucide-react';
import { MEMORY_LEVELS } from '../../data/index.js';
import { buildSeededMemoryDeck, completeMemoryRun, getMemoryStorage, memoryStrategy, readMemoryPassport, readMemoryResume, safeSaveMemoryGameLevel } from '../../data/memoryMatchProgress.js';
import { memoryCardLabel } from '../../data/memoryMatchContent.js';
import { memorySession, readSession } from '../../data/matchingSession.js';
import { storeBookmark } from '../../data/mathsBookmark.js';
import { getGameLevel } from '../../data/sessionLevels.js';
import { recordGameDiagnostic } from '../../data/gameDiagnostics.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import { getPraise, loadSaved, saveSafe } from '../../utils.js';
import PlayBar, { BarButton } from './older/PlayBar.jsx';
import PictureRow from './older/PictureRow.jsx';
import Confetti, { Dots } from './older/Payoff.jsx';
import HandHint from '../little/HandHint.jsx';
import { useRoundHint } from '../little/useRoundHint.js';
import MemoryTable from './memory/MemoryTable.jsx';
import { FACES, cardArt } from './memory/memoryArt.js';
import { boardMoves, defaultSize, other, playLevel, readTable, saveTable, sizesFor, winner } from './memory/memoryTable.js';
import { ROUNDS, readShow, saveShow } from './memory/show/showPlan.js';
import { OLDER_WORDS } from './olderWords.js';
import scene from '../../assets/game-scenes/askia-memory-treehouse.webp';
import './memory/memory.css';

// The trick between two boards. If it cannot be fetched, the cards simply go on.
function NoShow({ onNext }) {
  useEffect(() => { onNext(); }, [onNext]);
  return null;
}
const MemoryShow = lazy(() => import('./memory/show/MemoryShow.jsx').catch(() => ({ default: NoShow })));

const ASKIA_MEMORY_LEVELS = [
  { id: 'askia-friends', name: 'Meet the Friends', emojis: ['🦕', '🚀', '🚒'] },
  { id: 'askia-stars', name: 'Star Pairs', emojis: ['🦕', '🚀', '🚒', '⭐️'] },
  { id: 'askia-nature', name: 'Nature Friends', emojis: ['🌿', '🥚', '🦕', '⭐️'] },
  { id: 'askia-rescue', name: 'Rescue Pairs', emojis: ['🚒', '🐶', '🐱', '🚀', '🦕'] },
  { id: 'askia-dino', name: 'Dino Challenge', emojis: ['🦕', '🚀', '🚒', '⭐️', '🦖', '🥚'] },
];
const WON = 'You matched them all. Fantastic memory!';
const PROMPT = 'Find the matching pairs.';
const NAMES = { amari: 'Amari', askia: 'Askia' };
const newSeed = () => {
  const value = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(value);
  else value[0] = Math.floor(Math.random() * 0xffffffff);
  return value[0] || 1;
};

// The old bookmark had no size: it was always the theme's own board.
const resumeDeal = (key, theme) => readSession(key, (saved) => {
  const size = saved?.size ?? theme.emojis.length;
  if (!Number.isInteger(size) || size < 2 || size > 18) return null;
  const session = memorySession(playLevel(theme, size, saved.seed), saved);
  return session && { ...session, size };
});

function MemoryPlay({ onBack, playSfx, soundOn, onToggleSound, speak, cancelNarration, onCelebrate, onGameEvent, playerId, littleMode = false, onPhaseChange }) {
  const levels = littleMode ? ASKIA_MEMORY_LEVELS : MEMORY_LEVELS;
  const slot = littleMode ? 'little_pairs' : 'pairs';
  const progress = () => getGameLevel(playerId, 'memory', levels.length, getMemoryStorage());
  const [table, setTable] = useState(() => readTable(playerId, littleMode));
  const [start] = useState(() => {
    const saved = progress();
    const index = littleMode ? saved.current : readMemoryResume(playerId, levels.length, saved.unlocked);
    const theme = levels[index];
    const half = table.two ? null : resumeDeal(`${playerId}_${slot}_bookmark_v1`, theme);
    const seed = half?.seed ?? newSeed();
    const size = half?.size ?? table.size ?? defaultSize(theme);
    return { index, seed, size, half, deck: half?.deck ?? buildSeededMemoryDeck(playLevel(theme, size, seed), seed) };
  });
  const [game, setGame] = useState(() => ({ index: start.index, seed: start.seed, size: start.size, deck: start.deck,
    open: start.half?.open != null ? [start.half.open] : [], moves: start.half?.moves ?? 0, turn: playerId, scores: { amari: 0, askia: 0 } }));
  const [resume, setResume] = useState(start.index);
  const [peek, setPeek] = useState(start.half?.peek ? 'used' : 'ready');
  const [done, setDone] = useState(null);
  const [choosing, setChoosing] = useState(false);
  // The show: he comes back to it if he left before his trick was done. A board he has begun comes first.
  const [show, setShow] = useState(() => !table.two && !start.half?.moves && start.half?.open == null && readShow(playerId).turn === 'trick');
  const [round, setRound] = useState(0);
  const { showHint, touch } = useRoundHint({ demo: !start.half });
  const { index, deck, open, seed } = game;
  const theme = levels[index];
  const pairs = deck.length / 2;
  const found = deck.filter((card) => card.matched).length / 2;
  const difficulty = littleMode ? 'starter' : ['starter', 'growing', 'challenge'][Math.min(index, 2)];
  const hints = useRef(start.half?.peek ? 1 : 0);
  const seconds = useRef(start.half?.seconds ?? 0);
  const timers = useRef([]);
  const awarded = useRef(false);
  const finished = useRef(false);
  const diagnostics = useRef({ level: index, seed, difficulty });

  const say = (text) => {
    if (soundOn && getOfflineVoiceClip(text)) speak(text, { premium: false, segments: [text] });
    else if (soundOn && Object.values(OLDER_WORDS).includes(text)) speak(text);
  };
  const later = (run, ms) => timers.current.push(setTimeout(run, ms));

  useEffect(() => () => { timers.current.forEach(clearTimeout); cancelNarration?.(); }, [cancelNarration]);
  useEffect(() => { if (!soundOn) cancelNarration?.(); }, [cancelNarration, soundOn]);
  useEffect(() => {
    if (!show) say(PROMPT);
    // Said once, as the first cards land.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { onPhaseChange?.(done && !show && (done.two || littleMode || done.saved) ? 'done' : 'play'); }, [done, littleMode, onPhaseChange, show]);
  useEffect(() => {
    diagnostics.current = { level: index, seed, difficulty };
    recordGameDiagnostic('memory', 'start', diagnostics.current);
    recordGameDiagnostic('memory', 'scene', diagnostics.current);
  }, [difficulty, index, seed]);
  useEffect(() => () => { if (!finished.current) recordGameDiagnostic('memory', 'leave', diagnostics.current); }, []);
  useEffect(() => {
    if (done || choosing || show) return undefined;
    const timer = setInterval(() => { seconds.current += 1; }, 1000);
    return () => clearInterval(timer);
  }, [done, choosing, show]);
  useEffect(() => {
    if (peek !== 'showing') return undefined;
    const timer = setTimeout(() => setPeek('used'), 2500);
    return () => clearTimeout(timer);
  }, [peek]);
  useEffect(() => {
    // A shared game never overwrites the child's own half-finished board.
    if (table.two || show) return;
    if (done) {
      if (littleMode || done.saved) storeBookmark(playerId, slot, null);
      return;
    }
    const matched = [...new Set(deck.filter((c) => c.matched).map((c) => c.emoji))];
    storeBookmark(playerId, slot, { id: theme.id, seed, size: game.size, pairs: matched, moves: game.moves, seconds: seconds.current,
      open: open.length === 1 ? open[0] : null, peek: peek !== 'ready' });
  }, [deck, done, game.moves, game.size, littleMode, open, peek, playerId, seed, show, slot, table.two, theme.id]);

  const deal = (nextIndex, nextTable = table) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    cancelNarration?.();
    const next = levels[nextIndex];
    const nextSeed = newSeed();
    const size = nextTable.size ?? defaultSize(next);
    if (nextIndex === index) recordGameDiagnostic('memory', 'replay', { level: nextIndex, seed: nextSeed, difficulty });
    if (littleMode) safeSaveMemoryGameLevel(playerId, nextIndex, Math.max(progress().unlocked, nextIndex), getMemoryStorage());
    hints.current = 0;
    seconds.current = 0;
    awarded.current = false;
    finished.current = false;
    setGame({ index: nextIndex, seed: nextSeed, size, deck: buildSeededMemoryDeck(playLevel(next, size, nextSeed), nextSeed),
      open: [], moves: 0, turn: playerId, scores: { amari: 0, askia: 0 } });
    setPeek('ready');
    setDone(null);
    setChoosing(false);
    playSfx('card-flip');
    if (nextTable.two) later(() => say(OLDER_WORDS[`${playerId}Turn`]), 200);
  };

  const commit = (result) => {
    const saved = completeMemoryRun(playerId, levels, result.index, resume, result.id, boardMoves(result.moves, result.pairs, levels[result.index].emojis.length));
    if (!saved.persisted) { setDone({ ...result, saved: false }); return; }
    setResume(saved.resumeIndex);
    setDone({ ...result, saved: true });
    finished.current = true;
    if (awarded.current) return;
    awarded.current = true;
    if (saved.awardedStars > 0) onCelebrate(getPraise(), saved.awardedStars * 4, 300);
    const firstTry = result.moves === result.pairs && hints.current === 0;
    recordGameDiagnostic('memory', 'complete', { ...diagnostics.current, correct: true, firstAttempt: firstTry, hints: hints.current });
    onGameEvent?.('memory', 'level_completed', {
      skill: 'working-memory', item: result.id, response: `${result.pairs}/${result.pairs}`, correct: true,
      firstAttempt: firstTry, independent: firstTry, difficulty: ['starter', 'growing', 'challenge'][Math.min(result.index, 2)],
      moves: result.moves, seconds: result.seconds,
    });
    if (result.pairs !== levels[result.index].emojis.length) return;
    const best = loadSaved(`${playerId}_memory_best`, {});
    if (!best[result.id] || result.seconds < best[result.id]) saveSafe(`${playerId}_memory_best`, { ...best, [result.id]: result.seconds });
  };

  const finish = (moves, scores) => {
    playSfx('complete');
    const result = { index, id: theme.id, moves, pairs, seconds: seconds.current };
    if (table.two) {
      const best = winner(scores);
      finished.current = true;
      setDone({ ...result, two: true, best });
      say(OLDER_WORDS[best ? `${best}Wins` : 'bothWin']);
      return;
    }
    saveShow(playerId, { ...readShow(playerId), turn: 'trick' });
    say(WON);
    if (littleMode) {
      finished.current = true;
      setDone(result);
      const next = Math.min(index + 1, levels.length - 1);
      safeSaveMemoryGameLevel(playerId, next, Math.max(progress().unlocked, next), getMemoryStorage());
      onCelebrate(getPraise(), 6, 300);
      return;
    }
    commit(result);
  };

  const flip = (at) => {
    touch();
    if (done || peek === 'showing') return;
    if (game.deck[at].matched) { playSfx('pop'); say(`You matched the ${memoryCardLabel(game.deck[at].emoji, theme.id)} pair.`); return; }
    // A tap while two different cards are showing hides them straight away.
    let { deck: cards, open: up, turn } = game;
    if (up.length === 2) {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      cards = cards.map((card, i) => (up.includes(i) ? { ...card, flipped: false } : card));
      if (table.two) turn = other(turn);
      up = [];
    }
    const card = cards[at];
    if (card.flipped) { say(`You found the ${memoryCardLabel(card.emoji, theme.id)}. Remember where it is.`); return; }
    playSfx('card-flip');
    cards = cards.map((item, i) => (i === at ? { ...item, flipped: true } : item));
    up = [...up, at];
    const name = memoryCardLabel(card.emoji, theme.id);
    if (up.length < 2) {
      setGame({ ...game, deck: cards, open: up, turn });
      say(`You found the ${name}. Remember where it is.`);
      return;
    }
    const moves = game.moves + 1;
    const same = cards[up[0]].emoji === card.emoji;
    recordGameDiagnostic('memory', 'answer', { ...diagnostics.current, correct: same, hints: hints.current });
    if (same) {
      cards = cards.map((item, i) => (up.includes(i) ? { ...item, matched: true } : item));
      const scores = table.two ? { ...game.scores, [turn]: game.scores[turn] + 1 } : game.scores;
      setGame({ ...game, deck: cards, open: [], moves, turn, scores });
      later(() => playSfx('sparkle'), 150);
      say(`You matched the ${name} pair.`);
      if (littleMode && !table.two) onCelebrate(getPraise(), 4, 200);
      if (cards.every((item) => item.matched)) later(() => finish(moves, scores), 700);
      return;
    }
    setGame({ ...game, deck: cards, open: up, moves, turn });
    say(`You found the ${name}. Remember where it is.`);
    later(() => {
      setGame((now) => ({ ...now, open: [], turn: table.two ? other(now.turn) : now.turn,
        deck: now.deck.map((item, i) => (up.includes(i) ? { ...item, flipped: false } : item)) }));
      playSfx('swish');
      if (table.two) say(OLDER_WORDS[`${other(turn)}Turn`]);
    }, 1600);
  };

  const help = () => {
    touch();
    if (done || peek === 'showing' || open.length) return;
    hints.current += 1;
    recordGameDiagnostic('memory', 'hint', { ...diagnostics.current, hintType: 'peek', hints: hints.current });
    setPeek('showing');
    say(memoryStrategy(pairs, readMemoryPassport(playerId, levels)[theme.id]));
  };

  const setSize = (size) => {
    const next = { ...table, size };
    setTable(next);
    saveTable(playerId, next);
    deal(index, next);
  };
  const toggleTwo = () => {
    const next = { ...table, two: !table.two };
    setTable(next);
    saveTable(playerId, next);
    deal(index, next);
  };

  const unlocked = Math.max(progress().unlocked, resume, index);
  const items = levels.map((item, i) => ({
    id: i, label: item.name, locked: i > unlocked, current: i === index,
    art: <img src={cardArt(item.emojis[0], item.id)?.src} alt="" />,
  }));
  const nextIndex = index < levels.length - 1 ? index + 1 : index;
  // The arrow after a board: first a trick on the stage, then the next board.
  const toShow = () => {
    cancelNarration?.();
    timers.current.forEach(clearTimeout);
    setRound(0);
    setShow(true);
  };
  const toCards = useRef(null);
  useEffect(() => {
    toCards.current = () => {
      setShow(false);
      if (done) deal(nextIndex);
      say(PROMPT);
    };
  });
  const leaveShow = useCallback(() => toCards.current(), []);
  const busy = open.length === 2;
  const miss = busy ? open : [];

  return <main className="ob-game mm" data-board-focus="" data-memory-theme={theme.id} data-two={table.two || undefined} style={{ '--scene': `url("${scene}")` }}>
    <PlayBar onBack={onBack} backLabel={littleMode ? 'Back to home' : 'Back to Thinking & Play'} soundOn={soundOn} onToggleSound={onToggleSound}
      tools={!show && <>
        <BarButton label="Show me" word="Help" onClick={help}><Hand aria-hidden="true" /></BarButton>
        <BarButton label={table.two ? 'One player' : 'Two players, Amari and Askia'} word="Two" aria-pressed={table.two} onClick={toggleTwo}>
          <span className="mm-pairfaces" aria-hidden="true"><img src={FACES.amari} alt="" /><img src={FACES.askia} alt="" /></span>
        </BarButton>
        <BarButton label="Choose cards" word="Cards" onClick={() => setChoosing(true)}><Grid2x2 aria-hidden="true" /></BarButton>
      </>}>
      {show ? <Dots total={ROUNDS} done={round} label={`${round} of ${ROUNDS} rounds`} /> : table.two ? <div className="mm-faces" role="status" aria-label={`${NAMES[game.turn]}’s turn`}>
        {['amari', 'askia'].map((who) => <span key={who} className="mm-face" data-player={who} data-turn={game.turn === who || undefined}>
          <img src={FACES[who]} alt={NAMES[who]} /><b>{game.scores[who]}</b>
        </span>)}
      </div> : <Dots total={pairs} done={found} label={`${found} of ${pairs} pairs`} />}
    </PlayBar>
    {show && <Suspense fallback={<div className="mm-table" />}>
      <MemoryShow playerId={playerId} little={littleMode} soundOn={soundOn} playSfx={playSfx} onCelebrate={onCelebrate}
        onGameEvent={onGameEvent} onRound={setRound} onNext={leaveShow} />
    </Suspense>}
    {!show && <MemoryTable key={seed} themeId={theme.id} deck={deck} showAll={peek === 'showing'} miss={miss} won={!!done} onFlip={flip} />}
    {done && !show && <>
      <Confetti />
      {done.saved === false && !done.two && !littleMode && <p role="alert" className="mm-alert">Not saved yet</p>}
      <div className="mm-end">
        {done.two && (done.best ? <img src={FACES[done.best]} alt={`${NAMES[done.best]} wins`} /> : <><img src={FACES.amari} alt="Amari" /><img src={FACES.askia} alt="Askia" /></>)}
        {done.saved === false && !done.two && !littleMode
          ? <button type="button" className="ob-next" aria-label="Retry saving this board" onClick={() => commit(done)}><Save aria-hidden="true" />Save</button>
          : done.two
            ? <button type="button" className="ob-next" aria-label="Play again" onClick={() => deal(index)}><RotateCcw aria-hidden="true" /></button>
            : <button type="button" className="ob-next" data-keep-going="" aria-label="Next" onClick={toShow}>
              <ArrowRight aria-hidden="true" />
            </button>}
      </div>
    </>}
    {choosing && <PictureRow label="Choose cards" items={items} onClose={() => setChoosing(false)} onPick={(i) => deal(i)}
      extra={<div className="mm-sizes" role="group" aria-label="How many pairs">
        {sizesFor(littleMode).map((size) => <button key={size} type="button" className="mm-size" aria-label={`${size} pairs`} aria-pressed={size === pairs} onClick={() => setSize(size)}>
          <span style={{ '--n': Math.ceil(Math.sqrt(size * 2)) }} aria-hidden="true">{Array.from({ length: size * 2 }, (_, i) => <i key={i} />)}</span>
          <b aria-hidden="true">{size}</b>
        </button>)}
      </div>} />}
    <HandHint show={showHint && !show && !done && !choosing && !busy && peek !== 'showing'} mode="tap" from={() => document.querySelector('.mm-card:not([data-up])')} />
  </main>;
}

export default function MemoryMatch(props) {
  return <MemoryPlay key={props.playerId} {...props} />;
}
