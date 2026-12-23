import Cue from '../shared/Cue.jsx';
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { makeLearningEvent } from '../../data/literacy.js';
import {
  completeLetterTraceLevel,
  AMARI_TRACE_NARRATION,
  advanceTraceSegment,
  getLetterTraceProgress,
  interpolateGuidePoint,
  LETTER_TRACE_LEVELS,
  LETTER_TRACE_ROUNDS_PER_LEVEL,
  makeLetterTraceRun,
  makeTraceWordChoices,
  recordLetterTraceMastery,
  recordLetterTracePractice,
  resetUnfinishedTraceStroke,
  isTraceDotStroke,
  traceToleranceForSize,
} from '../../data/letterTraceLearning.js';
import { bookKey, paperStrokes, restorePaper } from '../../data/tracePaper.js';
import { drawTracePaper } from './drawTracePaper.js';
import { Play, RefreshCcw, Star } from 'lucide-react';
import { SPELLING_WORD_ART } from '../../data/spellingStudio.js';
import './AmariLetterTrace.css';
export { AMARI_TRACE_NARRATION } from '../../data/letterTraceLearning.js';

const getSeed = () => {
  if (globalThis.crypto?.getRandomValues) {
    const value = new Uint32Array(1);
    globalThis.crypto.getRandomValues(value);
    return value[0];
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
};

const phaseName = (phase) => ({ map: 'intro', play: 'play', complete: 'complete' })[phase] || phase;
const noopCancel = () => {};

const AmariLetterTrace = ({
  onBack,
  playSfx = () => {},
  soundOn = false,
  onToggleSound,
  speak = () => {},
  cancelNarration = noopCancel,
  onCelebrate = () => {},
  onGameEvent,
  onPhaseChange,
  playerId = 'amari',
}) => {
  const [entry] = useState(() => {
    const saved = getLetterTraceProgress(playerId);
    try {
      const restored = restorePaper(JSON.parse(localStorage.getItem(bookKey(playerId))), saved);
      if (restored) return restored;
    } catch {
      /* The game also works with storage disabled. */
    }
    const level = saved.unlocked,
      recent = saved.recentByLevel[level];
    return {
      level,
      index: 0,
      completed: 0,
      run: { ...makeLetterTraceRun({ seed: getSeed(), level, recentLetters: recent }), recent },
    };
  });
  const [activeLevel, setActiveLevel] = useState(entry.level);
  const level = activeLevel;
  const canvasRef = useRef(null);
  const guideRef = useRef([]);
  const strokeStateRef = useRef({ cursors: [], completed: entry.completed, on: 0, off: 0, paths: [] });
  const [finishedStrokes, setFinishedStrokes] = useState(entry.completed);
  const pointerRef = useRef({ active: false, id: null, last: null });
  const keyboardRef = useRef({ cursor: 0, active: false });

  const finished = useRef(false);
  const lastCompletionRef = useRef(null);
  const [phase, setPhase] = useState(entry.run.error ? 'map' : 'play');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [chapterSavePending, setChapterSavePending] = useState(false);
  const [run, setRun] = useState(entry.run);
  const [roundIndex, setRoundIndex] = useState(entry.index);
  const [letter, setLetter] = useState(
    () => run.rounds[entry.index] || { lower: 'a', upper: 'A', requested: 'A' },
  );
  const [traceProgress, setTraceProgress] = useState(0);
  const [traceReady, setTraceReady] = useState(!!entry.wordStep);
  const [hintUsed, setHintUsed] = useState(Boolean(entry.hintCount));
  const [hintCount, setHintCount] = useState(entry.hintCount || 0);
  const [firstTry, setFirstTry] = useState(!entry.assisted && !entry.completed);
  const [hadIncorrectResponse, setHadIncorrectResponse] = useState(false);
  const [feedback, setFeedback] = useState(AMARI_TRACE_NARRATION[0]);
  const [roundPassed, setRoundPassed] = useState(false);
  const [wordChoices, setWordChoices] = useState(() =>
    entry.wordStep ? makeTraceWordChoices(letter, undefined, (run.seed + entry.index) >>> 0) : [],
  );
  const [selectedWord, setSelectedWord] = useState(null);
  const [mastery, setMastery] = useState(() => getLetterTraceProgress(playerId));
  const [showGuide, setShowGuide] = useState(false);
  const [keyboardMode, setKeyboardMode] = useState(false);
  const [error, setError] = useState('');
  const [demoVersion, setDemoVersion] = useState(0);
  const demoRef = useRef(null);
  const usedKeyboardRef = useRef(!!entry.keyboard);

  const chapter = LETTER_TRACE_LEVELS[level];
  const traceLetter = letter.requested || (level === 2 ? letter.lower : letter.upper);
  const wordStep = wordChoices.length > 0;
  // The drawing effect updates guideRef after render. Derive the announced
  // count from this letter so a new round never announces the previous guide.
  const currentStrokeCount = paperStrokes(traceLetter, 100, 100).length || 1;
  const strokeAnnouncement =
    traceReady || roundPassed
      ? `Trace ${traceLetter}. All ${currentStrokeCount} strokes complete.`
      : `Trace ${traceLetter}. Stroke ${Math.min(strokeStateRef.current.completed + 1, currentStrokeCount)} of ${currentStrokeCount}.`;

  useEffect(() => {
    onPhaseChange?.(phaseName(phase));
  }, [onPhaseChange, phase]);
  useEffect(() => {
    if (keyboardMode && phase === 'play' && !optionsOpen) canvasRef.current?.focus();
  }, [keyboardMode, optionsOpen, phase, roundIndex]);
  useEffect(() => {
    setMastery(getLetterTraceProgress(playerId));
  }, [playerId]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);

  const say = useCallback(
    (text) => {
      if (soundOn && text) speak(text, { premium: false });
    },
    [soundOn, speak],
  );

  const entered = useRef(false);
  useEffect(() => {
    if (entered.current || entry.run.error) return;
    entered.current = true;
    onGameEvent?.('trace', 'start', {
      level: entry.level,
      round: entry.index,
      seed: entry.run.seed,
      difficulty: ['starter', 'growing', 'challenge'][entry.level],
    });
    say(AMARI_TRACE_NARRATION[entry.wordStep ? 6 : 0]);
  }, [entry, onGameEvent, say]);

  const currentRound = useCallback((nextRun, index) => nextRun.rounds[index] || null, []);
  const resetRoundState = useCallback((nextLetter) => {
    guideRef.current = [];
    strokeStateRef.current = { cursors: [], completed: 0, on: 0, off: 0, paths: [] };
    pointerRef.current = { active: false, id: null, last: null };
    keyboardRef.current = { cursor: 0, active: false };
    setLetter(nextLetter);
    setFinishedStrokes(0);
    setTraceProgress(0);
    setTraceReady(false);
    setHintUsed(false);
    setHintCount(0);
    setFirstTry(true);
    setHadIncorrectResponse(false);
    finished.current = false;
    setRoundPassed(false);
    setWordChoices([]);
    setSelectedWord(null);
    setError('');
    setChapterSavePending(false);
    setShowGuide(false);
    demoRef.current = null;
    usedKeyboardRef.current = false;
    setFeedback(AMARI_TRACE_NARRATION[0]);
  }, []);

  const beginChapter = useCallback(
    (retry = false, requestedLevel = level) => {
      const saved = getLetterTraceProgress(playerId);
      const nextRun = makeLetterTraceRun({
        seed: getSeed(),
        level: requestedLevel,
        recentLetters: saved.recentByLevel[requestedLevel] || [],
      });
      if (nextRun.error) {
        setError(
          'Choose at least eight taught letter sounds in the grown-ups learning settings before starting this chapter.',
        );
        return;
      }
      if (requestedLevel > saved.unlocked) return;
      cancelNarration();
      setActiveLevel(requestedLevel);
      setRun({ ...nextRun, recent: saved.recentByLevel[requestedLevel] || [] });
      setRoundIndex(0);
      resetRoundState(nextRun.rounds[0]);

      lastCompletionRef.current = null;
      onGameEvent?.('trace', retry ? 'replay' : 'start', {
        level: requestedLevel,
        round: 0,
        seed: nextRun.seed,
        difficulty: ['starter', 'growing', 'challenge'][requestedLevel],
      });
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      setPhase('play');
      playSfx('launch');
      say(AMARI_TRACE_NARRATION[0]);
    },
    [cancelNarration, level, onGameEvent, playerId, playSfx, resetRoundState, say],
  );

  const drawGuide = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * ratio);
    const height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const strokes = paperStrokes(traceLetter, rect.width, rect.height);
    guideRef.current = strokes;
    ctx.clearRect(0, 0, rect.width, rect.height);
    drawTracePaper(
      ctx,
      strokes,
      strokeStateRef.current,
      Math.min(rect.width, rect.height),
      showGuide,
      keyboardMode && keyboardRef.current,
      pointerRef.current.active ? null : demoRef.current,
    );
  }, [keyboardMode, showGuide, traceLetter]);

  useEffect(() => {
    if (optionsOpen || !showGuide || traceReady || roundPassed || phase !== 'play') {
      demoRef.current = null;
      return undefined;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame;
    const started = performance.now();
    const animate = (now) => {
      const cursor = Math.min(1, (now - started) / 1800);
      demoRef.current = { cursor };
      drawGuide();
      if (cursor < 1) frame = requestAnimationFrame(animate);
      else {
        demoRef.current = null;
        drawGuide();
      }
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      demoRef.current = null;
    };
  }, [optionsOpen, showGuide, demoVersion, traceReady, roundPassed, phase, drawGuide]);

  const updateReady = useCallback(() => {
    const strokes = guideRef.current;
    const progress = strokes.reduce(
      (total, stroke, index) =>
        total + Math.max(0, Math.min(stroke.length - 1, strokeStateRef.current.cursors[index] ?? 0)),
      0,
    );
    const max = strokes.reduce((total, stroke) => total + Math.max(1, stroke.length - 1), 0);
    const percent = max ? Math.floor((progress / max) * 100) : 0;
    const all = strokes.length > 0 && strokeStateRef.current.completed >= strokes.length;
    setTraceProgress(all ? 100 : Math.min(99, percent));
    setTraceReady(all);
    setFinishedStrokes(strokeStateRef.current.completed);
    return all;
  }, []);

  const movePoint = useCallback(
    (point) => {
      const canvas = canvasRef.current;
      if (!canvas || !pointerRef.current.active) return;
      const strokeIndex = strokeStateRef.current.completed;
      const stroke = guideRef.current[strokeIndex];
      if (!stroke) return;
      const cursor = strokeStateRef.current.cursors[strokeIndex] ?? 0;
      const bounds = canvas.getBoundingClientRect();
      const tolerance = traceToleranceForSize(bounds.width, bounds.height, level);
      const last = pointerRef.current.last;
      if (!last) return;
      const distance = Math.hypot(point.x - last.x, point.y - last.y);
      const traceStep = advanceTraceSegment(stroke, last, point, cursor, tolerance);
      if (traceStep.accepted) {
        strokeStateRef.current.cursors[strokeIndex] = Math.max(cursor, traceStep.cursor);
        strokeStateRef.current.on += distance;
      } else {
        pointerRef.current.strayed = true;
        strokeStateRef.current.off += distance;
        setFirstTry(false);
        setHadIncorrectResponse(true);
        setFeedback('Follow the blue line.');
      }
      strokeStateRef.current.paths[strokeIndex] ||= [last];
      strokeStateRef.current.paths[strokeIndex].push(point);
      pointerRef.current.last = point;
      updateReady();
      drawGuide();
    },
    [drawGuide, level, updateReady],
  );

  const pointFromEvent = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const startPointer = (event) => {
    if (
      pointerRef.current.active ||
      !event.isPrimary ||
      traceReady ||
      roundPassed ||
      keyboardMode ||
      (event.button !== undefined && event.button !== 0)
    )
      return;
    event.preventDefault();
    setShowGuide(false);
    demoRef.current = null;
    const point = pointFromEvent(event);
    const index = strokeStateRef.current.completed;
    const stroke = guideRef.current[index];
    if (!stroke) return;
    const cursor = strokeStateRef.current.cursors[index] ?? 0;
    const anchor = interpolateGuidePoint(stroke, cursor);
    const rect = canvasRef.current.getBoundingClientRect();
    if (
      Math.hypot(point.x - anchor.x, point.y - anchor.y) > traceToleranceForSize(rect.width, rect.height, level)
    ) {
      setFirstTry(false);
      setHadIncorrectResponse(true);
      setFeedback(`Begin this stroke at the green ${index + 1}.`);
      return;
    }
    pointerRef.current = { active: true, id: event.pointerId, last: point };
    canvasRef.current.setPointerCapture?.(event.pointerId);
    strokeStateRef.current.paths[index] = [point];
  };
  const movePointer = (event) => {
    if (pointerRef.current.active && event.pointerId === pointerRef.current.id) {
      event.preventDefault();
      movePoint(pointFromEvent(event));
    }
  };
  const endPointer = (event) => {
    if (!pointerRef.current.active || event.pointerId !== pointerRef.current.id) return;
    const activeIndex = strokeStateRef.current.completed;
    const stroke = guideRef.current[activeIndex];
    if (!stroke) return;
    movePoint(pointFromEvent(event));
    const cursor = strokeStateRef.current.cursors[activeIndex] ?? 0;
    const end = pointFromEvent(event);
    const finish = stroke.at(-1);
    const rect = canvasRef.current.getBoundingClientRect();
    const tolerance = traceToleranceForSize(rect.width, rect.height, level);
    const nearEnd = Math.hypot(end.x - finish.x, end.y - finish.y) <= tolerance;
    const dot = isTraceDotStroke(stroke, 3);
    const valid = dot
      ? !pointerRef.current.strayed
      : cursor >= stroke.length - 1 ||
        (cursor >= stroke.length - 1 - 0.15 &&
          nearEnd &&
          Math.hypot(end.x - finish.x, end.y - finish.y) < tolerance * 0.45);
    if (valid && nearEnd) {
      strokeStateRef.current.cursors[activeIndex] = stroke.length - 1;
      strokeStateRef.current.completed += 1;
      setFeedback(
        strokeStateRef.current.completed < guideRef.current.length
          ? 'Great! Start at the next green number.'
          : 'Beautiful tracing!',
      );
    } else if (stroke) {
      strokeStateRef.current = resetUnfinishedTraceStroke(strokeStateRef.current);
      setFirstTry(false);
      setHadIncorrectResponse(true);
      setFeedback(`Try again at green ${activeIndex + 1}.`);
    }
    pointerRef.current = { active: false, id: null, last: null };
    updateReady();
    drawGuide();
    try {
      canvasRef.current.releasePointerCapture?.(event.pointerId);
    } catch {
      /* capture may already be released */
    }
  };

  const cancelPointer = (event) => {
    if (!pointerRef.current.active || event.pointerId !== pointerRef.current.id) return;
    const activeIndex = strokeStateRef.current.completed;
    strokeStateRef.current = resetUnfinishedTraceStroke(strokeStateRef.current);
    pointerRef.current = { active: false, id: null, last: null };
    setFirstTry(false);
    setHadIncorrectResponse(true);
    setFeedback(`Touch stopped. Restart this stroke at green ${activeIndex + 1}.`);
    updateReady();
    drawGuide();
  };

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || phase !== 'play' || optionsOpen || wordStep) return;
    let width = canvas.clientWidth,
      height = canvas.clientHeight;
    const fit = () => {
      const state = strokeStateRef.current;
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
        if (pointerRef.current.active) {
          pointerRef.current.active = false;
          strokeStateRef.current = resetUnfinishedTraceStroke(state);
          setFirstTry(false);
          setFeedback('Start this stroke again at green.');
        }
        width = canvas.clientWidth;
        height = canvas.clientHeight;
      }
      drawGuide();
      for (let i = 0; i < state.completed; i++) state.cursors[i] = guideRef.current[i].length - 1;
      updateReady();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [phase, drawGuide, roundIndex, optionsOpen, wordStep, updateReady]);

  const restartTrace = () => {
    cancelNarration();
    strokeStateRef.current = { cursors: guideRef.current.map(() => 0), completed: 0, on: 0, off: 0, paths: [] };
    pointerRef.current = { active: false, id: null, last: null };
    keyboardRef.current = { cursor: 0, active: false };
    setFinishedStrokes(0);
    setTraceProgress(0);
    setTraceReady(false);
    setFirstTry(false);
    setFeedback(AMARI_TRACE_NARRATION[3]);
    finished.current = false;
    setRoundPassed(false);
    drawGuide();
  };

  const handleKeyDown = (event) => {
    if (!keyboardMode || roundPassed) return;
    const index = strokeStateRef.current.completed;
    const stroke = guideRef.current[index];
    if (!stroke) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      usedKeyboardRef.current = true;
      if (!keyboardRef.current.active) {
        keyboardRef.current.active = true;
        keyboardRef.current.cursor = Math.round(strokeStateRef.current.cursors[index] || 0);
        strokeStateRef.current.cursors[index] = keyboardRef.current.cursor;
        setFeedback(
          `Keyboard trace started at stroke ${index + 1}. Use an arrow key to follow each dot, then Space at the end.`,
        );
      } else if (keyboardRef.current.cursor >= stroke.length - 1) {
        strokeStateRef.current.completed += 1;
        keyboardRef.current.active = false;
        setFeedback(
          strokeStateRef.current.completed < guideRef.current.length
            ? 'Stroke done. Focus the board and start the next number.'
            : 'Beautiful tracing!',
        );
        updateReady();
      }
      drawGuide();
      return;
    }
    if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      usedKeyboardRef.current = true;
      if (!keyboardRef.current.active) {
        keyboardRef.current.active = true;
        keyboardRef.current.cursor = 0;
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        keyboardRef.current.cursor = Math.min(stroke.length - 1, keyboardRef.current.cursor + 1);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        keyboardRef.current.cursor = Math.max(0, keyboardRef.current.cursor - 1);
      strokeStateRef.current.cursors[index] = Math.max(
        strokeStateRef.current.cursors[index] || 0,
        keyboardRef.current.cursor,
      );
      updateReady();
      drawGuide();
    }
  };

  const saveChapter = () => {
    if (lastCompletionRef.current === run.seed) return;
    const result = completeLetterTraceLevel({ playerId, level, completedRounds: LETTER_TRACE_ROUNDS_PER_LEVEL });
    if (!result.persisted) {
      setChapterSavePending(true);
      return;
    }
    setChapterSavePending(false);
    setMastery(getLetterTraceProgress(playerId));
    lastCompletionRef.current = run.seed;
    if (result.newlyCompleted) onCelebrate(`${chapter.title} badge earned!`, 4, 250, 'trace');
    onGameEvent?.('trace', 'level_completed', { level, round: roundIndex, seed: run.seed, badge: chapter.id });
  };

  const completeRound = (word = null) => {
    if (roundPassed || finished.current) return;
    finished.current = true;
    setRoundPassed(true);
    setSelectedWord(word);
    const firstAttempt = !hadIncorrectResponse;
    const nowFirstTry = firstAttempt && firstTry && !hintUsed && !usedKeyboardRef.current;
    const resultText = level === 2 ? AMARI_TRACE_NARRATION[5] : AMARI_TRACE_NARRATION[4];
    setFeedback(resultText);
    say(resultText);
    playSfx('complete');
    const award = nowFirstTry
      ? recordLetterTraceMastery({ playerId, level, letter: letter.lower })
      : { newlyMastered: false };
    if (!nowFirstTry) recordLetterTracePractice({ playerId, level, letter: letter.lower });
    if (roundIndex + 1 === LETTER_TRACE_ROUNDS_PER_LEVEL) saveChapter();
    setMastery(getLetterTraceProgress(playerId));
    if (award.newlyMastered && nowFirstTry) onCelebrate('New letter mastered!', 4, 250, 'trace');
    onGameEvent?.(
      'trace',
      'learning_attempt',
      makeLearningEvent({
        skill: level === 2 ? 'letter-sound-and-word' : 'letter-formation',
        item: level === 2 ? word?.word : traceLetter,
        response: usedKeyboardRef.current ? 'keyboard-guide' : hintUsed ? 'guided-pointer-trace' : 'pointer-trace',
        correct: true,
        firstTry: firstAttempt,
        hints: hintCount,
        difficulty: ['starter', 'growing', 'challenge'][level],
        extra: {
          level,
          round: roundIndex,
          seed: run.seed,
          independent: nowFirstTry,
          masteryEligible: nowFirstTry,
          unassistedFirstTry: nowFirstTry,
          handwritingMastery: Boolean(award.newlyMastered && nowFirstTry),
          keyboardAlternative: usedKeyboardRef.current,
        },
      }),
    );
    onGameEvent?.('trace', 'answer_correct', {
      firstAttempt,
      hints: hintCount,
      keyboardAlternative: usedKeyboardRef.current,
      level,
      round: roundIndex,
      seed: run.seed,
      difficulty: ['starter', 'growing', 'challenge'][level],
    });
  };

  const checkTrace = () => {
    if (!traceReady || roundPassed) return;
    setShowGuide(false);
    if (level === 2) {
      setWordChoices(makeTraceWordChoices(letter, undefined, (run.seed + roundIndex) >>> 0));
      setFeedback(AMARI_TRACE_NARRATION[6]);
      say(AMARI_TRACE_NARRATION[6]);
      return;
    }
    completeRound();
  };

  const answerWord = (word) => {
    const correct = word.word === letter.word?.word;
    if (!correct) {
      setFirstTry(false);
      setHadIncorrectResponse(true);
      setFeedback('That word starts with a different sound. Look at the first letter and try again.');
      playSfx('oops');
      onGameEvent?.('trace', 'answer_attempt', { firstAttempt: false, level, round: roundIndex, seed: run.seed });
      return;
    }
    completeRound(word);
  };

  const showHint = () => {
    if (roundPassed) return;
    setHintUsed(true);
    setHintCount((count) => count + 1);
    setFirstTry(false);
    setShowGuide(true);
    setDemoVersion((value) => value + 1);
    setFeedback('Watch the highlighted path.');
    onGameEvent?.('trace', 'hint', {
      level,
      round: roundIndex,
      seed: run.seed,
      hintType: 'next_piece',
      hints: hintCount + 1,
    });
    say(AMARI_TRACE_NARRATION[2]);
    playSfx('sparkle');
    drawGuide();
  };

  const advance = () => {
    if (!roundPassed || chapterSavePending) return;
    const nextIndex = roundIndex + 1;
    if (nextIndex < LETTER_TRACE_ROUNDS_PER_LEVEL) {
      setRoundIndex(nextIndex);
      resetRoundState(currentRound(run, nextIndex));
      onGameEvent?.('trace', 'question', { level, round: nextIndex, seed: run.seed });
      return;
    }
    setPhase('complete');
    playSfx('complete');
  };

  // The child can pause in Options. No tap is needed between attempts or letters.
  const continueRound = useEffectEvent(advance);
  const acceptTrace = useEffectEvent(checkTrace);
  useEffect(() => {
    if (optionsOpen || phase !== 'play' || chapterSavePending) return;
    if (roundPassed) {
      const timer = setTimeout(() => continueRound(), selectedWord ? 1450 : 850);
      return () => clearTimeout(timer);
    }
    if (traceReady && !wordStep) acceptTrace();
  }, [optionsOpen, phase, chapterSavePending, roundPassed, selectedWord, traceReady, wordStep]);

  useEffect(() => {
    if (phase !== 'play') return;
    try {
      const done = roundPassed && !chapterSavePending;
      const index = roundIndex + Number(done);
      if (index >= LETTER_TRACE_ROUNDS_PER_LEVEL) {
        localStorage.removeItem(bookKey(playerId));
        return;
      }
      if (traceReady && !roundPassed && !wordStep) return;
      localStorage.setItem(
        bookKey(playerId),
        JSON.stringify({
          level,
          seed: run.seed,
          recent: run.recent,
          index,
          order: run.rounds.map((r) => r.requested).join(''),
          completed: done ? 0 : finishedStrokes,
          wordStep: !done && wordStep,
          assisted: !done && (!firstTry || hintUsed || hadIncorrectResponse || usedKeyboardRef.current),
          hintCount: done ? 0 : hintCount,
          keyboard: !done && usedKeyboardRef.current,
        }),
      );
    } catch {
      /* Storage is optional for practice. */
    }
  }, [
    level,
    playerId,
    run,
    phase,
    roundIndex,
    finishedStrokes,
    wordStep,
    roundPassed,
    chapterSavePending,
    traceReady,
    firstTry,
    hintUsed,
    hadIncorrectResponse,
    hintCount,
  ]);

  const toggleKeyboard = () => {
    if (!keyboardMode) {
      usedKeyboardRef.current = true;
      setFirstTry(false);
    }
    setKeyboardMode((value) => !value);
    keyboardRef.current = { cursor: 0, active: false };
    setFeedback(
      keyboardMode
        ? 'Pointer tracing is ready.'
        : 'Press Space to start. Right or Down follows the dots. Left or Up goes back. Space finishes the stroke.',
    );
  };
  const openOptions = () => {
    if (pointerRef.current.active) cancelPointer({ pointerId: pointerRef.current.id });
    cancelNarration();
    setOptionsOpen(true);
  };
  const closeOptions = () => setOptionsOpen(false);
  const chooseChapter = (index) => {
    closeOptions();
    beginChapter(false, index);
  };
  const leave = () => {
    cancelNarration();
    onBack?.();
  };
  const optionChoices = [
    ...(!chapterSavePending
      ? LETTER_TRACE_LEVELS.map((item, index) => ({
          label: item.title,
          description: item.prompt,
          disabled: index > mastery.unlocked,
          button: 'Start chapter',
          action: () => chooseChapter(index),
        }))
      : []),
    ...(phase === 'play' && !roundPassed && !wordChoices.length
      ? [
          {
            label: 'Retry trace',
            action: () => {
              closeOptions();
              restartTrace();
            },
          },
          {
            label: keyboardMode ? 'Use touch or mouse' : 'Use keyboard',
            action: () => {
              closeOptions();
              toggleKeyboard();
            },
          },
        ]
      : []),
    ...(phase === 'play' && roundPassed && soundOn
      ? [
          {
            label: 'Hear explanation',
            action: () => {
              closeOptions();
              say(level === 2 ? AMARI_TRACE_NARRATION[5] : AMARI_TRACE_NARRATION[4]);
            },
          },
        ]
      : []),
    ...(phase === 'complete'
      ? [
          {
            label: 'Replay chapter',
            action: () => {
              closeOptions();
              beginChapter(true);
            },
          },
          {
            label: 'Choose a chapter',
            action: () => {
              closeOptions();
              setActiveLevel(mastery.unlocked);
              setPhase('map');
            },
          },
        ]
      : []),
    {
      label: 'Practice and mastery',
      description:
        'Keyboard and guided practice can earn chapter badges. Letter mastery records unaided first-try handwriting.',
      button: 'Back to Letter Trace',
      action: closeOptions,
    },
    {
      label: soundOn ? 'Turn sound off' : 'Turn sound on',
      action: () => {
        onToggleSound?.();
        closeOptions();
      },
    },
    { label: 'Back to Read & Write', action: leave },
  ];
  const practice = keyboardMode || usedKeyboardRef.current || hintUsed;
  const strokeNumber = Math.min(finishedStrokes + 1, currentStrokeCount);
  const tapDot = isTraceDotStroke(paperStrokes(traceLetter, 400, 500)[strokeNumber - 1]);
  const cue = keyboardMode
    ? 'Space to start or finish · → to trace'
    : feedback === AMARI_TRACE_NARRATION[0]
      ? tapDot
        ? 'Tap the green dot.'
        : 'Start at green. Follow the arrows.'
      : feedback;
  if (optionsOpen)
    return (
      <div className="focus-game" data-board-focus="">
        <main className="focus-game-body is-menu">
          <header className="focus-game-heading">
            <h1>Letter Trace</h1>
          </header>
          <FocusMenu choices={optionChoices} onBack={closeOptions} />
        </main>
      </div>
    );
  return (
    <main
      className="letter-paper"
      data-board-focus=""
      data-trace-letter={phase === 'play' ? traceLetter : undefined}
      data-round={roundIndex + 1}
    >
      <header className="letter-tools">
        <span>{wordStep ? 'Word hunt' : phase === 'play' ? 'Trace ' + traceLetter : 'Letter Trace'}</span>
        {phase === 'play' && <b>{roundIndex + 1}/8</b>}
        <button onClick={openOptions}><Cue kind="options">Options</Cue></button>
      </header>
      {phase === 'map' ? (
        <section className="paper-award">
          <h1>Letter Trace</h1>
          <p role="alert">{error || 'Choose eight taught sounds in the grown-ups learning settings.'}</p>
          <button onClick={() => beginChapter()}>Try again</button>
        </section>
      ) : phase === 'complete' ? (
        <section className="paper-award">
          <img src="/art/catalog-v3/game-trace.webp" alt="" />
          <h1>{chapter.title} complete!</h1>
          
          <div className="paper-alphabet">
            {run.rounds.map((r) => (
              <b key={r.lower}>{r.requested}</b>
            ))}
          </div>
          {level < 2 ? (
            <button data-keep-going="" onClick={() => beginChapter(false, level + 1)}>
              Next: {LETTER_TRACE_LEVELS[level + 1].title}
            </button>
          ) : (
            <button data-keep-going="" onClick={() => beginChapter(true)}>Trace more words</button>
          )}
          <button onClick={leave}>Finish</button>
        </section>
      ) : (
        <>
          <div
            className="paper-meter"
            role="progressbar"
            aria-label="Letter path progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={traceProgress}
          >
            <div style={{ width: traceProgress + '%' }} />
          </div>
          {wordStep ? (
            <section className="paper-words" aria-label="Choose the word that starts with this sound">
              <h1>
                Which word starts with <strong>{letter.lower}</strong>?
              </h1>
              <div>
                {wordChoices.map((word) => {
                  const art = SPELLING_WORD_ART[word.word];
                  return (
                    <button
                      key={word.word}
                      aria-label={word.word}
                      disabled={roundPassed}
                      data-chosen={word === selectedWord}
                      onClick={() => answerWord(word)}
                    >
                      {art ? <img src={art.src} alt={art.alt} /> : <span aria-hidden="true">{word.emoji}</span>}
                      {word.word}
                    </button>
                  );
                })}
              </div>
              <p role="status">{feedback}</p>
            </section>
          ) : (
            <div className="trace-focus-paper">
              <canvas
                key={roundIndex}
                ref={canvasRef}
                aria-label={`${traceLetter} letter guide. ${strokeAnnouncement}`}
                role="img"
                onPointerDown={startPointer}
                onPointerMove={movePointer}
                onPointerUp={endPointer}
                onPointerCancel={cancelPointer}
                onLostPointerCapture={cancelPointer}
                onKeyDown={handleKeyDown}
                tabIndex={keyboardMode ? 0 : -1}
              />
            </div>
          )}
          {chapterSavePending ? (
            <footer>
              <button onClick={saveChapter}>Retry saving chapter</button>
            </footer>
          ) : (
            !wordStep && (
              <footer>
                <div aria-live="polite">
                  <strong>
                    {roundPassed ? (
                      <>
                        <Star fill="#ffd649" /> Well done!
                      </>
                    ) : (
                      <>
                        {level === 1 && (
                          <span className="paper-pair">
                            {letter.upper} {letter.lower}
                          </span>
                        )}
                        {practice ? 'Practice · ' : ''}Stroke {strokeNumber}/{currentStrokeCount}
                      </>
                    )}
                  </strong>
                  <p>{roundPassed ? feedback : cue}</p>
                </div>
                {!roundPassed && (
                  <button className="trace-demo-button" onClick={showHint}>
                    {showGuide ? <RefreshCcw /> : <Play fill="currentColor" />}
                    {showGuide ? 'Watch stroke again' : 'Watch this stroke'}
                  </button>
                )}
              </footer>
            )
          )}
        </>
      )}
    </main>
  );
};
export default AmariLetterTrace;
