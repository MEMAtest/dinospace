import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, CircleHelp, Hand, RotateCcw, Volume2 } from 'lucide-react';
import { createArithmeticSeed } from '../../data/arithmeticAdventure.js';
import { TIME_CHAPTERS, createClockDay, formatClock, timeLabel } from '../../data/timeLineAdventure.js';
import { TIME_TELLER_NARRATION } from '../../data/batch4Narration.js';
import { getPendingTimeLineRewardReceiptsStrict, pendingTimeLineRewardReceipts, readTimeLineProgressStrict, recordTimeLineRunCompletionStrict, rememberTimeLineRunStrict } from '../../data/timeLineProgress.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import useMathsBookmark from './useMathsBookmark.js';
import PlayBar, { BarButton } from './older/PlayBar.jsx';
import PictureRow from './older/PictureRow.jsx';
import Confetti, { Dots } from './older/Payoff.jsx';
import HandHint from '../little/HandHint.jsx';
import { useRoundHint } from '../little/useRoundHint.js';
import DayClock from './time/DayClock.jsx';
import ClockQuiz from './time/ClockQuiz.jsx';
import { HandPicture } from './time/Hands.jsx';
import { QUIZ_WORDS } from './time/clockQuiz.js';
import DayScene from './time/DayScene.jsx';
import { rewardClaimToken } from '../../data/playerRewards.js';
import useTimeRewards from './time/useTimeRewards.js';
import { ACTIVITIES, activityFor, clockOf, dayAt, isSlip, meansLine, setLine, turnDay } from './time/dayMaths.js';
import { OCLOCK_WORDS, OLDER_WORDS } from './olderWords.js';
import './time/time.css';

const CHAPTER_ART = [['🕒', 'Hours'], ['🕞', 'Quarters'], ['🌞', 'My day']];
const noop = () => {};
// Askia has a morning round and then a night one, turn about.
const isNight = (little, round) => little && Math.floor(round / 2) % 2 === 1;
const startDay = (q, little, round) => dayAt({ hour: q?.target.hour === 12 ? 9 : 12, minute: 0 }, isNight(little, round));

