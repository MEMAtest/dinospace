import Cue from '../shared/Cue.jsx';
import {chessTravel} from '../../data/boardPlay.js';
import './boardPlay.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHESS_DIFFICULTIES, CHESS_PIECE_NAMES, colorCode, colorName, createChessGame,
  applyChessMove, getChessBoardSquares, getChessStatus, legalMovesFrom, restoreChessGame, serializeChessGame,
} from '../../data/chessGameRules.js';
import {
  completeChessGameMatch, markChessGameRewardClaimed, pendingChessGameRewards,
  readChessGameProgress, saveChessGameMatch,
} from '../../data/chessGameProgress.js';
import { drainChessRewardReceipts } from '../../data/chessRewardRecovery.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import './chessGame.css';

const DIFFICULTY_LABELS = { beginner: 'Beginner', growing: 'Growing', challenge: 'Challenge' };
const PIECE_LETTERS = { k: 'K', q: 'Q', r: 'R', b: 'B', n: 'N', p: 'P' };
const newMatchId = () => {
  try { return globalThis.crypto?.randomUUID?.().replaceAll('-', '') || `game_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`; }
  catch { return `game_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`; }
};

export function PieceMark({ piece }) {
  if (!piece) return null;
  const white = piece.color === 'w';
  const ink = white ? '#513427' : '#122347';
  const fill = white ? '#fff3d5' : '#5aa8df';
  const shapes = {
    p: <><circle cx="22.5" cy="12" r="6" /><path d="M19 18h7l2 12H17z" /><path d="M15 30h15l3 6H12z" /></>,
    n: <><path d="M12 35c0-7 5-10 6-15l-5 4-5-3 6-10 7-5 3 4c8 0 12 8 11 16l-2 9z" /><path d="m15 13 3 1m6-4-1 6" fill="none" /><circle cx="19" cy="15" r="1.2" fill={ink} stroke="none" /></>,
    b: <><path d="M22.5 5c-5 5-10 10-8 15 1 3 4 5 8 5s7-2 8-5c2-5-3-10-8-15z" /><path d="m26 10-7 9" fill="none" strokeWidth="2.5" /><path d="M19 25h7l3 9H16z" /></>,
    r: <><path d="M10 8h6v5h4V8h5v5h4V8h6v11l-5 3 1 12H14l1-12-5-3z" /><path d="M15 21h15" fill="none" /></>,
    q: <><path d="m11 12 6 6 5.5-11 5.5 11 6-6-4 14H15z" /><circle cx="11" cy="10" r="2.5" /><circle cx="22.5" cy="6" r="2.5" /><circle cx="34" cy="10" r="2.5" /><path d="M17 26h11l3 8H14z" /></>,
    k: <><path d="M22.5 4v11m-4-7h8" fill="none" strokeWidth="3.2" /><path d="M16 15h13l3 6-6 7 3 6H16l3-6-6-7z" /><path d="M16 24h13" fill="none" /></>,
  };
  return <svg className={`chess-play-piece ${white ? 'chess-play-piece--white' : 'chess-play-piece--black'}`} data-piece-type={piece.type} data-piece-color={piece.color} viewBox="0 0 45 45" aria-hidden="true" focusable="false">
    <g fill={fill} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {shapes[piece.type]}
      <path d="M12 34h21l3 5H9z" />
      <path d="M9 39h27v3H9z" />
    </g>
    {/* Friendly faces sit below the distinctive tops of each chess piece. */}
    <ellipse cx="22.5" cy="34.5" rx="8.4" ry="5.2" fill={white ? '#ffe2bb' : '#aee1f8'} stroke={ink} strokeWidth="1.1" />
    <g aria-hidden="true" fill={ink} stroke="none">
      <circle cx="19.5" cy="33.6" r="1.3" />
      <circle cx="25.5" cy="33.6" r="1.3" />
    </g>
    <path d="M20.5 36q2 1.8 4 0" fill="none" stroke={ink} strokeWidth="1" strokeLinecap="round" />
  </svg>;
}

function formatMove(move, index) {
  return `${Math.floor(index / 2) + 1}${index % 2 ? '…' : '.'} ${move.from}–${move.to}${move.promotion ? `=${PIECE_LETTERS[move.promotion]}` : ''}`;
}

