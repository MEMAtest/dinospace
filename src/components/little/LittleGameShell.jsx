import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import {readSession,shadowSession} from '../../data/matchingSession.js';
import {storeBookmark} from '../../data/mathsBookmark.js';
import { readRound, saveRound } from '../../data/roundBookmark.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { getPraise } from '../../utils.js';
import { STICKERS } from '../../data/index.js';
import { LEARNING_WORLDS } from '../../data/learningWorlds.js';
import { LITTLE_LEVELS, LITTLE_LEVEL_GOALS, LITTLE_LINES, levelRounds, starsForMistakes } from '../../data/littleGames.js';
import { getLittleLevel, recordLittleResult, startLevelFor } from '../../data/littleProgress.js';
import {
  activePairLevelAfterResult, commitPairLittleResult, getPairLittleStorage, getPendingPairLittleRewardReceipts, markPairLittleRewardReceiptClaimed, pairRunActionLabel, readPairLittleProgress,
} from '../../data/pairLittleProgress.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { GameBackButton } from '../shared/Navigation.jsx';
import { RewardSticker } from '../shared/StickerArt.jsx';
import { artUrl } from './littleArt.js';
import './littleFlow.css';

// One predictable flow for every little-explorer game:
//   start card (big ▶, level dots, instructions spoken)
//   → rounds on a star track (the game reports mistakes; there is no failing)
//   → finish card: 1–3 stars, level up with what it unlocked, any new
//     sticker, then Again / Next game / Home.
// The child's level is saved per game, so the games grow with them.

export const BigRoundButton = ({ keepGoing, onClick, label, children, tone = 'bg-white text-slate-800', size = 'h-16 w-16', className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    data-keep-going={keepGoing}
    className={`grid ${size} shrink-0 place-items-center rounded-full border-4 border-white/80 shadow-[0_6px_0_rgba(15,23,42,.18)] transition hover:-translate-y-0.5 active:translate-y-1 active:shadow-none ${tone} ${className}`}
  >
    {children}
  </button>
);

const RoundTrack = ({ total, done }) => (
  <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 sm:gap-2.5" role="progressbar" aria-label="Rounds done" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
    {Array.from({ length: total }, (_, index) => (
      <span
        key={index}
        className={`grid h-7 w-7 place-items-center rounded-full border-2 text-sm transition-all duration-300 sm:h-9 sm:w-9 sm:text-lg ${
          index < done
            ? 'scale-100 border-amber-300 bg-amber-300 shadow-[0_0_14px_rgba(252,211,77,.8)]'
            : index === done
              ? 'scale-110 border-white bg-white/90'
              : 'border-white/70 bg-white/25'
        }`}
        aria-hidden="true"
      >
        {index < done ? '⭐' : index === done ? '🚀' : ''}
      </span>
    ))}
  </div>
);

// Level shown as filled dots, so a non-reader can see it grow.
export const LevelDots = ({ level, total, className = '' }) => (
  <div className={`flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 shadow ${className}`} aria-label={`Level ${level + 1} of ${total}`}>
    {Array.from({ length: total }, (_, index) => (
      <span key={index} className={`h-4 w-4 rounded-full border-2 border-amber-500 ${index <= level ? 'bg-amber-400' : 'bg-white'}`} />
    ))}
  </div>
);

const PairLevelSelector = ({ enabled, level, highestLevel, minimumLevel, onSelect, compact = false, showRange = false }) => {
  if (!enabled) return null;
  return (
    <div role="group" aria-label="Unlocked practice levels" className={`w-full max-w-md rounded-2xl bg-white/80 shadow ${compact ? 'p-2' : 'p-3'}`}>
      <p className={`${compact ? 'mb-1 text-sm' : 'mb-2'} font-black text-slate-800`}>Choose an unlocked level to play or practise</p>
      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: highestLevel - minimumLevel + 1 }, (_, offset) => {
          const index = minimumLevel + offset;
          return (
          <button
            key={index}
            type="button"
            aria-label={`Practice level ${index + 1}`}
            aria-pressed={level === index}
            onClick={() => onSelect(index)}
            className={`min-h-12 min-w-14 rounded-xl border-2 px-3 font-black shadow ${level === index ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-indigo-300 bg-white text-indigo-950'}`}
          >
            {index + 1}
          </button>
          );
        })}
      </div>
      {!compact && <p className="mt-2 text-sm font-bold text-slate-700">{showRange ? (minimumLevel === highestLevel ? `Your available level: ${minimumLevel + 1}.` : `Your available levels: ${minimumLevel + 1}–${highestLevel + 1}.`) : `Available through Level ${highestLevel + 1}.`}</p>}
    </div>
  );
};

const RoundSlot = ({ render, ...roundProps }) => render(roundProps);

