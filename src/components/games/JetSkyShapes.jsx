import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import {readFlight,writeFlight} from './skyFlightResume.js';
import './skyFlight.css';
import StudioStart from '../shared/StudioStart.jsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import CreativeCanvas from './CreativeCanvas.jsx';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { skyShapeNarration, speakPackagedBatch2Line } from '../../data/batch2Narration.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import {
  SKY_SHAPE_EPISODES, SKY_SHAPE_MISSION_BY_ID, SKY_SHAPE_TEACHING, createSkyRunSeed, skyAccuracyStars, skyFinishFlagPosition, skyMissionQueueForEpisode, tracePointsForOutline,
  skyLearningAttemptDetail, skyTraceAccuracy, skyTraceProgressPercent,
} from '../../data/skyShapes.js';
import {
  getSkyShapesProgress, readSkyShapesProgressStrict, recordSkyFlightCompletionStrict,
  rememberSkyMissionQueueStrict, pendingSkyShapesRewards, markSkyShapesRewardClaimedStrict,
  skyRewardCallbackUnits,
} from '../../data/skyShapesProgress.js';

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 650;
const pointString = (point) => `${point[0]},${point[1]}`;
const percentFor = (done, all) => all ? Math.min(100, Math.round((done / all) * 100)) : 0;

