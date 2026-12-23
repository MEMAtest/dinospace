import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import { Sum, Welcome } from './NumberStage.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARITHMETIC_CHAPTERS,
  arithmeticNarrationSegments,
  createAdditionRun,
  createArithmeticSeed,
  arithmeticRewardUnits,
  scoreArithmeticResults,
} from '../../data/arithmeticAdventure.js';
import {
  readArithmeticProgressStrict,
  rememberStartedArithmeticRunStrict,
  recordArithmeticRunCompletionStrict,
  getPendingArithmeticRewardReceiptsStrict,
  pendingArithmeticRewardReceipts,
  markArithmeticRewardReceiptClaimedStrict,
} from '../../data/arithmeticProgress.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';

import { slots } from './numberToys.js';
import { readJourney, saveJourney } from '../../data/additionJourney.js';
import './additionFlight.css';

const tell = (speak, text, segments = arithmeticNarrationSegments(text)) =>
  speak?.(text, { premium: false, segments });
const noopCancel = () => {};
const colorHex = {
  red: '#f43f5e',
  blue: '#0ea5e9',
  gold: '#fbbf24',
  pink: '#f472b6',
  violet: '#8b5cf6',
  brown: '#92400e',
  teal: '#14b8a6',
};
const ObjectToken = ({ object, color }) => {
  const fill = colorHex[color] || colorHex.teal;
  if (object === 'counter') return <circle cx="16" cy="16" r="11" fill={fill} stroke="#fff" strokeWidth="2" />;
  if (object === 'apple')
    return (
      <>
        <path
          d="M16 11c-5-5-12-1-11 6 1 7 6 12 11 8 5 4 10-1 11-8 1-7-6-11-11-6Z"
          fill={fill}
          stroke="#7f1d1d"
          strokeWidth="1.5"
        />
        <path
          d="M16 11c-1-4 1-6 4-7M16 9c-3-4-6-3-7-2 1 3 3 4 7 4Z"
          fill="#65a30d"
          stroke="#3f6212"
          strokeWidth="1.2"
        />
      </>
    );
  if (object === 'shell')
    return (
      <>
        <path d="M4 25a12 12 0 0 1 24 0Z" fill={fill} stroke="#075985" strokeWidth="1.5" />
        <path d="M16 14 7 24m9-10-3 10m3-10 3 10m-3-10 9 10" fill="none" stroke="#fff" strokeWidth="1.5" />
      </>
    );
  if (object === 'star')
    return (
      <polygon
        points="16,2 20,11 30,12 23,19 25,29 16,24 7,29 9,19 2,12 12,11"
        fill={fill}
        stroke="#92400e"
        strokeWidth="1.5"
      />
    );
  if (object === 'flower')
    return (
      <>
        <g fill={fill} stroke="#9d174d" strokeWidth="1">
          <circle cx="16" cy="6" r="5" />
          <circle cx="25" cy="12" r="5" />
          <circle cx="22" cy="23" r="5" />
          <circle cx="10" cy="23" r="5" />
          <circle cx="7" cy="12" r="5" />
        </g>
        <circle cx="16" cy="15" r="5" fill="#facc15" />
      </>
    );
  if (object === 'gem')
    return <polygon points="8,3 24,3 31,11 16,30 1,11" fill={fill} stroke="#5b21b6" strokeWidth="1.5" />;
  if (object === 'cookie')
    return (
      <>
        <circle cx="16" cy="16" r="13" fill={fill} stroke="#78350f" strokeWidth="1.5" />
        <g fill="#451a03">
          <circle cx="10" cy="11" r="1.7" />
          <circle cx="21" cy="9" r="1.6" />
          <circle cx="17" cy="18" r="1.8" />
          <circle cx="10" cy="22" r="1.5" />
          <circle cx="24" cy="22" r="1.5" />
        </g>
      </>
    );
  return <circle cx="16" cy="16" r="11" fill={fill} stroke="#fff" strokeWidth="2" />;
};

