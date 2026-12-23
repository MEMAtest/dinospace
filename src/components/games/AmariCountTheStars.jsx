import Cue from '../shared/Cue.jsx';
import { readCountTrail, saveCountTrail } from '../../data/countTrail.js';
import { surveySize } from './numberToys.js';
import { Survey, Welcome } from './NumberStage.jsx';
import { useEffect, useRef, useState } from 'react';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { countAnswerNarration, countCorrectNarration } from '../../data/batch3Narration.js';
import {
  COUNT_CONSTELLATION_PAGES,
  COUNT_THE_STARS_EPISODES,
  COUNT_THE_STARS_NARRATION,
  createCountRunSeed,
  createCountTheStarsRun,
  getCountQuestionArrangement,
  getCountQuestionStrategy,
} from '../../data/countTheStarsBatch3.js';
import {
  getCountTheStarsProgressStrict,
  recordCountTheStarsCompletionStrict,
  rememberCountTheStarsRunStrict,
  getCountTheStarsPendingReceiptsStrict,
  markCountTheStarsReceiptClaimedStrict,
} from '../../data/countTheStarsProgress.js';
import { rewardClaimToken } from '../../data/playerRewards.js';

const praiseFor = (stars) =>
  stars === 3 ? 'Brilliant counting!' : stars === 2 ? 'Great counting!' : 'You kept counting!';
const pluralOf = (noun) => (noun.endsWith('y') ? `${noun.slice(0, -1)}ies` : `${noun}s`);

const CountMotif = ({ kind, accent, compact = false }) => {
  const common = {
    fill: accent,
    stroke: '#fff7d6',
    strokeWidth: 1.8,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  };
  let art;
  switch (kind) {
    case 'firefly':
      art = (
        <>
          <ellipse cx="24" cy="25" rx="7" ry="10" {...common} />
          <ellipse cx="15" cy="19" rx="7" ry="4" fill="#e0f2fe" stroke="#fff" strokeWidth="1.5" />
          <ellipse cx="33" cy="19" rx="7" ry="4" fill="#e0f2fe" stroke="#fff" strokeWidth="1.5" />
          <circle cx="24" cy="30" r="5" fill="#fff7b1" />
          <path d="M18 37l-4 4m16-4 4 4" stroke="#fff7d6" strokeWidth="2" />
        </>
      );
      break;
    case 'berry':
      art = (
        <>
          <path d="M24 11c-3-6 2-8 7-8-1 5-3 8-7 8Z" fill="#86efac" stroke="#fff7d6" strokeWidth="1.5" />
          <path d="M24 16c-3-5-12-4-13 4-1 9 8 18 13 22 5-4 14-13 13-22-1-8-10-9-13-4Z" {...common} />
          <circle cx="19" cy="25" r="1.2" fill="#fff" />
          <circle cx="29" cy="25" r="1.2" fill="#fff" />
          <circle cx="24" cy="33" r="1.2" fill="#fff" />
        </>
      );
      break;
    case 'comet-seed':
      art = (
        <>
          <path
            d="M6 27 18 20 16 31 7 38m4-22 12 5"
            fill="none"
            stroke="#fde68a"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="m30 7 4 11 11 4-11 4-4 12-4-12-11-4 11-4Z" {...common} />
        </>
      );
      break;
    case 'planet':
      art = (
        <>
          <ellipse
            cx="24"
            cy="25"
            rx="21"
            ry="8"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3"
            transform="rotate(-23 24 25)"
          />
          <circle cx="24" cy="24" r="12" {...common} />
          <path d="M18 18q6-4 12 0" fill="none" stroke="#fff" strokeWidth="1.5" />
        </>
      );
      break;
    case 'rocket-light':
      art = (
        <>
          <path d="M24 5c8 6 11 15 9 26l-9 8-9-8C13 20 16 11 24 5Z" {...common} />
          <circle cx="24" cy="20" r="4" fill="#dbeafe" stroke="#fff" strokeWidth="1.5" />
          <path
            d="m15 27-7 8 9-2m17-6 7 8-9-2m-8 6-3 7 4-2 4 2-3-7"
            fill="#fb7185"
            stroke="#fff7d6"
            strokeWidth="1.5"
          />
        </>
      );
      break;
    case 'star-cluster':
      art = <path d="m24 5 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z" {...common} />;
      break;
    case 'satellite-bolt':
      art = (
        <>
          <path d="m24 5 13 7v14l-13 7-13-7V12Z" {...common} />
          <path d="M19 33h10v11H19z" {...common} />
          <path d="M20 36h8m-8 4h8M21 17h6m-3-3v6" fill="none" stroke="#1e3a8a" strokeWidth="2" />
        </>
      );
      break;
    case 'moon-rock':
      art = (
        <>
          <path d="m5 31 5-17 11-8 15 6 7 18-10 11H15Z" {...common} />
          <circle cx="17" cy="20" r="3" fill="#94a3b8" />
          <circle cx="31" cy="29" r="4" fill="#94a3b8" />
          <circle cx="27" cy="14" r="2" fill="#94a3b8" />
        </>
      );
      break;
    case 'observatory-window':
      art = (
        <>
          <path d="M9 6h30v36H9z" rx="4" {...common} />
          <path d="M24 7v34M10 24h28" stroke="#fff" strokeWidth="2" />
          <path d="M15 13h5m10 0h4M15 31h5m10 0h4" stroke="#fff7d6" strokeWidth="2" />
        </>
      );
      break;
    case 'meteor':
      art = (
        <>
          <path d="M5 36 23 25m-13 1 9-6" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          <path d="m31 7 4 11 10 5-10 4-5 12-4-12-10-4 10-5Z" {...common} />
        </>
      );
      break;
    case 'ring-stone':
      art = (
        <>
          <ellipse
            cx="24"
            cy="26"
            rx="21"
            ry="8"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3"
            transform="rotate(28 24 26)"
          />
          <path d="m24 10 9 10-9 19-9-19Z" {...common} />
          <path d="m15 20 9 3 9-3m-9 3v16" fill="none" stroke="#fff" strokeWidth="1.5" />
        </>
      );
      break;
    case 'solar-panel':
      art = (
        <>
          <rect x="8" y="7" width="32" height="34" rx="4" fill="#0c4a6e" stroke="#fff7d6" strokeWidth="2" />
          <rect x="11" y="10" width="26" height="28" rx="2" fill={accent} />
          <path d="M19.7 10v28M28.3 10v28M11 19.3h26M11 28.7h26" stroke="#1e3a8a" strokeWidth="1.5" />
          <path d="M13 12h5M13 14h3" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
        </>
      );
      break;
    case 'nebula':
      art = (
        <>
          <circle cx="24" cy="24" r="20" fill={accent} opacity=".22" />
          <circle cx="24" cy="24" r="13" {...common} />
          <path d="M17 19q2-4 6-4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </>
      );
      break;
    case 'crater-gem':
      art = (
        <>
          <path d="m24 5 17 12-8 24H15L7 17Z" {...common} />
          <path d="m7 17 17 8 17-8M24 25v16m-9-24 9 8 9-8" fill="none" stroke="#fff" strokeWidth="1.7" />
          <circle cx="24" cy="25" r="3" fill="#0e7490" stroke="#fff" strokeWidth="1.3" />
        </>
      );
      break;
    case 'map-star':
      art = (
        <>
          <path d="m5 12 12-6 14 6 12-6v32l-12 6-14-6-12 6Z" {...common} />
          <path d="M17 7v30m14-25v30m-14-18 14 6" fill="none" stroke="#fff" strokeWidth="1.5" />
          <path
            d="m25 14 2.5 5 5.5.8-4 3.8 1 5.4-5-2.7-5 2.7 1-5.4-4-3.8 5.5-.8Z"
            fill="#fef08a"
            stroke="#fff"
            strokeWidth="1.4"
          />
        </>
      );
      break;
    default:
      art = <circle cx="24" cy="24" r="17" {...common} />;
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className={`drop-shadow ${compact ? 'h-6 w-6 sm:h-8 sm:w-8' : 'h-9 w-9 sm:h-10 sm:w-10'}`}
    >
      {art}
    </svg>
  );
};