export default function ChessGame({
  playerId = 'amari', onBack = () => {}, onPhaseChange, onCelebrate = () => {}, playSfx = () => {}, soundOn = true, onToggleSound = () => {}, resumeOnOpen = false,
}) {
  const [progress, setProgress] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState('setup');
  const [difficulty, setDifficulty] = useState('beginner');
  const [humanColor, setHumanColor] = useState('white');
  const [, setBoardVersion] = useState(0);
  const [selected, setSelected] = useState(null);
  const [dragging, setDragging] = useState(null);
  const pointerRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [promotionFrom, setPromotionFrom] = useState(null);
  const [message, setMessage] = useState('Choose a side and difficulty, then start a game.');
  const [saving, setSaving] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [computerError, setComputerError] = useState(false);
  const [conflictError, setConflictError] = useState(false);
  const [view, setView] = useState('board');
  const headingRef = useRef(null);
  const [promotionChoice, setPromotionChoice] = useState('q');
  const [confirmNew, setConfirmNew] = useState(false);
  const [finished, setFinished] = useState(false);
  const [loadRevision, setLoadRevision] = useState(0);
  const gameRef = useRef(createChessGame());
  const matchRef = useRef(null);
  const progressRef = useRef(null);
  const loadedPlayerRef = useRef(null);
  const onCelebrateRef = useRef(onCelebrate);
  onCelebrateRef.current = onCelebrate;
  const expectedRef = useRef(null);
  const pendingRef = useRef(null);
  const workerRef = useRef(null);
  const workerRequestRef = useRef(null);
  const generationRef = useRef(0);
  const busyRef = useRef(false);
  const claimInFlightRef = useRef(new Map());
  const recoveryRunRef = useRef(0);
  const squareRefs = useRef(new Map());
  const [renderedMatch, setRenderedMatch] = useState(null);
  const currentGame = gameRef.current;
  const currentSnapshot = useMemo(() => serializeChessGame(currentGame), [currentGame]);
  const status = currentSnapshot.status;
  const match = renderedMatch || matchRef.current;
  const phase = finished ? 'finish' : mode === 'setup' ? 'intro' : 'play';

  useEffect(() => { onPhaseChange?.(phase); }, [phase, onPhaseChange]);
  useEffect(() => { if (view !== 'options') headingRef.current?.focus({ preventScroll: true }); }, [view, mode, confirmNew, promotionFrom]);
  useEffect(() => { if (promotionFrom) setPromotionChoice('q'); }, [promotionFrom]);

  const stopComputer = useCallback((updateState = true) => {
    generationRef.current += 1;
    if (workerRef.current) workerRef.current.terminate();
    workerRef.current = null;
    workerRequestRef.current = null;
    if (updateState) setThinking(false);
  }, []);

  const load = useCallback(() => {
    recoveryRunRef.current += 1;
    loadedPlayerRef.current = null;
    stopComputer();
    pendingRef.current = null;
    setConflictError(false); setComputerError(false);
    const result = readChessGameProgress(playerId);
    if (!result.ok) {
      setLoadError(result.error || 'Saved chess data could not be read.');
      progressRef.current = null;
      setProgress(null);
      return false;
    }
    setLoadError('');
    progressRef.current = result.progress;
    setProgress(result.progress);
    matchRef.current = result.progress.match;
    expectedRef.current = result.progress.match;
    setRenderedMatch(result.progress.match);
    if (result.progress.match) {
      const restored = restoreChessGame(result.progress.match);
      if (!restored.ok) {
        setLoadError(restored.error);
        return false;
      }
      gameRef.current = restored.game;
      setBoardVersion((v) => v + 1);
      setDifficulty(result.progress.match.difficulty);
      setHumanColor(result.progress.match.humanColor);
      setFinished(Boolean(result.progress.match.result));
      setMode(result.progress.match.result ? 'playing' : 'setup');
      setMessage(result.progress.match.result ? result.progress.match.status.message : 'A saved game is ready to resume.');
    } else {
      gameRef.current = createChessGame();
      setBoardVersion((v) => v + 1);
      setFinished(false);
      setMode('setup');
    }
    loadedPlayerRef.current = playerId;
    setLoadRevision((revision) => revision + 1);
    return true;
  }, [playerId, stopComputer]);

  useEffect(() => { load(); return () => stopComputer(false); }, [load, stopComputer]);

  const claimReceipt = useCallback(async (receipt, quiet = false) => {
    if (!receipt || receipt.rewardDelta <= 0) return true;
    const existing = claimInFlightRef.current.get(receipt.id);
    if (existing) return existing;
    const operation = Promise.resolve().then(async () => {
      let claim;
      try {
        claim = onCelebrateRef.current(
          quiet ? 'Chess game reward recovered.' : 'Chess game complete!',
          4, 0, 'chess', { quiet, rewardToken: rewardClaimToken('chess', receipt.id) },
        );
      } catch { return false; }
      if (!claim || claim.persisted !== true) return false;
      const saved = markChessGameRewardClaimed(playerId, receipt.id);
      if (!saved.ok) return false;
      progressRef.current = saved.progress;
      setProgress(saved.progress);
      matchRef.current = saved.progress.match;
      setRenderedMatch(saved.progress.match);
      return true;
    });
    claimInFlightRef.current.set(receipt.id, operation);
    try { return await operation; }
    finally { if (claimInFlightRef.current.get(receipt.id) === operation) claimInFlightRef.current.delete(receipt.id); }
  }, [playerId]);

  const drainPendingRewards = useCallback(async (quiet, isCurrent = () => true) => {
    const result = await drainChessRewardReceipts({
      getPendingReceipts: () => pendingChessGameRewards(progressRef.current),
      claimReceipt: async (receipt) => ({ ok: await claimReceipt(receipt, quiet) }),
      isCurrent,
    });
    if (!result.ok && !result.cancelled && result.receipt) {
      pendingRef.current = { kind: 'parent', receipt: result.receipt, input: null };
      setFinished(Boolean(matchRef.current?.result));
      setMode(matchRef.current ? 'playing' : 'complete');
      setMessage(quiet
        ? 'A saved game reward still needs to be confirmed. Retry it on the result screen.'
        : 'The reward is still waiting to be confirmed. Retry when ready.');
    }
    return result;
  }, [claimReceipt]);

  useEffect(() => {
    if (!loadRevision || loadedPlayerRef.current !== playerId || !progressRef.current) return undefined;
    const runId = ++recoveryRunRef.current;
    let active = true;
    drainPendingRewards(true, () => active && recoveryRunRef.current === runId);
    return () => {
      active = false;
      if (recoveryRunRef.current === runId) recoveryRunRef.current += 1;
    };
  }, [drainPendingRewards, loadRevision, playerId]);

  const publishGame = (game, nextMatch = matchRef.current) => {
    gameRef.current = game;
    matchRef.current = nextMatch;
    setRenderedMatch(nextMatch);
    setBoardVersion((v) => v + 1);
    setSelected(null);
    setPromotionFrom(null);
  };

  const baseMatch = (game, template = matchRef.current) => ({
    id: template?.id || newMatchId(),
    humanColor: template?.humanColor || humanColor,
    difficulty: template?.difficulty || difficulty,
    ...serializeChessGame(game),
    result: null,
    updatedAt: Date.now(),
  });

  const claimFinished = async (input) => {
    const result = completeChessGameMatch(playerId, input);
    if (!result.ok) {
      pendingRef.current = { kind: 'finish', input, expected: expectedRef.current };
      setMessage(result.error || 'The result could not be saved. Retry to keep this game.');
      setSaving(false);
      setMode('playing');
      setFinished(false);
      return false;
    }
    progressRef.current = result.progress;
    setProgress(result.progress);
    matchRef.current = result.progress.match;
    expectedRef.current = result.progress.match;
    setRenderedMatch(result.progress.match);
    pendingRef.current = null;
    setFinished(true);
    setSaving(false);
    // Keep the terminal position visible through saving and reward retry.
    // The child chooses Finish game before leaving this board for the summary.
    setMode('playing');
    setMessage(result.progress.match.status.message);
    if (result.receipt) {
      const claimed = await claimReceipt(result.receipt, false);
      if (!claimed) {
        pendingRef.current = { kind: 'parent', input, receipt: result.receipt };
        setMessage('Your game is saved. The reward could not be confirmed yet; retry it below.');
      }
    }
    return true;
  };

  const persistBoard = async (candidate, intent, expected, continuation = null, template = matchRef.current) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setSaving(true);
    const input = { id: template?.id || newMatchId(), humanColor: template?.humanColor || humanColor, difficulty: template?.difficulty || difficulty, ...serializeChessGame(candidate), result: null, updatedAt: Date.now() };
    publishGame(candidate, matchRef.current);
    if (getChessStatus(candidate).gameOver) {
      busyRef.current = false;
      setSaving(false);
      return claimFinished(input);
    }
    pendingRef.current = { kind: 'board', input, intent, expected, continuation };
    const result = saveChessGameMatch(playerId, input, undefined, { intent, expected, replace: intent === 'start' });
    if (!result.ok) {
      setConflictError(/saved match changed|reload before saving/i.test(result.error || ''));
      setMessage(result.error || 'This board could not be saved. Retry keeps the same position.');
      setSaving(false);
      busyRef.current = false;
      return false;
    }
    matchRef.current = result.progress.match;
    expectedRef.current = result.progress.match;
    progressRef.current = result.progress;
    setProgress(result.progress);
    setRenderedMatch(result.progress.match);
    pendingRef.current = null;
    setSaving(false);
    busyRef.current = false;
    if (getChessStatus(candidate).gameOver) return claimFinished(input);
    setMessage(getChessStatus(candidate).message);
    if (continuation === 'computer') requestComputer(candidate, result.progress.match);
    return true;
  };

  const retryPending = async () => {
    const pending = pendingRef.current;
    if (!pending || busyRef.current) return;
    busyRef.current = true; setSaving(true);
    try {
      if (pending.kind === 'finish') { await claimFinished(pending.input); return; }
      if (pending.kind === 'parent') {
        const outcome = await drainPendingRewards(false);
        if (outcome.ok) { pendingRef.current = null; setMessage(matchRef.current?.status.message || 'Reward confirmed.'); }
        return;
      }
      if (pending.kind === 'board') {
        const result = saveChessGameMatch(playerId, pending.input, undefined, { intent: pending.intent, expected: pending.expected, replace: pending.intent === 'start' });
        if (!result.ok) { setConflictError(/saved match changed|reload before saving/i.test(result.error || '')); setMessage(result.error || 'The board is still not saved.'); return; }
        pendingRef.current = null;
        matchRef.current = result.progress.match;
        expectedRef.current = result.progress.match;
        progressRef.current = result.progress;
        setProgress(result.progress);
        setRenderedMatch(result.progress.match);
        if (getChessStatus(gameRef.current).gameOver) { await claimFinished(pending.input); return; }
        setMessage(getChessStatus(gameRef.current).message);
        if (pending.continuation === 'computer') requestComputer(gameRef.current, result.progress.match);
      }
    } finally { busyRef.current = false; setSaving(false); }
  };

  function requestComputer(position, savedMatch) {
    stopComputer();
    setComputerError(false);
    const requestGeneration = generationRef.current;
    const requestId = `${savedMatch.id}_${requestGeneration}_${Date.now()}`;
    let worker;
    try { worker = new Worker(new URL('../../workers/chessAi.worker.js', import.meta.url), { type: 'module' }); }
    catch {
      setThinking(false); setComputerError(true); setMessage('The computer turn could not start. Retry this turn.'); return;
    }
    workerRef.current = worker;
    workerRequestRef.current = requestId;
    setThinking(true);
    setMode('playing');
    setMessage('The computer is thinking…');
    worker.onmessage = (event) => {
      const data = event.data;
      if (requestGeneration !== generationRef.current || data?.requestId !== workerRequestRef.current || matchRef.current?.id !== savedMatch.id) return;
      worker.terminate(); workerRef.current = null; workerRequestRef.current = null; setThinking(false);
      if (!data.ok || !data.move) { setComputerError(true); setMessage(data.error || 'The computer could not find a move. Retry its turn.'); return; }
      const latest = restoreChessGame(savedMatch);
      if (!latest.ok || latest.game.fen() !== position.fen()) { setConflictError(true); setMessage('The saved board changed. Load it before continuing.'); return; }
      const applied = applyChessMove(latest.game, data.move);
      if (!applied.ok) { setComputerError(true); setMessage('The computer response was not a legal move. Retry this turn.'); return; }
      const computerNext = baseMatch(latest.game, savedMatch);
      if (getChessStatus(latest.game).gameOver) {
        publishGame(latest.game, savedMatch);
        claimFinished(computerNext);
        return;
      }
      busyRef.current = true;
      setSaving(true);
      const result = saveChessGameMatch(playerId, computerNext, undefined, { intent: 'advance', expected: savedMatch });
      publishGame(latest.game, result.progress?.match || savedMatch);
      busyRef.current = false;
      setSaving(false);
      if (!result.ok) {
        setConflictError(/saved match changed|reload before saving/i.test(result.error || ''));
        pendingRef.current = { kind: 'board', input: computerNext, intent: 'advance', expected: savedMatch, continuation: null };
        setMessage(result.error || 'The computer move could not be saved. Retry to keep this turn.');
        setMode('playing');
        return;
      }
      expectedRef.current = result.progress.match;
      matchRef.current = result.progress.match;
      progressRef.current = result.progress; setProgress(result.progress); setRenderedMatch(result.progress.match);
      setComputerError(false); setMode('playing'); setMessage(latest.game.isCheck() ? 'Check! Protect your king.' :
        `Computer moved its ${CHESS_PIECE_NAMES[latest.game.get(data.move.to).type]} from ${data.move.from} to ${data.move.to}. Your turn!`);
    };
    worker.onerror = () => {
      if (requestGeneration !== generationRef.current) return;
      worker.terminate(); workerRef.current = null; workerRequestRef.current = null; setThinking(false);
      setComputerError(true); setMessage('The computer turn paused. Choose Retry computer turn to continue.');
    };
    try {
      worker.postMessage({ requestId, history: position.history({ verbose: true }).map(({ from, to, promotion }) => ({ from, to, ...(promotion ? { promotion } : {}) })), difficulty: savedMatch.difficulty, computerColor: savedMatch.humanColor === 'white' ? 'black' : 'white', seed: savedMatch.history.length + savedMatch.difficulty.length });
    } catch {
      worker.terminate(); workerRef.current = null; workerRequestRef.current = null;
      setThinking(false); setComputerError(true); setMessage('The computer turn could not be sent. Retry this turn.');
    }
  }

  const startNew = async (confirmed = false) => {
    if (loadError) return;
    const old = matchRef.current;
    if (old && !confirmed) { setConfirmNew(true); return; }
    stopComputer();
    const nextGame = createChessGame();
    const nextMatch = { id: newMatchId(), humanColor, difficulty, ...serializeChessGame(nextGame), result: null, updatedAt: Date.now() };
    const expected = expectedRef.current;
    setConfirmNew(false); setFinished(false); setMode('playing');
    const saved = await persistBoard(nextGame, 'start', expected, humanColor === 'black' ? 'computer' : null, nextMatch);
    if (!saved) return;
    if (humanColor !== 'black') setMessage('Tap one of your pieces to see where it can go.');
  };

  const resume = () => {
    if (!matchRef.current || matchRef.current.result) return;
    const savedMatch = matchRef.current;
    const restored = restoreChessGame(savedMatch);
    if (!restored.ok) { setLoadError(restored.error); return; }
    setDifficulty(savedMatch.difficulty);
    setHumanColor(savedMatch.humanColor);
    publishGame(restored.game, savedMatch);
    setMode('playing'); setFinished(false);
    if (restored.game.turn() !== colorCode(savedMatch.humanColor)) requestComputer(restored.game, savedMatch);
    else setMessage('Tap one of your pieces to see where it can go.');
  };

  // "Continue my match" goes straight back to the board.
  const resumeRef = useRef(resume);
  useEffect(() => { resumeRef.current = resume; });
  const openedRef = useRef(false);
  useEffect(() => {
    if (!resumeOnOpen || openedRef.current || !loadRevision) return;
    openedRef.current = true;
    resumeRef.current();
  }, [loadRevision, resumeOnOpen]);

  const humanTurn = mode === 'playing' && !finished && !thinking && !saving && !pendingRef.current && !loadError && currentSnapshot.turn === colorCode(humanColor) && !status.gameOver;
  const legalFromSelected = selected ? legalMovesFrom(currentGame, selected) : [];
  const squares = getChessBoardSquares(currentGame);
  const legalTargets = new Map(legalFromSelected.map((move) => [move.to, move]));
  const isHumanPiece = (piece) => piece && piece.color === colorCode(humanColor);

  const moveHumanPiece = (from, to) => {
    if (!humanTurn || busyRef.current || !isHumanPiece(currentGame.get(from))) return;
    const moves = legalMovesFrom(currentGame, from).filter((move) => move.to === to);
    if (moves.length && moves.some((move) => move.promotion)) { setPromotionFrom({ from, to }); return; }
    if (moves.length) {
      const candidate = restoreChessGame(serializeChessGame(currentGame)).game;
      candidate.move({ from, to });
      persistBoard(candidate, 'advance', expectedRef.current, candidate.isGameOver() ? null : 'computer');
      playSfx('chess-move');
    } else setMessage('That move is not legal. The board stays ready for another try.');
  };

  const selectForMove = (square) => {
    setSelected(square);
    setMessage(legalMovesFrom(currentGame, square).length
      ? 'Tap a green spot to move.'
      : 'This piece has no legal move. Choose another piece.');
  };
  const chooseSquare = (square) => {
    if (!humanTurn || busyRef.current) return;
    const piece = currentGame.get(square);
    if (!selected) {
      if (isHumanPiece(piece)) selectForMove(square);
      else setMessage('Choose one of your own pieces first.');
      return;
    }
    if (square === selected) { setSelected(null); setMessage('Choose one of your pieces.'); return; }
    if (isHumanPiece(piece)) { selectForMove(square); return; }
    moveHumanPiece(selected, square);
  };

  const beginPointer = (event, square) => {
    suppressClickRef.current = false;
    if (!humanTurn || busyRef.current || event.button !== 0 || event.isPrimary === false || !isHumanPiece(currentGame.get(square))) return;
    pointerRef.current = { id: event.pointerId, from: square, x: event.clientX, y: event.clientY, size: event.currentTarget.getBoundingClientRect().width, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const movePointer = (event) => {
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!pointer.moved && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6) return;
    event.preventDefault();
    pointer.moved = true;
    setSelected(pointer.from);
    setDragging({ from: pointer.from, x: event.clientX, y: event.clientY, size: pointer.size });
  };
  const finishPointer = (event, cancelled = false) => {
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    pointerRef.current = null;
    setDragging(null);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!pointer.moved) return;
    event.preventDefault();
    suppressClickRef.current = true;
    const target = cancelled ? null : document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-chess-square]');
    const to = target?.getAttribute('data-chess-square');
    if (to && to !== pointer.from) moveHumanPiece(pointer.from, to);
    else setMessage('Move cancelled. Your board has not changed.');
  };

  useEffect(() => {
    if (mode !== 'playing' || thinking || saving || finished) { pointerRef.current = null; setDragging(null); }
  }, [mode, thinking, saving, finished]);
  useEffect(() => () => { pointerRef.current = null; }, []);

  const promote = (promotion) => {
    if (!promotionFrom) return;
    const candidate = restoreChessGame(serializeChessGame(currentGame)).game;
    candidate.move({ ...promotionFrom, promotion });
    setPromotionFrom(null);
    persistBoard(candidate, 'advance', expectedRef.current, candidate.isGameOver() ? null : 'computer');
    playSfx('chess-move');
  };

  const undoTurn = () => {
    if (!matchRef.current || status.gameOver || thinking || saving || pendingRef.current || matchRef.current.history.length < 2) return;
    stopComputer();
    const history = matchRef.current.history;
    const cut = Math.max(0, history.length - 2);
    const restored = restoreChessGame({ ...matchRef.current, history: history.slice(0, cut), ...(() => {
      const temp = createChessGame(); history.slice(0, cut).forEach((move) => temp.move(move));
      const serialized = serializeChessGame(temp); return { fen: serialized.fen, turn: serialized.turn, status: serialized.status };
    })() });
    if (!restored.ok) { setMessage('Undo could not restore this game safely.'); return; }
    persistBoard(restored.game, 'undo', expectedRef.current, null);
  };

  const leaveGame = () => { stopComputer(); setSelected(null); setPromotionFrom(null); onBack(); };
  const squareOrder = humanColor === 'white' ? squares : [...squares].reverse();
  const lastMove = currentSnapshot.history.at(-1);
  const travel = lastMove && chessTravel(lastMove,humanColor);
  const checkSquare = status.inCheck ? currentGame.board().flatMap((rank, row) => rank.map((piece, col) => piece?.type === 'k' && piece.color === currentGame.turn() ? `${String.fromCharCode(97 + col)}${8 - row}` : null)).find(Boolean) : null;
  const pendingError = Boolean(pendingRef.current);

  const boardView = () => setView('board');
  const hasMatch = Boolean(matchRef.current);
  const matchDone = Boolean(matchRef.current?.result);
  const inSetup = mode !== 'playing';
  const couldUndo = (match?.history?.length || 0) >= 2 && !status.gameOver && !thinking && !saving && !pendingError;
  const options = [
    ...(!inSetup ? [
      { label: 'Move history', action: () => setView('moves') },
      { label: 'New game', disabled: saving || pendingError, action: () => { stopComputer(); boardView(); setMode('setup'); setConfirmNew(true); } },
    ] : []),
    { label: 'How to play', description: 'Tap a piece and a highlighted square, or drag the piece there. Castling, en passant, promotion and draws follow standard chess rules.', button: 'Back to game', action: boardView },
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); boardView(); } },
    { label: 'Back to lessons', action: leaveGame },
  ];

  if (loadError || !progress) return <div className="focus-game" data-board-focus="">
    <main className="focus-game-body is-menu">
      <header className="focus-game-heading"><h1>Chess vs computer</h1></header>
      <p className="focus-game-message" role={loadError ? 'alert' : 'status'}>{loadError || 'Reading saved chess data…'}</p>
      <div className="focus-game-actions">
        {loadError && <button type="button" className="focus-game-button is-primary" onClick={load}>Retry reading saved game</button>}
        <button type="button" className="focus-game-button" onClick={leaveGame}>Back to lessons</button>
      </div>
    </main>
  </div>;

  if (view === 'options' || view === 'moves' || inSetup || confirmNew || promotionFrom) return <div className="focus-game" data-board-focus="">
    <main className="focus-game-body is-menu">
      <header className="focus-game-heading">
        <h1 ref={headingRef} tabIndex={-1}>{confirmNew ? 'Start a new game?' : promotionFrom ? 'Choose your promotion' : view === 'moves' ? 'Move history' : 'Chess vs computer'}</h1>
      </header>
      {promotionFrom ? <>
        <div className="focus-game-menu">
          <div className="chess-picks" role="group" aria-label="Promote your pawn to">
            {['q','r','b','n'].map(piece => <button key={piece} type="button" aria-pressed={promotionChoice === piece} onClick={() => setPromotionChoice(piece)}>
              <PieceMark piece={{ color: colorCode(matchRef.current.humanColor), type: piece }} /><span>{CHESS_PIECE_NAMES[piece]}</span>
            </button>)}
          </div>
          <div className="focus-game-actions"><button type="button" className="focus-game-button is-primary" onClick={() => promote(promotionChoice)}>Promote</button><button type="button" className="focus-game-button" onClick={() => setPromotionFrom(null)}>Cancel</button></div>
        </div>
      </> : confirmNew ? <>
        <p className="focus-game-message">Starting a new game replaces the board you saved. Earned rewards stay saved.</p>
        <div className="focus-game-actions">
          <button type="button" className="focus-game-button is-primary" onClick={() => setConfirmNew(false)}>Keep saved game</button>
          <button type="button" className="focus-game-button" onClick={() => startNew(true)}>Start new game</button>
        </div>
      </> : view === 'options' ? <FocusMenu choices={options} onBack={boardView} /> : view === 'moves' ? <>
        {currentSnapshot.history.length > 0
          ? <ol className="chess-move-list" aria-label="Saved move history">{currentSnapshot.history.map((move, index) => <li key={`${move.from}-${move.to}-${index}`}>{formatMove(move, index)}</li>)}</ol>
          : <p className="focus-game-message">No moves yet.</p>}
        <button type="button" className="focus-game-button" onClick={boardView}>Back to board</button>
      </> : <>
        {hasMatch && <p className="focus-game-message" role="status">{matchDone ? matchRef.current.status.message : `${matchRef.current.history.length} moves saved. You play ${colorName(colorCode(matchRef.current.humanColor))}.`}</p>}
        {pendingError ? <p className="focus-game-message" role="alert">{message}</p> : <div className="chess-setup">
          <h2 id="chess-side">Your side</h2>
          <div className="chess-picks" role="group" aria-labelledby="chess-side">
            {['white', 'black'].map(side => <button key={side} type="button" aria-pressed={humanColor === side} onClick={() => setHumanColor(side)}>
              <PieceMark piece={{ color: colorCode(side), type: 'k' }} /><span>{side === 'white' ? 'White' : 'Black'}</span>
            </button>)}
          </div>
          <h2 id="chess-level">Computer level</h2>
          <div className="chess-picks" role="group" aria-labelledby="chess-level">
            {CHESS_DIFFICULTIES.map((choice, index) => <button key={choice} type="button" aria-pressed={difficulty === choice} onClick={() => setDifficulty(choice)}>
              <b aria-hidden="true">{'★'.repeat(index + 1)}</b><span>{DIFFICULTY_LABELS[choice]}</span>
            </button>)}
          </div>
        </div>}
        <div className="focus-game-actions">
          {pendingError ? <button type="button" className="focus-game-button is-primary" disabled={saving} onClick={retryPending}>Retry save</button> : <>
            {hasMatch && <button type="button" className="focus-game-button is-primary" disabled={saving} onClick={matchDone ? () => setMode('playing') : resume}>{matchDone ? 'Review final board' : 'Resume saved game'}</button>}
            <button type="button" className={`focus-game-button${hasMatch ? '' : ' is-primary'}`} disabled={saving} onClick={() => startNew(false)}>{hasMatch ? 'New game' : 'Start game'}</button>
            <button type="button" className="focus-game-button" onClick={() => setView('options')}><Cue kind="options">Options</Cue></button>
          </>}
        </div>
      </>}
    </main>
  </div>;

  return <div className="focus-game" data-board-focus="">
    <main className="chess-full-game chess-focused-main">
      <header className="chess-full-header focus-game-heading">
        <h1 ref={headingRef} tabIndex={-1}>Chess vs computer</h1>
      </header>
      <section className="chess-match-layout" aria-label="Chess match">
        <div className="chess-match-status" aria-live="polite" data-turn-state={status.gameOver ? 'finished' : status.inCheck ? 'check' : humanTurn ? 'your-turn' : 'computer'}>
          <strong>{status.gameOver ? status.message : thinking ? 'Computer thinking…' : `${colorName(currentSnapshot.turn)} to move${status.inCheck ? ' · Check!' : ''}`}</strong>
          <span>You are {colorName(colorCode(humanColor))}</span>
        </div>
        {(!status.gameOver || pendingError) && <p className="chess-live-message chess-move-instruction" role="status">{pendingError ? message : thinking ? 'The computer is choosing a move.' : message}</p>}
        <div className="chess-board-frame">
          <div className="chess-play-board" role="grid" aria-label={`Chess board. ${colorName(colorCode(humanColor))} at bottom`}>
            {squareOrder.map(({ square, piece }, index) => {
              const legalMove = legalTargets.get(square);
              const isSelected = selected === square;
              const isLast = lastMove?.from === square || lastMove?.to === square;
              const isCheck = checkSquare === square;
              const isLight = ((square.charCodeAt(0) - 97) + Number(square[1])) % 2 === 0;
              const label = `${square}, ${piece ? `${colorName(piece.color)} ${piece.name}` : 'empty square'}${legalMove ? legalMove.captured ? ', legal capture' : ', legal move' : ''}${isSelected ? ', selected' : ''}${isLast ? ', last move' : ''}${isCheck ? ', king in check' : ''}`;
              return <button key={square} ref={(node) => node ? squareRefs.current.set(square, node) : squareRefs.current.delete(square)} type="button" role="gridcell" tabIndex={index === 0 ? 0 : undefined} aria-label={label} aria-selected={isSelected} disabled={!humanTurn} data-chess-square={square} onPointerDown={(event) => beginPointer(event, square)} onPointerMove={movePointer} onPointerUp={(event) => finishPointer(event)} onPointerCancel={(event) => finishPointer(event, true)} onLostPointerCapture={(event) => { if (pointerRef.current?.id === event.pointerId) finishPointer(event, true); }} onClick={(event) => { if (event.detail > 0 && suppressClickRef.current) { suppressClickRef.current = false; return; } chooseSquare(square); }} onKeyDown={(event) => {
                const whiteBottom = humanColor === 'white';
                const deltas = { ArrowUp: [0, whiteBottom ? 1 : -1], ArrowDown: [0, whiteBottom ? -1 : 1], ArrowLeft: [whiteBottom ? -1 : 1, 0], ArrowRight: [whiteBottom ? 1 : -1, 0] };
                const delta = deltas[event.key]; if (!delta) return;
                event.preventDefault();
                const file = square.charCodeAt(0) - 97 + delta[0], rank = Number(square[1]) + delta[1];
                if (file >= 0 && file < 8 && rank >= 1 && rank <= 8) squareRefs.current.get(`${String.fromCharCode(97 + file)}${rank}`)?.focus();
              }} className={`chess-play-square ${isLight ? 'chess-play-square--light' : 'chess-play-square--dark'} ${isLast ? 'chess-play-square--last' : ''} ${isSelected ? 'chess-play-square--selected' : ''} ${dragging?.from === square ? 'chess-play-square--dragging' : ''} ${isCheck ? 'chess-play-square--check' : ''} ${legalMove ? legalMove.captured ? 'chess-play-square--capture' : 'chess-play-square--legal' : ''}`}>
                {(square[0] === (humanColor === 'white' ? 'a' : 'h') || square[1] === (humanColor === 'white' ? '1' : '8')) && <span className="chess-play-coordinate">{square}</span>}
                {legalMove && <span className={`chess-play-target ${legalMove.captured ? 'chess-play-target--capture' : ''}`} aria-hidden="true" />}
                {lastMove?.to===square ? <span key={currentSnapshot.history.length} className="chess-arrival"
                  style={{'--file':travel.x+'00%','--rank':travel.y+'00%'}}><PieceMark piece={piece}/></span> : <PieceMark piece={piece} />}
              </button>;
            })}
          </div>
        </div>
        <div className="chess-control-card">
          {lastMove && <div className="chess-trail" aria-label="Last move">
            <PieceMark piece={currentGame.get(lastMove.to)}/><span>{lastMove.from}</span> → <span>{lastMove.to}</span>
          </div>}
          {conflictError && <p className="focus-game-message" role="alert">This board no longer matches the saved game.</p>}
          <div className="focus-game-actions">
            {conflictError ? <button type="button" className="focus-game-button is-primary" onClick={load}>Load saved game</button>
              : pendingError || computerError ? <button type="button" className="focus-game-button is-primary" onClick={pendingError ? retryPending : () => requestComputer(currentGame, matchRef.current)} disabled={saving}>{pendingError ? 'Retry save' : 'Retry computer turn'}</button>
                : status.gameOver ? <button type="button" className="focus-game-button is-primary" onClick={() => { setMode('complete'); setFinished(true); }}>Finish game</button>
                  : couldUndo && <button type="button" className="focus-game-button" onClick={undoTurn}>Undo turn</button>}
            {!conflictError && !pendingError && !computerError && <button type="button" className="focus-game-button" onClick={() => setView('options')}><Cue kind="options">Options</Cue></button>}
          </div>
        </div>
      </section>
      {dragging && <div className="chess-drag-piece" aria-hidden="true" style={{ left: dragging.x - dragging.size / 2, top: dragging.y - dragging.size / 2, width: dragging.size, height: dragging.size }}><PieceMark piece={currentGame.get(dragging.from)} /></div>}
    </main>
  </div>;
}
