import { useCallback, useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import { createChessGame, legalMovesFrom, listLegalMoves } from '../../data/chessGameRules.js';
import { PieceMark } from './ChessGame.jsx';
import './quickBoard.css';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];
const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function chooseBotMove(game, level) {
  const moves = listLegalMoves(game);
  if (!moves.length) return null;
  if (level === 'easy') {
    const captures = moves.filter((m) => m.captured);
    if (captures.length && Math.random() < 0.55) return captures[Math.floor(Math.random() * captures.length)];
    return moves[Math.floor(Math.random() * moves.length)];
  }
  let best = moves[0];
  let bestScore = -999;
  for (const m of moves) {
    let score = Math.random() * 0.4;
    if (m.captured) score += (PIECE_VAL[m.captured] || 1) * 3;
    if (m.san?.includes('#')) score += 100;
    else if (m.san?.includes('+')) score += 2.5;
    if (['d4', 'e4', 'd5', 'e5'].includes(m.to)) score += 0.9;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export default function QuickChess({
  onBack, onOpenLessons, playSfx, soundOn = true, onToggleSound, onCelebrate, onPhaseChange,
}) {
  const [moves, setMoves] = useState([]);
  const [opponent, setOpponent] = useState('bot'); // 'bot' | 'friend'
  const [aiLevel, setAiLevel] = useState('easy'); // 'easy' | 'smart'
  const [selected, setSelected] = useState(null);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  const game = useMemo(() => {
    const g = createChessGame();
    for (const m of moves) {
      try { g.move(m); } catch { /* ignore */ }
    }
    return g;
  }, [moves]);

  const turn = game.turn(); // 'w' | 'b'
  const inCheck = game.inCheck();
  const isOver = game.isGameOver();
  const thinking = opponent === 'bot' && turn === 'b' && !isOver;
  const lastMove = moves.length ? moves[moves.length - 1] : null;

  const statusText = useMemo(() => {
    if (game.isCheckmate()) return turn === 'w' ? '🏆 Black wins by Checkmate!' : '🏆 White wins by Checkmate!';
    if (game.isStalemate()) return '🤝 Draw by Stalemate!';
    if (game.isDraw()) return '🤝 Draw!';
    if (thinking) return '🤖 Computer is thinking…';
    const side = turn === 'w' ? 'White' : opponent === 'bot' ? 'Computer (Black)' : 'Black';
    return `${side}’s turn${inCheck ? ' · Check!' : ''}`;
  }, [game, turn, thinking, opponent, inCheck]);

  const legalTargets = useMemo(() => {
    if (!selected || isOver) return new Set();
    return new Set(legalMovesFrom(game, selected).map((m) => m.to));
  }, [game, selected, isOver]);

  const resetGame = useCallback((nextOpponent = opponent) => {
    setOpponent(nextOpponent);
    setMoves([]);
    setSelected(null);
    playSfx?.('pop');
  }, [opponent, playSfx]);

  const handleUndo = () => {
    if (thinking || !moves.length) return;
    const drop = opponent === 'bot' && moves.length >= 2 ? 2 : 1;
    setMoves((prev) => prev.slice(0, -drop));
    setSelected(null);
    playSfx?.('tap');
  };

  // Trigger computer move when it's Black's turn in vs-Computer mode
  useEffect(() => {
    if (!thinking) return undefined;
    const timer = setTimeout(() => {
      const move = chooseBotMove(game, aiLevel);
      if (move) {
        setMoves((prev) => [...prev, { from: move.from, to: move.to, promotion: move.promotion || 'q' }]);
        playSfx?.('chess-move');
      }
    }, 420);
    return () => clearTimeout(timer);
  }, [thinking, game, aiLevel, playSfx]);

  const tapSquare = (sq) => {
    if (thinking || isOver) return;
    const piece = game.get(sq);
    if (selected && legalTargets.has(sq)) {
      const nextMove = { from: selected, to: sq, promotion: 'q' };
      const test = createChessGame();
      for (const m of moves) test.move(m);
      const moved = test.move(nextMove);
      if (moved) {
        setMoves((prev) => [...prev, nextMove]);
        setSelected(null);
        playSfx?.('chess-move');
        if (test.isCheckmate()) {
          playSfx?.('success');
          onCelebrate?.('Checkmate! Brilliant chess!', 8, 120, 'chess');
        }
        return;
      }
    }

    if (piece && piece.color === turn) {
      setSelected(sq === selected ? null : sq);
      playSfx?.('tap');
    } else {
      setSelected(null);
    }
  };

  return (
    <div className="qb-game">
      <header className="qb-header">
        <GameBackButton label="Back" onClick={() => onBack?.()} />
        <span className="qb-title">♟️ Chess</span>
        <div className="qb-actions">
          <button type="button" className="qb-pill" onClick={onOpenLessons}>📚 Piece Lessons</button>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <div className="qb-mode-bar" role="group" aria-label="Chess game mode">
        <button type="button" className={`qb-mode-btn ${opponent === 'bot' ? 'is-active' : ''}`} onClick={() => resetGame('bot')}>
          🤖 vs Computer
        </button>
        <button type="button" className={`qb-mode-btn ${opponent === 'friend' ? 'is-active' : ''}`} onClick={() => resetGame('friend')}>
          👥 2 Players
        </button>
        {opponent === 'bot' && (
          <button type="button" className="qb-pill" onClick={() => setAiLevel((l) => (l === 'easy' ? 'smart' : 'easy'))}>
            {aiLevel === 'easy' ? '🐢 Easy Bot' : '🚀 Smart Bot'}
          </button>
        )}
        <button type="button" className="qb-pill" onClick={handleUndo} disabled={!moves.length || thinking}>↩ Undo</button>
        <button type="button" className="qb-pill" onClick={() => resetGame(opponent)}>🔄 New Game</button>
      </div>

      <main className="qb-main">
        <div className="qb-status" role="status">{statusText}</div>
        <div className="qb-chess-board" role="grid" aria-label="Chessboard">
          {RANKS.map((rank, rIdx) => FILES.map((file, fIdx) => {
            const sq = `${file}${rank}`;
            const piece = game.get(sq);
            const isLight = (rIdx + fIdx) % 2 === 0;
            const isSel = selected === sq;
            const isLegal = legalTargets.has(sq);
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isKingCheck = inCheck && piece?.type === 'k' && piece.color === turn;

            return (
              <button
                key={sq}
                type="button"
                className={[
                  'qb-sq',
                  isLight ? 'is-light' : 'is-dark',
                  isSel ? 'is-sel' : '',
                  isLast ? 'is-last' : '',
                  isKingCheck ? 'is-check' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => tapSquare(sq)}
                aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
              >
                {piece && <PieceMark piece={piece} />}
                {isLegal && <span className={`qb-dot ${piece ? 'is-cap' : ''}`} aria-hidden="true" />}
              </button>
            );
          }))}
        </div>
      </main>
    </div>
  );
}