const LittleGameShell = ({
  gameId,
  title,
  intro,
  startArt,
  renderStart,
  renderUnlock,
  backgroundArtName,
  backgroundArtPortrait,
  playFullBleed = false,
  background = 'from-sky-300 via-sky-200 to-emerald-200',
  playerId,
  playerName,
  bigKid,
  points = 0,
  speak,
  playSfx,
  soundOn,
  onToggleSound,
  onBack,
  onCelebrate,
  onGameEvent,
  onNextGame,
  relatedGame,
  onLaunchGame,
  onPhaseChange,
  registerDirty,
  pairSafeProgress = false,
  compactStart = false,
  compactDone = false,
  focusedControls = false,
  visibleBack = false,
  manualNext = false,
  manualNextPrompt = 'Great counting! Ready for the next rocket?',
  manualNextReviewLabel = 'Fuel count review',
  finishLine = LITTLE_LINES.finish,
  resumeDraft = null,
  children,
}) => {
  const levels = LITTLE_LEVELS[gameId];
  const minimumPairLevel = pairSafeProgress ? startLevelFor(bigKid) : 0;
  const [initialPairProgress] = useState(() => (pairSafeProgress
    ? readPairLittleProgress(playerId, gameId, bigKid, getPairLittleStorage())
    : null));
  const [level, setLevel] = useState(() => (pairSafeProgress
    ? initialPairProgress.level
    : getLittleLevel(playerId, gameId, bigKid)));
  const [highestLevel, setHighestLevel] = useState(() => (pairSafeProgress ? initialPairProgress.level : 0));
  const [pairSaveWarning, setPairSaveWarning] = useState(() => (
    pairSafeProgress && !initialPairProgress.ok
      ? 'Saved progress could not be read safely. You can play, but this result will stay unsaved until Retry succeeds.'
      : ''
  ));
  const config = levels[level];
  const rounds = levelRounds(gameId, config);
  const [phase, setPhase] = useState('start');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [focusRoundTarget, setFocusRoundTarget] = useState(false);
  const heldActionRef = useRef(null);
  const [round, setRound] = useState(0);
  const [playId, setPlayId] = useState(0);
  const [playOrdinal, setPlayOrdinal] = useState(0);
  const [result, setResult] = useState(null);
  const [startPoints, setStartPoints] = useState(points);
  const [finishArt, setFinishArt] = useState(null);
  const [roundComplete, setRoundComplete] = useState(null);
  const [pendingResult, setPendingResult] = useState(null);
  const advanceTimer = useRef(null);
  const speechTimers = useRef([]);
  const mistakesRef = useRef(0);
  // Rounds may report completion more than once (re-renders, double taps);
  // only the first report for a round counts.
  const completedRoundRef = useRef(-1);
  const pendingResultRef = useRef(null);
  const transactionRef = useRef(null);
  const transactionCounterRef = useRef(0);
  const completedPlaysRef = useRef(initialPairProgress?.gameRecord?.plays || 0);
  const runsSinceSaveRef = useRef(0);
  const rewardedTransactionsRef = useRef(new Set());
  const [restoredDinoReward, setRestoredDinoReward] = useState(() => {
    const entry = initialPairProgress?.ok && ['dino', 'dinojigsaw'].includes(gameId) ? initialPairProgress.gameRecord : null;
    return entry?.pairRewardPoints > 0 && entry.pairTransactionId
      ? { points: entry.pairRewardPoints, transactionId: entry.pairTransactionId }
      : null;
  });
  const attemptedDinoRecoveryRef = useRef(false);
  const shadowDrainBusyRef = useRef(false);
  const shadowClaimBusyRef = useRef(false);
  const shadowStartBusyRef = useRef(false);
  const [shadowRewardPending, setShadowRewardPending] = useState(false);
  const restoreDinoReward = useCallback(() => {
    if (!restoredDinoReward) return;
    const claimed = onCelebrate?.(finishLine, restoredDinoReward.points, 0, gameId, {
      quiet: true, rewardToken: rewardClaimToken(gameId, `little:${restoredDinoReward.transactionId}`),
    });
    if (!claimed?.persisted) {
      setPairSaveWarning(gameId === 'dinojigsaw'
        ? 'Your completed puzzle is safe. Its reward is waiting to be confirmed. Retry before starting another puzzle.'
        : 'Your completed dinosaur search is safe. Its reward is waiting to be confirmed. Retry before starting another search.');
      return;
    }
    setRestoredDinoReward(null);
    setPairSaveWarning('');
  }, [finishLine, gameId, onCelebrate, restoredDinoReward]);

  const claimShadowReceipt = useCallback(async (receipt) => {
    let claimed;
    try {
      claimed = await Promise.resolve(onCelebrate?.(finishLine, receipt.points, 0, 'shadowmatch', {
        quiet: true, rewardToken: rewardClaimToken('shadowmatch', receipt.id),
      }));
    } catch { claimed = null; }
    if (claimed?.persisted !== true) {
      setPairSaveWarning('Your Shadow Match result is saved. Its reward is waiting for confirmation; retry before continuing.');
      return false;
    }
    const marked = markPairLittleRewardReceiptClaimed(playerId, 'shadowmatch', bigKid, receipt.id, getPairLittleStorage());
    if (!marked.ok) {
      setPairSaveWarning('Your Shadow Match reward was confirmed, but its saved marker still needs a retry.');
      return false;
    }
    return true;
  }, [bigKid, finishLine, onCelebrate, playerId]);

  const drainShadowReceipts = useCallback(async () => {
    if (!pairSafeProgress || gameId !== 'shadowmatch' || shadowDrainBusyRef.current) return false;
    shadowDrainBusyRef.current = true;
    setShadowRewardPending(true);
    try {
      const loaded = getPendingPairLittleRewardReceipts(playerId, gameId, bigKid, getPairLittleStorage());
      if (!loaded.ok) {
        setPairSaveWarning('Saved Shadow Match rewards could not be checked. Retry before playing another level.');
        return false;
      }
      setLevel((selectedLevel) => Math.max(minimumPairLevel, Math.min(selectedLevel, loaded.level)));
      setHighestLevel(loaded.level);
      for (const receipt of loaded.receipts) {
        if (!await claimShadowReceipt(receipt)) return false;
      }
      setPairSaveWarning('');
      return true;
    } finally {
      shadowDrainBusyRef.current = false;
      setShadowRewardPending(false);
    }
  }, [bigKid, claimShadowReceipt, gameId, minimumPairLevel, pairSafeProgress, playerId]);

  const [shadowDraft] = useState(()=>gameId==='shadowmatch'
    ? readSession(playerId+'_shadows_bookmark_v1',value=>shadowSession(config,value)) : null);
  // Rocket Builder's lessons sit behind its own workshop, so they keep a menu.
  const savesRounds = !['shadowmatch', 'rocketbuilder'].includes(gameId);
  const markedRound = savesRounds && phase === 'start' ? readRound(playerId, gameId, level, rounds) : null;
  // A half-built picture wins unless the child had already moved past it.
  const savedRound = resumeDraft && phase === 'start' && resumeDraft.round >= (markedRound?.round ?? 0) ? resumeDraft : markedRound;
  const opensInPlay = gameId === 'shadowmatch' || (!bigKid && savesRounds && !restoredDinoReward && !pairSaveWarning);
  const entered = useRef(false);
  useEffect(()=>{
    if(!opensInPlay||entered.current) return;
    const timer=setTimeout(()=>{entered.current=true;void start(null,gameId==='shadowmatch'?shadowDraft:savedRound)},0);
    return ()=>clearTimeout(timer);
  });

  useEffect(() => {
    if (!restoredDinoReward || attemptedDinoRecoveryRef.current) return;
    const timer = setTimeout(() => {
      attemptedDinoRecoveryRef.current = true;
      restoreDinoReward();
    }, 0);
    return () => clearTimeout(timer);
  }, [restoredDinoReward, restoreDinoReward]);

  useEffect(() => { onPhaseChange?.(phase === 'save-error' ? 'play' : phase); }, [onPhaseChange, phase]);

  useEffect(() => {
    if (!registerDirty) return undefined;
    registerDirty(() => Boolean(pendingResultRef.current));
    return () => registerDirty(null);
  }, [registerDirty]);

  useEffect(() => () => {
    clearTimeout(advanceTimer.current);
    speechTimers.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (phase === 'start' && intro) {
      const timer = setTimeout(() => speak?.(intro), 350);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [intro, phase, speak]);

  const start = async (event, draft=null) => {
    if (pairSafeProgress && gameId === 'shadowmatch') {
      if (shadowStartBusyRef.current || shadowDrainBusyRef.current) return;
      shadowStartBusyRef.current = true;
      setShadowRewardPending(true);
      const ready = await drainShadowReceipts();
      shadowStartBusyRef.current = false;
      setShadowRewardPending(false);
      if (!ready) {
        setPhase('start');
        return;
      }
    }
    playSfx?.('launch');
    clearTimeout(advanceTimer.current);
    speechTimers.current.forEach(clearTimeout);
    completedRoundRef.current = -1;
    mistakesRef.current = draft?.mistakes ?? 0;
    setStartPoints(points);
    setResult(null);
    setFinishArt(null);
    setRoundComplete(null);
    if (pairSafeProgress) {
      setPlayOrdinal(completedPlaysRef.current + runsSinceSaveRef.current);
      runsSinceSaveRef.current += 1;
      transactionCounterRef.current += 1;
      transactionRef.current = globalThis.crypto?.randomUUID?.()
        || `${gameId}-${playerId || 'child'}-${Date.now()}-${transactionCounterRef.current}`;
      rewardedTransactionsRef.current.delete(transactionRef.current);
    }
    setFocusRoundTarget(gameId === 'firerescue' && event?.detail === 0);
    setRound(draft?.round ?? 0);
    setPlayId((id) => id + 1);
    setPhase('play');
  };

  const mistake = useCallback(() => {
    mistakesRef.current += 1;
    if (savesRounds) saveRound(playerId, gameId, { level, round, mistakes: mistakesRef.current });
  }, [gameId, level, playerId, round, savesRounds]);

  // Leaving or refreshing brings the child back to this round.
  useEffect(() => {
    if (phase !== 'play' || !savesRounds) return;
    // A finished round is safe too: come back at the one after it.
    const next = roundComplete ? Math.min(round + 1, rounds - 1) : round;
    saveRound(playerId, gameId, { level, round: next, mistakes: mistakesRef.current });
  }, [gameId, level, phase, playerId, round, roundComplete, rounds, savesRounds]);

  const showSavedResult = useCallback(async (pending, saved) => {
    if (rewardedTransactionsRef.current.has(pending.transactionId)) return;
    if (pairSafeProgress && gameId === 'shadowmatch' && saved.rewardReceipt && !saved.rewardReceipt.claimed) {
      if (shadowClaimBusyRef.current) return;
      shadowClaimBusyRef.current = true;
      pendingResultRef.current = pending;
      setPendingResult(pending);
      setPairSaveWarning('Your Shadow Match result is saved. Confirm its reward to finish safely.');
      setPhase('save-error');
      const confirmed = await claimShadowReceipt(saved.rewardReceipt);
      shadowClaimBusyRef.current = false;
      if (!confirmed) return;
    }
    if (['dino', 'dinojigsaw'].includes(gameId) && saved.rewardPoints > 0) {
      const claimed = onCelebrate?.(finishLine, saved.rewardPoints, 0, gameId, {
        rewardToken: rewardClaimToken(gameId, `little:${pending.transactionId}`),
      });
      if (!claimed?.persisted) {
        pendingResultRef.current = pending;
        setPendingResult(pending);
        setPairSaveWarning(gameId === 'dinojigsaw'
          ? 'Your puzzle result is saved, but its reward is not confirmed yet. Retry to finish safely.'
          : 'Your dinosaur result is saved, but its reward is not confirmed yet. Retry to finish safely.');
        setPhase('save-error');
        return;
      }
    }
    rewardedTransactionsRef.current.add(pending.transactionId);
    pendingResultRef.current = null;
    setPendingResult(null);
    if(gameId==='dinojigsaw') storeBookmark(playerId,'jigsaw'+level,null);
    if(gameId==='shadowmatch') storeBookmark(playerId,'shadows',null);
    saveRound(playerId, gameId, null);
    setPairSaveWarning('');
    setResult({ stars: pending.stars, ...saved });
    setHighestLevel(saved.level);
    setLevel(pairSafeProgress ? activePairLevelAfterResult(saved) : saved.level);
    completedPlaysRef.current = saved.plays;
    runsSinceSaveRef.current = 0;
    playSfx?.(saved.levelUp ? 'levelup-big' : 'complete');
    onGameEvent?.(gameId, 'level_completed');
    if (saved.rewardPoints > 0 && !['dino', 'dinojigsaw', 'shadowmatch'].includes(gameId)) onCelebrate?.(finishLine, saved.rewardPoints, 0, gameId);
    speak?.(finishLine);
    if (saved.levelUp) speechTimers.current.push(setTimeout(() => speak?.(LITTLE_LINES.levelUp), 2200));
    setPhase('done');
  }, [level, claimShadowReceipt, finishLine, playerId, gameId, onCelebrate, onGameEvent, pairSafeProgress, playSfx, setLevel, speak]);

  const commitPendingResult = useCallback((pending) => {
    const saved = commitPairLittleResult({
      playerId,
      gameId,
      bigKid,
      stars: pending.stars,
      expectedLevel: pending.highestLevel,
      playedLevel: pending.playedLevel,
      transactionId: pending.transactionId,
    });
    if (!saved.ok) {
      pendingResultRef.current = pending;
      setPendingResult(pending);
      setPairSaveWarning(saved.reason === 'record-invalid' || saved.reason === 'game-record-invalid' || saved.reason === 'record-unreadable'
        ? 'Saved progress could not be read safely, so it was left untouched. Try again after storage is available.'
        : 'Your result could not be saved yet. It is still here; try saving again.');
      setPhase('save-error');
      return false;
    }
    showSavedResult(pending, saved);
    return true;
  }, [bigKid, gameId, playerId, showSavedResult]);

  const finish = useCallback((review = null) => {
    const stars = starsForMistakes(mistakesRef.current);
    if (pairSafeProgress) {
      const pending = pendingResultRef.current || {
        stars,
        level,
        playedLevel: level,
        highestLevel,
        transactionId: transactionRef.current || `${gameId}-${playerId || 'child'}-${Date.now()}-finish`,
        review,
      };
      commitPendingResult(pending);
      return;
    }
    const saved = recordLittleResult(playerId, gameId, bigKid, stars);
    saveRound(playerId, gameId, null);
    setResult({ stars, ...saved });
    setLevel(saved.level);
    playSfx?.(saved.levelUp ? 'levelup-big' : 'complete');
    onGameEvent?.(gameId, 'level_completed');
    onCelebrate?.(finishLine, stars * 2 + 2, 0, gameId);
    speak?.(finishLine);
    if (saved.levelUp) speechTimers.current.push(setTimeout(() => speak?.(LITTLE_LINES.levelUp), 2200));
    setPhase('done');
  }, [bigKid, commitPendingResult, finishLine, gameId, highestLevel, level, onCelebrate, onGameEvent, pairSafeProgress, playSfx, playerId, speak]);

  const retrySavingResult = () => {
    if (pendingResultRef.current) commitPendingResult(pendingResultRef.current);
  };

  const advanceHeldRound = (event = { detail: 1 }) => {
    if (!roundComplete) return;
    setRoundComplete(null);
    if (round + 1 >= rounds) {
      finish(roundComplete.review);
      return;
    }
    if (!pairSafeProgress) onCelebrate?.(null, 1, 0, gameId, { quiet: true });
    completedRoundRef.current = -1;
    setFocusRoundTarget(gameId === 'firerescue' && event.detail === 0);
    setRound((value) => value + 1);
  };

  const complete = useCallback(({ praise = true, delay = 1400, art, review, firstAttempt = true, independent = true, hints = 0, focusNext = false } = {}) => {
    if (completedRoundRef.current === round) return;
    completedRoundRef.current = round;
    if (art) setFinishArt(art);
    playSfx?.('success');
    onGameEvent?.(gameId, 'answer_correct', { correct: true, firstAttempt, independent, hints, skill: gameId, item: `round-${round + 1}`, difficulty: 'starter', masteryEligible: false });
    if (praise) speak?.(getPraise());
    if (manualNext) {
      setRoundComplete({ art: art || null, review: review || null, focusNext });
      return;
    }
    advanceTimer.current = setTimeout(() => {
      if (round + 1 >= rounds) {
        finish(review);
      } else {
        if (!pairSafeProgress) onCelebrate?.(null, 1, 0, gameId, { quiet: true });
        setRound((value) => value + 1);
      }
    }, delay);
  }, [finish, gameId, manualNext, onCelebrate, onGameEvent, pairSafeProgress, playSfx, round, rounds, speak]);

  useEffect(() => {
    if (roundComplete?.focusNext && !optionsOpen) heldActionRef.current?.focus();
  }, [optionsOpen, roundComplete]);

  // A three-year-old should not have to find and read a button to carry on.
  // The picture stays up long enough to enjoy, then the next round begins.
  const latestAdvance = useRef(null);
  useEffect(() => { latestAdvance.current = advanceHeldRound; });
  const flowsOn = !bigKid && manualNext && phase === 'play' && Boolean(roundComplete) && !optionsOpen;
  useEffect(() => {
    if (!flowsOn) return undefined;
    const timer = setTimeout(() => latestAdvance.current?.(), 3200);
    return () => clearTimeout(timer);
  }, [flowsOn]);

  const newStickers = phase === 'done'
    ? STICKERS.filter((sticker) => sticker.points > startPoints && sticker.points <= points).slice(-1)
    : [];

  useEffect(() => {
    if (!newStickers.length) return undefined;
    const timer = setTimeout(() => speak?.(LITTLE_LINES.newSticker), result?.levelUp ? 4600 : 2200);
    return () => clearTimeout(timer);
  }, [newStickers.length, result?.levelUp, speak]);

  const backgroundArt = artUrl(backgroundArtName || `bg-${gameId}`);
  const closeOptions = () => setOptionsOpen(false);
  const openOptions = () => setOptionsOpen(true);
  const parentWorld = bigKid ? LEARNING_WORLDS.find(world => world.gameIds.includes(gameId)) : null;
  const backLabel = parentWorld ? `Back to ${parentWorld.title}` : 'Go home';
  const options = focusedControls ? [
    ...(opensInPlay && phase === 'play' && highestLevel > minimumPairLevel ?
      [{ label: 'Choose level', action: () => { closeOptions(); setPhase('start'); } }] : []),
    ...(pairSafeProgress && phase !== 'play' ? Array.from({ length: highestLevel - minimumPairLevel + 1 }, (_, offset) => {
      const index = minimumPairLevel + offset;
      return { label: `Level ${index + 1}`, description: LITTLE_LEVEL_GOALS[gameId]?.[index], button: 'Select level', action: () => { setLevel(index); closeOptions(); } };
    }) : []),
    ...((phase === 'start' || phase === 'play') && soundOn ? [{ label: 'Hear instructions', action: () => { closeOptions(); speak?.(intro); } }] : []),
    ...(phase === 'done' && onNextGame ? [{ label: 'Next game', action: onNextGame }] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); closeOptions(); } },
    { label: backLabel, action: onBack },
  ] : [];


  if (opensInPlay && phase === 'start' && !optionsOpen && !pairSaveWarning && !shadowRewardPending && !entered.current) {
    return <div className={`min-h-[100dvh] w-full bg-gradient-to-b ${background}`} aria-busy="true" />;
  }

  if (renderStart && phase === 'start' && !optionsOpen && !pairSaveWarning && !restoredDinoReward) {
    return renderStart({ level, config, start, openOptions, playId: playId + 1 });
  }

  return (
    <div
      className={`relative flex min-h-[100dvh] w-full flex-col ${visibleBack ? 'overflow-clip' : 'overflow-hidden'} bg-gradient-to-b ${background} bg-cover bg-center font-sans text-slate-800 select-none`}
      data-board-focus={focusedControls ? '' : undefined}
      data-pair-compact={compactStart || compactDone ? 'true' : undefined}
      data-little-game={gameId}
      data-little-phase={phase}
      style={backgroundArt && !backgroundArtPortrait ? { backgroundImage: `url(${backgroundArt})` } : undefined}
    >
      {backgroundArt && backgroundArtPortrait && (
        <picture className="pointer-events-none absolute inset-0">
          <source media="(max-aspect-ratio: 3/4)" srcSet={backgroundArtPortrait} />
          <img src={backgroundArt} alt="" className="h-full w-full object-cover" />
        </picture>
      )}
      {focusedControls && (!optionsOpen || visibleBack) && <header className={`little-focus-header${visibleBack ? ' game-back-bar' : ''}`}>
        {visibleBack && <GameBackButton onClick={optionsOpen ? closeOptions : onBack}
          label={optionsOpen ? `Back to ${title}` : parentWorld ? backLabel : 'Back to home'} />}
        {visibleBack ? <div className="min-w-0 flex-1">
          <h1>{title}</h1>
          {phase === 'play' && <p><Steps at={round + 1} of={rounds} label="Round" /></p>}
        </div> : <>
          <h1>{title}</h1>
          {phase === 'play' && <p><Steps at={round + 1} of={rounds} label="Round" /></p>}
        </>}
        {!optionsOpen && phase !== 'save-error' && <button type="button" className="focus-game-button" onClick={openOptions}><Cue kind="options">Options</Cue></button>}
      </header>}
      {focusedControls && optionsOpen && <main className="focus-game focus-game-body is-menu z-40">
        {!visibleBack && <header className="focus-game-heading"><h1>{title}</h1></header>}
        <FocusMenu choices={options} onBack={visibleBack ? undefined : closeOptions} />
      </main>}
      <div className={optionsOpen ? 'hidden' : 'contents'}>
      {!focusedControls && <header className="relative z-30 flex items-center gap-2 px-3 pb-2 pt-3 sm:gap-4 sm:px-6 sm:pt-4">
        <BigRoundButton onClick={onBack} label="Go home">
          <Home size={30} strokeWidth={2.6} />
        </BigRoundButton>
        {phase === 'play'
          ? <RoundTrack total={rounds} done={round} />
          : <h1 className={`min-w-0 flex-1 truncate text-center font-black text-white drop-shadow-[0_3px_0_rgba(15,23,42,.35)] ${['firerescue', 'ladder'].includes(gameId) ? 'rounded-2xl bg-slate-950/80 px-2 py-2 text-lg sm:text-3xl' : 'text-2xl sm:text-4xl'}`}>{title}</h1>}
        <BigRoundButton onClick={onToggleSound} label={soundOn ? 'Turn sound off' : 'Turn sound on'}>
          {soundOn ? <Volume2 size={28} strokeWidth={2.6} /> : <VolumeX size={28} strokeWidth={2.6} />}
        </BigRoundButton>
      </header>}

      {phase === 'start' && (
        <main className={`relative z-10 flex flex-1 flex-col items-center ${compactStart ? 'justify-start gap-2 px-4 pb-3 pt-2' : 'justify-center gap-5 px-4 pb-8'} text-center`}>
          {pairSaveWarning && <p role="alert" className="max-w-xl rounded-2xl border-2 border-amber-500 bg-amber-50 px-4 py-3 font-bold text-amber-950">{pairSaveWarning}</p>}
          {pairSafeProgress && gameId === 'shadowmatch' && shadowRewardPending && <p role="status" className="rounded-xl bg-white/90 px-4 py-2 font-bold text-slate-800">Checking saved dinosaur rewards…</p>}
          {pairSafeProgress && gameId === 'shadowmatch' && pairSaveWarning && <button type="button" onClick={() => void drainShadowReceipts()} disabled={shadowRewardPending} className="min-h-12 rounded-full border-2 border-white bg-amber-100 px-5 font-black text-amber-950">{shadowRewardPending ? 'Checking rewards…' : 'Retry reward confirmation'}</button>}
          {restoredDinoReward && <button type="button" onClick={restoreDinoReward} className="min-h-12 rounded-full border-4 border-white bg-lime-500 px-5 font-black text-slate-950">{gameId === 'dinojigsaw' ? 'Retry saved puzzle rewards' : 'Retry saved dinosaur rewards'}</button>}
          <div className={`pair-compact-start-hero w-full animate-bounce-slow ${compactStart ? 'relative h-40 max-w-[18rem]' : 'max-w-md'}`}>{startArt}</div>
          <PairLevelSelector enabled={pairSafeProgress && !focusedControls} level={level} highestLevel={highestLevel} minimumLevel={minimumPairLevel} showRange={gameId === 'shadowmatch'} onSelect={setLevel} />
          {!focusedControls && <LevelDots level={level} total={levels.length} />}
          <p className="max-w-md rounded-2xl bg-white/90 px-5 py-2 text-lg font-black text-slate-800 shadow-lg">{level < highestLevel ? 'Practice ' : ''}Level {level + 1} of {levels.length}: {LITTLE_LEVEL_GOALS[gameId]?.[level]}{pairSafeProgress && !compactStart ? `. Available through Level ${highestLevel + 1}.` : ''}</p>
          {focusedControls
            ? <button data-keep-going="cover" type="button" onClick={(event) => start(event, savedRound)} disabled={Boolean(restoredDinoReward) || (gameId === 'shadowmatch' && (shadowRewardPending || Boolean(pairSaveWarning)))} className="focus-game-button is-primary little-focus-start"><Play size={20} fill="currentColor" aria-hidden="true" />{savedRound ? `Continue · round ${savedRound.round + 1}` : `Play level ${level + 1}`}</button>
            : <>          <button
            type="button"
            onClick={(event) => start(event, savedRound)}
            disabled={Boolean(restoredDinoReward) || (pairSafeProgress && gameId === 'shadowmatch' && (shadowRewardPending || Boolean(pairSaveWarning)))}
            aria-label={`Play ${title}`}
            className="pair-compact-start-play grid h-32 w-32 place-items-center rounded-full border-[6px] border-white bg-gradient-to-b from-lime-400 to-green-600 text-white shadow-[0_10px_0_#166534,0_20px_40px_rgba(22,101,52,.35)] transition hover:scale-105 active:translate-y-2 active:shadow-none sm:h-40 sm:w-40"
          >
            <Play size={72} fill="currentColor" className="ml-2" />
          </button>
          <button type="button" onClick={() => speak?.(intro)} className="rounded-full bg-white/70 px-5 py-2 text-lg font-black text-slate-700 shadow">
            🔊 {title}
          </button></>}
        </main>
      )}

      {phase === 'play' && (
        <main key={playId} className={playFullBleed && !roundComplete ? 'absolute inset-0 z-10' : 'relative z-10 flex flex-1 flex-col'}>
          {roundComplete && manualNext ? (
            <section aria-label="Round complete" className={`pair-compact-review relative z-30 flex flex-col items-center justify-center gap-5 p-6 text-center shadow-2xl ${bigKid ? 'mx-auto w-full max-w-xl flex-1 rounded-[2rem] bg-white/95' : 'little-flow-card'}`}>
              {!bigKid && <div className="flex gap-2 text-4xl" role="img" aria-label={`${round + 1} of ${rounds} done`}>
                {Array.from({ length: rounds }, (_, index) => <span key={index} className={index <= round ? 'animate-pop-in' : 'opacity-25 grayscale'}>⭐</span>)}
              </div>}
              {bigKid && roundComplete.review && <div role="group" aria-label={manualNextReviewLabel} className="w-full">{roundComplete.review}</div>}
              {roundComplete.art && <div className="pair-compact-review-art max-h-64 w-full">{roundComplete.art}</div>}
              {bigKid && <h2 className="text-3xl font-black text-slate-900">{manualNextPrompt}</h2>}
              <button
                ref={heldActionRef}
                type="button"
                onClick={advanceHeldRound}
                onKeyDown={(event) => {
                  if (roundComplete.focusNext && event.repeat && [' ', 'Enter'].includes(event.key)) event.preventDefault();
                }}
                aria-label={round + 1 < rounds ? 'Next round' : 'Finish game'}
                className={bigKid ? 'min-h-16 rounded-full border-4 border-white bg-gradient-to-b from-lime-400 to-green-600 px-8 text-xl font-black text-white shadow-[0_6px_0_#166534]' : 'little-flow-next'}
              >
                {bigKid ? (round + 1 < rounds ? 'Next round' : 'Finish game') : <Play size={52} fill="currentColor" aria-hidden="true" />}
              </button>
            </section>
          ) : (
            <RoundSlot
              render={children}
              round={round}
              rounds={rounds}
              complete={complete}
              mistake={mistake}
              playId={playId}
              playOrdinal={playOrdinal}
              level={level}
              config={config}
              firstRound={round === 0}
              paused={optionsOpen}
              shadowDraft={playId===1 ? shadowDraft : null}
              rememberPuzzle={data=>storeBookmark(playerId,'jigsaw'+level,{...data,mistakes:mistakesRef.current})}
              rememberShadow={data=>storeBookmark(playerId,'shadows',{...data,mistakes:mistakesRef.current})}
              focusFirstTarget={focusRoundTarget}
            />
          )}
        </main>
      )}

      {phase === 'save-error' && (
        <main className={`relative z-40 mx-auto flex w-full max-w-xl flex-1 flex-col items-center text-center ${compactDone ? 'justify-start gap-2 px-3 pb-2 pt-1' : 'justify-center gap-4 px-5 pb-10'}`}>
          <div className={`${compactDone ? 'max-h-20' : 'max-h-56'} w-full`}>{finishArt || startArt}</div>
          {gameId === 'shadowmatch' && pendingResult?.review && <div className={`w-full rounded-2xl bg-white/95 text-left ${compactDone ? 'p-2 text-sm' : 'p-3'}`} role="group" aria-label="Saved dinosaur fact">{pendingResult.review}</div>}
          <h2 className={`${compactDone ? 'text-2xl' : 'text-3xl'} font-black text-white drop-shadow-[0_3px_0_rgba(15,23,42,.35)]`}>{gameId === 'shadowmatch' && (pairSaveWarning.includes('result is saved') || pairSaveWarning.includes('reward was confirmed')) ? 'Your result is saved. Confirm to finish.' : 'Your result is ready, but it is not saved yet.'}</h2>
          <p role="alert" className={`rounded-2xl border-2 border-amber-500 bg-amber-50 font-bold text-amber-950 ${compactDone ? 'px-3 py-2 text-sm' : 'px-4 py-3'}`}>{pairSaveWarning || 'Your result could not be saved yet. It is still here; try saving again.'}</p>
          <button type="button" onClick={retrySavingResult} className={`rounded-full border-4 border-white bg-gradient-to-b from-lime-400 to-green-600 font-black text-white shadow-[0_6px_0_#166534] ${compactDone ? 'min-h-12 px-5 text-lg' : 'min-h-16 px-8 text-xl'}`}>{gameId === 'shadowmatch' && pairSaveWarning.toLowerCase().includes('reward') ? 'Retry reward confirmation' : 'Retry saving this result'}</button>
          <button type="button" onClick={onBack} className="min-h-12 rounded-full bg-white/80 px-6 font-black text-slate-900">{focusedControls ? backLabel : 'Go home'}</button>
        </main>
      )}

      {phase === 'done' && result && (
        <main className={`pair-compact-done relative z-10 flex flex-1 flex-col items-center ${compactDone ? 'justify-start gap-2 px-4 pb-2 pt-1' : 'justify-center gap-4 px-4 pb-10'} text-center`}>
          <div className={`pair-compact-done-stars flex gap-2 ${compactDone ? 'text-5xl' : 'text-6xl sm:text-7xl'}`} aria-label={`${result.stars} of 3 stars`}>
            {Array.from({ length: 3 }, (_, index) => (
              <span key={index} className={`animate-pop-in ${index < result.stars ? '' : 'opacity-25 grayscale'}`} style={{ animationDelay: `${index * 250}ms` }} aria-hidden="true">⭐</span>
            ))}
          </div>
          <div className={`pair-compact-done-art w-full ${compactDone ? 'max-w-[10rem]' : result.levelUp || newStickers.length ? 'max-w-[12rem]' : 'max-w-xs'}`}>{finishArt || startArt}</div>
          <h2 className={`${compactDone ? 'text-3xl' : 'text-4xl sm:text-5xl'} font-black text-white drop-shadow-[0_3px_0_rgba(15,23,42,.35)]`}>
            {playerName ? `Well done, ${playerName}!` : 'Well done!'}
          </h2>
          {bigKid && pairSafeProgress && Number.isInteger(result.playedLevel) && (
            <p className={`max-w-lg rounded-xl bg-white/85 px-4 ${compactDone ? 'py-1 text-sm' : 'py-2'} font-bold text-slate-800`}>
              Completed Level {result.playedLevel + 1}. Progress saved; Level {result.level + 1} is available.
            </p>
          )}
          {(result.levelUp || newStickers.length > 0) && (
            <div className={`${compactDone ? 'pair-compact-rewards' : ''} flex flex-wrap items-stretch justify-center gap-3`}>
              {result.levelUp && (
                  <div className={`flex items-center ${compactDone ? 'gap-2 rounded-xl border-2 px-2 py-1' : 'gap-3 rounded-[1.6rem] border-4 px-4 py-3'} border-amber-300 bg-white/90 shadow-xl animate-pop-in`} style={{ animationDelay: '700ms' }}>
                  <div className="text-left">
                    <p className={`${compactDone ? 'text-lg' : 'text-2xl'} font-black text-amber-600`}>Level up!</p>
                    <p className={`max-w-48 ${compactDone ? 'text-xs' : 'text-sm'} font-bold text-slate-700`}>Level {result.level + 1}: {LITTLE_LEVEL_GOALS[gameId]?.[result.level]}</p>
                    <LevelDots level={result.level} total={levels.length} className="mt-1 !px-0 !py-0 !shadow-none" />
                  </div>
                  {renderUnlock && <div className={compactDone ? 'pair-compact-unlock-art h-12 w-16' : 'h-20 w-24'}>{renderUnlock(levels[result.level], levels[result.previous])}</div>}
                </div>
              )}
              {newStickers.map((sticker) => (
                <div key={sticker.id} className={`flex items-center ${compactDone ? 'gap-2 rounded-xl border-2 px-2 py-1' : 'gap-3 rounded-[1.6rem] border-4 px-4 py-3'} border-fuchsia-300 bg-white/90 shadow-xl animate-pop-in`} style={{ animationDelay: '1100ms' }}>
                  <RewardSticker rewardId={sticker.id} size={compactDone ? 48 : 72} />
                  <p className={`${compactDone ? 'text-sm' : 'text-xl'} font-black text-fuchsia-600`}>New sticker!</p>
                </div>
              ))}
            </div>
          )}
          {relatedGame && onLaunchGame && <button className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-white bg-sky-100 px-5 py-2 font-black text-sky-950 shadow-lg active:scale-95" type="button"
            onClick={() => onLaunchGame(relatedGame.id)}><Play aria-hidden="true" size={18} fill="currentColor" />Play {relatedGame.title}</button>}
          <PairLevelSelector enabled={pairSafeProgress && !focusedControls} level={level} highestLevel={highestLevel} minimumLevel={minimumPairLevel} showRange={gameId === 'shadowmatch'} onSelect={setLevel} compact={compactDone} />
          <div className={`flex items-end ${compactDone ? 'gap-3' : 'mt-2 gap-5'}`}>
            <div className="flex flex-col items-center gap-1">
              <BigRoundButton
                keepGoing=""
                onClick={start}
                label={pairSafeProgress ? pairRunActionLabel(level, result) : result.levelUp ? 'Next level' : 'Try level again'}
                size={compactDone ? 'h-20 w-20' : 'h-28 w-28'}
                tone="bg-gradient-to-b from-lime-400 to-green-600 text-white"
              >
                {result.levelUp && !(pairSafeProgress && level < highestLevel) ? <SkipForward size={50} strokeWidth={2.8} fill="currentColor" /> : <RotateCcw size={46} strokeWidth={2.8} />}
              </BigRoundButton>
              <span className={`${compactDone ? 'rounded-md bg-white/95 px-1.5 leading-4' : ''} text-sm font-black text-slate-700`}>{pairSafeProgress ? pairRunActionLabel(level, result) : result.levelUp ? 'Next level' : 'Try again'}</span>
            </div>
            {onNextGame && (!focusedControls || !bigKid) && (
              <div className="flex flex-col items-center gap-1">
                <BigRoundButton onClick={onNextGame} label="Next game" size={compactDone ? 'h-16 w-16' : 'h-24 w-24'} tone="bg-gradient-to-b from-sky-400 to-blue-600 text-white">
                  <SkipForward size={54} strokeWidth={2.8} fill="currentColor" />
                </BigRoundButton>
                <span className={`${compactDone ? 'rounded-md bg-white/95 px-1.5 leading-4' : ''} text-sm font-black text-slate-700`}>Next game</span>
              </div>
            )}
            <div className="flex flex-col items-center gap-1">
              <BigRoundButton onClick={onBack} label={focusedControls ? backLabel : 'Go home'} size={compactDone ? 'h-16 w-16' : 'h-24 w-24'} tone="bg-gradient-to-b from-amber-300 to-orange-500 text-white">
                <Home size={46} strokeWidth={2.8} />
              </BigRoundButton>
              <span className={`${compactDone ? 'rounded-md bg-white/95 px-1.5 leading-4' : ''} text-sm font-black text-slate-700`}>{focusedControls && parentWorld ? 'Back' : 'Home'}</span>
            </div>
          </div>
        </main>
      )}
      </div>
    </div>
  );
};

export default LittleGameShell;