// WebGL and the illustrated fallback share the same direct manipulation surface.
function Trays({ question: q, joined, change }) {
  const finger = useRef(null),
    suppress = useRef(false);
  const [position, setPosition] = useState(null);
  const bond = q.type === 'bond',
    combined = joined !== bond;
  const cue = bond
    ? joined
      ? 'Tap to put them back'
      : 'Tap to split the colours'
    : joined
      ? 'Tap to split them'
      : 'Tap or slide to join';
  function move(e) {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - f.x),
      dy = Math.abs(e.clientY - f.y);
    if (dx < 9 && dy < 9 && !suppress.current) return;
    suppress.current = true;
    const step = Math.min(1, dx / (f.width * 0.43));
    setPosition(joined ? 1 - step : step);
  }
  function release(e, cancel = false) {
    const f = finger.current;
    if (f?.id !== e.pointerId) return;
    finger.current = null;
    setPosition(null);
    if (cancel || f.question !== q) {
      suppress.current = true;
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const d = Math.abs(e.clientX - f.x);
    if (!suppress.current && d < 9) return;
    suppress.current = true;
    if (
      d >= r.width * 0.2 &&
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    )
      change(!joined);
  }
  function draw(count, start, offset) {
    if (!count)
      return (
        <text x={offset} y="46" textAnchor="middle" fill="white" fontSize="16">
          0
        </text>
      );
    return slots(count, combined ? 10 : 4.85, 5).map(([x, y, r], i) => (
      <svg key={i} x={offset + (x - r) * 10} y={38 - (y + r) * 10} width={20 * r} height={20 * r} viewBox="0 0 32 32">
        <ObjectToken object={q.object} color={bond && i + start >= q.a ? 'gold' : q.color} />
      </svg>
    ));
  }
  return (
    <button
      type="button"
      className="sum-toys"
      data-addition-model=""
      data-groups-joined={joined || undefined}
      aria-label={cue}
      aria-pressed={joined}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || finger.current) return;
        suppress.current = false;
        finger.current = {
          question: q,
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          width: e.currentTarget.clientWidth,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={(e) => release(e)}
      onPointerCancel={(e) => release(e, true)}
      onLostPointerCapture={(e) => release(e, true)}
      onClick={(e) => {
        if (!suppress.current || !e.detail) change(!joined);
        suppress.current = false;
      }}
    >
      <span className="sum-canvas">
        <Sum question={q} joined={joined} position={position} />
        <svg aria-hidden="true" viewBox="0 0 120 76" className="sum-flat">
          {combined ? (
            draw(q.a + q.b, 0, 60)
          ) : (
            <>
              {draw(q.a, 0, 30)}
              <text x="60" y="42" textAnchor="middle" fontSize="10" fill="white">
                +
              </text>
              {draw(q.b, q.a, 90)}
            </>
          )}
        </svg>
      </span>
      <span className="sum-cue">{cue}</span>
    </button>
  );
}

function equation(q, solved) {
  return q.type === 'bond'
    ? `${q.a} + ${solved ? q.b : '?'} = ${q.total}`
    : `${q.a} + ${q.b} = ${solved ? q.answer : '?'}`;
}

