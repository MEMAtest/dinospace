import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import MissionFlow from './MissionFlow.jsx';
import useMathsBookmark from './useMathsBookmark.js';
import { Settings, Volume2, Lightbulb } from 'lucide-react';
import { Welcome } from './NumberStage.jsx';
import { createArithmeticSeed } from '../../data/arithmeticAdventure.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TIME_CHAPTERS, createClockDay, formatClock, timeLabel } from '../../data/timeLineAdventure.js';
import { TIME_TELLER_NARRATION, timeNarrationSegments } from '../../data/batch4Narration.js';
import {
  readTimeLineProgressStrict, rememberTimeLineRunStrict, recordTimeLineRunCompletionStrict,
  getPendingTimeLineRewardReceiptsStrict, pendingTimeLineRewardReceipts, markTimeLineRewardReceiptClaimedStrict,
} from '../../data/timeLineProgress.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { LearningClock } from './TimeLineLearningUI.jsx';
const startTime = q => ({ hour: q?.target.hour===12 ? 9 : 12, minute:0 });
function Daylight({time}) {
  const dayHour = (time.hour+5)%12 + 7 + time.minute/60;
  const daylight = dayHour < 9 ? 'Dawn' : dayHour < 12 ? 'Morning' : dayHour < 15 ? 'Midday' : dayHour < 17 ? 'Afternoon' : 'Evening';
  const arc = (dayHour-7)/12;
  return <div className="clock-sky" aria-hidden="true" data-sky={daylight}>
    <span className="clock-sun" style={{ left:(9+82*arc)+'%',top:(54-44*Math.sin(arc*Math.PI))+'%' }}/>
    <svg viewBox="0 0 500 110" preserveAspectRatio="none">
      <path fill="#427dad" d="M0 14Q125 89 236 59T500 6V110H0"/>
      <path fill="#319879" d="M0 65Q102 38 262 80T500 31V110H0"/>
      {[8,48,86,380,434,470].map((x,i)=><g key={x} transform={`translate(${x} ${i%2?57:72})`}>
        <rect width="27" height="35" fill={i%2?'#fff4c2':'#ffcb91'}/>
        <path d="M-4 1L13 -16L31 1Z" fill={i%2?'#5a49b1':'#c03867'}/>
        <path d="M4 5h7v8H4zm12 0h7v8h-7z" className="clock-light"/>
      </g>)}
      <path fill="#13576a" d="M0 87Q197 123 500 82V110H0"/>
    </svg>
  </div>;
}

