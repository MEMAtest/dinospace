import Cue from './Cue.jsx';
import { storeBookmark } from '../../data/mathsBookmark.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Home, Play, RotateCcw, SkipForward } from 'lucide-react';
import { STICKERS } from '../../data/index.js';
import { sessionStars, sessionTarget } from '../../data/gameSessions.js';
import { getGameLevel, levelsForSession, saveGameLevel } from '../../data/sessionLevels.js';
import { getLearningProfile } from '../../data/learningProgress.js';
import { ForcedDifficultyContext } from '../../hooks/useGameDifficulty.js';
import { RewardSticker } from './StickerArt.jsx';
import { FocusMenu } from './FocusMenu.jsx';
import { GameBackButton } from './Navigation.jsx';
import { recordGameDiagnostic } from '../../data/gameDiagnostics.js';
import { awardChapterBadge, getEarnedChapterBadgeIds } from '../../data/chapterBadges.js';
import LetterLaunchBadgeCollection from './LetterLaunchBadgeCollection.jsx';
import { commitWordsSessionReward, positiveWordsRewardTransactions, readWordsSessionProgress } from '../../data/wordsSessionProgress.js';

const RoundButton = ({ onClick, label, tone, size = 'h-24 w-24', children }) => (
  <div className="flex flex-col items-center gap-1">
    <button type="button" onClick={onClick} aria-label={label} className={`grid ${size} place-items-center rounded-full border-4 border-white/80 text-white shadow-[0_6px_0_rgba(15,23,42,.2)] transition active:translate-y-1 active:shadow-none ${tone}`}>
      {children}
    </button>
    <span className="text-sm font-black text-slate-700">{label}</span>
  </div>
);