const JetSkyShapes = ({ onLaunchGame, onBack, playSfx = () => {}, soundOn, onToggleSound, speak = () => {}, onCelebrate = () => {}, onGameEvent, onPhaseChange, playerId = 'amari' }) => {
  const [freeDraw, setFreeDraw] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const svgRef = useRef(null);
  const pointerRef = useRef({ id: null, drawing: false });
  const pathIndexRef = useRef(0);
  const cursorRef = useRef(0);
  const routeStartedRef = useRef(false);
  const routeFinishedRef = useRef(false);
  const keyboardUsedRef = useRef(false);
  const precisionTotalRef = useRef(0);
  const currentTrailRef = useRef([]);
  const attemptedMovesRef = useRef(0);
  const missesRef = useRef(0);
  const missLoggedRef = useRef(false);
  const [progressState, setProgressState] = useState(() => readSkyShapesProgressStrict(playerId));
  const progress = progressState.ok ? progressState.progress : getSkyShapesProgress(playerId);
  const [episodeIndex, setEpisodeIndex] = useState(() => readSkyShapesProgressStrict(playerId).progress?.unlockedEpisode || 0);
  const entered=useRef(false);
  const restore=useRef(null);
  const [phase, setPhase] = useState('start');
  const [queue, setQueue] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [runSeed, setRunSeed] = useState(null);
  const [pathIndex, setPathIndex] = useState(0);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [completedPaths, setCompletedPaths] = useState([]);
  const [routeStarted, setRouteStarted] = useState(false);
  const [trails, setTrails] = useState([]);
  const [visitedByPath, setVisitedByPath] = useState([]);
  const [, setAttemptedMoves] = useState(0);
  const [traceReady, setTraceReady] = useState(false);
  const [missionAccuracy, setMissionAccuracy] = useState(0);
  const [keyboardCompletion, setKeyboardCompletion] = useState(false);
  const [missionStars, setMissionStars] = useState(1);
  const [feedback, setFeedback] = useState('');
  const [hadHint, setHadHint] = useState(false);
  const [hadMiss, setHadMiss] = useState(false);
  const [episodeBadge, setEpisodeBadge] = useState(false);
  const [chapterBonusStars, setChapterBonusStars] = useState(0);
  const [newMissionStars, setNewMissionStars] = useState(0);
  const [flightSaveState, setFlightSaveState] = useState('idle');
  const [flightSaveError, setFlightSaveError] = useState('');
  const [rewardBusy, setRewardBusy] = useState(false);
  const [rewardError, setRewardError] = useState('');
  const [startError, setStartError] = useState('');
  const pendingFlightRef = useRef(null);
  const pendingStartRef = useRef(null);
  const rewardBusyRef = useRef(false);
  const completionBusyRef = useRef(false);
  const claimedFlightEventsRef = useRef(new Set());

  const episode = SKY_SHAPE_EPISODES[episodeIndex] || SKY_SHAPE_EPISODES[0];
  const pendingEpisodeIds = progressState.ok
    ? pendingSkyShapesRewards(progressState.progress).filter((receipt) => receipt.kind === 'episode').map((receipt) => receipt.episodeId)
    : [];
  const confirmedEpisodeIds = progress.completedEpisodeIds.filter((id) => !pendingEpisodeIds.includes(id));
  const mission = queue[roundIndex] || null;
  const guidePaths = useMemo(() => mission?.paths.map((path) => tracePointsForOutline(path)) || [], [mission]);
  // Fit the complete route, including flags and the jet, in a stable drawing area.
  const flags = useMemo(() => {
    const route = guidePaths.flat();
    return guidePaths.map(points => skyFinishFlagPosition(points[0], points.at(-1), route));
  }, [guidePaths]);
  const frame = useMemo(() => {
    if (!guidePaths.length) return [0, 0, VIEW_WIDTH, VIEW_HEIGHT];
    const all = guidePaths.flat();
    const xs = all.map(([x]) => x), ys = all.map(([,y]) => y);
    for (const flag of flags) {
      xs.push(flag.x);
      ys.push(flag.y + 24);
      xs.push(flag.x + 44);
      ys.push(flag.y - 34);
    }
    const x = Math.min(...xs) - 49, y = Math.min(...ys) - 49;
    return [x, y, Math.max(...xs) + 49 - x, Math.max(...ys) + 49 - y];
  }, [flags, guidePaths]);
  const guideTolerance = episodeIndex === 0 ? 82 : episodeIndex === 1 ? 68 : 56;
  const overallProgress = skyTraceProgressPercent(guidePaths, pathIndex, cursorIndex, traceReady);

  const drainPendingRewards = useCallback(async (startingState = null) => {
    if (rewardBusyRef.current) return false;
    rewardBusyRef.current = true;
    setRewardBusy(true);
    setRewardError('');
    try {
      let current = startingState?.ok ? startingState : readSkyShapesProgressStrict(playerId);
      if (!current.ok) {
        setProgressState(current);
        setRewardError(current.error || 'Saved Sky Shapes rewards could not be checked.');
        return false;
      }
      setProgressState(current);
      for (const receipt of pendingSkyShapesRewards(current.progress)) {
        let parent;
        try {
          parent = await onCelebrate?.(
            receipt.kind === 'episode' ? 'Aviator badge earned!' : 'Flight stars earned!',
            skyRewardCallbackUnits(receipt.rewardDelta), 0, 'jet',
            { quiet: true, rewardToken: rewardClaimToken('jet', receipt.id) },
          );
        } catch { parent = null; }
        if (parent?.persisted !== true) {
          setRewardError('Your saved stars are waiting for confirmation. Retry to finish this result.');
          return false;
        }
        const marked = markSkyShapesRewardClaimedStrict(playerId, receipt.id);
        if (!marked.ok) {
          setProgressState(readSkyShapesProgressStrict(playerId));
          setRewardError(marked.error || 'The saved reward could not be confirmed. Retry this result.');
          return false;
        }
        current = { ok: true, status: 'ready', progress: marked.progress };
        setProgressState(current);
      }
      setRewardError('');
      return true;
    } finally {
      rewardBusyRef.current = false;
      setRewardBusy(false);
    }
  }, [onCelebrate, playerId]);

  const saveFlightCompletion = useCallback(async (pending) => {
    if (!pending || completionBusyRef.current) return false;
    completionBusyRef.current = true;
    setFlightSaveState('saving');
    setFlightSaveError('');
    const result = recordSkyFlightCompletionStrict(playerId, pending.missionId, pending.accuracy, pending.stars, pending.seed);
    if (!result.ok) {
      setFlightSaveState('failed');
      setFlightSaveError(result.error || 'This flight could not be saved. Retry this same result.');
      completionBusyRef.current = false;
      return false;
    }
    setProgressState({ ok: true, status: 'ready', progress: result.progress });
    setMissionStars(pending.stars);
    setMissionAccuracy(pending.accuracy ?? 0);
    setNewMissionStars(result.awardedStars);
    setChapterBonusStars(result.chapterBonusStars);
    const rewardsConfirmed = await drainPendingRewards({ ok: true, status: 'ready', progress: result.progress });
    if (!rewardsConfirmed) {
      setFlightSaveState('failed');
      setFlightSaveError('Your flight is saved, but its stars or sky badge are still being confirmed. Retry this same result.');
      completionBusyRef.current = false;
      return false;
    }
    const latest = readSkyShapesProgressStrict(playerId);
    if (!latest.ok) {
      setProgressState(latest);
      setFlightSaveState('failed');
      setFlightSaveError(latest.error || 'Saved Sky Shapes progress could not be confirmed. Retry this same result.');
      completionBusyRef.current = false;
      return false;
    }
    setProgressState(latest);
    setEpisodeBadge(result.newlyCompletedEpisode);
    setFeedback(pending.keyboardGuided
      ? 'Keyboard-guided route complete. Completion saved; pen-trace accuracy is not measured with keyboard controls.'
      : `${pending.accuracy}% route accuracy. ${pending.firstAttempt ? 'Independent trace.' : 'Supported practice: a hint or retry was used.'} You earned ${pending.stars} ${pending.stars === 1 ? 'star' : 'stars'}!`);
    const eventKey = `${pending.missionId}:${pending.seed}`;
    if (!claimedFlightEventsRef.current.has(eventKey)) {
      claimedFlightEventsRef.current.add(eventKey);
      onGameEvent?.('jet', 'answer_correct', {
        level: pending.episodeIndex, round: pending.roundIndex, seed: pending.seed,
        firstAttempt: pending.firstAttempt, independent: pending.firstAttempt,
        masteryEligible: !pending.keyboardGuided, keyboardAlternative: pending.keyboardGuided,
        difficulty: pending.difficulty,
      });
      onGameEvent?.('jet', 'learning_attempt', skyLearningAttemptDetail({
        level: pending.episodeIndex, round: pending.roundIndex, seed: pending.seed, difficulty: pending.difficulty,
        missionId: pending.missionId, accuracy: pending.accuracy, firstAttempt: pending.firstAttempt,
        keyboardAlternative: pending.keyboardGuided, hints: pending.hadHint ? 1 : 0,
      }));
      if (pending.isFinalMission && result.episodeComplete) onGameEvent?.('jet', 'level_complete', {
        level: pending.episodeIndex, round: pending.roundIndex, seed: pending.seed, difficulty: pending.difficulty,
      });
    }
    setFlightSaveState('saved');
    setFlightSaveError('');
    completionBusyRef.current = false;
    return true;
  }, [drainPendingRewards, onGameEvent, playerId]);

  const retrySavedProgress = useCallback(async () => {
    const current = readSkyShapesProgressStrict(playerId);
    if (!current.ok) {
      setProgressState(current);
      setRewardError(current.error || 'Saved Sky Shapes progress could not be read.');
      return false;
    }
    setProgressState(current);
    if (pendingFlightRef.current && flightSaveState !== 'saved') return saveFlightCompletion(pendingFlightRef.current);
    return drainPendingRewards(current);
  }, [drainPendingRewards, flightSaveState, playerId, saveFlightCompletion]);

  useEffect(() => { onPhaseChange?.(phase); }, [onPhaseChange, phase]);

  useEffect(() => {
    if (phase !== 'start') return;
    const current = readSkyShapesProgressStrict(playerId);
    setProgressState(current);
    if (!current.ok) {
      setRewardError(current.error || 'Saved Sky Shapes progress could not be checked.');
      return;
    }
    if (pendingSkyShapesRewards(current.progress).length) void drainPendingRewards(current);
  }, [drainPendingRewards, phase, playerId]);

  useLayoutEffect(() => {
    if (phase === 'play') window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [mission?.id, phase, roundIndex]);



  useEffect(() => {
    if (phase !== 'play' || !mission || !Number.isSafeInteger(runSeed)) return;
    onGameEvent?.('jet', 'scene', { level: episodeIndex, round: roundIndex, seed: runSeed, difficulty: episode.band });
    onGameEvent?.('jet', 'question', { level: episodeIndex, round: roundIndex, seed: runSeed, difficulty: episode.band });
    speakPackagedBatch2Line(speak, skyShapeNarration.prompt(episodeIndex + 1, mission));
  }, [episode.band, episodeIndex, mission, onGameEvent, phase, roundIndex, runSeed, speak]);

  useLayoutEffect(() => {
    if (phase !== 'play' || !mission) return;
    const saved=restore.current;
    restore.current=null;
    pathIndexRef.current = 0;
    cursorRef.current = 0;
    routeStartedRef.current = false;
    routeFinishedRef.current = false;
    pointerRef.current = { id: null, drawing: false };
    currentTrailRef.current = [];
    attemptedMovesRef.current = 0;
    missesRef.current = 0;
    missLoggedRef.current = false;
    keyboardUsedRef.current = false;
    precisionTotalRef.current = 0;
    setPathIndex(0);
    setCursorIndex(0);
    setCompletedPaths([]);
    setTrails(mission.paths.map(() => []));
    setVisitedByPath(mission.paths.map(() => 0));
    setAttemptedMoves(0);
    setTraceReady(false);
    setMissionAccuracy(0);
    setMissionStars(1);
    setChapterBonusStars(0);
    setNewMissionStars(0);
    setHadHint(false);
    setHadMiss(false);
    setFeedback('');
    if(saved?.moves){
      const {part,cursor,moves,misses,precision}=saved;
      pathIndexRef.current=part;cursorRef.current=cursor;
      precisionTotalRef.current=precision;attemptedMovesRef.current=moves;
      keyboardUsedRef.current=!!saved.keyboard;missesRef.current=misses;missLoggedRef.current=misses>0;
      setPathIndex(part);setCursorIndex(cursor);setHadMiss(misses>0);setHadHint(!!saved.hint);
      setCompletedPaths(guidePaths.slice(0,part).map((_,i)=>i));
      const paths=guidePaths.map((points,i)=>i<part?points:i===part?points.slice(0,cursor+1):[]);
      setTrails(paths);setVisitedByPath(paths.map(p=>p.length));
      routeStartedRef.current=cursor>0;setRouteStarted(cursor>0);
      setFeedback(cursor?'Continue from the jet.':'Start at the green dot.');
    }
  }, [mission?.id, phase,runSeed]); // eslint-disable-line react-hooks/exhaustive-deps

  const startSky = (selectedEpisode = episodeIndex, bookmark=null) => {
    const latestState = readSkyShapesProgressStrict(playerId);
    setProgressState(latestState);
    if (!latestState.ok) {
      setStartError(latestState.error || 'Saved progress could not be checked. Retry before starting.');
      return false;
    }
    if (pendingSkyShapesRewards(latestState.progress).length || rewardBusyRef.current) {
      setRewardError('Confirm your saved stars before starting another flight.');
      void drainPendingRewards(latestState);
      return false;
    }
    if (selectedEpisode > latestState.progress.unlockedEpisode) return false;
    const selected = SKY_SHAPE_EPISODES[selectedEpisode];
    if (!selected) return false;
    let attempt = bookmark || (pendingStartRef.current?.episodeIndex === selectedEpisode ? pendingStartRef.current : null);
    if (!attempt) {
      const latest = latestState.progress;
      const completed = latest.completedMissionIds;
      const allDone = selected.missions.every((item) => completed.includes(item.id));
      const available = allDone ? selected.missions : selected.missions.filter((item) => !completed.includes(item.id));
      const seed = createSkyRunSeed();
      const planned = skyMissionQueueForEpisode(selectedEpisode, seed, latest.recentMissionIds).filter((item) => available.some((remaining) => remaining.id === item.id));
      const queue = planned.length ? planned : skyMissionQueueForEpisode(selectedEpisode, seed, []);
      attempt = { episodeIndex: selectedEpisode, seed, queue };
    }
    const queueSaved = rememberSkyMissionQueueStrict(playerId, attempt.queue.map((item) => item.id));
    if (!queueSaved.ok) {
      pendingStartRef.current = attempt;
      setStartError(queueSaved.error || 'The flight list could not be saved. Retry to start this same sky.');
      return false;
    }
    pendingStartRef.current = null;
    setStartError('');
    setProgressState({ ok: true, status: 'ready', progress: queueSaved.progress });
    const seed = attempt.seed;
    const finalQueue = attempt.queue;
    setEpisodeIndex(selectedEpisode);
    setQueue(finalQueue);
    restore.current=attempt;
    setRoundIndex(attempt.round || 0);
    setRunSeed(seed);
    setRouteStarted(false);
    setEpisodeBadge(false);
    setFlightSaveState('idle');
    setFlightSaveError('');
    pendingFlightRef.current = null;
    setPhase('play');
    playSfx('launch');
    if (queueSaved.progress.completedEpisodeIds.includes(selected.id)) {
      onGameEvent?.('jet', 'replay', { level: selectedEpisode, round: 0, seed, difficulty: selected.band });
    }
    onGameEvent?.('jet', 'start', { level: selectedEpisode, round: 0, seed, difficulty: selected.band });
    return true;
  };

  const registerMiss = (message) => {
    attemptedMovesRef.current += 1;
    missesRef.current += 1;
    setAttemptedMoves(attemptedMovesRef.current);
    setHadMiss(true);
    if (!missLoggedRef.current) {
      missLoggedRef.current = true;
      onGameEvent?.('jet', 'answer_attempt', { level: episodeIndex, round: roundIndex, seed: runSeed, firstAttempt: true, difficulty: episode.band });
    }
    setFeedback(message);
    playSfx('oops');
  };

  const viewPoint = (event) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return [p.x, p.y];
  };

  const appendTrail = (index, points) => {
    if (!points.length) return;
    setTrails((previous) => previous.map((trail, path) => path === index ? [...trail, ...points] : trail));
  };

  const setGuidedProgress = (index, nextCursor) => {
    if (routeFinishedRef.current) return;
    const points = guidePaths[index];
    if (!points?.length) return;
    // An interrupted drag can leave a trail, never a completed outline.
    const limit=points.length-(pointerRef.current.drawing?2:1);
    const bounded = Math.max(cursorRef.current, Math.min(limit, nextCursor));
    const previousCursor = cursorRef.current;
    const added = points.slice(previousCursor + (routeStartedRef.current ? 1 : 0), bounded + 1);
    routeStartedRef.current = true;
    setRouteStarted(true);
    cursorRef.current = bounded;
    pathIndexRef.current = index;
    currentTrailRef.current = points.slice(0, bounded + 1);
    appendTrail(index, added);
    const nextVisited = Math.max(visitedByPath[index] || 0, bounded + 1);
    setVisitedByPath((previous) => previous.map((value, path) => path === index ? nextVisited : value));
    setCursorIndex(bounded);
    const donePoints = guidePaths.slice(0, index).reduce((total, path) => total + path.length, 0) + bounded;
    const totalPoints = guidePaths.reduce((total, path) => total + path.length, 0);
    if (bounded >= points.length - 1) {
      setCompletedPaths((previous) => previous.includes(index) ? previous : [...previous, index]);
      if (index >= guidePaths.length - 1) {
        routeFinishedRef.current = true;
        setTraceReady(true);
        setPathIndex(index);
        setCursorIndex(bounded);
        const keyboardGuided = keyboardUsedRef.current;
        const sampleCount = attemptedMovesRef.current || 1;
        const accuracy = keyboardGuided ? null : skyTraceAccuracy(precisionTotalRef.current, sampleCount);
        const stars = keyboardGuided ? 1 : skyAccuracyStars(accuracy);
        setKeyboardCompletion(keyboardGuided);
        setMissionAccuracy(accuracy ?? 0);
        setMissionStars(stars);
        const firstAttempt = missesRef.current === 0 && !hadHint && !keyboardGuided;
        const pending = {
          missionId: mission.id, accuracy, stars, seed: runSeed, episodeIndex, roundIndex,
          difficulty: episode.band, keyboardGuided, firstAttempt, hadHint,
          isFinalMission: roundIndex === queue.length - 1,
        };
        pendingFlightRef.current = pending;
        setFlightSaveState('saving');
        setFlightSaveError('');
        setRewardError('');
        setNewMissionStars(0);
        setChapterBonusStars(0);
        setEpisodeBadge(false);
        setFeedback('Flight complete. Checking the saved route and stars…');
        void saveFlightCompletion(pending);
        const completionSegments = skyShapeNarration.completionSegments(mission);
        speak(completionSegments.join(' '), { segments: completionSegments });
        playSfx('success');
      } else {
        const nextPath = index + 1;
        pathIndexRef.current = nextPath;
        cursorRef.current = 0;
        routeStartedRef.current = false;
        setRouteStarted(false);
        setPathIndex(nextPath);
        setCursorIndex(0);
        setFeedback(`Nice outline! Start at the next green dot, number ${nextPath + 1}.`);
      }
      return;
    }
    setFeedback((completedPaths.length > 0 || index > 0) ? `Good flying. ${percentFor(donePoints, totalPoints)}% of this outline is traced.` : `Follow the dots to the flag. ${percentFor(donePoints, totalPoints)}% traced.`);
  };

  const guidePointMove = (point) => {
    if (!mission || routeFinishedRef.current) return;
    const index = pathIndexRef.current;
    const points = guidePaths[index];
    if (!points?.length) return;
    attemptedMovesRef.current += 1;
    setAttemptedMoves(attemptedMovesRef.current);
    const cursor = cursorRef.current;
    let nearest = { index: cursor, distance: Number.POSITIVE_INFINITY };
    for (let candidate = Math.max(0, cursor - 2); candidate <= Math.min(points.length - 1, cursor + 12); candidate += 1) {
      const distance = Math.hypot(points[candidate][0] - point[0], points[candidate][1] - point[1]);
      if (distance < nearest.distance) nearest = { index: candidate, distance };
    }
    if (nearest.distance > guideTolerance || nearest.index < cursor - 2) {
      missesRef.current += 1;
      setHadMiss(true);
      setFeedback('Almost. Bring your trail back close to the glowing dots.');
      if (!missLoggedRef.current) {
        missLoggedRef.current = true;
        onGameEvent?.('jet', 'answer_attempt', { level: episodeIndex, round: roundIndex, seed: runSeed, firstAttempt: true, difficulty: episode.band });
      }
      return;
    }
    // Keep each accepted sample in the 0–1 range. Completion converts the
    // average once to a percentage; multiplying here too inflated scores.
    precisionTotalRef.current += Math.max(0, 1 - (nearest.distance / guideTolerance));
    // A finger covers more than one dot. Accept a release inside the finish
    // marker only after the child has already followed the full outline.
    const finish=points.at(-1);
    const endRelease=!pointerRef.current.drawing && cursor>=points.length-4 &&
      Math.hypot(point[0]-finish[0],point[1]-finish[1])<=Math.min(guideTolerance,42);
    const next = endRelease ? points.length-1 : Math.min(nearest.index, cursor + 12);
    setGuidedProgress(index, next);
  };

  const handlePointerDown = (event) => {
    if (pointerRef.current.drawing || routeFinishedRef.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = viewPoint(event);
    const outline = guidePaths[pathIndexRef.current];
    const anchor = outline?.[cursorRef.current];
    if (!point || !anchor) return;
    if (Math.hypot(point[0] - anchor[0], point[1] - anchor[1]) > guideTolerance * 1.35) {
      registerMiss(pathIndexRef.current === 0 && cursorRef.current === 0 ? 'Start at green 1 and follow the dots.' : cursorRef.current ? 'Start at the jet and follow the dots.' : 'Start at the green number.');
      return;
    }
    event.preventDefault();
    // Preventing the pointer default also suppresses the browser's normal
    // focus transfer to this SVG. Keep keyboard tracing usable after a child
    // clicks the green start dot.
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointerRef.current = { id: event.pointerId, drawing: true };
    routeStartedRef.current = true;
    setRouteStarted(true);
    guidePointMove(point);
  };

  const handlePointerMove = (event) => {
    if (!pointerRef.current.drawing || pointerRef.current.id !== event.pointerId) return;
    event.preventDefault();
    const point = viewPoint(event);
    if (point) guidePointMove(point);
  };

  const stopPointer = (event, cancelled = false) => {
    if (event && pointerRef.current.id !== event.pointerId) return;
    if (event && !cancelled && pointerRef.current.drawing) {
      pointerRef.current.drawing=false;
      const point = viewPoint(event);
      if (point) guidePointMove(point);
    }
    if (event && svgRef.current?.hasPointerCapture?.(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId);
    pointerRef.current = { id: null, drawing: false };
  };

  const handleKeyboardTrace = (event) => {
    if (pointerRef.current.drawing || !['ArrowRight', 'ArrowDown', 'Enter', ' '].includes(event.key) || routeFinishedRef.current) return;
    event.preventDefault();
    keyboardUsedRef.current = true;
    const index = pathIndexRef.current;
    const points = guidePaths[index];
    if (!points?.length) return;
    if (!routeStartedRef.current) {
      attemptedMovesRef.current += 1;
      setAttemptedMoves(attemptedMovesRef.current);
      setGuidedProgress(index, 0);
      setFeedback('Press Space or an arrow key to fly.');
      return;
    }
    attemptedMovesRef.current += 1;
    setAttemptedMoves(attemptedMovesRef.current);
    setGuidedProgress(index, Math.min(points.length - 1, cursorRef.current + Math.max(2, Math.ceil(points.length / 18))));
  };

  const showHint = () => {
    if (!mission || traceReady) return;
    setHadHint(true);
    setFeedback(cursorIndex ? 'Start at the jet. Follow the dots to the flag.' : `Begin at green ${pathIndex + 1}, then follow the dots in order.`);
    onGameEvent?.('jet', 'hint', { level: episodeIndex, round: roundIndex, seed: runSeed, difficulty: episode.band, hintType: 'instructions' });
    speakPackagedBatch2Line(speak, skyShapeNarration.hint(pathIndex, cursorIndex));
  };

  const speakPrompt = () => {
    if (!mission) return;
    onGameEvent?.('jet', 'hint', { level: episodeIndex, round: roundIndex, seed: runSeed, difficulty: episode.band, hintType: 'replay_clue' });
    speakPackagedBatch2Line(speak, skyShapeNarration.replay(mission));
  };

  const continueMission = () => {
    if (!mission || !traceReady || flightSaveState !== 'saved' || rewardBusy || rewardError
      || !progressState.ok || pendingSkyShapesRewards(progressState.progress).length > 0) return;
    if (roundIndex < queue.length - 1) {
      setRoundIndex((index) => index + 1);
      setRouteStarted(false);
      setHadHint(false);
      setHadMiss(false);
      setFlightSaveState('idle');
      setFlightSaveError('');
      pendingFlightRef.current = null;
      return;
    }
    const latestState = readSkyShapesProgressStrict(playerId);
    if (!latestState.ok || pendingSkyShapesRewards(latestState.progress).length > 0) {
      setProgressState(latestState);
      setRewardError(latestState.error || 'Confirm the saved stars before completing this sky.');
      return;
    }
    const latest = latestState.progress;
    setProgressState(latestState);
    setFeedback(`${episode.title} complete. Your best sky flight is ${latest.bestStars[episode.id] || missionStars} stars.`);
    writeFlight(playerId,null);
    setPhase('done');
    playSfx('complete');
  };

  const resetMission = () => {
    if (!mission || traceReady) return;
    if (routeStartedRef.current || attemptedMovesRef.current) {
      registerMiss('Fresh route ready. Start at the green dot and try the glowing path again.');
    }
    pathIndexRef.current = 0;
    cursorRef.current = 0;
    routeStartedRef.current = false;
    setRouteStarted(false);
    routeFinishedRef.current = false;
    setKeyboardCompletion(false);
    setPathIndex(0);
    setCursorIndex(0);
    setCompletedPaths([]);
    setTrails(mission.paths.map(() => []));
    setVisitedByPath(mission.paths.map(() => 0));
    setTraceReady(false);
    setMissionAccuracy(0);
    setFeedback('Start at the green dot and trace the route again. Earlier retries stay in your accuracy result.');
    playSfx('swish');
  };

  const leaveGame = () => {
    if (phase === 'play' && Number.isSafeInteger(runSeed)) {
      onGameEvent?.('jet', 'leave', { level: episodeIndex, round: roundIndex, seed: runSeed, difficulty: episode.band });
    }
    onBack?.();
  };

  const closeOptions = () => setOptionsOpen(false);
  const openOptions = () => setOptionsOpen(true);
  const canStart = progressState.ok && !rewardBusy && !pendingSkyShapesRewards(progressState.progress).length && !rewardError;
  const startLabel = pendingStartRef.current?.episodeIndex === episodeIndex ? 'Retry saving this sky' : `${confirmedEpisodeIds.includes(episode.id) ? 'Replay' : 'Start'}: ${episode.title}`;
  const nextEpisode = SKY_SHAPE_EPISODES[episodeIndex + 1];
  const options = [
    ...(phase === 'start' ? SKY_SHAPE_EPISODES.map((item, index) => ({
      label: item.title,
      description: `${item.subtitle} · ${item.missions.filter(flight => progress.completedMissionIds.includes(flight.id)).length} of ${item.missions.length} flights saved.`,
      button: 'Start this sky',
      disabled: !canStart || index > progress.unlockedEpisode,
      action: () => { closeOptions(); startSky(index); },
    })) : []),
    ...(phase === 'play' && !traceReady ? [
      { label: 'Choose a sky', action: () => {closeOptions();setPhase('start');} },
      { label: 'Free draw', action: () => {closeOptions();setFreeDraw(true);} },
      { label: 'Restart flight', action: () => { closeOptions(); resetMission(); } },
      { label: 'Keyboard help', description: 'Focus the tracing board. Press Enter, then Space or an arrow key to guide the jet.', button: 'Back to tracing', action: closeOptions },
    ] : []),
    ...(phase === 'play' && soundOn ? [{ label: 'Hear mission again', action: () => { closeOptions(); speakPrompt(); } }] : []),
    ...(phase === 'done' ? [
      { label: 'Replay this sky', action: () => { closeOptions(); startSky(episodeIndex); } },
      { label: 'Choose a sky', action: () => { closeOptions(); setPhase('start'); } },
    ] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); closeOptions(); } },
    { label: 'Back to Creative Lab', action: leaveGame },
  ];

  useEffect(()=>{
    if(entered.current||phase!=='start'||!canStart)return;
    entered.current=true;
    const bookmark=readFlight(playerId,progress);
    startSky(bookmark?.episodeIndex??episodeIndex,bookmark);
  });
  useEffect(()=>{
    if(phase!=='play'||!mission||traceReady)return;
    const write=()=>writeFlight(playerId,{
      episodeIndex,ids:queue.map(m=>m.id),seed:runSeed,round:roundIndex,
      part:pathIndexRef.current,cursor:cursorRef.current,moves:attemptedMovesRef.current,
      misses:missesRef.current,precision:precisionTotalRef.current,keyboard:keyboardUsedRef.current,hint:hadHint,
    });
    write();
    window.addEventListener('pagehide',write);
    return ()=>window.removeEventListener('pagehide',write);
  },[phase,mission,traceReady,playerId,queue,runSeed,roundIndex,episodeIndex,hadHint,hadMiss,pathIndex,cursorIndex]);
  const nextRef=useRef();
  useLayoutEffect(()=>{nextRef.current=continueMission});
  useEffect(()=>{
    if(phase!=='play'||!traceReady||flightSaveState!=='saved'||optionsOpen||roundIndex+1>=queue.length)return;
    const timer=setTimeout(()=>nextRef.current(),3000);
    return ()=>clearTimeout(timer);
  },[phase,traceReady,flightSaveState,roundIndex,queue.length,optionsOpen]);

  if (freeDraw) return <CreativeCanvas playerId={playerId} onBack={leaveGame} onLessons={() => setFreeDraw(false)} />;

  if (!optionsOpen && phase === 'start') {
    const retry = !progressState.ok || rewardError;
    return <StudioStart id="jet" description="Fly from the green dot to the flag." selected={episodeIndex}
      levels={SKY_SHAPE_EPISODES.map(({title,id}, i) => ({title, locked:i > progress.unlockedEpisode, done:confirmedEpisodeIds.includes(id)}))}
      onSelect={setEpisodeIndex} onFree={() => setFreeDraw(true)} onLaunchGame={onLaunchGame}
      onOptions={openOptions} onPlay={retry ? retrySavedProgress : () => startSky()}
      disabled={retry ? rewardBusy : !canStart} playLabel={retry ? 'Retry saved progress' : startError ? startLabel : confirmedEpisodeIds.includes(episode.id) ? 'Replay sky' : 'Start tracing'}>
      {(retry || startError) && <p role="alert">{progressState.error || rewardError || startError}</p>}
    </StudioStart>;
  }

  if (optionsOpen || phase === 'done') return <div className="focus-game sky-focused" data-board-focus="">
    <main className="focus-game-body is-menu">
      <header className="focus-game-heading"><h1>{phase === 'done' && !optionsOpen ? `${episode.title} complete!` : 'Sky Shapes'}</h1></header>
      {optionsOpen ? <FocusMenu key={phase} choices={options} onBack={closeOptions} /> : <>
        <p className="focus-game-message">{episodeBadge ? 'Your Aviator badge and flight stars are saved.' : 'Your best flight results are saved.'}</p>
        <div className="focus-game-actions">
          {nextEpisode && progress.unlockedEpisode > episodeIndex && <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={() => startSky(episodeIndex + 1)}>Next: {nextEpisode.title}</button>}
          <button type="button" className="focus-game-button" onClick={openOptions}><Cue kind="options">Options</Cue></button>
          <button type="button" className="focus-game-button" onClick={leaveGame}>Finish</button>
        </div>
      </>}
    </main>
  </div>;

  const totalPathCount = mission?.paths.length || 0;
  const activePath = guidePaths[pathIndex] || [];
  const hotPoint = activePath[cursorIndex] || activePath[0] || [500, 330];
  const ahead = activePath[cursorIndex+1] || hotPoint;
  const behind = activePath[cursorIndex-1] || hotPoint;
  const bearing = Math.atan2(ahead[1]-behind[1],ahead[0]-behind[0])*180/Math.PI;
  const canContinue = flightSaveState === 'saved' && !rewardBusy && !rewardError && progressState.ok && pendingSkyShapesRewards(progressState.progress).length === 0;

  return <div className="flight-sky" data-board-focus="">
    <main data-sky-mission={mission?.id} data-sky-part={pathIndex + 1}>
      <header className="flight-title">
        <p><Steps at={roundIndex + 1} of={queue.length} />{totalPathCount > 1 && !traceReady ? ` · Part ${pathIndex + 1} of ${totalPathCount}` : ''}</p>
        <h1>{traceReady ? `${mission?.name} finished!` : `Trace the ${mission?.name.toLowerCase()}`}</h1>
        <button onClick={openOptions}><Cue kind="map">Flights</Cue></button>
      </header>
      {!traceReady && <div className="flight-count">
        <p>{routeStarted ? 'Trace to the flag' : `Start at green ${pathIndex + 1}`}</p>
        <div><strong data-sky-percent>{overallProgress}%</strong>
          <progress className="flight-meter" aria-label="Tracing progress" value={overallProgress} max={100} />
        </div>
      </div>}
      <div className={`sky-focus-paper flight-board${traceReady ? ' is-finished' : ''}`}>
            <svg
            ref={svgRef}
            viewBox={frame.join(' ')}
            className="relative z-10 block h-auto w-full touch-none focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300"

            role={traceReady ? 'img' : 'application'}
            tabIndex={traceReady ? -1 : 0}
            aria-label={traceReady ? `Completed route preview for ${mission?.name}.` : `Tracing board for ${mission?.name}. Start at the numbered circle and follow the dots to the checkered flag. Press Enter, then Space or an arrow key to trace.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopPointer}
            onPointerCancel={event => stopPointer(event, true)}
            onLostPointerCapture={event => stopPointer(event,true)}
            onKeyDown={handleKeyboardTrace}
          >
            <rect x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="transparent" pointerEvents="all" aria-hidden="true" />
            {guidePaths.map((points, index) => {
              const pathString = points.map(pointString).join(' ');
              const complete = completedPaths.includes(index);
              const active = pathIndex === index && !traceReady;
              const trail = trails[index] || [];
              const visited = visitedByPath[index] || 0;
              const start = points[0] || [500, 330];
              const arrowIndex = Math.min(points.length - 2, cursorIndex + Math.max(3, Math.floor(points.length * 0.12)));
              const arrowPoint = points[arrowIndex] || start;
              const arrowNext = points[Math.min(points.length - 1, arrowIndex + 1)] || arrowPoint;
              const arrowAngle = Math.atan2(arrowNext[1] - arrowPoint[1], arrowNext[0] - arrowPoint[0]) * (180 / Math.PI);
              const flag = flags[index];
              return (
                <g data-sky-active={active} key={mission?.paths[index]?.id} aria-hidden="true">
                  <polyline points={pathString} fill="none" stroke={complete ? '#078458' : active ? '#0a4480' : '#aeb9c8'} strokeWidth="35" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 18" />
                  <polyline points={pathString} fill="none" stroke={active ? '#ccedf9' : '#f2f5fa'} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 24" />
                  {visited > 1 && <polyline points={points.slice(0, visited).map(pointString).join(' ')} fill="none" stroke="#8bf68e" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />}
                  {trail.length > 1 && <polyline points={trail.map(pointString).join(' ')} fill="none" stroke="#007f69" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" opacity=".8" />}
                  {active && cursorIndex < points.length-4 && <path d="M -22 -22 L 24 0 L -22 22 L -13 0 Z" transform={`translate(${arrowPoint[0]} ${arrowPoint[1]}) rotate(${arrowAngle})`} fill="#ffdf22" stroke="#163b73" strokeWidth="5" />}
                  <circle cx={start[0]} cy={start[1]} r={active ? 38 : 19} fill={complete ? '#059669' : active ? '#16a34a' : '#075985'} stroke="#fff" strokeWidth="8" />
                  <text x={start[0]} y={start[1] + 8} textAnchor="middle" fontSize={active?32:19} fontWeight="900" fill="#fff">{index + 1}</text>
                  {active && <g transform={`translate(${flag.x} ${flag.y})`}>
                    <path d="M0 -34 V24" fill="none" stroke="#253358" strokeWidth="8" strokeLinecap="round" />
                    <path d="M3 -32 H44 V-4 H3 Z" fill="#fff" stroke="#0f172a" strokeWidth="3" />
                    <path d="M3 -32 H23.5 V-18 H3 Z M23.5 -18 H44 V-4 H23.5 Z" fill="#0f172a" />
                  </g>}
                </g>
              );
            })}
            {routeStarted && <g transform={`translate(${hotPoint[0]} ${hotPoint[1]}) rotate(${bearing})`} aria-hidden="true">
              <circle r="43" fill="#fff9" stroke="#ffc728" strokeWidth="4" />
              <g stroke="#0a4480" strokeWidth="3" strokeLinejoin="round">
                <path d="M9 0 L-11 -33 H-20 L-14 0 L-20 33 H-11 Z" fill="#ff8039"/>
                <path d="M-24 -6 Q23 -16 36 0 Q23 16 -24 6 L-34 16 H-39 L-35 0 L-39 -16 H-34 Z" fill="white"/>
                <path d="M12 -6 Q28 -5 28 0 Q28 5 12 6 Z" fill="#27caff"/>
              </g>
            </g>}
          </svg>
        </div>

      <footer>
      {!traceReady && <p className="sky-focus-feedback" role="status">{feedback || <span className="said">Slide your finger along the dots.</span>}</p>}
      {traceReady && <>
        <p className="flight-score" role="status">{keyboardCompletion ? 'Keyboard-guided completion · 1 participation star.' : `${missionAccuracy}% accuracy · ${missionStars} of 3 stars.`}</p>
        {!keyboardCompletion && (hadMiss || hadHint) && <p className="text-sm">Completed with a hint or retry.</p>}
        <p className="pattern-focus-explanation">{SKY_SHAPE_TEACHING[mission?.id]?.explanation}</p>
        {flightSaveState === 'saving' && <p role="status">Saving flight and stars…</p>}
        {flightSaveState === 'failed' && <p role="alert" className="focus-game-message">{flightSaveError || rewardError || 'This flight is held until it can be saved.'}</p>}
        {flightSaveState === 'saved' && <p className="flight-saved">{chapterBonusStars ? 'Aviator badge saved.' : newMissionStars ? `${newMissionStars} new ${newMissionStars === 1 ? 'star' : 'stars'} saved.` : 'Your best result is saved.'}</p>}
      </>}
      <div className="flight-buttons">
        {traceReady && (flightSaveState === 'failed'
          ? <button type="button" className="focus-game-button is-primary" disabled={rewardBusy} onClick={retrySavedProgress}>{flightSaveError.startsWith('Your flight is saved') ? 'Retry saved stars' : 'Retry saving flight'}</button>
          : canContinue && <button data-keep-going="round" type="button" className="focus-game-button is-primary" onClick={continueMission}>{roundIndex + 1 < queue.length ? 'Next mission' : 'Complete this sky'}</button>)}
        {!traceReady && <button type="button" className="sky-focus-hint" onClick={showHint}><Cue kind="hint">Tracing hint</Cue></button>}
      </div>
      </footer>
    </main>
  </div>;
};

export default JetSkyShapes;
