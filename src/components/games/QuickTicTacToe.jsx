import { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import rocketMark from '../../assets/little/fuel-rocket.webp';
import { chooseCosmicBotMove, getBoardResult } from '../../data/cosmicTactics.js';
import './quickBoard.css';

const DINO_IMG = '/art/shadow-match-v1/trex.webp';

export default function QuickTicTacToe({
  onBack, onOpenTactics, playSfx, soundOn = true, onToggleSound, onCelebrate, onPhaseChange,
}) {
  const [board, setBoard] = useState(() => Array(9).fill(null));
  const [turn, setTurn] = useState('X'); // 'X' = Dino, 'O' = Rocket / Computer
  const [opponent, setOpponent] = useState('bot'); // 'bot' | 'friend'
  const [botLevel, setBotLevel] = useState('scout'); // 'scout' (easy) | 'ace' (smart)
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 });

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  const result = useMemo(() => getBoardResult(board), [board]);
  const isOver = Boolean(result.winner || result.draw);
  const thinking = opponent === 'bot' && turn === 'O' && !isOver;

  const resetBoard = (nextOpp = opponent) => {
    setOpponent(nextOpp);
    setBoard(Array(9).fill(null));
    setTurn('X');
    playSfx?.('pop');
  };

  // Computer move
  useEffect(() => {
    if (!thinking) return undefined;
    const timer = setTimeout(() => {
      const idx = chooseCosmicBotMove(board, 'O', botLevel, Date.now());
      if (idx !== null && idx >= 0 && !board[idx]) {
        const next = board.map((v, i) => (i === idx ? 'O' : v));
        setBoard(next);
        setTurn('X');
        playSfx?.('tap');
        const nextRes = getBoardResult(next);
        if (nextRes.winner) {
          setScores((s) => ({ ...s, [nextRes.winner]: s[nextRes.winner] + 1 }));
          playSfx?.('boing');
        } else if (nextRes.draw) {
          setScores((s) => ({ ...s, draw: s.draw + 1 }));
          playSfx?.('chime');
        }
      }
    }, 380);
    return () => clearTimeout(timer);
  }, [thinking, board, botLevel, playSfx]);

  const tapCell = (idx) => {
    if (thinking || isOver || board[idx]) return;
    const next = board.map((v, i) => (i === idx ? turn : v));
    setBoard(next);
    playSfx?.('tap');
    const nextRes = getBoardResult(next);
    if (nextRes.winner) {
      setScores((s) => ({ ...s, [nextRes.winner]: s[nextRes.winner] + 1 }));
      playSfx?.('success');
      if (nextRes.winner === 'X' || opponent === 'friend') {
        onCelebrate?.(`${nextRes.winner === 'X' ? '🦖 Dino' : '🚀 Rocket'} wins!`, 3, 120, 'tictactoe');
      }
    } else if (nextRes.draw) {
      setScores((s) => ({ ...s, draw: s.draw + 1 }));
      playSfx?.('chime');
    } else {
      setTurn(turn === 'X' ? 'O' : 'X');
    }
  };

  const statusText = result.winner
    ? `🏆 ${result.winner === 'X' ? '🦖 Dino' : opponent === 'bot' ? '🤖 Computer' : '🚀 Rocket'} wins!`
    : result.draw
      ? '🤝 It’s a Draw!'
      : thinking
        ? '🤖 Computer is thinking…'
        : turn === 'X'
          ? '🦖 Dino’s turn'
          : opponent === 'bot' ? '🤖 Computer’s turn' : '🚀 Rocket’s turn';

  return (
    <div className="qb-game">
      <header className="qb-header">
        <GameBackButton label="Back" onClick={() => onBack?.()} />
        <span className="qb-title">⭕ Cosmic Tic-Tac-Toe</span>
        <div className="qb-actions">
          <button type="button" className="qb-pill" onClick={onOpenTactics}>🧩 Tactics</button>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <div className="qb-mode-bar" role="group" aria-label="Tic-Tac-Toe game mode">
        <button type="button" className={`qb-mode-btn ${opponent === 'bot' ? 'is-active' : ''}`} onClick={() => resetBoard('bot')}>
          🤖 vs Computer
        </button>
        <button type="button" className={`qb-mode-btn ${opponent === 'friend' ? 'is-active' : ''}`} onClick={() => resetBoard('friend')}>
          👥 2 Players
        </button>
        {opponent === 'bot' && (
          <button type="button" className="qb-pill" onClick={() => setBotLevel((l) => (l === 'scout' ? 'ace' : 'scout'))}>
            {botLevel === 'scout' ? '🐢 Easy Bot' : '🚀 Smart Bot'}
          </button>
        )}
        <button type="button" className="qb-pill" onClick={() => resetBoard(opponent)}>🔄 New Round</button>
      </div>

      <main className="qb-main">
        <div className="qb-ttt-scores">
          <span className="qb-score-chip">🦖 Dino: {scores.X}</span>
          <span className="qb-score-chip">🤝 Draws: {scores.draw}</span>
          <span className="qb-score-chip">{opponent === 'bot' ? '🤖 Bot' : '🚀 Rocket'}: {scores.O}</span>
        </div>

        <div className="qb-status" role="status">{statusText}</div>

        <div className="qb-ttt-board" role="grid" aria-label="Tic-Tac-Toe board">
          {board.map((cell, idx) => {
            const isWin = result.line?.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                className={`qb-ttt-cell ${isWin ? 'is-win' : ''}`}
                disabled={Boolean(cell) || isOver}
                onClick={() => tapCell(idx)}
                aria-label={`Square ${idx + 1} ${cell === 'X' ? 'Dino' : cell === 'O' ? 'Rocket' : 'empty'}`}
              >
                {cell === 'X' && <img src={DINO_IMG} alt="Dino" />}
                {cell === 'O' && <img src={rocketMark} alt="Rocket" />}
              </button>
            );
          })}
        </div>

        {isOver && (
          <button type="button" className="qb-mode-btn is-active" onClick={() => resetBoard(opponent)}>
            🔄 Play Again!
          </button>
        )}
      </main>
    </div>
  );
}