const SessionSlot = ({ render, ...props }) => render(props);
const hasSeededRunTelemetry = (gameId) => gameId === 'letters' || gameId === 'german';
const newSessionAttemptId = () => {
  try { return globalThis.crypto?.randomUUID?.() || `run-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  catch { return `run-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
};

function FocusedLevelSession({ title, how, starting, level, levelIndex, levels, unlocked, start, onBack, hasPendingReward, sessionSaving, sessionSaveError, retryReward, counting }) {
  const [focusOptions, setFocusOptions] = useState(false);
  const blocked = hasPendingReward || sessionSaving;
  const next = levels[levelIndex + 1];
    const menuChoices = [
      ...(starting ? levels.map((item, index) => ({
        label: item.name,
        description: item.description,
        disabled: index > unlocked || blocked,
        button: counting ? 'Start level' : 'Start stage',
        action: () => { setFocusOptions(false); start(index); },
      })) : [{ label: counting ? 'Replay level' : 'Replay stage', action: () => { setFocusOptions(false); start(levelIndex); } }]),
      ...(counting ? [{ label: 'Go home', action: onBack }] : []),
    ];
    return <div className="focus-game spelling-focus" data-board-focus="">
      <main className="focus-game-body is-menu">
        {!counting && <div className="game-back-bar">
          <GameBackButton onClick={focusOptions ? () => setFocusOptions(false) : onBack}
            label={focusOptions ? 'Back to spelling stages' : 'Back to Read & Write'} />
        </div>}
        <header className="focus-game-heading"><h1>{starting || focusOptions ? title : `${level.name} complete!`}</h1></header>
        {focusOptions ? <FocusMenu choices={menuChoices} onBack={counting ? () => setFocusOptions(false) : undefined} /> : <>
          <p className="focus-game-message">{starting ? level?.description || how : counting ? 'Your counting level is saved.' : 'Your spelling stage and rewards are saved.'}</p>
          {sessionSaveError && <p role="alert" className="focus-game-message">{sessionSaveError}</p>}
          <div className="focus-game-actions">
            {starting && hasPendingReward
              ? <button type="button" className="focus-game-button is-primary" disabled={sessionSaving} onClick={retryReward}>Retry saved reward</button>
              : starting ? <button type="button" className="focus-game-button is-primary" onClick={() => start()} disabled={blocked}>Start: {level.name}</button>
                : next && <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={() => start(levelIndex + 1)}>Next: {next.name}</button>}
            <button type="button" className="focus-game-button" onClick={() => setFocusOptions(true)}><Cue kind="options">Options</Cue></button>
            {(counting || !starting) && <button type="button" className="focus-game-button" onClick={onBack}>{starting ? 'Back' : 'Finish'}</button>}
          </div>
        </>}
      </main>
    </div>;
}

// Each older game plays one named level at a time. Its saved level changes the
// actual question pool or play mechanic through the difficulty context.
const GameSession = ({
  game, rule, little, playerId, playerName, points = 0, onGameEvent, onCelebrate, onBack, onNextGame, onPhaseChange, playSfx, children,
}) => {
  const levels = levelsForSession(game.id, little);
  const wordsSession = game.id === 'words';
  const focusedCounting = game.id === 'counting' && little;
  const [wordsProgressState, setWordsProgressState] = useState(() => wordsSession ? readWordsSessionProgress(playerId) : null);
  const [levelState, setLevelState] = useState(() => wordsSession
    ? { current: wordsProgressState?.progress.currentLevel || 0, unlocked: wordsProgressState?.progress.unlockedLevel || 0 }
    : getGameLevel(playerId, game.id, levels.length));
  const [levelIndex, setLevelIndex] = useState(levelState.current);
  const level = levels[levelIndex];
  const target = level?.target || sessionTarget(rule, little);
  const manualBand = !little && getLearningProfile().difficultyOverrides[game.id];
  const levelBand = little ? 'starter' : manualBand || level?.band || null;
  const [phase, setPhase] = useState('start');
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState({ done: 0, firstTries: 0 });
  const [startPoints, setStartPoints] = useState(points);
  const [stars, setStars] = useState(3);
  const [earnedChapterBadgeIds, setEarnedChapterBadgeIds] = useState(() => getEarnedChapterBadgeIds(playerId, game.id));
  const [completionChapterBadgeId, setCompletionChapterBadgeId] = useState(null);
  const [completionBadgeIsNew, setCompletionBadgeIsNew] = useState(false);
  const [sessionSaveError, setSessionSaveError] = useState(() => wordsSession && !wordsProgressState?.ok ? wordsProgressState?.error || 'Saved spelling stage progress could not be checked.' : '');
  const [sessionSaving, setSessionSaving] = useState(false);
  const [pendingRewardReceipts, setPendingRewardReceipts] = useState([]);
  const progressRef = useRef({ done: 0, firstTries: 0 });
  const finishTimer = useRef(null);
  const pendingFinishRef = useRef(null);
  const seedMetadataRef = useRef(null);
  const pendingReplayRef = useRef(null);
  const lastStartedLevelRef = useRef(null);
  const wordsAttemptIdRef = useRef(null);
  const wordsFinishInFlightRef = useRef(false);
  const wordsRewardRetryInFlightRef = useRef(false);
  const wordsReconciledPlayerRef = useRef(null);

  useEffect(() => () => clearTimeout(finishTimer.current), []);
  useEffect(() => { onPhaseChange?.(phase); }, [onPhaseChange, phase]);

  const retryPendingWordRewards = useCallback(() => {
    if (!wordsSession || wordsRewardRetryInFlightRef.current || pendingRewardReceipts.length === 0) return;
    wordsRewardRetryInFlightRef.current = true;
    setSessionSaving(true);
    const stillPending = [];
    for (const receipt of pendingRewardReceipts) {
      let reward;
      try {
        reward = onCelebrate?.('Level complete!', receipt.rewardDelta, 0, 'words', {
          quiet: true,
          rewardToken: `words:${receipt.transactionId}`,
        });
      } catch { reward = null; }
      if (!reward?.persisted) stillPending.push(receipt);
    }
    setPendingRewardReceipts(stillPending);
    setSessionSaveError(stillPending.length ? 'A saved stage reward still needs to be confirmed. Retry before starting another stage.' : '');
    setSessionSaving(false);
    wordsRewardRetryInFlightRef.current = false;
  }, [onCelebrate, pendingRewardReceipts, wordsSession]);

  useEffect(() => {
    if (!wordsSession) return;
    const identity = `${playerId}:words`;
    if (wordsReconciledPlayerRef.current === identity) return;
    wordsReconciledPlayerRef.current = identity;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const loaded = readWordsSessionProgress(playerId);
      if (!loaded.ok) return;
      const pending = [];
      for (const receipt of positiveWordsRewardTransactions(loaded.progress)) {
        let reward;
        try {
          reward = onCelebrate?.('Level complete!', receipt.rewardDelta, 0, 'words', {
            quiet: true,
            rewardToken: `words:${receipt.transactionId}`,
          });
        } catch { reward = null; }
        if (!reward?.persisted) pending.push(receipt);
      }
      setPendingRewardReceipts(pending);
      if (pending.length) setSessionSaveError('A saved stage reward still needs to be confirmed. Retry before starting another stage.');
    });
    return () => {
      active = false;
      if (wordsReconciledPlayerRef.current === identity) wordsReconciledPlayerRef.current = null;
    };
  }, [onCelebrate, playerId, wordsSession]);

  const start = (nextLevel = levelIndex) => {
    if (wordsSession && (nextLevel > levelState.unlocked || pendingRewardReceipts.length > 0 || sessionSaving)) return;
    const tracksSeededRun = hasSeededRunTelemetry(game.id);
    const explicitReplay = tracksSeededRun && run > 0 && nextLevel === lastStartedLevelRef.current;
    if (tracksSeededRun) {
      pendingReplayRef.current = explicitReplay
        ? { level: nextLevel, difficulty: levels[nextLevel]?.band }
        : null;
      seedMetadataRef.current = null;
      lastStartedLevelRef.current = nextLevel;
      if (!explicitReplay) recordGameDiagnostic(game.id, 'level_start', { level: nextLevel, difficulty: levels[nextLevel]?.band });
    } else {
      recordGameDiagnostic(game.id, run ? 'replay' : 'level_start', { level: nextLevel, difficulty: levels[nextLevel]?.band });
    }
    playSfx?.('launch');
    clearTimeout(finishTimer.current);
    pendingFinishRef.current = null;
    progressRef.current = { done: 0, firstTries: 0 };
    setProgress(progressRef.current);
    setStartPoints(points);
    setLevelIndex(nextLevel);
    setCompletionChapterBadgeId(null);
    setCompletionBadgeIsNew(false);
    if (wordsSession) wordsAttemptIdRef.current = newSessionAttemptId();
    else saveGameLevel(playerId, game.id, nextLevel, levelState.unlocked);
    setRun((value) => value + 1);
    setPhase('play');
  };

  const finishWordsLevel = useCallback((completion) => {
    if (wordsFinishInFlightRef.current) return;
    wordsFinishInFlightRef.current = true;
    setSessionSaving(true);
    setSessionSaveError('');
    const { next, completedLevel } = completion;
    const pointsEarned = sessionStars(next.firstTries, next.done) * 2;
    const attemptId = completion.attemptId || wordsAttemptIdRef.current;
    if (!attemptId) {
      pendingFinishRef.current = completion;
      setSessionSaveError('This stage attempt could not be identified. Retry the same stage result.');
      setSessionSaving(false);
      wordsFinishInFlightRef.current = false;
      return;
    }

    let saved;
    try { saved = commitWordsSessionReward(playerId, completedLevel, pointsEarned, attemptId, onCelebrate); }
    catch { saved = null; }
    if (!saved?.ok) {
      if (saved?.stage === 'reward' && saved.progress) {
        setWordsProgressState({ ok: true, status: saved.status, progress: saved.progress, error: null });
        setLevelState({ current: saved.progress.currentLevel, unlocked: saved.progress.unlockedLevel });
      }
      pendingFinishRef.current = { ...completion, attemptId };
      setSessionSaveError(saved?.error || 'Spelling stage progress could not be saved. Retry this same result.');
      setSessionSaving(false);
      wordsFinishInFlightRef.current = false;
      return;
    }

    setWordsProgressState({ ok: true, status: saved.status, progress: saved.progress, error: null });
    setLevelState({ current: saved.progress.currentLevel, unlocked: saved.progress.unlockedLevel });

    pendingFinishRef.current = null;
    const runMetadata = hasSeededRunTelemetry(game.id) ? seedMetadataRef.current : null;
    recordGameDiagnostic(game.id, 'level_complete', {
      level: completedLevel,
      ...(Number.isSafeInteger(runMetadata?.round) ? { round: runMetadata.round } : {}),
      ...(Number.isSafeInteger(runMetadata?.seed) ? { seed: runMetadata.seed } : {}),
    });
    storeBookmark(playerId, 'words', null);
    setStars(sessionStars(next.firstTries, next.done));
    playSfx?.('complete');
    setSessionSaving(false);
    setSessionSaveError('');
    wordsFinishInFlightRef.current = false;
    setPhase('done');
  }, [game.id, onCelebrate, playerId, playSfx]);

  const finishLevel = useCallback((completion) => {
    if (wordsSession) {
      finishWordsLevel(completion);
      return;
    }
    const { next, completedLevel, unlockedBefore } = completion;
    const unlocked = Math.max(unlockedBefore, Math.min(levels.length - 1, completedLevel + 1));
    const saved = { current: Math.min(completedLevel + 1, levels.length - 1), unlocked };
    saveGameLevel(playerId, game.id, saved.current, saved.unlocked);
    if (focusedCounting) {
      const retained = getGameLevel(playerId, game.id, levels.length);
      if (retained.current !== saved.current || retained.unlocked !== saved.unlocked) {
        setSessionSaveError('The counting level hasn’t saved yet.');
        return false;
      }
      setSessionSaveError('');
    }

    const runMetadata = hasSeededRunTelemetry(game.id) ? seedMetadataRef.current : null;
    recordGameDiagnostic(game.id, 'level_complete', {
      level: completedLevel,
      ...(Number.isSafeInteger(runMetadata?.round) ? { round: runMetadata.round } : {}),
      ...(Number.isSafeInteger(runMetadata?.seed) ? { seed: runMetadata.seed } : {}),
    });
    if (game.id === 'letters') {
      const reward = awardChapterBadge(playerId, game.id, completedLevel);
      if (reward) {
        setEarnedChapterBadgeIds(reward.earnedChapterIds);
        setCompletionChapterBadgeId(reward.badge.id);
        setCompletionBadgeIsNew(reward.newlyEarned);
      }
    }
    const earned = sessionStars(next.firstTries, next.done);
    setStars(earned);
    setLevelState(saved);
    playSfx?.('complete');
    onCelebrate?.('Level complete!', earned * 2, 0, game.id);
    setPhase('done');
    return true;
  }, [finishWordsLevel, focusedCounting, game.id, levels.length, onCelebrate, playSfx, playerId, wordsSession]);

  const acknowledgeFinalAnswer = useCallback(() => {
    const pending = pendingFinishRef.current;
    if (!pending) return;
    if (wordsSession) {
      finishLevel(pending);
      return;
    }
    if (focusedCounting) {
      if (finishLevel(pending)) pendingFinishRef.current = null;
      return;
    }
    pendingFinishRef.current = null;
    finishTimer.current = setTimeout(() => finishLevel(pending), 300);
  }, [finishLevel, focusedCounting, wordsSession]);

  const handleEvent = useCallback((gameId, event, payload) => {
    if (hasSeededRunTelemetry(gameId) && payload && typeof payload === 'object') {
      const known = seedMetadataRef.current || {};
      const nextMetadata = { ...known };
      for (const key of ['level', 'round', 'seed']) {
        if (Number.isSafeInteger(payload[key]) && payload[key] >= 0) nextMetadata[key] = payload[key];
      }
      seedMetadataRef.current = nextMetadata;
      if (event === 'start' && pendingReplayRef.current && Number.isSafeInteger(payload.seed) && payload.seed >= 0) {
        const pending = pendingReplayRef.current;
        pendingReplayRef.current = null;
        recordGameDiagnostic(gameId, 'replay', {
          level: pending.level,
          round: Number.isSafeInteger(payload.round) ? payload.round : 0,
          seed: payload.seed,
          difficulty: pending.difficulty,
        });
      }
    }
    if (wordsSession && event === 'resume_words') {
      if (progressRef.current.done === 0 && payload.done > 0 && payload.done < target) {
        progressRef.current = payload;
        setProgress(payload);
      }
      return;
    }
    onGameEvent?.(gameId, event, payload);
    if (event !== rule.event || progressRef.current.done >= target) return;
    const firstTry = !(payload && typeof payload === 'object' && payload.firstAttempt === false);
    const next = { done: progressRef.current.done + 1, firstTries: progressRef.current.firstTries + (firstTry ? 1 : 0) };
    progressRef.current = next;
    setProgress(next);
    if (next.done >= target) {
      const completion = {
        next,
        completedLevel: levelIndex,
        unlockedBefore: levelState.unlocked,
        ...(wordsSession ? { attemptId: wordsAttemptIdRef.current } : {}),
      };
      if (payload?.deferFinish === true) {
        // Some games show an explanation after the last answer. Keep that
        // explanation available until the child confirms they are ready.
        pendingFinishRef.current = completion;
        return;
      }
      // Let the game's own celebration play before the results screen.
      finishTimer.current = setTimeout(() => finishLevel(completion), rule.event === 'level_completed' ? 2600 : 1500);
    }
  }, [finishLevel, levelIndex, levelState.unlocked, onGameEvent, rule.event, target, wordsSession]);

  // Keep the saved level menu available after the last stage and on save failure.
  useEffect(() => {
    if (!wordsSession || sessionSaveError || sessionSaving || pendingRewardReceipts.length || !wordsProgressState?.ok) return;
    const first = phase === 'start' && run === 0;
    const onward = phase === 'done' && levelIndex + 1 < levels.length;
    if (!first && !onward) return;
    const timer = setTimeout(() => start(first ? levelIndex : levelIndex + 1), first ? 0 : 1500);
    return () => clearTimeout(timer);
  });

  const handleSessionBack = () => {
    const metadata = seedMetadataRef.current;
    if (hasSeededRunTelemetry(game.id) && Number.isSafeInteger(metadata?.seed)) {
      recordGameDiagnostic(game.id, 'leave', {
        level: Number.isSafeInteger(metadata.level) ? metadata.level : levelIndex,
        round: Number.isSafeInteger(metadata.round) ? metadata.round : 0,
        seed: metadata.seed,
      });
    }
    onBack?.();
  };

  if (phase === 'play') {
    return (
      <>
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[45] h-2 bg-black/10" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={target} aria-valuenow={progress.done}>
          <div className="h-full rounded-r-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-500" style={{ width: `${(progress.done / target) * 100}%` }} />
        </div>
        <ForcedDifficultyContext.Provider value={levelBand}>
          <SessionSlot
            render={children}
            run={run}
            onGameEvent={handleEvent}
            onReviewComplete={acknowledgeFinalAnswer}
            replayCopy={wordsSession && levelIndex > 0 ? () => start(0) : undefined}
            sessionLevel={levelIndex}
            sessionTarget={target}
            sessionSaveError={wordsSession || focusedCounting ? sessionSaveError : ''}
            sessionSaving={wordsSession && sessionSaving}
          />
        </ForcedDifficultyContext.Provider>
      </>
    );
  }

  if (wordsSession || focusedCounting) return <FocusedLevelSession counting={focusedCounting}
    title={game.title} how={rule.how} starting={phase === 'start'}
    level={level} levelIndex={levelIndex} levels={levels} unlocked={levelState.unlocked}
    start={start} onBack={handleSessionBack} hasPendingReward={pendingRewardReceipts.length > 0}
    sessionSaving={sessionSaving} sessionSaveError={sessionSaveError} retryReward={retryPendingWordRewards}
  />;

  // Show only the newest sticker earned in this session.
  const newStickers = phase === 'done' ? STICKERS.filter((sticker) => sticker.points > startPoints && sticker.points <= points).slice(-1) : [];

  return (
    <div data-compact-session={wordsSession ? 'true' : undefined} className={`discovery-session-menu relative flex min-h-[100dvh] w-full flex-col items-center justify-center gap-5 p-4 text-center ${game.color}`}>
      <div className="absolute left-4 top-4">
        <button type="button" onClick={handleSessionBack} aria-label={little ? 'Back to home' : 'Back to learning world'} className="grid h-14 w-14 place-items-center rounded-full border-4 border-white/80 bg-white text-slate-800 shadow-lg">
          {little ? <Home size={28} /> : <ArrowLeft size={28} />}
        </button>
      </div>
      <div className="grid w-full max-w-md place-items-center gap-4 rounded-[2.4rem] border-4 border-white/70 bg-white/90 p-6 shadow-2xl">
        {phase === 'start' ? (
          <>
            <div className="catalogue-welcome-art grid h-44 w-full min-w-0 place-items-center [&_.kid-pop-icon]:h-32 [&_.kid-pop-icon]:w-40">{game.icon}</div>
            <h1 className="text-3xl font-black text-slate-900">{game.title}</h1>
            <p className="rounded-full bg-sky-100 px-4 py-1 font-black text-sky-900">Level {levelIndex + 1} of {levels.length}: {level?.name}</p>
            <p className="font-bold text-slate-600">Your goal: {level?.description || rule.how}</p>
            {wordsSession && sessionSaveError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-black text-rose-800">{sessionSaveError}</p>}
            {wordsSession && pendingRewardReceipts.length > 0 && (
              <button type="button" onClick={retryPendingWordRewards} disabled={sessionSaving} className="min-h-12 rounded-xl bg-amber-500 px-5 font-black text-white disabled:opacity-60">
                {sessionSaving ? 'Retrying saved reward…' : 'Retry saved reward'}
              </button>
            )}
            {game.id === 'letters' && <LetterLaunchBadgeCollection earnedBadgeIds={earnedChapterBadgeIds} />}
            {levelState.unlocked > 0 && (
              <div className="flex flex-wrap justify-center gap-2" aria-label="Unlocked levels">
                {levels.map((entry, index) => (
                  <button key={entry.name} type="button" disabled={index > levelState.unlocked} onClick={() => { setLevelIndex(index); if (!wordsSession) saveGameLevel(playerId, game.id, index, levelState.unlocked); }}
                    aria-label={`Level ${index + 1}: ${entry.name}${index > levelState.unlocked ? ', locked' : ''}`}
                    className={`grid h-12 w-12 place-items-center rounded-full border-2 font-black ${index === levelIndex ? 'border-blue-700 bg-blue-500 text-white' : index > levelState.unlocked ? 'border-slate-200 bg-slate-100 text-slate-400' : 'border-amber-300 bg-amber-100 text-amber-900'}`}>{index + 1}</button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1.5" aria-label={`${target} to finish`}>
              {Array.from({ length: target }, (_, index) => <span key={index} className="h-3 w-3 rounded-full bg-amber-300" />)}
            </div>
            <button type="button" onClick={() => start()} disabled={wordsSession && (pendingRewardReceipts.length > 0 || sessionSaving)} aria-label={`Play ${game.title} level ${levelIndex + 1}`} className="mt-2 flex h-28 w-28 flex-col items-center justify-center gap-0.5 rounded-full border-[6px] border-white bg-gradient-to-b from-lime-400 to-green-600 text-white shadow-[0_8px_0_#166534] transition-transform hover:scale-105 active:translate-y-2 active:shadow-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-indigo-700 disabled:opacity-60">
              <Play size={48} fill="currentColor" className="ml-1" aria-hidden="true" />
              <span className="text-base font-black leading-none">Start</span>
            </button>
          </>
        ) : (
          <>
            <div className="flex gap-2 text-6xl" aria-label={`${stars} of 3 stars`}>
              {Array.from({ length: 3 }, (_, index) => <span key={index} className={`animate-pop-in ${index < stars ? '' : 'opacity-25 grayscale'}`} style={{ animationDelay: `${index * 200}ms` }} aria-hidden="true">⭐</span>)}
            </div>
            <h1 className="text-3xl font-black text-slate-900">{playerName ? `Well done, ${playerName}!` : 'Well done!'}</h1>
            <p className="text-lg font-black text-sky-800">Level {levelIndex + 1} complete: {level?.name}</p>
            {!little && rule.event !== 'level_completed' && (
              <p className="text-lg font-bold text-slate-600">{progress.firstTries} of {progress.done} right first time</p>
            )}
            {newStickers.map((sticker) => (
              <div key={sticker.id} className="flex items-center gap-3 rounded-2xl border-4 border-fuchsia-200 bg-fuchsia-50 px-4 py-2 animate-pop-in">
                <RewardSticker rewardId={sticker.id} size={64} />
                <span className="text-lg font-black text-fuchsia-700">New sticker!</span>
              </div>
            ))}
            {game.id === 'letters' && (
              <LetterLaunchBadgeCollection
                earnedBadgeIds={earnedChapterBadgeIds}
                rewardBadgeId={completionChapterBadgeId}
                rewardIsNew={completionBadgeIsNew}
              />
            )}
            <div className="mt-2 flex items-end gap-4">
              <RoundButton onClick={() => start(levelIndex)} label="Replay level" tone="bg-gradient-to-b from-sky-400 to-blue-600"><RotateCcw size={42} strokeWidth={2.8} /></RoundButton>
              {levelIndex < levels.length - 1
                ? <RoundButton onClick={() => start(levelIndex + 1)} label="Next level" size="h-28 w-28" tone="bg-gradient-to-b from-lime-400 to-green-600"><SkipForward size={50} strokeWidth={2.8} fill="currentColor" /></RoundButton>
                : onNextGame && <RoundButton onClick={onNextGame} label="Next game" size="h-28 w-28" tone="bg-gradient-to-b from-lime-400 to-green-600"><SkipForward size={50} strokeWidth={2.8} fill="currentColor" /></RoundButton>}
              <RoundButton onClick={handleSessionBack} label={little ? 'Home' : 'World'} tone="bg-gradient-to-b from-amber-300 to-orange-500">{little ? <Home size={42} strokeWidth={2.8} /> : <ArrowLeft size={42} strokeWidth={2.8} />}</RoundButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default GameSession;