const constellationPoints = {
  'constellation-star-garden': [
    [12, 44],
    [29, 20],
    [45, 47],
    [66, 17],
    [86, 42],
  ],
  'constellation-workshop': [
    [9, 24],
    [27, 45],
    [44, 16],
    [60, 43],
    [80, 19],
    [90, 51],
    [40, 62],
  ],
  'galaxy-survey': [
    [50, 7],
    [75, 15],
    [91, 37],
    [81, 60],
    [61, 79],
    [36, 77],
    [13, 56],
    [15, 31],
    [39, 17],
  ],
};
const ConstellationArt = ({ page, locked = false }) => {
  const points = constellationPoints[page.id] || constellationPoints['constellation-star-garden'];
  const lines = points
    .map((point, index) => `${point.join(',')} ${points[(index + 1) % points.length].join(',')}`)
    .join(' ');
  return (
    <svg
      viewBox="0 0 100 90"
      role="img"
      aria-label={`${page.name} star map`}
      className={`mx-auto h-20 w-24 ${locked ? 'opacity-45' : ''}`}
    >
      <polyline
        points={lines}
        fill="none"
        stroke={locked ? '#94a3b8' : '#fde68a'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {points.map(([x, y], index) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path
            d="m0-6 1.7 4 4.3 1-3.3 2.8 1 4.2L0 4-3.7 6l1-4.2L-6-1l4.3-1Z"
            fill={locked ? '#64748b' : index % 2 ? '#fef3c7' : '#fbbf24'}
            stroke={locked ? '#94a3b8' : '#fff7d6'}
            strokeWidth=".8"
          />
        </g>
      ))}
    </svg>
  );
};

