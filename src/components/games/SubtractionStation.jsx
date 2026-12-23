import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import './subtractionPlay.css';
import { crossedToys,sweepToys } from './subtractionSweep.js';
import MissionFlow from './MissionFlow.jsx';
import useMathsBookmark from './useMathsBookmark.js';
import { TakeStage } from './TrailStage.jsx';
import { Welcome } from './NumberStage.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SUBTRACTION_CHAPTERS, arithmeticNarrationSegments, createSubtractionRun, createArithmeticSeed, arithmeticRewardUnits, scoreArithmeticResults } from '../../data/arithmeticAdventure.js';
import {
  readArithmeticProgressStrict, rememberStartedArithmeticRunStrict, recordArithmeticRunCompletionStrict,
  getPendingArithmeticRewardReceiptsStrict, pendingArithmeticRewardReceipts, markArithmeticRewardReceiptClaimedStrict,
} from '../../data/arithmeticProgress.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';

const tell = (speak, text, segments = arithmeticNarrationSegments(text)) => speak?.(text, { premium: false, segments });
const noopCancel = () => {};
const colorHex = { red: '#f43f5e', blue: '#0ea5e9', gold: '#fbbf24', pink: '#f472b6', violet: '#8b5cf6', brown: '#92400e', teal: '#14b8a6', rose: '#e11d48' };
const ObjectToken = ({ object, color }) => {
  const fill = colorHex[color] || colorHex.teal;
  if (object === 'apple') return <><path d="M16 11c-5-5-12-1-11 6 1 7 6 12 11 8 5 4 10-1 11-8 1-7-6-11-11-6Z" fill={fill} stroke="#7f1d1d" strokeWidth="1.5"/><path d="M16 11c-1-4 1-6 4-7M16 9c-3-4-6-3-7-2 1 3 3 4 7 4Z" fill="#65a30d" stroke="#3f6212" strokeWidth="1.2"/></>;
  if (object === 'shell') return <><path d="M4 25a12 12 0 0 1 24 0Z" fill={fill} stroke="#075985" strokeWidth="1.5"/><path d="M16 14 7 24m9-10-3 10m3-10 3 10m-3-10 9 10" fill="none" stroke="#fff" strokeWidth="1.5"/></>;
  if (object === 'star') return <polygon points="16,2 20,11 30,12 23,19 25,29 16,24 7,29 9,19 2,12 12,11" fill={fill} stroke="#92400e" strokeWidth="1.5"/>;
  if (object === 'flower') return <><g fill={fill} stroke="#9d174d" strokeWidth="1"><circle cx="16" cy="6" r="5"/><circle cx="25" cy="12" r="5"/><circle cx="22" cy="23" r="5"/><circle cx="10" cy="23" r="5"/><circle cx="7" cy="12" r="5"/></g><circle cx="16" cy="15" r="5" fill="#facc15"/></>;
  if (object === 'gem') return <polygon points="8,3 24,3 31,11 16,30 1,11" fill={fill} stroke="#5b21b6" strokeWidth="1.5"/>;
  if (object === 'cookie') return <><circle cx="16" cy="16" r="13" fill={fill} stroke="#78350f" strokeWidth="1.5"/><g fill="#451a03"><circle cx="10" cy="11" r="1.7"/><circle cx="21" cy="9" r="1.6"/><circle cx="17" cy="18" r="1.8"/><circle cx="10" cy="22" r="1.5"/><circle cx="24" cy="22" r="1.5"/></g></>;
  return <circle cx="16" cy="16" r="11" fill={fill} stroke="#fff" strokeWidth="2"/>;
};
const ObjectIcon = ({ object, color }) => <svg viewBox="0 0 32 32" className="maths-object-token" aria-hidden="true" focusable="false"><ObjectToken object={object} color={color}/></svg>;