function TimePlay({ onBack, playSfx = noop, soundOn, onToggleSound, speak = noop, cancelNarration = noop, onCelebrate = noop, onGameEvent, onPhaseChange,
  playerId = 'amari', littleMode = false, backLabel = littleMode ? 'Back to home' : 'Back to Maths Missions' }) {
  const [progressState, setProgressState] = useState(() => readTimeLineProgressStrict('timeteller', playerId));
  const progress = progressState.ok ? progressState.progress : { completedChapterIds: [], bestStars: {}, unlockedChapter: 0 };
  const [chapterIndex, setChapterIndex] = useState(() => (littleMode ? 0 : progress.unlockedChapter || 0));
  const [phase, setPhase] = useState('start');
  const [seed, setSeed] = useState(null);
  const [run, setRun] = useState([]);
  const [ri, setRi] = useState(0);
  const [mistake, setMistake] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [first, setFirst] = useState(0);
  const [day, setDay] = useState(() => dayAt({ hour: 12, minute: 0 }));
  const [startError, setStartError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [slip, setSlip] = useState(false);
  const [asked, setAsked] = useState(false);
  // The mini quiz comes after each day, or whenever he asks for it.
  const [quiz, setQuiz] = useState(null);
  const [meet, setMeet] = useState(null);
  const met = useRef(false);
  const { showHint, mistake: missed, touch } = useRoundHint({ demo: true });
  const startRef = useRef(null);
  const completionRef = useRef(null);
  const completionBusy = useRef(false);
  const timers = useRef([]);
  const rewards = useTimeRewards({ playerId, onCelebrate, onProgress: setProgressState });
  const { drain } = rewards;

  const chapter = TIME_CHAPTERS[chapterIndex];
  const q = run[ri];
  // Askia stays with o'clock. Half past and quarter past come later.
  const chapters = littleMode ? TIME_CHAPTERS.slice(0, 1) : TIME_CHAPTERS;
  const topChapter = Math.min(progress.unlockedChapter, chapters.length - 1);
  const canStart = progressState.ok && !rewards.busy && !rewards.pending && !rewards.failed;
  const time = clockOf(day);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const say = useCallback((line, segments) => {
    if (!soundOn) return;
    cancelNarration();
    if (segments) speak(line, { premium: false, segments });
    else speak(line);
  }, [cancelNarration, soundOn, speak]);
  // The time he is asked for, in words which already have a recording.
  const askTime = useCallback((item) => {
    const { target, routine } = item;
    if (target.minute === 0) { say(OCLOCK_WORDS[target.hour]); return; }
    const line = setLine(target);
    if (getOfflineVoiceClip(line)) {
      const rest = routine ? [`${routine[0]} time in the ${routine[1]}.`] : [];
      say([line, ...rest].join(' '), [line, ...rest]);
    } else say(meansLine(target), [meansLine(target)]);
  }, [say]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); cancelNarration(); }, [cancelNarration]);
  useEffect(() => { onPhaseChange?.(phase === 'done' || quiz ? 'finish' : phase === 'start' ? 'intro' : 'play'); }, [phase, onPhaseChange, quiz]);
  useEffect(() => {
    if (phase !== 'start') return undefined;
    const timer = setTimeout(() => { void drain(); }, 0);
    return () => clearTimeout(timer);
  }, [drain, phase]);
  const asking = phase === 'play' && q && !locked && !quiz;
  useEffect(() => {
    if (!asking) return;
    onGameEvent?.('timeteller', 'question', { level: chapterIndex, round: ri, seed, difficulty: chapter.id });
    // The first time of a day says what to do before it says the time.
    if (ri === 0 && !met.current) {
      met.current = true;
      later(() => { setMeet('hour'); say(QUIZ_WORDS.short); }, 0);
      if (!littleMode) later(() => { setMeet('minute'); say(QUIZ_WORDS.long); }, 2900);
      later(() => { setMeet(null); askTime(q); }, littleMode ? 2900 : 5900);
    } else if (ri === 0) { say(OLDER_WORDS.turnClock); later(() => askTime(q), 1700); } else askTime(q);
    // One question, asked once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking, q, ri, seed]);

  const begin = (index, round, nextRun) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRi(round);
    setMistake(false);
    setHintUsed(false);
    setLocked(false);
    setAsked(false);
    setSlip(false);
    setMeet(null);
    setDay(startDay(nextRun[round], littleMode, round));
  };

  const start = (index = chapterIndex) => {
    setChoosing(false);
    cancelNarration();
    const loaded = readTimeLineProgressStrict('timeteller', playerId);
    setProgressState(loaded);
    if (!loaded.ok) { setStartError(true); return; }
    const waiting = getPendingTimeLineRewardReceiptsStrict('timeteller', playerId);
    if (!waiting.ok || waiting.receipts.length || rewards.busy || rewards.pending || rewards.failed) { setStartError(true); void drain(); return; }
    if (!Number.isInteger(index) || index < 0 || index >= chapters.length || index > loaded.progress.unlockedChapter) return;
    let attempt = startRef.current?.chapterIndex === index ? startRef.current : null;
    if (!attempt) {
      const s = createArithmeticSeed();
      const recent = loaded.progress.recentQuestionIds[index] || [];
      bookmark.recent.current = recent;
      attempt = { chapterIndex: index, seed: s, run: createClockDay({ chapter: index, seed: s, recentIds: recent, little: littleMode }) };
    }
    startRef.current = attempt;
    const remembered = rememberTimeLineRunStrict('timeteller', playerId, index, attempt.run);
    if (!remembered.ok) { setStartError(true); return; }
    startRef.current = null;
    completionRef.current = null;
    setProgressState({ ok: true, progress: remembered.progress });
    setStartError(false);
    setSaveError(false);
    setChapterIndex(index);
    setSeed(attempt.seed);
    setRun(attempt.run);
    setFirst(0);
    begin(index, 0, attempt.run);
    setPhase('play');
    onGameEvent?.('timeteller', 'start', { level: index, seed: attempt.seed, difficulty: TIME_CHAPTERS[index].id });
    if (loaded.progress.completedChapterIds.includes(TIME_CHAPTERS[index].id)) onGameEvent?.('timeteller', 'replay', { level: index, seed: attempt.seed, difficulty: TIME_CHAPTERS[index].id });
  };

  const bookmark = useMathsBookmark({ playerId, game: 'timeteller', phase, ready: canStart, unlocked: topChapter, start, run,
    state: { level: chapterIndex, seed, round: ri, locked, mistake, hint: hintUsed, first, clock: clockOf(day) },
    restore: ({ level, seed: savedSeed, run: savedRun, round, locked: wasLocked, mistake: wasMistake, hint, first: firsts, clock }) => {
      setChapterIndex(level); setSeed(savedSeed); setRun(savedRun); setRi(round); setLocked(wasLocked);
      setMistake(wasMistake); setHintUsed(hint); setFirst(firsts); setDay(dayAt(clock, isNight(littleMode, round)));
      if (wasLocked && round === savedRun.length - 1) completionRef.current = { chapterIndex: level, run: savedRun, seed: savedSeed, stars: firsts >= 5 ? 3 : firsts >= 3 ? 2 : 1, completionEventSent: false };
      setPhase('play');
    },
  });

  const finishChapter = async (draft = completionRef.current) => {
    if (!draft || completionBusy.current) return;
    completionBusy.current = true;
    setSaving(true);
    setSaveError(false);
    completionRef.current = draft;
    const stop = () => { setSaveError(true); setSaving(false); completionBusy.current = false; };
    const before = readTimeLineProgressStrict('timeteller', playerId);
    if (!before.ok) { setProgressState(before); stop(); return; }
    const result = recordTimeLineRunCompletionStrict('timeteller', playerId, draft.chapterIndex, draft.run, draft.stars);
    if (!result.ok) { stop(); return; }
    setProgressState({ ok: true, progress: result.progress });
    if (!draft.completionEventSent) {
      draft.completionEventSent = true;
      onGameEvent?.('timeteller', 'level_complete', { level: draft.chapterIndex, round: 5, seed: draft.seed, difficulty: TIME_CHAPTERS[draft.chapterIndex].id });
    }
    if (!await drain()) { stop(); return; }
    const latest = readTimeLineProgressStrict('timeteller', playerId);
    if (!latest.ok || pendingTimeLineRewardReceipts(latest.progress).length) { setProgressState(latest); stop(); return; }
    setProgressState(latest);
    completionBusy.current = false;
    setSaving(false);
    completionRef.current = null;
    setPhase('done');
    setQuiz({ seed: createArithmeticSeed() });
    playSfx('complete');
  };

  const next = () => {
    cancelNarration();
    if (ri < run.length - 1) begin(chapterIndex, ri + 1, run);
    else void finishChapter(completionRef.current);
  };
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; });
  // The day moves on by itself after a moment of enjoying it.
  useEffect(() => {
    if (phase !== 'play' || !locked || saving || saveError || choosing) return undefined;
    const timer = setTimeout(() => nextRef.current(), 2800);
    return () => clearTimeout(timer);
  }, [locked, phase, ri, saveError, saving, choosing]);

  const solve = (answer) => {
    timers.current.forEach(clearTimeout);
    setLocked(true);
    setAsked(false);
    const clean = !mistake && !hintUsed;
    const firsts = first + (clean ? 1 : 0);
    setFirst(firsts);
    if (ri === run.length - 1) completionRef.current = { chapterIndex, run, seed, stars: firsts >= 5 ? 3 : firsts >= 3 ? 2 : 1, completionEventSent: false };
    playSfx('success');
    onGameEvent?.('timeteller', 'answer_correct', { level: chapterIndex, round: ri, seed, difficulty: chapter.id, skill: 'set-hands', item: q.id,
      response: formatClock(answer), expected: formatClock(q.target), correct: true, firstAttempt: !mistake, independent: clean, hints: hintUsed ? 1 : 0 });
    if (littleMode) say(activityFor(day) === 'night' ? OLDER_WORDS.night : OLDER_WORDS.morning);
    else {
      const routine = q.routine && `${q.routine[0]} time in the ${q.routine[1]}.`;
      if (routine && getOfflineVoiceClip(routine)) say(routine, [routine]);
      else say(meansLine(q.target), [meansLine(q.target)]);
    }
  };

  const openQuiz = () => {
    timers.current.forEach(clearTimeout);
    cancelNarration();
    setMeet(null);
    setQuiz({ seed: createArithmeticSeed() });
  };
  const sayTime = useCallback((target) => (target.minute === 0 ? say(OCLOCK_WORDS[target.hour]) : say(meansLine(target), [meansLine(target)])), [say]);
  const quizDone = () => {
    onCelebrate('Clock quiz!', 4, 0, 'timeteller', { quiet: true, rewardToken: rewardClaimToken('timeteller', `quiz-${quiz.seed}`) });
    setQuiz(null);
  };

  const turn = (nextTime) => {
    touch();
    if (meet) { setMeet(null); timers.current.forEach(clearTimeout); }
    setSlip(false);
    setDay((now) => turnDay(now, nextTime));
    playSfx('tock');
  };
  const letGo = (answer, hand) => {
    if (!asking) return;
    const ok = answer.hour === q.target.hour && answer.minute === q.target.minute;
    if (!ok && !isSlip(answer, q.target, hand)) { playSfx('pop'); return; }
    onGameEvent?.('timeteller', 'answer_attempt', { level: chapterIndex, round: ri, seed, difficulty: chapter.id, item: q.id,
      response: formatClock(answer), correct: ok, diagnosticOnly: ok, skill: 'set-hands', firstAttempt: !mistake });
    if (ok) { solve(answer); return; }
    setMistake(true);
    setSlip(true);
    missed();
    playSfx('oops');
    if (mistake) say(TIME_TELLER_NARRATION.lesson, [TIME_TELLER_NARRATION.lesson]);
    else askTime(q);
    later(() => setSlip(false), 500);
  };

  const help = () => {
    if (!asking) return;
    touch();
    setAsked(true);
    say(q.clue, [q.clue]);
    later(() => askTime(q), 4200);
    if (hintUsed) return;
    setHintUsed(true);
    onGameEvent?.('timeteller', 'hint', { level: chapterIndex, round: ri, seed, difficulty: chapter.id, hintType: 'hand-clue' });
  };
  const leave = () => {
    if (phase === 'play') onGameEvent?.('timeteller', 'leave', { level: chapterIndex, round: ri, seed, difficulty: chapter.id });
    onBack?.();
  };
  const retry = () => {
    const loaded = readTimeLineProgressStrict('timeteller', playerId);
    setProgressState(loaded);
    if (!loaded.ok) return;
    setStartError(false);
    void drain().then((done) => { if (done && phase !== 'start') start(chapterIndex); });
  };

  const items = chapters.map((item, index) => ({ id: index, label: item.title, word: CHAPTER_ART[index][1], current: index === chapterIndex,
    locked: index > progress.unlockedChapter, done: progress.completedChapterIds.includes(item.id), art: <span className="tt-mini">{CHAPTER_ART[index][0]}</span> }));
  const upNext = !littleMode && chapterIndex + 1 < chapters.length ? chapterIndex + 1 : chapterIndex;
  const blocked = !progressState.ok || rewards.failed || startError;
  // The hand to move next, and the number it should go to.
  const wrongHand = q && time.minute !== q.target.minute && !littleMode ? 'minute' : 'hour';
  const goesTo = q && (wrongHand === 'minute' ? q.target.minute / 5 || 12 : q.target.hour);

  return <main className="ob-game tt" data-board-focus="" data-timeteller-phase={phase} data-timeteller-question={phase === 'play' ? q?.id : undefined}
    data-chapter={chapter.id} data-mission-index={ri + 1} data-solved={locked || undefined} data-slip={slip || undefined}>
    <DayScene day={day} little={littleMode} />
    <PlayBar onBack={leave} backLabel={backLabel} soundOn={soundOn} onToggleSound={onToggleSound}
      tools={<>
        {phase === 'play' && !quiz && <BarButton label="Show me" word="Help" onClick={help}><Hand aria-hidden="true" /></BarButton>}
        {run.length > 0 && !quiz && <BarButton label="Mini quiz" word="Quiz" onClick={openQuiz}><CircleHelp aria-hidden="true" /></BarButton>}
        {!littleMode && !quiz && <BarButton label="Choose a day" word="Days" onClick={() => setChoosing(true)}><CalendarDays aria-hidden="true" /></BarButton>}
      </>}>
      {run.length > 0 && !quiz && <Dots total={run.length} done={phase === 'done' ? run.length : ri + Number(locked)} label={`Time ${ri + 1} of ${run.length}`} />}
    </PlayBar>
    <div className="tt-main">{quiz ? <ClockQuiz key={quiz.seed} chapter={chapterIndex} little={littleMode} seed={quiz.seed} say={say} sayTime={sayTime} playSfx={playSfx} onDone={quizDone}
      onAnswer={(item, answer, firstTry) => onGameEvent?.('timeteller', 'quiz_answer', { level: chapterIndex, item: item.ask, correct: answer === item.right, firstAttempt: firstTry })} /> : <>
      <div className="tt-face">
        <DayClock key={q?.id} time={time} hoursOnly={littleMode} locked={!asking} glow={meet ?? (asking && (showHint || asked) ? wrongHand : null)} onTurn={turn} onLet={letGo} />
      </div>
      <div className="tt-ask">
        {blocked ? <>
          <p role="alert" className="tt-veil-note">Not saved yet</p>
          <button type="button" className="ob-next" aria-label="Try saving again" onClick={retry}><RotateCcw aria-hidden="true" /></button>
        </> : phase === 'done' ? <button type="button" className="ob-next" data-keep-going="" data-timeteller-start=""
          aria-label={upNext === chapterIndex ? 'Play this day again' : `Next: ${TIME_CHAPTERS[upNext].title}`} onClick={() => start(upNext)}>
          {upNext === chapterIndex ? <RotateCcw aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </button> : q && <button type="button" className="tt-say" aria-label={`${timeLabel(q.target)}. Hear it again`} data-target={formatClock(q.target)} onClick={() => { touch(); askTime(q); }}>
          <span className="tt-do" aria-hidden="true">{ACTIVITIES[activityFor(dayAt(q.target, isNight(littleMode, ri)))].picture}</span>
          <strong>{timeLabel(q.target)}</strong>
          <span className="tt-digits" aria-hidden="true">
            <em className="is-hour" data-match={time.hour === q.target.hour || undefined}><HandPicture hand="hour" />{q.target.hour}</em>
            {!littleMode && <em className="is-minute" data-match={time.minute === q.target.minute || undefined}><HandPicture hand="minute" />{String(q.target.minute).padStart(2, '0')}</em>}
          </span>
          <Volume2 aria-hidden="true" />
        </button>}
        {saveError && <>
          <p role="alert" className="tt-veil-note">Not saved yet</p>
          <button type="button" className="ob-next" aria-label="Retry saving this result" data-timeteller-result-retry="" disabled={saving} onClick={() => void finishChapter()}><RotateCcw aria-hidden="true" /></button>
        </>}
      </div>
    </>}</div>
    {!quiz && (locked || phase === 'done') && !saveError && <Confetti key={`${ri}-${phase}`} />}
    {choosing && <PictureRow label="Choose a day" items={items} onPick={start} onClose={() => setChoosing(false)} />}
    <HandHint show={(showHint || asked) && asking && !choosing && !meet}
      from={() => document.querySelector(`.tt-clock [data-hand="${wrongHand}"]`)} to={() => document.querySelector(`.tt-clock [data-hour="${goesTo}"]`)} />
  </main>;
}

export default function TimeTeller(props) {
  return <TimePlay key={props.playerId || 'amari'} {...props} />;
}