const tell = (speak, line, segments) => speak?.(line, { premium: false, segments });
const noopCancel = () => {};
export default function TimeTeller({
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
  backLabel = littleMode ? 'Back to home' : 'Back to Maths Missions',
}) {
  const [progressState, setProgressState] = useState(() => readTimeLineProgressStrict('timeteller', playerId));
  const progress = progressState.ok ? progressState.progress : { completedChapterIds: [], bestStars: {}, recentQuestionIds: {}, unlockedChapter: 0 };
  const [chapterIndex, setChapterIndex] = useState(() => (littleMode ? 0 : readTimeLineProgressStrict('timeteller', playerId).progress?.unlockedChapter || 0));
  const [phase, setPhase] = useState('start');
  const [seed, setSeed] = useState(null);
  const [run, setRun] = useState([]);
  const [ri, setRi] = useState(0);
  const [mistake, setMistake] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [first, setFirst] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [setTime, setSetTime] = useState({
    hour: 12,
    minute: 0
  });
  const [startError, setStartError] = useState('');
  const [completionError, setCompletionError] = useState('');
  const [completionBusy, setCompletionBusy] = useState(false);
  const [rewardDrainBusy, setRewardDrainBusy] = useState(true);
  const [rewardClaimError, setRewardClaimError] = useState(false);
  const [pendingRewardReceipt, setPendingRewardReceipt] = useState(null);
  const [progressRetryBusy, setProgressRetryBusy] = useState(false);
  const [pendingStart, setPendingStart] = useState(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [practice, setPractice] = useState(false);
  const [practiceTime, setPracticeTime] = useState({hour:3, minute:0});
  const [levelUp,setLevelUp] = useState(false);
  const [speechDone,setSpeechDone] = useState(true);
  const headingRef = useRef(null);
  const nextRef = useRef(null);
  const startRef = useRef(null);
  const completionRef = useRef(null);
  const completionBusyRef = useRef(false);
  const receiptClaimsRef = useRef(new Map());
  const receiptDrainRef = useRef(null);
  const reconciledReceiptsRef = useRef(new Set());
  const chapter = TIME_CHAPTERS[chapterIndex],
    q = run[ri];
  // Askia stays with o'clock. Half past and quarter past come later.
  const chapters = littleMode ? TIME_CHAPTERS.slice(0, 1) : TIME_CHAPTERS;
  const topChapter = Math.min(progress.unlockedChapter, chapters.length - 1);
  const canStart = progressState.ok && !rewardDrainBusy && !pendingRewardReceipt && !rewardClaimError;
  const refreshProgress = useCallback(() => {
    const loaded = readTimeLineProgressStrict('timeteller', playerId);
    setProgressState(loaded);
    return loaded;
  }, [playerId]);
  const claimRewardReceipt = useCallback(async (receipt) => {
    if (!receipt?.id || !Number.isInteger(receipt.rewardDelta) || receipt.rewardDelta <= 0 || receipt.claimed) return true;
    const claimId = `${playerId || 'amari'}:${receipt.id}`;
    if (reconciledReceiptsRef.current.has(claimId)) return true;
    const existing = receiptClaimsRef.current.get(claimId);
    if (existing) return existing;
    const operation = Promise.resolve().then(async () => {
      setPendingRewardReceipt(receipt);
      let parent;
      try {
        parent = await onCelebrate(`${TIME_CHAPTERS.find(({ id }) => id === receipt.chapterId)?.title || 'Time Teller'} complete!`, receipt.rewardDelta * 4, 0, 'timeteller', { quiet: true, rewardToken: rewardClaimToken('timeteller', receipt.id) });
      } catch { parent = null; }
      if (parent?.persisted !== true) { setRewardClaimError(true); return false; }
      const marked = markTimeLineRewardReceiptClaimedStrict('timeteller', playerId, receipt.id);
      if (!marked.ok) { setRewardClaimError(true); return false; }
      reconciledReceiptsRef.current.add(claimId);
      setProgressState({ ok: true, progress: marked.progress });
      setPendingRewardReceipt(null);
      setRewardClaimError(false);
      return true;
    });
    receiptClaimsRef.current.set(claimId, operation);
    try { return await operation; }
    finally { if (receiptClaimsRef.current.get(claimId) === operation) receiptClaimsRef.current.delete(claimId); }
  }, [onCelebrate, playerId]);
  const drainPendingRewards = useCallback(async () => {
    if (receiptDrainRef.current) return receiptDrainRef.current;
    const operation = (async () => {
      setRewardDrainBusy(true);
      setRewardClaimError(false);
      const loaded = getPendingTimeLineRewardReceiptsStrict('timeteller', playerId);
      if (!loaded.ok) { setProgressState(loaded); setRewardClaimError(true); return false; }
      setProgressState(loaded);
      let failed = false;
      for (const receipt of loaded.receipts) if (!await claimRewardReceipt(receipt)) failed = true;
      if (failed) { setRewardClaimError(true); return false; }
      setPendingRewardReceipt(null);
      setRewardClaimError(false);
      refreshProgress();
      return true;
    })();
    receiptDrainRef.current = operation;
    try { return await operation; }
    finally { if (receiptDrainRef.current === operation) receiptDrainRef.current = null; setRewardDrainBusy(false); }
  }, [claimRewardReceipt, playerId, refreshProgress]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);
  useEffect(() => {
    onPhaseChange?.(phase === 'done' ? 'finish' : phase === 'start' ? 'intro' : 'play');
  }, [phase, onPhaseChange]);
  useEffect(() => {
    if (phase !== 'start') return undefined;
    const timer = window.setTimeout(() => { void drainPendingRewards(); }, 0);
    return () => window.clearTimeout(timer);
  }, [drainPendingRewards, phase]);
  useEffect(() => {
    if (phase === 'play' && q && !locked && !practice) {
      onGameEvent?.('timeteller', 'question', {
        level: chapterIndex,
        round: ri,
        seed,
        difficulty: chapter.id
      });
      tell(speak, q.prompt, timeNarrationSegments(q));
    }
  }, [phase, q, chapterIndex, ri, seed, chapter.id, speak, onGameEvent, locked, practice]);
  useEffect(() => { if (!optionsOpen) headingRef.current?.focus({ preventScroll: true }); }, [phase, ri, optionsOpen, practice]);
  useEffect(() => { if (locked) nextRef.current?.focus({ preventScroll: true }); }, [locked, completionError]);

  const start = (index = chapterIndex, retry = false) => {
    setOptionsOpen(false);
    cancelNarration();
    const loaded = refreshProgress();
    if (!loaded.ok) { setStartError('Saved progress is unavailable. Try again before starting.'); return; }
    const pending = getPendingTimeLineRewardReceiptsStrict('timeteller', playerId);
    if (!pending.ok || pending.receipts.length || rewardDrainBusy || pendingRewardReceipt || rewardClaimError) {
      setStartError('Finish syncing your saved reward before you start.');
      void drainPendingRewards();
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= chapters.length || index > loaded.progress.unlockedChapter) return;
    let attempt = retry && startRef.current?.chapterIndex === index ? startRef.current : null;
    if (!attempt) {
      const s = createArithmeticSeed();
      const recent = loaded.progress.recentQuestionIds[index] || [];
      bookmark.recent.current=recent;
      const queue = createClockDay({ chapter: index, seed: s, recentIds: recent, little: littleMode });
      attempt = { chapterIndex: index, seed: s, run: queue };
    }
    startRef.current = attempt;
    const remembered = rememberTimeLineRunStrict('timeteller', playerId, index, attempt.run);
    if (!remembered.ok) {
      setProgressState(loaded);
      setChapterIndex(index);
      setPendingStart(attempt);
      setStartError('This run is ready. Save it to begin.');
      return;
    }
    startRef.current = null;
    setPendingStart(null);
    setProgressState({ ok: true, progress: remembered.progress });
    setStartError('');
    setChapterIndex(index);
    setSeed(attempt.seed);
    setRun(attempt.run);
    setRi(0);
    setMistake(false);
    setHintUsed(false);
    setLocked(false);
    setFirst(0);
    setFeedback('');
    setCompletionError('');
    completionRef.current = null;
    setSetTime(startTime(attempt.run[0]));
    setLevelUp(false);
    setPhase('play');
    onGameEvent?.('timeteller', 'start', {
      level: index,
      seed: attempt.seed,
      difficulty: TIME_CHAPTERS[index].id
    });
    if (loaded.progress.completedChapterIds.includes(TIME_CHAPTERS[index].id)) onGameEvent?.('timeteller', 'replay', { level: index, seed: attempt.seed, difficulty: TIME_CHAPTERS[index].id });
  };
  const attempt = time => {
    if (!q || locked) return;
    const ok = time.hour === q.target.hour && time.minute === q.target.minute;
    onGameEvent?.('timeteller', 'answer_attempt', {
      level: chapterIndex,
      round: ri,
      seed,
      difficulty: chapter.id,
      item: q.id,
      response: formatClock(time),
      correct: ok,
      diagnosticOnly: ok,
      skill: q.type === 'set' ? 'set-hands' : 'read-clock',
      firstAttempt: !mistake
    });
    if (!ok) {
      setMistake(true);
      setFeedback(q.clue);
      tell(speak, q.clue, timeNarrationSegments(q, 'clue'));
      playSfx('wrong');
      return;
    }
    setLocked(true);
    setFeedback(q.explanation);
    const newFirst = first + (!mistake && !hintUsed ? 1 : 0);
    setFirst(newFirst);
    if (ri === run.length - 1) {
      const stars = newFirst >= 5 ? 3 : newFirst >= 3 ? 2 : 1;
      completionRef.current = { chapterIndex, run, stars, seed, earnedFirst: newFirst, newlyCompleted: undefined, completionEventSent: false };
      setCompletionError('');
    }
    playSfx('success');
    onGameEvent?.('timeteller', 'answer_correct', {
      level: chapterIndex,
      round: ri,
      seed,
      difficulty: chapter.id,
      skill: q.type === 'set' ? 'set-hands' : 'read-clock',
      item: q.id,
      response: formatClock(time),
      expected: formatClock(q.target),
      correct: true,
      firstAttempt: !mistake,
      independent: !mistake && !hintUsed,
      hints: hintUsed ? 1 : 0
    });
    cancelNarration();
    setSpeechDone(true);
  };
  const explain = () => {
    setFeedback(q.explanation);
    setSpeechDone(!soundOn);
    speak(q.explanation, { premium:false, segments:timeNarrationSegments(q,'explanation'), onPlaybackEnd:()=>setSpeechDone(true) });
  };
  const hint = () => {
    if (!q || locked || hintUsed) return;
    setHintUsed(true);
    setFeedback(q.clue);
    tell(speak, q.clue, timeNarrationSegments(q, 'clue'));
    onGameEvent?.('timeteller', 'hint', {
      level: chapterIndex,
      round: ri,
      seed,
      difficulty: chapter.id,
      hintType: 'hand-clue'
    });
  };
  const next = () => {
    if (!locked) return;
    cancelNarration();
    if (ri < 5) {
      setRi(ri + 1);
      setMistake(false);
      setHintUsed(false);
      setLocked(false);
      setFeedback('');
      setSetTime(startTime(run[ri+1]));
      return;
    }
    void finishChapter(completionRef.current);
  };
  const finishChapter = async (draft = completionRef.current) => {
    if (!draft || completionBusyRef.current) return false;
    completionBusyRef.current = true;
    setCompletionBusy(true);
    setCompletionError('');
    completionRef.current = draft;
    if (draft.newlyCompleted === undefined) {
      const before = readTimeLineProgressStrict('timeteller', playerId);
      if (!before.ok) {
        setProgressState(before);
        setCompletionError('Progress needs a check before you finish. Try again.');
        setCompletionBusy(false);
        completionBusyRef.current = false;
        return false;
      }
      const chapterId = TIME_CHAPTERS[draft.chapterIndex]?.id;
      draft.newlyCompleted = !before.progress.completedChapterIds.includes(chapterId)
        && (before.progress.bestStars[chapterId] || 0) === 0
        && before.progress.completedChapterIds.length === draft.chapterIndex;
    }
    const result = recordTimeLineRunCompletionStrict('timeteller', playerId, draft.chapterIndex, draft.run, draft.stars);
    if (!result.ok) {
      setCompletionError('This result is ready. Try saving again.');
      setCompletionBusy(false);
      completionBusyRef.current = false;
      return false;
    }
    draft.newlyCompleted = Boolean(draft.newlyCompleted || result.newlyCompleted);
    setProgressState({ ok: true, progress: result.progress });
    if (!draft.completionEventSent) {
      draft.completionEventSent = true;
      onGameEvent?.('timeteller', 'level_complete', { level: draft.chapterIndex, round: 5, seed: draft.seed, difficulty: TIME_CHAPTERS[draft.chapterIndex].id });
    }
    const drained = await drainPendingRewards();
    if (!drained) {
      setCompletionError('Your result is saved. Retry the reward.');
      setCompletionBusy(false);
      completionBusyRef.current = false;
      return false;
    }
    const latest = readTimeLineProgressStrict('timeteller', playerId);
    if (!latest.ok || pendingTimeLineRewardReceipts(latest.progress).length) {
      if (!latest.ok) setProgressState(latest);
      setCompletionError('Saved rewards need a check. Retry to finish.');
      setCompletionBusy(false);
      completionBusyRef.current = false;
      return false;
    }
    const currentChapter = TIME_CHAPTERS[draft.chapterIndex];
    setProgressState(latest);
    setFeedback(draft.newlyCompleted ? `Chapter complete! You earned ${draft.stars} ${draft.stars === 1 ? 'star' : 'stars'}.` : `Replay complete! Your best is ${latest.progress.bestStars[currentChapter.id]} stars.`);
    setCompletionError('');
    setPhase('done');
    playSfx('complete');
    completionBusyRef.current = false;
    setCompletionBusy(false);
    completionRef.current = null;
    if (littleMode) start(0);
    else if (draft.chapterIndex+1 < TIME_CHAPTERS.length) {
      start(draft.chapterIndex+1);
      setLevelUp(draft.newlyCompleted);
    }
    return true;
  };

  const retryProgressRead = () => {
    setProgressRetryBusy(true);
    const loaded = readTimeLineProgressStrict('timeteller', playerId);
    setProgressState(loaded);
    if (loaded.ok) setChapterIndex((current) => Math.min(current, topChapter));
    setProgressRetryBusy(false);
    if (loaded.ok) void drainPendingRewards();
  };
  const leave = () => {
    if (phase === 'play') onGameEvent?.('timeteller', 'leave', {
      level: chapterIndex,
      round: ri,
      seed,
      difficulty: chapter.id
    });
    onBack?.();
  };

  const closeOptions = () => setOptionsOpen(false);
  const bookmark=useMathsBookmark({playerId,game:'timeteller',phase,ready:canStart,unlocked:topChapter,start,run,
    state:{level:chapterIndex,seed,round:ri,locked,mistake,hint:hintUsed,first,clock:setTime},
    restore:({level,seed,run,round,locked,mistake,hint,first,clock})=>{
      const item=run[round];
      setChapterIndex(level); setSeed(seed); setRun(run); setRi(round); setLocked(locked);
      setMistake(mistake); setHintUsed(hint); setFirst(first); setSetTime(clock);
      setFeedback(locked?item.explanation:hint||mistake?item.clue:'');
      if(locked&&round===run.length-1) completionRef.current={chapterIndex:level,run,seed,stars:first>=5?3:first>=3?2:1,earnedFirst:first,completionEventSent:false};
      setPhase('play');
    }
  });
  // Turning the hand to the right hour is the answer. Askia does not also
  // have to find and read a "Check clock" button.
  const matches = littleMode && phase === 'play' && q?.type === 'set' && !locked && !optionsOpen && !practice
    && setTime.hour === q.target.hour && setTime.minute === q.target.minute;
  const check = useRef(null);
  useEffect(() => { check.current = () => attempt(setTime); });
  useEffect(() => {
    if (!matches) return undefined;
    const timer = setTimeout(() => check.current?.(), 700);
    return () => clearTimeout(timer);
  }, [matches]);
  const menu = phase !== 'play';
  const setting = q?.type==='set';
  const time = setting ? setTime : q?.target;
  const quickFact = locked && q ? `${timeLabel(q.target)} · Blue hand on ${q.target.minute/5 || 12}` : '';
  const nextIndex = pendingStart?.chapterIndex ?? topChapter;
  const nextChapter = TIME_CHAPTERS[nextIndex];
  const nextLabel = pendingStart ? 'Retry saving this run' : progress.completedChapterIds.includes(nextChapter.id) ? `Replay: ${nextChapter.title}`
    : phase === 'done' ? `Next: ${nextChapter.title}` : `Start: ${nextChapter.title}`;
  const startBlocked = !progressState.ok || rewardClaimError;
  const soundChoice = { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { closeOptions(); onToggleSound?.(); } };
  const chapterChoices = chapters.map((item,index) => {
    const completed = progress.completedChapterIds.includes(item.id);
    return {
      label: `${item.title}${index > progress.unlockedChapter ? ' · Locked' : completed ? ' · Complete' : ''}`,
      description: item.skill,
      button: `${completed ? 'Replay' : 'Start'}: ${item.title}`,
      disabled: !canStart || Boolean(pendingStart) || index > progress.unlockedChapter,
      action: () => start(index),
    };
  });
  const playChoices = [
    {label:'Practice clock',action:()=>{closeOptions();cancelNarration();setPractice(true);}},
    ...chapterChoices,
    {label:'How the hands work',description:TIME_TELLER_NARRATION.lesson,action:()=>{closeOptions();setFeedback(TIME_TELLER_NARRATION.lesson);tell(speak,TIME_TELLER_NARRATION.lesson,timeNarrationSegments(TIME_TELLER_NARRATION.lesson));}},
    soundChoice,
    { label: backLabel, action: leave },
  ];
  return <div data-board-focus="" className="focus-game orbit-school clockwork-school maths-focus day-clock" data-timeteller-phase={phase} data-timeteller-question={menu ? undefined : q.id} data-run-seed={menu ? undefined : seed} data-chapter={menu ? undefined : chapter.id} data-mission-index={menu ? undefined : ri + 1}>
    <main className={`focus-game-body ${practice ? 'maths-clock-practice' : menu || optionsOpen ? 'is-menu' : 'clock-day-play'}`} data-mission-type={menu ? undefined : q.type}>
      <header className="focus-game-heading">
        {!menu && !practice && !optionsOpen && <p>{levelUp && !ri && !locked ? <strong data-level-up role="status">★ New level! {chapter.title}</strong> : <Steps at={ri + 1} of={6} />}</p>}
        <h1 ref={headingRef} tabIndex={-1}>{practice ? 'Practise the clock' : phase === 'done' ? 'Progress saved!' : menu || optionsOpen ? 'Time Teller' : setting ? `Set the clock to ${timeLabel(q.target)}` : 'What time is it?'}</h1>
      </header>
      {practice ? <>
        <div className="maths-play-model clock-stage"><Daylight time={practiceTime}/><LearningClock time={practiceTime} onChange={setPracticeTime} label="Practice clock" /></div>
        <button type="button" className="focus-game-button" onClick={() => setPractice(false)}>{menu ? 'Back to chapters' : 'Back to game'}</button>
      </> : optionsOpen ? <FocusMenu choices={menu ? [...chapterChoices, soundChoice] : playChoices} onBack={closeOptions} /> : menu ? <>
        <Welcome counting={true} />
        {phase === 'done' && <p role="status" className="focus-game-message">{feedback}</p>}
        {startBlocked || startError ? <p role="alert" className="focus-game-message">{startError || (!progressState.ok ? 'Saved progress could not be checked.' : 'Confirm the saved reward before starting.')}</p> : <p className="focus-game-message">{nextChapter.skill} · six missions</p>}
        <div className="focus-game-actions">
          {startBlocked ? <button type="button" className="focus-game-button is-primary" disabled={progressRetryBusy || rewardDrainBusy} onClick={!progressState.ok ? retryProgressRead : () => void drainPendingRewards()}>{!progressState.ok ? 'Retry saved progress' : 'Retry reward confirmation'}</button>
            : <button data-keep-going="" type="button" data-timeteller-start className="focus-game-button is-primary" disabled={!canStart} onClick={() => start(nextIndex, Boolean(pendingStart))}>{rewardDrainBusy ? 'Checking saved progress…' : nextLabel}</button>}
          <button type="button" className="focus-game-button maths-model-action" onClick={() => setPractice(true)}>Practice clock</button>
          <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
        </div>
      </> : <>
        {setting && !locked && <div className="clock-target" aria-label={`Target ${formatClock(q.target)}`}>
          <span data-match={time.hour===q.target.hour}>{q.target.hour}</span> : <span data-match={time.minute===q.target.minute}>{String(q.target.minute).padStart(2,'0')}</span>
        </div>}
        {bookmark.failed && <p role="alert">Keep playing here. This turn could not be saved.</p>}
        <div className="maths-play-model clock-stage">
          <Daylight time={time}/>
          {setting && !locked && soundOn
            ? <button type="button" className="clock-story" aria-label="Listen" onClick={() => tell(speak,q.prompt,timeNarrationSegments(q))}><Volume2 aria-hidden="true" size={18}/>{q.routine[0]} · Drag the hands</button>
            : <div className={!locked && !setting && !q.routine ? 'said' : 'clock-story'}>{locked ? '★ Well done!' : setting ? `${q.routine[0]} · Drag the hands` : q.routine ? q.routine[0] : 'Red shows hours · Blue shows minutes'}</div>}
          <LearningClock compact key={q.id} time={time} onChange={setting && !locked ? setSetTime : undefined} label={setting ? 'Clock setting controls' : locked ? `Clock showing ${timeLabel(q.target)}` : 'Clock face with short red hour hand and long blue minute hand'} />
        </div>
        {!locked && q.type !== 'set' && <div className="maths-answer-grid my-3 grid grid-cols-2 gap-2 sm:grid-cols-4" data-answers={q.options.length} role="group" aria-label="Choose the time">
          {q.options.map(time => <button key={formatClock(time)} type="button" onClick={() => attempt(time)} className="focus-game-button">{timeLabel(time)}</button>)}
        </div>}
        {feedback && <p className="focus-game-message maths-result-cue" data-correct={locked || undefined} role="status">{locked && speechDone ? quickFact : feedback}</p>}
        {completionError && <p className="focus-game-message" role="alert">{completionError}</p>}
        <div className="focus-game-actions">
          {completionError ? <button ref={nextRef} type="button" data-timeteller-result-retry onClick={() => void finishChapter(completionRef.current)} disabled={completionBusy} className="focus-game-button is-primary">{completionBusy ? 'Saving…' : 'Retry saving this result'}</button>
            : locked && <button data-keep-going="round" ref={nextRef} type="button" onClick={next} disabled={completionBusy} className="focus-game-button is-primary">{completionBusy ? 'Saving…' : 'Next'}</button>}
          {!completionError && !completionBusy && <>
            {locked && <MissionFlow key={q.id} locked next={next} speechDone={speechDone || !soundOn} delay={2000}/>}
            {!locked && setting && !littleMode && <button type="button" onClick={() => attempt(setTime)} className="focus-game-button is-primary">Check clock</button>}
            {!locked && <button type="button" aria-label="Hint" className={setting?'focus-game-button':'focus-game-button is-primary'} disabled={hintUsed} onClick={hint}><Cue kind="hint">Hint</Cue></button>}
            {soundOn && (!setting || locked) && <button type="button" className="focus-game-button" aria-label={locked?'Hear explanation':'Listen'} onClick={() => locked ? explain() : tell(speak,q.prompt,timeNarrationSegments(q))}><Cue kind="hear">Listen</Cue></button>}
            {!locked && <button type="button" className="focus-game-button clock-options" aria-label="Options" onClick={() => setOptionsOpen(true)}><Settings aria-hidden="true"/></button>}
          </>}
        </div>
      </>}
    </main>
  </div>;
}