function MoveToys({question:q,removed,setRemoved,locked,playSfx}) {
  const gesture=useRef(null);
  const [pairedHit,setPairedHit]=useState(null);
  const compare=q.type==='compare';
  const paired=compare?Math.min(q.a,q.b):0;
  const n=compare?Math.max(q.a,q.b):q.a;
  const target=compare?n-paired:q.b;
  // Use the identical cell centres as the orthographic 3D stage.
  const cols=Math.max(1,Math.min(n,compare?(n>12?4:3):Math.ceil(Math.sqrt(n*1.22))));
  const rows=Math.max(1,Math.ceil(n/cols));
  const left=target-removed.length;

  function visit(indices,returning){
    if(locked||!indices.length)return;
    if(compare)setPairedHit(indices.at(-1)<paired?indices.at(-1):null);
    setRemoved(previous=>sweepToys(previous,indices,returning,target,paired));
  }
  function start(e){
    const toy=e.target.closest('[data-toy]');
    if(!toy||locked||!e.isPrimary||e.button!==0||gesture.current)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const index=Number(toy.dataset.toy);
    const returning=removed.includes(index);
    gesture.current={id:e.pointerId,point:{x:e.clientX,y:e.clientY},returning};
    visit([index],returning);
    playSfx('tap');
  }
  function drag(e){
    const g=gesture.current;
    if(!g||g.id!==e.pointerId)return;
    const point={x:e.clientX,y:e.clientY};
    visit(crossedToys(g.point,point,e.currentTarget.getBoundingClientRect(),cols,rows,n),g.returning);
    g.point=point;
  }
  function stop(e){
    if(gesture.current?.id===e.pointerId)gesture.current=null;
  }
  const cue=compare
    ? pairedHit!==null&&left>0?'These two match. Find a counter on its own.':!left?'Choose how many have no partner.':'Tap or sweep the counters without a partner.'
    : left?`Tap or sweep ${left} ${removed.length?'more ':''}away.`:target?'Count what’s left.':'Nothing moves. How many are left?';
  return <section className="maths-subtraction-board take-play" aria-label={compare?'Compare groups':'Take-away model'}>
    {!compare&&<p className="subtraction-equation" aria-label={`Equation: ${q.a} minus ${q.b} equals ${locked?q.answer:'unknown'}`}>{q.a} − {q.b} = {locked?q.answer:'?'}</p>}
    <p className="take-tip" role="status"><span className={locked||compare?undefined:'said'}>{locked?'Well done!':cue}</span></p>
    <article className={`take-field ${compare?'compare-grid':'take-grid'}`} style={{'--cols':cols,'--rows':rows}}
      onPointerDown={start} onPointerMove={drag} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onContextMenu={e=>e.preventDefault()} aria-label={compare?`Aligned pairs: Group A has ${q.a}; Group B has ${q.b}`:`Starting group: ${n}`}>
      <TakeStage question={q} removed={removed}/>
      {!n&&<b className="take-empty">{compare?'Both groups are empty':'Empty group'}</b>}
      {Array.from({length:n},(_,i)=>{
        const order=removed.indexOf(i);
        const marked=order>=0;
        const name=compare?`Position ${i+1}, ${i<paired?'pair':i<q.a?'blue alone':'gold alone'}`:
          `${q.object} ${i+1}${marked?', marked to take away':', remains'}`;
        return <button key={i} type="button" data-toy={i} data-pair-hit={i===pairedHit}
          aria-label={name} aria-pressed={marked} disabled={locked||(!compare&&!left&&!marked)}
          onClick={e=>{if(!e.detail)visit([i],marked)}}>
          {compare?<span className="take-counters" aria-hidden="true"><i className={i>=q.a?'empty':''}/><i className={i>=q.b?'empty':''}/></span>
            :<ObjectIcon object={q.object} color={q.color}/>}
          {marked&&<b aria-hidden="true">{compare?order+1:'×'}</b>}
        </button>
      })}
    </article>
    <div className="take-rail">
      <span><span className="said">{compare?'Singles':'Moved'} </span><strong data-subtraction-marked>{removed.length}{!compare&&'/'+target}</strong></span>
      <div className="toy-pack" aria-hidden="true">{removed.map(i=><ObjectIcon key={i} object={q.object} color={compare?(q.a>q.b?'blue':'gold'):q.color}/>)}</div>
      <button type="button" disabled={locked||!removed.length} onClick={()=>{setPairedHit(null);setRemoved(items=>items.slice(0,-1))}}><Cue kind="undo">Undo</Cue></button>
    </div>
  </section>;
}