function Journey({
  onBack,
  playSfx = () => {},
  soundOn,
  onToggleSound,
  speak = () => {},
  cancelNarration = noopCancel,
  onCelebrate = () => {},
  onGameEvent,
  onPhaseChange,
  playerId = 'amari',
  littleMode = false,
}) {
  const [review, setReview] = useState(null);
  const [reviewJoined, setReviewJoined] = useState(true);
  const recentRef = useRef([]);
  const auto = useRef(true);
  const solved = useRef(null);
  const [progressState, setProgressState] = useState(() => readArithmeticProgressStrict('addition', playerId));
  const progress = progressState.ok
    ? progressState.progress
    : { completedChapterIds: [], bestStars: {}, recentQuestionIds: {} };
  // Askia stays with the first kind of question. The rest is for later.
  const lastChapter = littleMode ? 0 : ARITHMETIC_CHAPTERS.length - 1;
  const unlockedChapter = Math.min(progress.completedChapterIds.length, lastChapter);
  const [chapterIndex, setChapterIndex] = useState(() =>
    Math.min(
      readArithmeticProgressStrict('addition', playerId).progress?.completedChapterIds.length || 0,
      lastChapter,
    ),
  );
  const [phase, setPhase] = useState('start');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const headingRef = useRef(null);
  const nextRef = useRef(null);
  const [seed, setSeed] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [mistake, setMistake] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [completedResults, setCompletedResults] = useState([]);
  const [modelJoined, setModelJoined] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [completionPending, setCompletionPending] = useState(false);
  const [completionError, setCompletionError] = useState('');
  const [startError, setStartError] = useState('');
  const [rewardDrainBusy, setRewardDrainBusy] = useState(true);
  const [rewardClaimError, setRewardClaimError] = useState(false);
  const [pendingRewardReceipt, setPendingRewardReceipt] = useState(null);
  const [progressRetryBusy, setProgressRetryBusy] = useState(false);
  const pendingStartRef = useRef(null);
  const pendingCompletionRef = useRef(null);
  const completionBusyRef = useRef(false);
  const receiptClaimsRef = useRef(new Map());
  const receiptDrainRef = useRef(null);
  const reconciledReceiptsRef = useRef(new Set());
  const chapter = ARITHMETIC_CHAPTERS[chapterIndex];
  const question = rounds[roundIndex];
  const canStart = progressState.ok && !rewardDrainBusy && !pendingRewardReceipt && !rewardClaimError;

  const refreshProgress = useCallback(() => {
    const loaded = readArithmeticProgressStrict('addition', playerId);
    setProgressState(loaded);
    return loaded;
  }, [playerId]);

  const claimRewardReceipt = useCallback(
    async (receipt) => {
      if (!receipt?.id || !Number.isInteger(receipt.rewardDelta) || receipt.rewardDelta <= 0 || receipt.claimed)
        return true;
      const claimId = `${playerId || 'amari'}:${receipt.id}`;
      if (reconciledReceiptsRef.current.has(claimId)) return true;
      const existing = receiptClaimsRef.current.get(claimId);
      if (existing) return existing;
      const operation = Promise.resolve().then(async () => {
        setPendingRewardReceipt(receipt);
        let parent;
        try {
          parent = await onCelebrate(
            `${ARITHMETIC_CHAPTERS.find(({ id }) => id === receipt.chapterId)?.title || 'Addition'} complete!`,
            arithmeticRewardUnits(receipt.rewardDelta),
            0,
            'addition',
            {
              quiet: true,
              rewardToken: rewardClaimToken('addition', receipt.id),
            },
          );
        } catch {
          parent = null;
        }
        if (parent?.persisted !== true) {
          setRewardClaimError(true);
          return false;
        }
        const marked = markArithmeticRewardReceiptClaimedStrict('addition', playerId, receipt.id);
        if (!marked.ok) {
          setRewardClaimError(true);
          return false;
        }
        reconciledReceiptsRef.current.add(claimId);
        setProgressState({ ok: true, status: 'ready', progress: marked.progress });
        setPendingRewardReceipt(null);
        setRewardClaimError(false);
        return true;
      });
      receiptClaimsRef.current.set(claimId, operation);
      try {
        return await operation;
      } finally {
        if (receiptClaimsRef.current.get(claimId) === operation) receiptClaimsRef.current.delete(claimId);
      }
    },
    [onCelebrate, playerId],
  );

  const drainPendingRewards = useCallback(async () => {
    if (receiptDrainRef.current) return receiptDrainRef.current;
    const operation = (async () => {
      setRewardDrainBusy(true);
      setRewardClaimError(false);
      const loaded = getPendingArithmeticRewardReceiptsStrict('addition', playerId);
      if (!loaded.ok) {
        setProgressState(loaded);
        setRewardClaimError(true);
        return false;
      }
      setProgressState(loaded);
      let failed = false;
      for (const receipt of loaded.receipts) if (!(await claimRewardReceipt(receipt))) failed = true;
      if (failed) {
        setRewardClaimError(true);
        return false;
      }
      setPendingRewardReceipt(null);
      setRewardClaimError(false);
      refreshProgress();
      return true;
    })();
    receiptDrainRef.current = operation;
    try {
      return await operation;
    } finally {
      if (receiptDrainRef.current === operation) receiptDrainRef.current = null;
      setRewardDrainBusy(false);
    }
  }, [claimRewardReceipt, playerId, refreshProgress]);

  useEffect(() => {
    onPhaseChange?.(phase === 'done' ? 'finish' : phase === 'start' ? 'intro' : 'play');
  }, [phase, onPhaseChange]);
  useEffect(() => {
    if (phase !== 'start') return undefined;
    const timer = window.setTimeout(() => {
      void drainPendingRewards();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [drainPendingRewards, phase]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);
  useEffect(() => {
    if (phase !== 'play' || !question) return;
    onGameEvent?.('addition', 'question', { level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id });
    if (roundIndex === 0) tell(speak, question.prompt, arithmeticNarrationSegments(question));
  }, [phase, question, chapterIndex, chapter.id, roundIndex, seed, speak, onGameEvent]);

  useEffect(() => {
    if (!optionsOpen) headingRef.current?.focus({ preventScroll: true });
  }, [phase, roundIndex, optionsOpen]);
  useEffect(() => {
    if (locked) nextRef.current?.focus({ preventScroll: true });
  }, [locked, completionError]);

  const start = (index = chapterIndex) => {
    auto.current = false;
    setOptionsOpen(false);
    cancelNarration();
    const loaded = readArithmeticProgressStrict('addition', playerId);
    if (!loaded.ok) {
      setProgressState(loaded);
      setStartError(loaded.error || 'Saved progress could not be checked. Retry before starting.');
      return;
    }
    if (
      rewardDrainBusy ||
      pendingRewardReceipt ||
      rewardClaimError ||
      pendingArithmeticRewardReceipts(loaded.progress).length
    ) {
      setStartError('Confirm saved chapter rewards before starting another run.');
      void drainPendingRewards();
      return;
    }
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= ARITHMETIC_CHAPTERS.length ||
      index > Math.min(loaded.progress.completedChapterIds.length, ARITHMETIC_CHAPTERS.length - 1)
    )
      return;
    let attempt = pendingStartRef.current?.chapterIndex === index ? pendingStartRef.current : null;
    if (!attempt) {
      const newSeed = createArithmeticSeed();
      const recent = loaded.progress.recentQuestionIds[index] || [];
      const queue = createAdditionRun({ chapter: index, seed: newSeed, recentIds: recent, little: littleMode });
      attempt = { chapterIndex: index, seed: newSeed, queue, recent };
    }
    pendingStartRef.current = attempt;
    const { seed: newSeed, queue } = attempt;
    const remembered = rememberStartedArithmeticRunStrict('addition', playerId, index, queue);
    if (!remembered.ok) {
      setProgressState(loaded);
      setChapterIndex(index);
      setStartError('Question history could not be saved. Retry to start this same six-question run.');
      return;
    }
    recentRef.current = attempt.recent;
    setReview(null);
    pendingStartRef.current = null;
    setProgressState({ ok: true, status: 'ready', progress: remembered.progress });
    setStartError('');
    setChapterIndex(index);
    setSeed(newSeed);
    setRounds(queue);
    setRoundIndex(0);
    setMistake(false);
    setHintUsed(false);
    setLocked(false);
    setFeedback('');
    setCompletedResults([]);
    setHintCount(0);
    setModelJoined(false);
    setCompletionPending(false);
    setCompletionError('');
    pendingCompletionRef.current = null;
    setPhase('play');
    onGameEvent?.('addition', 'start', { level: index, seed: newSeed, difficulty: ARITHMETIC_CHAPTERS[index].id });
    if (loaded.progress.completedChapterIds.includes(ARITHMETIC_CHAPTERS[index].id)) {
      onGameEvent?.('addition', 'replay', {
        level: index,
        seed: newSeed,
        difficulty: ARITHMETIC_CHAPTERS[index].id,
        hintCount: 0,
      });
    }
  };

  // Wait for reward reconciliation before resuming or opening a fresh tray.
  useEffect(() => {
    if (!auto.current || phase !== 'start' || !canStart) return;
    const timer = setTimeout(() => {
      auto.current = false;
      const resume = readJourney(playerId, progress);
      if (!resume) {
        start(unlockedChapter);
        return;
      }
      recentRef.current = resume.recent;
      setRounds(resume.rounds);
      setChapterIndex(resume.chapter);
      setSeed(resume.seed);
      setCompletedResults(resume.completed);
      setRoundIndex(resume.completed.length);
      setHintCount(resume.completed.reduce((n, row) => n + row.hintCount, Number(resume.hint)));
      setHintUsed(resume.hint);
      setMistake(resume.mistake);
      setModelJoined(resume.joined);
      if (resume.hint) setFeedback(resume.rounds[resume.completed.length].clue);
      setPhase('play');
    }, 0);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (phase === 'play' && !locked)
      saveJourney(playerId, {
        chapter: chapterIndex,
        seed,
        recent: recentRef.current,
        joined: modelJoined,
        hint: hintUsed,
        mistake,
        results: completedResults,
      });
  }, [phase, locked, playerId, chapterIndex, seed, modelJoined, hintUsed, mistake, completedResults]);

  const attempt = (value) => {
    if (!question || locked || solved.current === question) return;
    const firstAttempt = !mistake;
    const correct = value === question.answer;
    onGameEvent?.('addition', 'answer_attempt', {
      level: chapterIndex,
      round: roundIndex,
      seed,
      difficulty: chapter.id,
      skill: chapter.skill,
      item: question.id,
      response: value,
      correct,
      firstAttempt,
      diagnosticOnly: correct,
    });
    if (!correct) {
      setMistake(true);
      setFeedback(
        question.type === 'bond' ? 'Check how the two parts fit the whole.' : 'Count both groups, then count on.',
      );
      tell(speak, question.clue, arithmeticNarrationSegments(question, 'clue'));
      playSfx('wrong');
      return;
    }
    solved.current = question;
    setLocked(true);
    setFeedback(question.explanation);
    setModelJoined(true);
    const result = {
      id: question.id,
      value,
      correct: true,
      firstAttempt,
      priorWrong: mistake,
      hintCount: hintUsed ? 1 : 0,
    };
    const results = [...completedResults, result];
    setCompletedResults(results);
    if (roundIndex === rounds.length - 1) {
      const stars = scoreArithmeticResults(results).stars;
      pendingCompletionRef.current = { chapterIndex, rounds, stars, seed, hintCount, completionEventSent: false };
      setCompletionError('');
    }
    playSfx('success');
    onGameEvent?.('addition', 'answer_correct', {
      level: chapterIndex,
      round: roundIndex,
      seed,
      difficulty: chapter.id,
      skill: chapter.skill,
      item: question.id,
      response: value,
      expected: question.answer,
      correct: true,
      firstAttempt,
      independent: firstAttempt && !hintUsed,
      priorWrong: mistake,
      hints: hintUsed ? 1 : 0,
    });
    cancelNarration();
    // Askia cannot read the next sum, so he hears it straight after the answer.
    const following = littleMode && rounds[roundIndex + 1];
    tell(speak, following ? `${question.explanation} ${following.prompt}` : question.explanation, [
      ...arithmeticNarrationSegments(question, 'explanation'),
      ...(following ? arithmeticNarrationSegments(following) : []),
    ]);
    if (roundIndex === rounds.length - 1) void finishChapter(pendingCompletionRef.current);
    else {
      setRoundIndex(roundIndex + 1);
      setMistake(false);
      setHintUsed(false);
      setLocked(false);
      setModelJoined(false);
      setFeedback('');
    }
  };

  const hint = () => {
    if (!question || locked || hintUsed) return;
    setHintUsed(true);
    setHintCount((count) => count + 1);
    setFeedback(question.clue);
    onGameEvent?.('addition', 'hint', {
      level: chapterIndex,
      round: roundIndex,
      seed,
      difficulty: chapter.id,
      hintType: 'one_step',
    });
    tell(speak, question.clue, arithmeticNarrationSegments(question, 'clue'));
  };

  const finishChapter = async (draft = pendingCompletionRef.current) => {
    if (!draft || completionBusyRef.current) return false;
    completionBusyRef.current = true;
    pendingCompletionRef.current = draft;
    setCompletionPending(true);
    setCompletionError('');
    if (draft.newlyCompleted === undefined) {
      const before = readArithmeticProgressStrict('addition', playerId);
      if (!before.ok) {
        setProgressState(before);
        setCompletionError('Saved progress needs checking. Retry this result.');
        setCompletionPending(false);
        completionBusyRef.current = false;
        return false;
      }
      const chapterId = ARITHMETIC_CHAPTERS[draft.chapterIndex]?.id;
      const wasAlreadyEarned =
        before.progress.completedChapterIds.includes(chapterId) ||
        (before.progress.bestStars[chapterId] || 0) > 0 ||
        before.progress.completedChapterIds.length > draft.chapterIndex;
      draft.newlyCompleted = !wasAlreadyEarned;
    }
    const result = recordArithmeticRunCompletionStrict(
      'addition',
      playerId,
      draft.chapterIndex,
      draft.rounds,
      draft.stars,
    );
    if (!result.ok) {
      setCompletionError('Result ready. Save failed. Retry this result.');
      setCompletionPending(false);
      completionBusyRef.current = false;
      return false;
    }
    draft.newlyCompleted = Boolean(draft.newlyCompleted || result.newlyCompleted);
    setProgressState({ ok: true, status: 'ready', progress: result.progress });
    if (!draft.completionEventSent) {
      draft.completionEventSent = true;
      onGameEvent?.('addition', 'level_complete', {
        level: draft.chapterIndex,
        round: 5,
        seed: draft.seed,
        difficulty: ARITHMETIC_CHAPTERS[draft.chapterIndex].id,
        hintCount: draft.hintCount,
      });
    }
    const drained = await drainPendingRewards();
    if (!drained) {
      setCompletionError('Result saved. Reward needs sync. Retry.');
      setCompletionPending(false);
      completionBusyRef.current = false;
      return false;
    }
    const latest = readArithmeticProgressStrict('addition', playerId);
    if (!latest.ok || pendingArithmeticRewardReceipts(latest.progress).length) {
      if (!latest.ok) setProgressState(latest);
      setCompletionError('Saved rewards need confirmation. Retry.');
      setCompletionPending(false);
      completionBusyRef.current = false;
      return false;
    }
    setProgressState(latest);
    setCompletionPending(false);
    setCompletionError('');
    setFeedback(
      draft.newlyCompleted
        ? `Chapter complete! You earned ${draft.stars} ${draft.stars === 1 ? 'star' : 'stars'}.`
        : `Replay complete! Your best is ${latest.progress.bestStars[ARITHMETIC_CHAPTERS[draft.chapterIndex].id]} ${latest.progress.bestStars[ARITHMETIC_CHAPTERS[draft.chapterIndex].id] === 1 ? 'star' : 'stars'}.`,
    );
    saveJourney(playerId, null);
    setPhase('done');
    playSfx('complete');
    completionBusyRef.current = false;
    pendingCompletionRef.current = null;
    return true;
  };

  const retryProgressRead = () => {
    setProgressRetryBusy(true);
    const loaded = readArithmeticProgressStrict('addition', playerId);
    setProgressState(loaded);
    if (loaded.ok)
      setChapterIndex((current) =>
        Math.min(current, loaded.progress.completedChapterIds.length, lastChapter),
      );
    setProgressRetryBusy(false);
    if (loaded.ok) void drainPendingRewards();
  };

  const leave = () => {
    if (phase === 'play')
      onGameEvent?.('addition', 'leave', { level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id });
    onBack?.();
  };
  const closeOptions = () => setOptionsOpen(false);
  const backLabel = littleMode ? 'Back to home' : 'Back to Maths Missions';
  const menu = phase !== 'play';
  const nextIndex = pendingStartRef.current?.chapterIndex ?? unlockedChapter;
  const recommended = ARITHMETIC_CHAPTERS[nextIndex];
  const retryStart = pendingStartRef.current?.chapterIndex === nextIndex;
  const recommendedLabel = retryStart
    ? 'Retry saving this chapter'
    : littleMode && phase === 'done'
      ? '▶ Play again'
    : progress.completedChapterIds.includes(recommended.id)
      ? `Replay: ${recommended.title}`
      : phase === 'done'
        ? `Next: ${recommended.title}`
        : `Start: ${recommended.title}`;
  const soundChoice = {
    label: soundOn ? 'Turn sound off' : 'Turn sound on',
    action: () => {
      closeOptions();
      onToggleSound?.();
    },
  };
  const chapterChoices = ARITHMETIC_CHAPTERS.slice(0, lastChapter + 1).map((item, index) => {
    const completed = progress.completedChapterIds.includes(item.id);
    return {
      label: `${item.title}${index > unlockedChapter ? ' · Locked' : completed ? ' · Complete' : ''}`,
      button: `${completed ? 'Replay' : 'Start'}: ${item.title}`,
      description: item.skill,
      disabled: !canStart || index > unlockedChapter,
      action: () => start(index),
    };
  });
  const playChoices = [...chapterChoices, soundChoice, { label: backLabel, action: leave }];
  const startBlocked = !progressState.ok || rewardClaimError;
  const previous = rounds[roundIndex - (locked ? 0 : 1)];
  const shown = review || question;
  const hear = (q, field) => {
    cancelNarration();
    tell(speak, q[field], arithmeticNarrationSegments(q, field));
  };
  function study(q) {
    setReviewJoined(true);
    setReview(q);
    if (soundOn) hear(q, 'explanation');
  }
  if ((!menu || review) && !optionsOpen) {
    const example = Boolean(review) || locked;
    return (
      <main
        className="addition-flight"
        data-board-focus=""
        data-addition-phase={review ? 'review' : 'play'}
        data-addition-question={question.id}
        data-addition-run-seed={seed}
      >
        <header>
          <b>
            {review ? 'Last sum' : <Steps at={roundIndex + 1} of={6} />}
          </b>
          {soundOn && (
            <button onClick={() => hear(shown, example ? 'explanation' : 'prompt')}>
              <Cue kind="hear">{example ? 'Hear explanation' : 'Hear question'}</Cue>
            </button>
          )}
          {!example && (
            <button
              onClick={() => {
                cancelNarration();
                setOptionsOpen(true);
              }}
            ><Cue kind="options">Options</Cue></button>
          )}
        </header>
        <h1 ref={headingRef} tabIndex={-1} aria-live="polite" data-spoken={(soundOn && !example) || undefined}>
          <span className={soundOn && !example ? 'said' : undefined}>{example ? shown.explanation : shown.prompt}</span>
        </h1>
        <p className="addition-equation">{equation(shown, example)}</p>
        <Trays
          question={shown}
          joined={review ? reviewJoined : modelJoined}
          change={(joined) => {
            if (review) setReviewJoined(joined);
            else setModelJoined(joined);
            playSfx('click');
          }}
        />
        {review ? (
          <button
            className="sum-keep"
            autoFocus
            onClick={() => {
              cancelNarration();
              setReview(null);
              headingRef.current?.focus({ preventScroll: true });
            }}
          >
            Keep playing
          </button>
        ) : locked ? (
          <div className="sum-help">
            {completionError ? (
              <>
                <span role="alert">{completionError}</span>
                <button
                  ref={nextRef}
                  data-addition-result-retry
                  onClick={() => void finishChapter()}
                  disabled={completionPending}
                >
                  Retry save
                </button>
              </>
            ) : (
              <span role="status">Saving…</span>
            )}
          </div>
        ) : (
          <>
            <div className="maths-answer-grid" data-answers={question.options.length} key={question.id} role="group" aria-label="Choose the answer">
              {question.options.map((option) => (
                <button type="button" key={option} aria-label={'Answer ' + option} onClick={() => attempt(option)}>
                  {option}
                </button>
              ))}
            </div>
            <footer className="sum-help">
              {feedback ? (
                <span role="status">{feedback}</span>
              ) : previous ? (
                <button className="addition-last" onClick={() => study(previous)}>
                  ✓ {equation(previous, true)} · Review
                </button>
              ) : (
                <span className={shown.type === 'bond' ? undefined : 'said'}>{shown.type === 'bond' ? 'How many gold counters?' : 'Choose the total.'}</span>
              )}
              <button
                className="sum-hint"
                onClick={() => {
                  if (!hintUsed) hint();
                  else {
                    setFeedback(question.clue);
                    hear(question, 'clue');
                  }
                }}
              >
                <Cue kind="hint">{hintUsed ? 'Clue again' : 'Show a clue'}</Cue>
              </button>
            </footer>
          </>
        )}
      </main>
    );
  }
  return (
    <div
      data-board-focus=""
      className="focus-game orbit-school maths-focus"
      data-addition-phase={phase}
      data-addition-question={menu ? undefined : question?.id}
      data-addition-run-seed={menu ? undefined : seed}
    >
      <main className={`focus-game-body ${menu || optionsOpen ? 'is-menu' : ''}`}>
        <header className="focus-game-heading">
          {!menu && (
            <p>
              Addition Adventure · {chapter.title} · {roundIndex + 1} of 6
            </p>
          )}
          <h1 ref={headingRef} tabIndex={-1}>
            {phase === 'done' ? 'Chapter saved!' : menu ? 'Addition Adventure' : question?.prompt}
          </h1>
        </header>
        {optionsOpen ? (
          <FocusMenu choices={menu ? [...chapterChoices, soundChoice] : playChoices} onBack={closeOptions} />
        ) : menu ? (
          <>
            <Welcome counting={false} />
            {phase === 'done' && question && (
              <button className="addition-last" onClick={() => study(question)}>
                ✓ {equation(question, true)} · Review
              </button>
            )}
            {phase === 'done' && (
              <p role="status" className="focus-game-message">
                {feedback}
              </p>
            )}
            {startBlocked || startError ? (
              <p role="alert" className="focus-game-message">
                {startError ||
                  (!progressState.ok
                    ? 'Saved chapter progress could not be checked.'
                    : 'Confirm the saved reward before starting.')}
              </p>
            ) : (
              !littleMode && <p className="focus-game-message">{recommended.skill} · six questions</p>
            )}
            <div className="focus-game-actions">
              {startBlocked ? (
                <button
                  type="button"
                  className="focus-game-button is-primary"
                  disabled={progressRetryBusy || rewardDrainBusy}
                  onClick={!progressState.ok ? retryProgressRead : () => void drainPendingRewards()}
                >
                  {!progressState.ok ? 'Retry saved progress' : 'Retry reward confirmation'}
                </button>
              ) : (
                <button
                  type="button"
                  data-addition-start
                  data-keep-going=""
                  className="focus-game-button is-primary"
                  disabled={!canStart}
                  onClick={() => start(nextIndex)}
                >
                  {rewardDrainBusy ? 'Checking saved progress…' : recommendedLabel}
                </button>
              )}
              <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}

export default function AdditionAdventure(props) {
  return <Journey key={props.playerId} {...props} />;
}
