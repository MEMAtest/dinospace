import { useState, useEffect, useRef } from 'react';
import { Home } from 'lucide-react';
import { TRACE_LETTERS } from '../../data/index.js';
import { getPraise } from '../../utils.js';
import { SoundToggle } from '../shared/index.jsx';
import { getTaughtGraphemes, makeLearningEvent } from '../../data/literacy.js';
import { useGameDifficulty } from '../../hooks/useGameDifficulty.js';
import { advanceTraceSegment, interpolateGuidePoint, isTraceDotStroke } from '../../data/letterTraceLearning.js';

import { getLetterStrokes } from '../../data/letterGuides.js';
// eslint-disable-next-line react-refresh/only-export-components
export { getLetterStrokes };

// A stroke whose points all sit on (nearly) the same spot is a dot, such as
// the dot of i or j. It is completed by a tap rather than a traced path.
const LetterTrace = ({ onBack, playSfx, soundOn, onToggleSound, speak, onCelebrate, onGameEvent }) => {
  const difficulty = useGameDifficulty('trace');
  const canvasRef = useRef(null);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const index = TRACE_LETTERS.findIndex((item) => getTaughtGraphemes().has(item.lower));
    return Math.max(0, index);
  });
  const [caseMode, setCaseMode] = useState('upper');
  const [traceReady, setTraceReady] = useState(false);
  const [traceComplete, setTraceComplete] = useState(false);
  const [traceProgress, setTraceProgress] = useState(0);
  const [traceFeedback, setTraceFeedback] = useState('Start at the green 1 and follow each arrow.');
  const drawDistanceRef = useRef(0);
  const onGuideDistanceRef = useRef(0);
  const offGuideDistanceRef = useRef(0);
  const guideStrokesRef = useRef([]);
  const strokeCursorsRef = useRef([]);
  const completedStrokeRef = useRef(0);
  const autoCompleteRef = useRef(false);
  const firstAttemptRef = useRef(true);
  const [traceResetKey, setTraceResetKey] = useState(0);
  const [taughtOnly, setTaughtOnly] = useState(true);
  const [keyboardMode, setKeyboardMode] = useState(false);
  const [keyboardPosition, setKeyboardPosition] = useState(null);
  const keyboardCursorRef = useRef(0);
  const keyboardActiveRef = useRef(false);

  const visibleLetters = taughtOnly
    ? TRACE_LETTERS.filter((item) => getTaughtGraphemes().has(item.lower))
    : TRACE_LETTERS;

  const current = TRACE_LETTERS[currentIndex];
  const hasEligibleLetters = visibleLetters.length > 0;
  const letterChar = caseMode === 'upper' ? current.upper : current.lower;

  const toggleTaughtOnly = () => {
    const nextTaughtOnly = !taughtOnly;
    if (nextTaughtOnly && !getTaughtGraphemes().has(current.lower)) {
      const firstIndex = TRACE_LETTERS.findIndex((item) => getTaughtGraphemes().has(item.lower));
      if (firstIndex >= 0) { resetTrace(); setCurrentIndex(firstIndex); }
    }
    setTaughtOnly(nextTaughtOnly);
  };

  useEffect(() => {
    if (hasEligibleLetters) speak(`Trace the ${caseMode === 'upper' ? 'big' : 'small'} ${letterChar}. ${current.word}.`);
  }, [caseMode, letterChar, current.word, speak, hasEligibleLetters]);

  useEffect(() => { if (keyboardMode) canvasRef.current?.focus(); }, [keyboardMode]);

  const resetTrace = () => {
    drawDistanceRef.current = 0;
    autoCompleteRef.current = false;
    keyboardActiveRef.current = false;
    keyboardCursorRef.current = 0;
    setKeyboardPosition(null);
    onGuideDistanceRef.current = 0;
    offGuideDistanceRef.current = 0;
    guideStrokesRef.current = [];
    strokeCursorsRef.current = [];
    completedStrokeRef.current = 0;
    firstAttemptRef.current = true;
    setTraceProgress(0);
    setTraceReady(false);
    setTraceComplete(false);
    setTraceFeedback('Start at the green 1 and follow each arrow.');
    setTraceResetKey((value) => value + 1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let isDrawing = false;
    let activePointerId = null;
    let lastPoint = null;

    const drawArrow = (from, to) => {
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const size = 13;
      ctx.save();
      ctx.translate(to.x, to.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-size, -size * 0.62);
      ctx.lineTo(-size, size * 0.62);
      ctx.closePath();
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.restore();
    };

    const drawGuide = () => {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const strokes = getLetterStrokes(letterChar, canvas.width, canvas.height);
      guideStrokesRef.current = strokes;
      strokeCursorsRef.current = strokes.map(() => -1);
      completedStrokeRef.current = 0;

      // A very soft letter silhouette helps recognition while the bright,
      // ordered routes teach formation. The child traces the routes, not the
      // arbitrary edge of a device font.
      ctx.font = `bold ${Math.round(Math.min(canvas.width, canvas.height) * 0.68)}px "Arial Rounded MT Bold", "Avenir Next Rounded", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,.34)';
      ctx.fillText(letterChar, canvas.width / 2, canvas.height / 2 + 12);

      ctx.strokeStyle = 'rgba(59, 130, 246, 0.72)';
      ctx.lineWidth = 13;
      ctx.setLineDash([8, 16]);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      strokes.forEach((stroke) => {
        ctx.beginPath();
        stroke.forEach((point, index) => {
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
      });
      ctx.setLineDash([]);

      strokes.forEach((stroke, index) => {
        const start = stroke[0];
        const finish = stroke[stroke.length - 1];
        ctx.beginPath();
        ctx.arc(start.x, start.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = '#16a34a';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(index + 1), start.x, start.y + 1);

        ctx.beginPath();
        ctx.arc(finish.x, finish.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        const arrowIndex = Math.max(1, Math.floor(stroke.length * 0.56));
        drawArrow(stroke[arrowIndex - 1], stroke[arrowIndex]);
      });
    };

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      canvas.width = parent ? parent.clientWidth : window.innerWidth;
      canvas.height = parent ? parent.clientHeight : window.innerHeight - 160;
      drawGuide();
    };

    const getPoint = (event) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const updateProgress = () => {
      const strokes = guideStrokesRef.current;
      const totalPoints = strokes.reduce((sum, stroke) => sum + stroke.length, 0);
      const visitedPoints = strokes.reduce((sum, stroke, index) => sum + Math.max(0, Math.min(stroke.length - 1, strokeCursorsRef.current[index] ?? -1) + 1), 0);
      const progress = totalPoints ? Math.round((visitedPoints / totalPoints) * 100) : 0;
      setTraceProgress(progress);
      const allStrokes = strokes.length > 0 && completedStrokeRef.current >= strokes.length;
      const mostlyOnGuide = onGuideDistanceRef.current >= Math.max(1, offGuideDistanceRef.current * (difficulty === 'challenge' ? 2 : 1.35));
      setTraceReady(allStrokes && mostlyOnGuide);
      return { progress, allStrokes, mostlyOnGuide };
    };

    const draw = (event) => {
      if (!isDrawing || event.pointerId !== activePointerId || !lastPoint) return;
      event.preventDefault();
      const point = getPoint(event);
      const distance = Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y);
      drawDistanceRef.current += distance;

      const strokeIndex = completedStrokeRef.current;
      const stroke = guideStrokesRef.current[strokeIndex];
      const cursor = strokeCursorsRef.current[strokeIndex] ?? -1;
      const traceStep = stroke && lastPoint ? advanceTraceSegment(stroke, lastPoint, point, Math.max(0, cursor), 52) : { accepted: false, cursor, distance: Infinity };
      const onRoute = Boolean(stroke && traceStep.accepted);
      if (onRoute) {
        onGuideDistanceRef.current += distance;
        strokeCursorsRef.current[strokeIndex] = Math.max(cursor, traceStep.cursor);
        const atEnd = traceStep.cursor >= stroke.length - 1 && traceStep.distance <= 54;
        if (atEnd) {
          completedStrokeRef.current += 1;
          isDrawing = false;
          setTraceFeedback(completedStrokeRef.current < guideStrokesRef.current.length
            ? `Stroke ${completedStrokeRef.current} complete! Lift up, then start at green ${completedStrokeRef.current + 1}.`
            : 'Every stroke is covered. Check your trace!');
        } else if (traceStep.cursor > cursor + 1) {
          setTraceFeedback('Great direction! Keep following the arrows.');
        }
      } else {
        offGuideDistanceRef.current += distance;
        firstAttemptRef.current = false;
        setTraceFeedback('Keep your pencil close to the blue dotted path.');
      }
      updateProgress();

      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = onRoute ? '#2563eb' : '#f97316';
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      lastPoint = point;
    };

    const startDrawing = (event) => {
      if (autoCompleteRef.current || event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      const point = getPoint(event);
      const strokeIndex = completedStrokeRef.current;
      const stroke = guideStrokesRef.current[strokeIndex];
      const cursor = strokeCursorsRef.current[strokeIndex] ?? -1;
      const startDistance = stroke ? Math.hypot(point.x - stroke[0].x, point.y - stroke[0].y) : Infinity;
      const resumePoint = stroke && cursor >= 0 ? interpolateGuidePoint(stroke, cursor) : null;
      const resumeDistance = resumePoint ? Math.hypot(point.x - resumePoint.x, point.y - resumePoint.y) : Infinity;
      if (!stroke || (cursor < 1 && startDistance > 56) || (cursor >= 1 && Math.min(startDistance, resumeDistance) > 56)) {
        firstAttemptRef.current = false;
        setTraceFeedback(cursor < 1 ? `Start at the green ${strokeIndex + 1}.` : 'Pick up and continue near the last blue dot.');
        return;
      }
      activePointerId = event.pointerId;
      canvas.setPointerCapture?.(event.pointerId);
      isDrawing = true;
      lastPoint = point;
      strokeCursorsRef.current[strokeIndex] = Math.max(cursor, 0);
      // A dot (for example the dot of i or j) is a deliberate one-tap stroke.
      // It has no length for pointermove to traverse, so complete it as soon
      // as the child starts on its green marker.
      if (isTraceDotStroke(stroke)) {
        strokeCursorsRef.current[strokeIndex] = stroke.length - 1;
        completedStrokeRef.current += 1;
        isDrawing = false;
        setTraceFeedback(completedStrokeRef.current < guideStrokesRef.current.length
          ? `Dot complete! Start at green ${completedStrokeRef.current + 1}.`
          : 'Every stroke is covered. Check your trace!');
        updateProgress();
      }
      updateProgress();
    };

    const stopDrawing = (event) => {
      if (event && event.pointerId !== activePointerId) return;
      if (!isDrawing) {
        if (event) canvas.releasePointerCapture?.(event.pointerId);
        activePointerId = null;
        lastPoint = null;
        return;
      }
      if (event && isDrawing) draw(event);
      if (!isDrawing) {
        if (event) canvas.releasePointerCapture?.(event.pointerId);
        activePointerId = null;
        lastPoint = null;
        return;
      }
      isDrawing = false;
      if (event) canvas.releasePointerCapture?.(event.pointerId);
      activePointerId = null;
      lastPoint = null;
      const { allStrokes, mostlyOnGuide } = updateProgress();
      if (allStrokes && mostlyOnGuide) setTraceFeedback('Every stroke is covered. Check your trace!');
      else if (completedStrokeRef.current < guideStrokesRef.current.length) setTraceFeedback(`Nice start. Begin the next stroke at green ${completedStrokeRef.current + 1}.`);
    };

    const cancelDrawing = (event) => {
      if (event.pointerId !== activePointerId) return;
      isDrawing = false;
      activePointerId = null;
      lastPoint = null;
      setTraceFeedback('Touch stopped. Continue this stroke from its last guide point.');
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    canvas.addEventListener('pointerdown', startDrawing);
    canvas.addEventListener('pointermove', draw);
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointercancel', cancelDrawing);
    canvas.addEventListener('lostpointercapture', cancelDrawing);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('pointerdown', startDrawing);
      canvas.removeEventListener('pointermove', draw);
      canvas.removeEventListener('pointerup', stopDrawing);
      canvas.removeEventListener('pointercancel', cancelDrawing);
      canvas.removeEventListener('lostpointercapture', cancelDrawing);
    };
  }, [letterChar, difficulty, traceResetKey]);

  const handleKeyboardTrace = (event) => {
    if (!keyboardMode || traceComplete || !hasEligibleLetters) return;
    const strokeIndex = completedStrokeRef.current;
    const stroke = guideStrokesRef.current[strokeIndex];
    if (!stroke) return;
    const refreshKeyboardProgress = () => {
      const strokes = guideStrokesRef.current;
      const totalPoints = strokes.reduce((sum, item) => sum + item.length, 0);
      const visitedPoints = strokes.reduce((sum, item, index) => sum + Math.max(0, Math.min(item.length - 1, strokeCursorsRef.current[index] ?? -1) + 1), 0);
      const allStrokes = strokes.length > 0 && completedStrokeRef.current >= strokes.length;
      setTraceProgress(totalPoints ? Math.round((visitedPoints / totalPoints) * 100) : 0);
      setTraceReady(allStrokes);
    };
    if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      if (!keyboardActiveRef.current) {
        keyboardActiveRef.current = true;
        keyboardCursorRef.current = Math.round(Math.max(0, strokeCursorsRef.current[strokeIndex] ?? 0));
        setKeyboardPosition(stroke[keyboardCursorRef.current]);
        setTraceFeedback(isTraceDotStroke(stroke) ? 'Dot stroke complete.' : `Keyboard trace started at stroke ${strokeIndex + 1}. Use an arrow key to follow the guide.`);
        if (isTraceDotStroke(stroke)) {
          completedStrokeRef.current += 1;
          keyboardActiveRef.current = false;
          setKeyboardPosition(null);
          refreshKeyboardProgress();
          setTraceFeedback(completedStrokeRef.current < guideStrokesRef.current.length ? `Dot complete. Start at green ${completedStrokeRef.current + 1}.` : 'All strokes traced. Check your shape.');
        }
      } else if (keyboardCursorRef.current >= stroke.length - 1) {
        completedStrokeRef.current += 1;
        keyboardActiveRef.current = false;
        setKeyboardPosition(null);
        refreshKeyboardProgress();
        setTraceFeedback(completedStrokeRef.current < guideStrokesRef.current.length ? `Stroke complete. Press Space to start green ${completedStrokeRef.current + 1}.` : 'All strokes traced. Check your shape.');
      }
      return;
    }
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!keyboardActiveRef.current) {
      setTraceFeedback('Press Space to start this numbered stroke.');
      return;
    }
    keyboardCursorRef.current = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? Math.min(stroke.length - 1, keyboardCursorRef.current + 1)
      : Math.max(0, keyboardCursorRef.current - 1);
    strokeCursorsRef.current[strokeIndex] = Math.max(strokeCursorsRef.current[strokeIndex] ?? -1, keyboardCursorRef.current);
    setKeyboardPosition(stroke[keyboardCursorRef.current]);
    refreshKeyboardProgress();
    setTraceFeedback(`Stroke ${strokeIndex + 1}: guide point ${keyboardCursorRef.current + 1} of ${stroke.length}. Press Space at the end to finish.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-blue-100 via-sky-100 to-indigo-100">
      <div className="p-4 bg-white/70 flex justify-between items-center shadow-md z-10">
        <button onClick={onBack} className="game-icon-button" aria-label="Back to home">
          <Home />
        </button>
        <div className="text-center">
          <h2 className="text-3xl font-black text-blue-700">Letter Trace</h2>
          <p className="text-blue-700/70 font-semibold">{hasEligibleLetters ? `${letterChar} is for ${current.word}` : 'No taught letters selected'}</p>
        </div>
        <SoundToggle soundOn={soundOn} onToggle={onToggleSound} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="flex flex-wrap gap-2 mb-4">
          {visibleLetters.map((item) => {
            const index = TRACE_LETTERS.findIndex((letter) => letter.upper === item.upper);
            return (
            <button
              key={item.upper}
              onClick={() => {
                resetTrace();
                setCurrentIndex(index);
                playSfx('swish');
              }}
              className={`w-12 h-12 rounded-2xl font-black text-xl shadow ${
                index === currentIndex ? 'bg-blue-500 text-white' : 'bg-white text-blue-600'
              }`}
            >
              {caseMode === 'upper' ? item.upper : item.lower}
            </button>
          )})}
        </div>

        <button onClick={toggleTaughtOnly} className="mb-3 rounded-full bg-white px-4 py-2 text-sm font-black text-blue-700 shadow">
          {taughtOnly ? 'Showing school sounds · Show all' : 'Showing all letters · School sounds only'}
        </button>
        {!hasEligibleLetters && <p role="status" className="mb-3 max-w-xl rounded-xl bg-amber-50 p-4 text-center font-bold text-amber-950">No taught letters are selected for this learner yet. Ask a grown-up to choose taught letter sounds before tracing.</p>}

        <div className="flex gap-2 mb-3">
          <button
            onClick={() => {
              resetTrace();
              setCaseMode('upper');
            }}
            className={`px-4 py-2 rounded-full font-bold ${
              caseMode === 'upper' ? 'bg-blue-500 text-white' : 'bg-white text-blue-600'
            }`}
          >
            ABC
          </button>
          <button
            onClick={() => {
              resetTrace();
              setCaseMode('lower');
            }}
            className={`px-4 py-2 rounded-full font-bold ${
              caseMode === 'lower' ? 'bg-blue-500 text-white' : 'bg-white text-blue-600'
            }`}
          >
            abc
          </button>
        </div>

        <div className="mb-3 w-full max-w-3xl rounded-2xl border-2 border-white/80 bg-white/75 px-4 py-3 shadow-sm">
          <div className="flex items-center justify-between gap-3 text-sm font-black text-blue-800">
            <span>Follow the dotted line</span>
            <span aria-live="polite">{traceProgress}% traced</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-blue-100" role="progressbar" aria-label="Letter trace progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={traceProgress}>
            <div className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 transition-all duration-200" style={{ width: `${traceProgress}%` }} />
          </div>
          <p className="mt-1 text-center text-xs font-bold text-blue-700/75">Start at green 1, follow the arrows, then lift for green 2.</p>
        </div>

        <div className="relative w-full max-w-3xl flex-1 bg-white/60 rounded-3xl shadow-inner border-4 border-blue-200 overflow-hidden">
          {hasEligibleLetters
            ? <>
              <canvas ref={canvasRef} role="img" aria-label={`${letterChar} tracing guide. ${keyboardMode ? 'Focus here. Press Space to start; use arrow keys to follow the guide; press Space to finish each stroke.' : 'Start at green 1 and follow the arrows.'}`} onKeyDown={handleKeyboardTrace} tabIndex={keyboardMode ? 0 : -1} className={`touch-none w-full h-full ${keyboardMode ? 'focus-visible:outline focus-visible:outline-4 focus-visible:outline-amber-500' : 'cursor-crosshair'}`} />
              {keyboardMode && keyboardPosition && <span aria-hidden="true" className="pointer-events-none absolute h-7 w-7 rounded-full border-4 border-amber-500 bg-amber-200/75 shadow" style={{ left: keyboardPosition.x, top: keyboardPosition.y, transform: 'translate(-50%, -50%)' }} />}
            </>
            : <div className="grid h-full min-h-64 place-items-center p-8 text-center text-xl font-black text-amber-950">Choose taught sounds in grown-up settings to begin.</div>}
        </div>

        <button type="button" onClick={() => { setKeyboardMode((value) => !value); keyboardActiveRef.current = false; keyboardCursorRef.current = 0; setKeyboardPosition(null); setTraceFeedback(keyboardMode ? 'Touch or mouse tracing is ready.' : 'Keyboard tracing: press Space at the green start, use Right or Down to move along the guide, then press Space at the end.'); }} disabled={!hasEligibleLetters || traceComplete} aria-pressed={keyboardMode} className="mt-3 min-h-12 rounded-xl bg-violet-100 px-4 font-black text-violet-950">{keyboardMode ? 'Use touch or mouse' : 'Use keyboard'}</button>

        <div className="flex gap-3 mt-4 flex-wrap justify-center">
          <button
            onClick={() => {
              resetTrace();
              playSfx('swish');
            }}
            className="bg-white text-blue-600 font-bold px-5 py-2 rounded-full shadow"
          >
            Erase
          </button>
          <button
            onClick={() => {
              if (!traceReady || autoCompleteRef.current) return;
              autoCompleteRef.current = true;
              setTraceComplete(true);
              const praise = getPraise();
              onCelebrate(praise, 8, 250);
              playSfx('sparkle');
              setTraceFeedback(`${praise} You followed the letter.`);
              speak(praise);
              onGameEvent?.('trace', 'answer_correct', { firstAttempt: firstAttemptRef.current && !keyboardMode, keyboardAlternative: keyboardMode });
              onGameEvent?.('trace', 'learning_attempt', makeLearningEvent({ skill: 'letter-formation', item: letterChar, response: keyboardMode ? 'keyboard-guide' : 'ordered-guide-trace', correct: true, firstTry: firstAttemptRef.current && !keyboardMode, difficulty, extra: { masteryEligible: !keyboardMode, keyboardAlternative: keyboardMode, onGuideDistance: Math.round(onGuideDistanceRef.current), offGuideDistance: Math.round(offGuideDistanceRef.current), strokes: guideStrokesRef.current.length } }));
            }}
            aria-label="Check trace"
            disabled={!hasEligibleLetters || !traceReady || traceComplete}
            className="bg-blue-500 text-white font-bold px-6 py-2 rounded-full shadow disabled:cursor-not-allowed disabled:opacity-45"
          >
            {traceComplete ? 'Completed!' : traceReady ? 'Check trace!' : 'Trace first'}
          </button>
          <button
            onClick={() => {
              resetTrace();
              const cycle = visibleLetters;
              if (!cycle.length) return;
              const position = cycle.findIndex((letter) => letter.upper === current.upper);
              const next = cycle[(position + 1) % cycle.length];
              setCurrentIndex(TRACE_LETTERS.findIndex((letter) => letter.upper === next.upper));
              playSfx('click');
            }}
            disabled={!hasEligibleLetters}
            className="bg-white text-blue-600 font-bold px-5 py-2 rounded-full shadow disabled:opacity-50"
          >
            Next letter
          </button>
        </div>
        <p className={`mt-3 text-center text-sm font-bold ${traceReady ? 'text-emerald-700' : 'text-blue-700'}`} aria-live="polite">
          {traceComplete ? traceFeedback : traceReady ? 'The trace follows the letter. Tap Check trace!' : traceFeedback}
        </p>
      </div>
    </div>
  );
};

export default LetterTrace;