export default function SubtractionStation({ onBack, playSfx = () => {}, soundOn, onToggleSound, speak = () => {}, cancelNarration = noopCancel, onCelebrate = () => {}, onGameEvent, onPhaseChange, playerId = 'amari', littleMode = false }) {
  const [progressState, setProgressState] = useState(() => readArithmeticProgressStrict('subtraction', playerId));
  const progress = progressState.ok ? progressState.progress : { completedChapterIds: [], bestStars: {}, recentQuestionIds: {} };
  // Askia stays with the first kind of question. The rest is for later.
  const lastChapter = littleMode ? 0 : SUBTRACTION_CHAPTERS.length - 1;
  const unlockedChapter = Math.min(progress.completedChapterIds.length, lastChapter);
  const [chapterIndex, setChapterIndex] = useState(() => Math.min(readArithmeticProgressStrict('subtraction', playerId).progress?.completedChapterIds.length || 0, lastChapter));
  const [phase, setPhase] = useState('start');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const headingRef = useRef(null);
  const nextRef = useRef(null);
  const [seed, setSeed] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [mistake, setMistake] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [speechDone, setSpeechDone] = useState(true);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [completedResults, setCompletedResults] = useState([]);
  const [removedTokens, setRemovedTokens] = useState([]);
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
  const chapter = SUBTRACTION_CHAPTERS[chapterIndex];
  const question = rounds[roundIndex];
  const canStart = progressState.ok && !rewardDrainBusy && !pendingRewardReceipt && !rewardClaimError;

  const refreshProgress = useCallback(() => {
    const loaded = readArithmeticProgressStrict('subtraction', playerId);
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
        parent = await onCelebrate(`${SUBTRACTION_CHAPTERS.find(({ id }) => id === receipt.chapterId)?.title || 'Subtraction'} complete!`, arithmeticRewardUnits(receipt.rewardDelta), 0, 'subtraction', {
          quiet: true,
          rewardToken: rewardClaimToken('subtraction', receipt.id),
        });
      } catch { parent = null; }
      if (parent?.persisted !== true) {
        setRewardClaimError(true);
        return false;
      }
      const marked = markArithmeticRewardReceiptClaimedStrict('subtraction', playerId, receipt.id);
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
    try { return await operation; }
    finally { if (receiptClaimsRef.current.get(claimId) === operation) receiptClaimsRef.current.delete(claimId); }
  }, [onCelebrate, playerId]);

  const drainPendingRewards = useCallback(async () => {
    if (receiptDrainRef.current) return receiptDrainRef.current;
    const operation = (async () => {
      setRewardDrainBusy(true);
      setRewardClaimError(false);
      const loaded = getPendingArithmeticRewardReceiptsStrict('subtraction', playerId);
      if (!loaded.ok) {
        setProgressState(loaded);
        setRewardClaimError(true);
        return false;
      }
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
    finally {
      if (receiptDrainRef.current === operation) receiptDrainRef.current = null;
      setRewardDrainBusy(false);
    }
  }, [claimRewardReceipt, playerId, refreshProgress]);

  useEffect(() => {
    onPhaseChange?.(phase === 'done' ? 'finish' : phase === 'start' ? 'intro' : 'play');
  }, [phase, onPhaseChange]);
  useEffect(() => {
    if (phase !== 'start') return undefined;
    const timer = window.setTimeout(() => { void drainPendingRewards(); }, 0);
    return () => window.clearTimeout(timer);
  }, [drainPendingRewards, phase]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);
  useEffect(() => {
    if (phase !== 'play' || !question) return;
    onGameEvent?.('subtraction', 'question', { level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id });
    tell(speak, question.prompt, arithmeticNarrationSegments(question));
  }, [phase, question, chapterIndex, chapter.id, roundIndex, seed, speak, onGameEvent]);

  useEffect(() => { if (!optionsOpen) headingRef.current?.focus({ preventScroll: true }); }, [phase, roundIndex, optionsOpen]);
  useEffect(() => { if (locked) nextRef.current?.focus({ preventScroll: true }); }, [locked, completionError]);

  const start = (index = chapterIndex) => {
    setOptionsOpen(false);
    cancelNarration();
    const loaded = readArithmeticProgressStrict('subtraction', playerId);
    if (!loaded.ok) {
      setProgressState(loaded);
      setStartError(loaded.error || 'Saved progress could not be checked. Retry before starting.');
      return;
    }
    if (rewardDrainBusy || pendingRewardReceipt || rewardClaimError || pendingArithmeticRewardReceipts(loaded.progress).length) {
      setStartError('Confirm saved chapter rewards before starting another run.');
      void drainPendingRewards();
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= SUBTRACTION_CHAPTERS.length || index > Math.min(loaded.progress.completedChapterIds.length, SUBTRACTION_CHAPTERS.length - 1)) return;
    let attempt = pendingStartRef.current?.chapterIndex === index ? pendingStartRef.current : null;
    if (!attempt) {
      const newSeed = createArithmeticSeed();
      const recent = loaded.progress.recentQuestionIds[index] || [];
      bookmark.recent.current=recent;
      const queue = createSubtractionRun({ chapter: index, seed: newSeed, recentIds: recent, little: littleMode });
      attempt = { chapterIndex: index, seed: newSeed, queue };
    }
    pendingStartRef.current = attempt;
    const { seed: newSeed, queue } = attempt;
    const saved = rememberStartedArithmeticRunStrict('subtraction', playerId, index, queue);
    if (!saved.ok) {
      setProgressState(loaded);
      setChapterIndex(index);
      setStartError('Question history could not be saved. Retry to start this same six-question run.');
      return;
    }
    pendingStartRef.current = null;
    setProgressState({ ok: true, status: 'ready', progress: saved.progress });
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
    setRemovedTokens([]);
    setCompletionPending(false);
    setCompletionError('');
    pendingCompletionRef.current = null;
    setPhase('play');
    onGameEvent?.('subtraction', 'start', { level: index, seed: newSeed, difficulty: SUBTRACTION_CHAPTERS[index].id });
    if (loaded.progress.completedChapterIds.includes(SUBTRACTION_CHAPTERS[index].id)) {
      onGameEvent?.('subtraction', 'replay', { level: index, seed: newSeed, difficulty: SUBTRACTION_CHAPTERS[index].id, hintCount: 0 });
    }
  };

  const attempt = (value) => {
    if (!question || locked) return;
    const firstAttempt = !mistake;
    const correct = value === question.answer;
    onGameEvent?.('subtraction', 'answer_attempt', {
      level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id,
      skill: chapter.skill, item: question.id, response: value, correct, firstAttempt, diagnosticOnly: correct,
    });
    if (!correct) {
      setMistake(true);
      const guidance = question.type !== 'compare'
        ? question.b === 0 ? question.clue : 'Once you’ve taken them away, count the toys without a cross.'
        : question.a === question.b
          ? 'Each blue counter has a gold partner. How many are left without a partner?'
          : 'Look for empty rings. Count the counters without a partner.';
      setFeedback(guidance);
      tell(speak, question.clue, arithmeticNarrationSegments(question, 'clue'));
      playSfx('wrong');
      return;
    }
    if (question.type === 'compare') {
      const paired = Math.min(question.a, question.b);
      setRemovedTokens(previous => sweepToys(previous,
        Array.from({ length: question.answer }, (_, i) => paired + i), false, question.answer, paired));
    } else {
      setRemovedTokens(previous => {
        const unmarked = Array.from({ length: question.a }, (_, index) => index).filter(index => !previous.includes(index));
        return [...previous, ...unmarked.slice(0, question.b - previous.length)];
      });
    }
    setLocked(true);
    setFeedback(question.explanation);
    const results = [...completedResults, { correct: true, firstAttempt, priorWrong: mistake, hintCount: hintUsed ? 1 : 0 }];
    setCompletedResults(results);
    if (roundIndex === rounds.length - 1) {
      const stars = scoreArithmeticResults(results).stars;
      pendingCompletionRef.current = { chapterIndex, rounds, stars, seed, hintCount: hintCount + (hintUsed ? 1 : 0), completionEventSent: false };
      setCompletionError('');
    }
    playSfx('success');
    onGameEvent?.('subtraction', 'answer_correct', {
      level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id,
      skill: chapter.skill, item: question.id, response: value, expected: question.answer,
      correct: true, firstAttempt, independent: firstAttempt && !hintUsed, priorWrong: mistake, hints: hintUsed ? 1 : 0,
    });
    setSpeechDone(!soundOn);
    speak?.(question.explanation, {
      premium: false, segments: arithmeticNarrationSegments(question, 'explanation'),
      onPlaybackEnd: () => setSpeechDone(true),
    });
  };

  const hint = () => {
    if (!question || locked || hintUsed) return;
    setHintUsed(true);
    setHintCount((count) => count + 1);
    setFeedback(question.clue);
    onGameEvent?.('subtraction', 'hint', { level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id, hintType: 'one_step' });
    tell(speak, question.clue, arithmeticNarrationSegments(question, 'clue'));
  };

  const finishChapter = async (draft = pendingCompletionRef.current) => {
    if (!draft || completionBusyRef.current) return false;
    completionBusyRef.current = true;
    pendingCompletionRef.current = draft;
    setCompletionPending(true);
    setCompletionError('');
    if (draft.newlyCompleted === undefined) {
      const before = readArithmeticProgressStrict('subtraction', playerId);
      if (!before.ok) {
        setProgressState(before);
        setCompletionError('Saved progress needs checking. Retry this result.');
        setCompletionPending(false);
        completionBusyRef.current = false;
        return false;
      }
      const chapterId = SUBTRACTION_CHAPTERS[draft.chapterIndex]?.id;
      const wasAlreadyEarned = before.progress.completedChapterIds.includes(chapterId)
        || (before.progress.bestStars[chapterId] || 0) > 0
        || before.progress.completedChapterIds.length > draft.chapterIndex;
      draft.newlyCompleted = !wasAlreadyEarned;
    }
    const result = recordArithmeticRunCompletionStrict('subtraction', playerId, draft.chapterIndex, draft.rounds, draft.stars);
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
      onGameEvent?.('subtraction', 'level_complete', { level: draft.chapterIndex, round: 5, seed: draft.seed, difficulty: SUBTRACTION_CHAPTERS[draft.chapterIndex].id, hintCount: draft.hintCount });
    }
    const drained = await drainPendingRewards();
    if (!drained) {
      setCompletionError('Result saved. Reward needs sync. Retry.');
      setCompletionPending(false);
      completionBusyRef.current = false;
      return false;
    }
    const latest = readArithmeticProgressStrict('subtraction', playerId);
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
    setFeedback(draft.newlyCompleted
      ? `Chapter complete! You earned ${draft.stars} ${draft.stars === 1 ? 'star' : 'stars'}.`
      : `Replay complete! Your best is ${latest.progress.bestStars[SUBTRACTION_CHAPTERS[draft.chapterIndex].id]} ${latest.progress.bestStars[SUBTRACTION_CHAPTERS[draft.chapterIndex].id] === 1 ? 'star' : 'stars'}.`);
    setPhase('done');
    playSfx('complete');
    completionBusyRef.current = false;
    pendingCompletionRef.current = null;
    return true;
  };

  const retryProgressRead = () => {
    setProgressRetryBusy(true);
    const loaded = readArithmeticProgressStrict('subtraction', playerId);
    setProgressState(loaded);
    if (loaded.ok) setChapterIndex((current) => Math.min(current, loaded.progress.completedChapterIds.length, lastChapter));
    setProgressRetryBusy(false);
    if (loaded.ok) void drainPendingRewards();
  };

  const next = () => {
    if (!locked || completionPending) return;
    cancelNarration();
    if (roundIndex < 5) {
      setRoundIndex(roundIndex + 1);
      setMistake(false);
      setHintUsed(false);
      setLocked(false);
      setFeedback('');
      setRemovedTokens([]);
      return;
    }
    if (!pendingCompletionRef.current) return;
    void finishChapter(pendingCompletionRef.current);
  };

  const leave = () => {
    if (phase === 'play') onGameEvent?.('subtraction', 'leave', { level: chapterIndex, round: roundIndex, seed, difficulty: chapter.id });
    onBack?.();
  };
  const model = question && <MoveToys key={question.id} question={question} removed={removedTokens}
    setRemoved={setRemovedTokens} locked={locked} playSfx={playSfx}/>;

  const closeOptions = () => setOptionsOpen(false);
  const backLabel = littleMode ? 'Back to home' : 'Back to Maths Missions';
  const bookmark=useMathsBookmark({playerId,game:'subtraction',phase,
    ready:canStart,unlocked:unlockedChapter,start,run:rounds,
    state:{level:chapterIndex,seed,round:roundIndex,locked,mistake,hint:hintUsed,removed:removedTokens,results:completedResults},
    restore:({level,seed,run,round,locked,mistake,hint,removed,results})=>{
      const item=run[round];
      setChapterIndex(level); setSeed(seed); setRounds(run); setRoundIndex(round); setLocked(locked);
      setMistake(mistake); setHintUsed(hint); setRemovedTokens(removed); setCompletedResults(results);
      const hints=results.reduce((n,r)=>n+r.hintCount,0);
      setHintCount(hints+Number(!locked&&hint)); setFeedback(locked?item.explanation:hint?item.clue:'');
      if(locked&&round===run.length-1) pendingCompletionRef.current={chapterIndex:level,rounds:run,seed,stars:scoreArithmeticResults(results).stars,hintCount:hints,completionEventSent:false};
      setPhase('play');
    }
  });
  const menu = phase !== 'play';
  const nextIndex = pendingStartRef.current?.chapterIndex ?? unlockedChapter;
  const recommended = SUBTRACTION_CHAPTERS[nextIndex];
  const retryStart = pendingStartRef.current?.chapterIndex === nextIndex;
  const recommendedLabel = retryStart ? 'Retry saving this chapter' : littleMode && phase === 'done' ? '▶ Play again' : progress.completedChapterIds.includes(recommended.id)
    ? `Replay: ${recommended.title}` : phase === 'done' ? `Next: ${recommended.title}` : `Start: ${recommended.title}`;
  const soundChoice = { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { closeOptions(); onToggleSound?.(); } };
  const chapterChoices = SUBTRACTION_CHAPTERS.slice(0, lastChapter + 1).map((item, index) => {
    const completed = progress.completedChapterIds.includes(item.id);
    return {
      label: `${item.title}${index > unlockedChapter ? ' · Locked' : completed ? ' · Complete' : ''}`,
      button: `${completed ? 'Replay' : 'Start'}: ${item.title}`,
      description: item.skill,
      disabled: !canStart || index > unlockedChapter,
      action: () => start(index),
    };
  });
  const playChoices = [
    ...(!locked && !hintUsed ? [{ label: 'Use one hint', action: () => { closeOptions(); hint(); } }] : []),
    ...(!locked && question?.type !== 'compare' && removedTokens.length ? [
      { label: 'Undo marked object', action: () => { closeOptions(); setRemovedTokens(previous => previous.slice(0, -1)); } },
      { label: 'Reset marked objects', action: () => { closeOptions(); setRemovedTokens([]); } },
    ] : []),
    soundChoice,
    { label: backLabel, action: leave },
  ];
  const startBlocked = !progressState.ok || rewardClaimError;
  const equation = question?.type === 'compare'
    ? `${question.a} and ${question.b} → ${locked ? question.answer : '?'} unpaired`
    : null;
  return <div data-board-focus="" className="focus-game orbit-school trail-school maths-focus" data-subtraction-phase={phase} data-subtraction-question={menu ? undefined : question?.id} data-subtraction-run-seed={menu ? undefined : seed}>
    <main className={`focus-game-body ${menu || optionsOpen ? 'is-menu' : ''}`}>
      <header className="focus-game-heading">
        {!menu && <p><Steps at={roundIndex + 1} of={6} /></p>}
        <h1 ref={headingRef} tabIndex={-1}>{phase === 'done' ? 'Chapter saved!' : menu ? 'Subtraction Station' : <span className={soundOn && !locked ? 'said' : undefined}>{question?.prompt}</span>}</h1>
      </header>
      {bookmark.failed && phase==='play' && <p role="alert">This turn could not be saved. Keep playing here.</p>}
      {optionsOpen ? <FocusMenu choices={menu ? [...chapterChoices, soundChoice] : playChoices} onBack={closeOptions} /> : menu ? <>
        <Welcome counting={false} />
        {phase === 'done' && <p role="status" className="focus-game-message">{feedback}</p>}
        {startBlocked || startError
          ? <p role="alert" className="focus-game-message">{startError || (!progressState.ok ? 'Saved chapter progress could not be checked.' : 'Confirm the saved reward before starting.')}</p>
          : !littleMode && <p className="focus-game-message">{recommended.skill} · six questions</p>}
        <div className="focus-game-actions">
          {startBlocked ? <button type="button" className="focus-game-button is-primary" disabled={progressRetryBusy || rewardDrainBusy} onClick={!progressState.ok ? retryProgressRead : () => void drainPendingRewards()}>{!progressState.ok ? 'Retry saved progress' : 'Retry reward confirmation'}</button>
            : <button data-keep-going="" type="button" data-subtraction-start className="focus-game-button is-primary" disabled={!canStart} onClick={() => start(nextIndex)}>{rewardDrainBusy ? 'Checking saved progress…' : recommendedLabel}</button>}
          <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
        </div>
      </> : <>
        {equation && <p className="addition-equation" aria-label={`Equation: ${equation}`}>{equation}</p>}
        <div className="maths-play-model trail-play" data-subtraction-model>{model}</div>
        {!locked && <div className="maths-answer-grid my-3 grid grid-cols-2 gap-2" role="group" aria-label="Choose the answer">
          {question?.options.map(option => <button key={option} type="button" onClick={() => attempt(option)} className="focus-game-button text-xl" aria-label={`Answer ${option}`}>{option}</button>)}
        </div>}
        {feedback && <p role="status" className="focus-game-message maths-result-cue" data-correct={locked || undefined}>{feedback}</p>}
        {completionError && <p role="alert" className="focus-game-message">{completionError}</p>}
        <div className="focus-game-actions">
          {completionError ? <button ref={nextRef} type="button" data-subtraction-result-retry onClick={() => void finishChapter(pendingCompletionRef.current)} disabled={completionPending} className="focus-game-button is-primary">{completionPending ? 'Saving…' : 'Retry saving this result'}</button>
            : locked && <button data-keep-going="round" ref={nextRef} type="button" onClick={next} disabled={completionPending} className="focus-game-button is-primary">{completionPending ? 'Saving…' : roundIndex === 5 ? 'Finish chapter' : 'Next question'}</button>}
          {!completionError && !completionPending && <>
            <MissionFlow key={roundIndex} locked={locked} last={roundIndex === 5} next={next}
              speechDone={speechDone || !soundOn} />
            {soundOn && (!locked || roundIndex === 5) && <button type="button" className="focus-game-button" onClick={() => tell(speak, locked ? question.explanation : question.prompt, arithmeticNarrationSegments(question, locked ? 'explanation' : undefined))}>{locked ? <Cue kind="hear">Hear explanation</Cue> : <Cue kind="hear">Hear question</Cue>}</button>}

            <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
          </>}
        </div>
      </>}
    </main>
  </div>;
}