const AmariCountTheStars = ({
  onBack,
  playSfx = () => {},
  speak = () => {},
  cancelNarration = () => {},
  soundOn,
  onToggleSound,
  onCelebrate = () => {},
  onGameEvent,
  onPhaseChange,
  playerId = 'amari',
  littleMode = false,
}) => {
  // Askia counts to five, then to ten. The survey to twenty can wait.
  const lastEpisode = littleMode ? 1 : COUNT_THE_STARS_EPISODES.length - 1;
  const [progressState, setProgressState] = useState(() => getCountTheStarsProgressStrict(playerId));
  const [phase, setPhase] = useState('map');
  const [episodeIndex, setEpisodeIndex] = useState(0);
  const [run, setRun] = useState(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [tappedIds, setTappedIds] = useState([]);
  const [roundHadMistake, setRoundHadMistake] = useState(false);
  const [roundHadHint, setRoundHadHint] = useState(false);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const [hintText, setHintText] = useState('');
  const [feedback, setFeedback] = useState('Choose an unlocked star survey to begin.');
  const [lastResult, setLastResult] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [pendingStart, setPendingStart] = useState(null);
  const [selectedEpisode, setSelectedEpisode] = useState(() => {
    const initial = getCountTheStarsProgressStrict(playerId);
    return initial.ok ? Math.min(initial.progress.unlockedEpisode, lastEpisode) : 0;
  });
  const [optionsOpen, setOptionsOpen] = useState(false);
  const headingRef = useRef(null);
  const nextRef = useRef(null);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const receiptBusyRef = useRef(false);
  const [completionSaved, setCompletionSaved] = useState(false);
  const [completionReady, setCompletionReady] = useState(false);
  const completionRef = useRef(null);
  const progress = progressState.progress || {
    unlockedEpisode: 0,
    completedEpisodeIds: [],
    bestStars: {},
    earnedConstellationPageIds: [],
    rewardReceipts: [],
    recentQuestionIds: {},
  };

  const episode = COUNT_THE_STARS_EPISODES[episodeIndex] || COUNT_THE_STARS_EPISODES[0];
  const round = run?.rounds[roundIndex] || null;
  const arrangement = getCountQuestionArrangement(round);

  const entered = useRef(false);
  const recentRef = useRef([]);
  const sweep = useRef(null);
  const [review, setReview] = useState(false);

  useEffect(() => {
    onPhaseChange?.(phase === 'map' || phase === 'collection' ? 'map' : phase === 'complete' ? 'complete' : 'play');
  }, [onPhaseChange, phase]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);

  const refreshProgress = () => {
    const result = getCountTheStarsProgressStrict(playerId);
    setProgressState(result);
    return result;
  };

  const drainReceipts = async () => {
    if (receiptBusyRef.current) return false;
    receiptBusyRef.current = true;
    setReceiptBusy(true);
    setReceiptError('');
    try {
      const pending = getCountTheStarsPendingReceiptsStrict(playerId);
      if (!pending.ok) {
        setReceiptError(pending.error || 'Saved stars could not be checked.');
        return false;
      }
      setProgressState({ ok: true, progress: pending.progress });
      for (const receipt of pending.receipts) {
        let parentResult;
        try {
          parentResult = await onCelebrate(
            `${COUNT_THE_STARS_EPISODES.find(({ id }) => receipt.id.startsWith(`${id}:`))?.name || 'Survey'} stars saved`,
            receipt.rewardDelta * 4,
            0,
            'counting',
            { quiet: true, rewardToken: rewardClaimToken('counting', receipt.id) },
          );
        } catch {
          parentResult = null;
        }
        if (parentResult?.persisted !== true) {
          setReceiptError('Your stars are waiting to sync. Retry saved stars.');
          return false;
        }
        const marked = markCountTheStarsReceiptClaimedStrict(playerId, receipt.id);
        if (!marked.ok) {
          setReceiptError(marked.error || 'Your stars were saved, but the receipt needs a retry.');
          return false;
        }
        setProgressState({ ok: true, progress: marked.progress });
      }
      setReceiptError('');
      return true;
    } finally {
      receiptBusyRef.current = false;
      setReceiptBusy(false);
    }
  };

  useEffect(() => {
    if (phase !== 'map' || !progressState.ok) return;
    if (!entered.current) {
      entered.current = true;
      const resume = readCountTrail(playerId, progressState.progress);
      if (progressState.progress.rewardReceipts?.some((r) => !r.claimed)) {
        void drainReceipts().then((ok) => {
          if (ok) prepareEpisode(selectedEpisode);
        });
      } else prepareEpisode(resume?.level ?? selectedEpisode, resume);
      return;
    }
    void drainReceipts();
    // Pending receipts are read again after an explicit retry; avoid rerunning the drain for each state write.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, progressState.ok]);

  const beginSavedRun = (index, nextRun) => {
    const selectedEpisode = COUNT_THE_STARS_EPISODES[index];
    setPendingStart(null);
    setSaveMessage('');
    setProgressState({ ok: true, progress: nextRun.savedProgress });
    setEpisodeIndex(index);
    setReview(false);
    setRun(nextRun.run);
    setRoundIndex(0);
    setTappedIds([]);
    setRoundHadMistake(false);
    setRoundHadHint(false);
    setMistakeCount(0);
    setHintCount(0);
    setHintText('');
    setLastResult(null);
    completionRef.current = null;
    setCompletionSaved(false);
    setCompletionReady(false);
    setFeedback('Tap each object once, then choose how many you counted.');
    setPhase('count');
    if (progress.completedEpisodeIds.includes(selectedEpisode.id))
      onGameEvent?.('counting', 'replay', {
        level: index,
        round: 0,
        seed: nextRun.run.seed,
        difficulty: selectedEpisode.band,
      });
    onGameEvent?.('counting', 'start', {
      level: index,
      round: 0,
      seed: nextRun.run.seed,
      difficulty: selectedEpisode.band,
    });
    onGameEvent?.('counting', 'question', {
      level: index,
      round: 1,
      seed: nextRun.run.seed,
      difficulty: selectedEpisode.band,
    });
    speak(COUNT_THE_STARS_NARRATION.instruction, {
      premium: false,
      segments: [COUNT_THE_STARS_NARRATION.instruction],
    });
    playSfx('launch');
  };

  const prepareEpisode = (index, preserved = null) => {
    setOptionsOpen(false);
    if (index > progress.unlockedEpisode) return;
    cancelNarration();
    const currentProgress = refreshProgress();
    if (!currentProgress.ok || index > currentProgress.progress.unlockedEpisode) {
      setSaveMessage('Saved surveys could not be checked. Retry before starting.');
      return;
    }
    const pendingRewards = getCountTheStarsPendingReceiptsStrict(playerId);
    if (!pendingRewards.ok) {
      setReceiptError(pendingRewards.error || 'Saved stars could not be checked.');
      return;
    }
    if (pendingRewards.receipts.length) {
      setSelectedEpisode(index);
      setReceiptError('Sync saved stars before starting another survey.');
      void drainReceipts();
      return;
    }
    const seed = preserved?.seed ?? createCountRunSeed();
    const recent = preserved?.recent ?? currentProgress.progress.recentQuestionIds[index] ?? [];
    recentRef.current = recent;
    const nextRun = preserved?.run ?? createCountTheStarsRun(index, seed, recent);
    if (preserved?.taps) {
      const { round: position, taps, hints, mistakes, hint, mistake } = preserved;
      const question = nextRun.rounds[position];
      setRun(nextRun);
      setRoundIndex(position);
      setEpisodeIndex(index);
      setTappedIds(taps);
      setHintCount(hints);
      setMistakeCount(mistakes);
      setRoundHadHint(hint);
      setRoundHadMistake(mistake);
      if (hint) setHintText(getCountQuestionStrategy(question, COUNT_THE_STARS_EPISODES[index]));
      setFeedback(mistake ? COUNT_THE_STARS_NARRATION.recountClue : COUNT_THE_STARS_NARRATION.countQuestion);
      setPhase(taps.length === question.count ? 'answer' : 'count');
      onGameEvent?.('counting', 'question', {
        level: index,
        round: position + 1,
        seed,
        difficulty: COUNT_THE_STARS_EPISODES[index].band,
      });
      return;
    }
    if (!nextRun) return;
    const saved = rememberCountTheStarsRunStrict(
      playerId,
      index,
      nextRun.rounds.map(({ id }) => id),
    );
    if (!saved.ok) {
      setPendingStart({ index, seed, run: nextRun, recent });
      setSaveMessage('Your survey is ready, but its progress could not be saved. Retry saving survey.');
      setSelectedEpisode(index);
      setPhase('map');
      return;
    }
    beginSavedRun(index, { run: nextRun, seed, savedProgress: saved.progress });
  };

  useEffect(() => {
    if (!run || !progressState.ok || !['count', 'answer'].includes(phase)) return;
    saveCountTrail(playerId, {
      level: episodeIndex,
      seed: run.seed,
      round: roundIndex,
      taps: tappedIds,
      mistakes: mistakeCount,
      hints: hintCount,
      mistake: roundHadMistake,
      hint: roundHadHint,
      history: progressState.progress.recentQuestionIds[episodeIndex],
      recent: recentRef.current,
    });
  }, [
    episodeIndex,
    roundIndex,
    phase,
    progressState,
    playerId,
    tappedIds,
    mistakeCount,
    hintCount,
    roundHadMistake,
    roundHadHint,
    run,
  ]);

  const startEpisode = (index) => prepareEpisode(index);
  const retryStart = () => pendingStart && prepareEpisode(pendingStart.index, pendingStart);

  const handleTapObject = (objectId) => {
    if (phase !== 'count' || !round || tappedIds.includes(objectId)) return;
    const nextTapped = [...tappedIds, objectId];
    setTappedIds(nextTapped);
    playSfx('tap');
    if (nextTapped.length === round.count) {
      setPhase('answer');
      setFeedback(COUNT_THE_STARS_NARRATION.countQuestion);
      const narration = countAnswerNarration(nextTapped.length);
      speak(narration.text, { premium: false, segments: narration.segments });
    } else {
      speak(String(nextTapped.length), { premium: false, segments: [String(nextTapped.length)] });
    }
  };

  const saveCompletedSurvey = async () => {
    const stars = mistakeCount === 0 && hintCount === 0 ? 3 : mistakeCount <= 2 ? 2 : 1;
    let completion = completionRef.current;
    if (!completion?.localSaved) {
      const priorDraft = completion?.draft || {
        newlyCompleted: !progress.completedEpisodeIds.includes(episode.id),
        newlyEarnedPage:
          !progress.completedEpisodeIds.includes(episode.id) &&
          !progress.earnedConstellationPageIds.includes(episode.pageId),
      };
      completionRef.current = { draft: priorDraft, localSaved: false };
      const result = recordCountTheStarsCompletionStrict(
        playerId,
        episodeIndex,
        stars,
        run.rounds.map(({ id }) => id),
      );
      if (!result.ok) {
        setCompletionSaved(false);
        setCompletionReady(false);
        setSaveMessage(result.error || 'The survey result could not be saved.');
        setLastResult({ pending: true, stars });
        return false;
      }
      completion = {
        ...result,
        newlyCompleted: result.newlyCompleted || priorDraft.newlyCompleted,
        newlyEarnedPage: result.newlyEarnedPage || priorDraft.newlyEarnedPage,
        draft: priorDraft,
        localSaved: true,
      };
      completionRef.current = completion;
      saveCountTrail(playerId, null);
      setLastResult(completion);
      setProgressState({ ok: true, progress: result.progress });
      setCompletionSaved(true);
      if (result.newlyCompleted && episodeIndex < lastEpisode)
        setSelectedEpisode(episodeIndex + 1);
      onGameEvent?.('counting', 'level_complete', {
        level: episodeIndex,
        round: run.rounds.length,
        seed: run.seed,
        firstAttempt: mistakeCount === 0,
        hints: hintCount,
        difficulty: episode.band,
      });
    }
    const claimsConfirmed = await drainReceipts();
    const refreshed = getCountTheStarsPendingReceiptsStrict(playerId);
    const noPending = refreshed.ok && refreshed.receipts.length === 0;
    setCompletionReady(Boolean(claimsConfirmed && noPending));
    setSaveMessage(noPending ? '' : 'Your survey is saved. Retry saved stars to finish syncing.');
    return Boolean(claimsConfirmed && noPending);
  };

  const retryCompletion = () => {
    if (phase === 'fact' && completionRef.current) void saveCompletedSurvey();
    else if (phase === 'fact') void saveCompletedSurvey();
  };

  const handleAnswer = (answer) => {
    if (!round || phase !== 'answer') return;
    if (answer !== round.count) {
      setRoundHadMistake(true);
      setMistakeCount((count) => count + 1);
      setFeedback(COUNT_THE_STARS_NARRATION.recountClue);
      onGameEvent?.('counting', 'answer_attempt', {
        level: episodeIndex,
        round: roundIndex + 1,
        seed: run.seed,
        correct: false,
        firstAttempt: !roundHadMistake,
        hints: Number(roundHadHint),
      });
      speak(COUNT_THE_STARS_NARRATION.recountClue, {
        premium: false,
        segments: [COUNT_THE_STARS_NARRATION.recountClue],
      });
      playSfx('wrong');
      return;
    }
    const firstAttempt = !roundHadMistake;
    onGameEvent?.('counting', 'answer_attempt', {
      level: episodeIndex,
      round: roundIndex + 1,
      seed: run.seed,
      correct: true,
      firstAttempt,
      hints: Number(roundHadHint),
    });
    onGameEvent?.('counting', 'answer_correct', {
      level: episodeIndex,
      round: roundIndex + 1,
      seed: run.seed,
      firstAttempt,
      hints: Number(roundHadHint),
      difficulty: episode.band,
    });
    setFeedback(praiseFor(firstAttempt && !roundHadHint ? 3 : 2));
    setHintText('');
    setPhase('fact');
    const narration = countCorrectNarration(praiseFor(firstAttempt && !roundHadHint ? 3 : 2), round.explanation);
    speak(narration.text, { premium: false, segments: narration.segments });
    playSfx('success');
    if (roundIndex === run.rounds.length - 1) void saveCompletedSurvey();
    else advance(true);
  };

  const showCountingClue = () => {
    if (!round || roundHadHint || !['count', 'answer'].includes(phase)) return;
    const clue =
      COUNT_THE_STARS_NARRATION.hints[arrangement === 'split-groups' ? 0 : arrangement === 'scattered' ? 1 : 2];
    setRoundHadHint(true);
    setHintCount((count) => count + 1);
    setHintText(clue);
    onGameEvent?.('counting', 'hint', {
      level: episodeIndex,
      round: roundIndex + 1,
      seed: run.seed,
      hints: 1,
      hintType: 'counting_strategy',
      difficulty: episode.band,
    });
    speak(clue, { premium: false, segments: [clue] });
  };

  const restartCount = () => {
    if (!round || phase !== 'answer') return;
    setTappedIds([]);
    setRoundHadHint(true);
    setHintCount((count) => count + 1);
    setHintText('Start at 1. Collect each one again.');
    setFeedback('Tap each object once, then choose the total again.');
    setPhase('count');
    speak(COUNT_THE_STARS_NARRATION.instruction, {
      premium: false,
      segments: [COUNT_THE_STARS_NARRATION.instruction],
    });
  };

  const replayFact = () => {
    if (!round || phase !== 'fact') return;
    const narration = countCorrectNarration(praiseFor(!roundHadMistake && !roundHadHint ? 3 : 2), round.explanation);
    speak(narration.text, { premium: false, segments: narration.segments });
  };

  const advance = (continuous = false) => {
    if ((!continuous && phase !== 'fact') || !run) return;
    if (roundIndex === run.rounds.length - 1 && !completionReady) return;
    if (!continuous) cancelNarration();
    if (roundIndex < run.rounds.length - 1) {
      const nextIndex = roundIndex + 1;
      setRoundIndex(nextIndex);
      setTappedIds([]);
      setRoundHadMistake(false);
      setRoundHadHint(false);
      setHintText('');
      setFeedback(`Round ${nextIndex + 1} of ${run.rounds.length}. Tap each object once.`);
      setPhase('count');
      onGameEvent?.('counting', 'question', {
        level: episodeIndex,
        round: nextIndex + 1,
        seed: run.seed,
        difficulty: episode.band,
      });
      return;
    }
    setPhase('complete');
    setFeedback(COUNT_THE_STARS_NARRATION.episodeComplete);
    speak(COUNT_THE_STARS_NARRATION.episodeComplete, {
      premium: false,
      segments: [COUNT_THE_STARS_NARRATION.episodeComplete],
    });
  };

  const leaveGame = () => {
    cancelNarration();
    if (run)
      onGameEvent?.('counting', 'leave', {
        level: episodeIndex,
        round: roundIndex + 1,
        seed: run.seed,
        difficulty: episode.band,
      });
    onBack?.();
  };

  const openCollection = () => {
    cancelNarration();
    setOptionsOpen(false);
    setPhase('collection');
  };

  useEffect(() => {
    if (!optionsOpen) headingRef.current?.focus({ preventScroll: true });
  }, [phase, optionsOpen, roundIndex]);
  useEffect(() => {
    if (phase === 'fact') nextRef.current?.focus({ preventScroll: true });
  }, [phase, completionReady]);

  const closeOptions = () => setOptionsOpen(false);
  const menu = phase === 'map' || phase === 'complete' || phase === 'collection';
  const nextIndex =
    pendingStart?.index ??
    Math.min(lastEpisode, progress.unlockedEpisode, Math.max(selectedEpisode, progress.completedEpisodeIds.length));
  const recommended = COUNT_THE_STARS_EPISODES[nextIndex];
  const replay = progress.completedEpisodeIds.includes(recommended.id);
  const nextLabel = replay
    ? `Replay: ${recommended.name}`
    : phase === 'complete'
      ? `Next: ${recommended.name}`
      : `Start: ${recommended.name}`;
  const soundChoice = {
    label: soundOn ? 'Turn sound off' : 'Turn sound on',
    action: () => {
      closeOptions();
      onToggleSound?.();
    },
  };
  const canStart = progressState.ok && !receiptBusy && !receiptError;
  const surveys = COUNT_THE_STARS_EPISODES.slice(0, lastEpisode + 1).map((item, index) => {
    const complete = progress.completedEpisodeIds.includes(item.id);
    return {
      label: `${item.name}${index > progress.unlockedEpisode ? ' · Locked' : complete ? ' · Complete' : ''}`,
      description: item.skill,
      button: `${complete ? 'Replay' : 'Start'}: ${item.name}`,
      disabled: !canStart || Boolean(pendingStart) || index > progress.unlockedEpisode,
      action: () => startEpisode(index),
    };
  });
  const playChoices = [
    ...(soundOn
      ? [
          {
            label: 'Hear instructions',
            action: () => {
              closeOptions();
              readAgain();
            },
          },
        ]
      : []),
    {
      label: 'Choose a survey',
      action: () => {
        setReview(false);
        closeOptions();
        setPhase('map');
      },
    },
    {
      label: 'Constellation book',
      action: () => {
        setReview(false);
        openCollection();
      },
    },
    soundChoice,
    { label: littleMode ? 'Back to home' : 'Back to Maths Missions', action: leaveGame },
  ];
  const needsCompletion = phase === 'fact' && roundIndex === run.rounds.length - 1 && !completionReady;
  const heading =
    phase === 'map'
      ? 'Count the Stars'
      : phase === 'collection'
        ? 'Constellation book'
        : phase === 'complete'
          ? 'Survey saved!'
          : phase === 'count'
            ? 'Tap each object once.'
            : phase === 'answer'
              ? `How many ${pluralOf(round.scene.noun)} did you count?`
              : 'Count complete!';
  const readAgain = () =>
    speak(COUNT_THE_STARS_NARRATION.instruction, {
      premium: false,
      segments: [COUNT_THE_STARS_NARRATION.instruction],
    });

  const previous = run?.rounds[roundIndex - 1];
  const study = review && previous;
  const display = study || round;
  const marked = study ? display.objects.map((o) => o.id) : tappedIds;
  const replayPrevious = () => {
    if (!previous) return;
    const narration = countCorrectNarration('Great counting!', previous.explanation);
    speak(narration.text, { premium: false, segments: narration.segments });
  };
  if (!menu && !optionsOpen && display) {
    const counting = !study && phase === 'count';
    const noun = display.scene.noun;
    const title = study
      ? 'You found ' + display.count + '!'
      : counting
        ? 'Collect the ' + (display.count === 1 ? noun : pluralOf(noun))
        : heading;
    return (
      <main data-board-focus="" className="count-survey-focus star-pick" data-count-phase={study ? 'study' : phase}>
        <header>
          <div>
            <p>
              {episode.name} · {roundIndex + (study ? 0 : 1)} / {run.rounds.length}
            </p>
            <h1 ref={headingRef} tabIndex={-1}>
              {title}
            </h1>
          </div>
          {!needsCompletion && (
            <button
              onClick={() => {
                cancelNarration();
                setOptionsOpen(true);
              }}
            ><Cue kind="options">Options</Cue></button>
          )}
        </header>
        <section className="pick-sky">
          <div
            style={{ '--diameter': surveySize(display.objects) * 20 + '%' }}
            data-layout-variant={display.layoutVariant}
            data-count-episode={episode.id}
            data-count-question={display.id}
            data-run-seed={run.seed}
            data-round-index={roundIndex + (study ? 0 : 1)}
            role="group"
            aria-label={'Counting board for ' + display.scene.title}
            onPointerDown={(e) => {
              if (!counting || !e.isPrimary || e.button !== 0) return;
              const button = e.target.closest('[data-object]');
              sweep.current = { id: e.pointerId };
              e.currentTarget.setPointerCapture(e.pointerId);
              if (button) handleTapObject(display.objects[Number(button.dataset.object)].id);
            }}
            onPointerMove={(e) => {
              if (!counting || sweep.current?.id !== e.pointerId) return;
              const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-object]');
              if (target && e.currentTarget.contains(target))
                handleTapObject(display.objects[Number(target.dataset.object)].id);
            }}
            onLostPointerCapture={() => {
              sweep.current = null;
            }}
            onPointerCancel={() => {
              sweep.current = null;
            }}
            onPointerUp={() => {
              sweep.current = null;
            }}
          >
            <Survey round={display} taps={marked} />
            {display.objects.map((object, i) => {
              const number = marked.indexOf(object.id) + 1;
              return (
                <button
                  key={object.id}
                  type="button"
                  data-object={i}
                  disabled={!counting}
                  aria-pressed={number > 0}
                  aria-label={noun + (number ? ', counted as ' + number : ', not counted yet')}
                  style={{ left: object.x + '%', top: object.y + '%' }}
                  onClick={(e) => {
                    if (e.detail === 0) handleTapObject(object.id);
                  }}
                >
                  <CountMotif kind={display.scene.motif} accent={display.scene.accent} />
                  {number > 0 && <span>{number}</span>}
                </button>
              );
            })}
          </div>
        </section>
        <footer>
          {study ? (
            <>
              <p role="status">{display.explanation}</p>
              <div>
                {soundOn && <button onClick={replayPrevious}><Cue kind="hear">Hear explanation</Cue></button>}
                <button
                  className="pick-main"
                  autoFocus
                  onClick={() => {
                    cancelNarration();
                    setReview(false);
                  }}
                >
                  Keep counting
                </button>
              </div>
            </>
          ) : phase === 'count' ? (
            <>
              <div className="pick-progress">
                <strong aria-live="polite">
                  Collected <b data-counted-total>{tappedIds.length}</b>
                </strong>
                <div className="pick-trail" aria-hidden="true">
                  {tappedIds.map((id, i) => (
                    <span key={id}>{i + 1}</span>
                  ))}
                </div>
              </div>
              <p role="status">{hintText || <span className="said">Tap each one or slide across them.</span>}</p>
              <div>
                {!roundHadHint && (
                  <button className="count-survey-hint" onClick={showCountingClue}><Cue kind="hint">Show a clue</Cue></button>
                )}
                {previous && (
                  <button
                    className="count-last"
                    onClick={() => {
                      setReview(true);
                      if (soundOn) replayPrevious();
                    }}
                  >
                    ✓ {previous.explanation} <b>Review</b>
                  </button>
                )}
              </div>
            </>
          ) : phase === 'answer' ? (
            <>
              <div className="count-survey-answers" role="group" aria-label="Choose the total">
                {round.options.map((option) => (
                  <button key={option} onClick={() => handleAnswer(option)}>
                    {option}
                  </button>
                ))}
              </div>
              <div>
                <p role="status">{feedback}</p>
                <button className="count-survey-hint" onClick={restartCount}>
                  Recount from 1
                </button>
              </div>
            </>
          ) : (
            <>
              <p role="status">
                {feedback} {round.explanation}
              </p>
              {needsCompletion ? <p role="alert">{saveMessage || receiptError || 'Saving your survey…'}</p> : null}
              <div>
                {soundOn && !needsCompletion && <button onClick={replayFact}><Cue kind="hear">Hear explanation</Cue></button>}
                {needsCompletion ? (
                  <button ref={nextRef} disabled={receiptBusy} onClick={retryCompletion}>
                    {completionSaved ? 'Retry saved stars' : 'Retry saving survey'}
                  </button>
                ) : (
                  <button className="pick-main" ref={nextRef} onClick={() => advance()}>
                    Finish survey
                  </button>
                )}
              </div>
            </>
          )}
        </footer>
      </main>
    );
  }
  return (
    <div data-board-focus="" className="focus-game orbit-school count-survey-focus" data-count-phase={phase}>
      <main className={`focus-game-body ${menu || optionsOpen ? 'is-menu' : ''}`}>
        <header className="focus-game-heading">
          {!menu && (
            <p>
              Count the Stars · {episode.name} · {roundIndex + 1} of {run.rounds.length}
            </p>
          )}
          <h1 ref={headingRef} tabIndex={-1}>
            {heading}
          </h1>
        </header>
        {optionsOpen ? (
          <FocusMenu
            choices={
              menu ? [...surveys, { label: 'Constellation book', action: openCollection }, soundChoice] : playChoices
            }
            onBack={closeOptions}
          />
        ) : phase === 'collection' ? (
          <>
            <div className="my-3 grid gap-3 sm:grid-cols-3">
              {COUNT_CONSTELLATION_PAGES.map((page) => {
                const earned = progress.earnedConstellationPageIds.includes(page.id);
                return (
                  <figure
                    key={page.id}
                    className="rounded-xl bg-indigo-950 p-3 text-center text-white"
                    aria-label={`${page.name}, ${earned ? 'earned' : 'locked'}`}
                  >
                    <ConstellationArt page={page} locked={!earned} />
                    <figcaption>
                      {page.name} · {earned ? 'Earned' : 'Locked'}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
            <button
              type="button"
              className="focus-game-button"
              onClick={() => {
                cancelNarration();
                setPhase('map');
              }}
            >
              Back to surveys
            </button>
          </>
        ) : menu ? (
          <>
            <Welcome counting={true} />
            {phase === 'complete' && (
              <p className="focus-game-message" role="status">
                {episode.name} saved. {lastResult?.newlyEarnedPage ? 'New constellation page earned. ' : ''}Best:{' '}
                {progress.bestStars[episode.id] || 0} stars.
              </p>
            )}
            {saveMessage || receiptError || !progressState.ok ? (
              <p role="alert" className="focus-game-message">
                {saveMessage || receiptError || 'Saved progress could not be checked.'}
              </p>
            ) : (
              <p className="focus-game-message">
                Count {recommended.min} to {recommended.max} objects in six star scenes.
              </p>
            )}
            <div className="focus-game-actions">
              {!progressState.ok ? (
                <button
                  type="button"
                  className="focus-game-button is-primary"
                  onClick={() => {
                    if (refreshProgress().ok) {
                      setSaveMessage('');
                      setReceiptError('');
                    }
                  }}
                >
                  Retry reading saved surveys
                </button>
              ) : receiptError ? (
                <button
                  type="button"
                  className="focus-game-button is-primary"
                  disabled={receiptBusy}
                  onClick={() => void drainReceipts()}
                >
                  Retry saved stars
                </button>
              ) : (
                <button
                  type="button"
                  data-keep-going={phase === 'complete' ? '' : 'cover'}
                  className="focus-game-button is-primary"
                  onClick={pendingStart ? retryStart : () => startEpisode(nextIndex)}
                  disabled={!canStart}
                >
                  {pendingStart ? 'Retry saving survey' : nextLabel}
                </button>
              )}
              <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
};

export default function CountSession(props) {
  return <AmariCountTheStars key={props.playerId} {...props} />;
}
