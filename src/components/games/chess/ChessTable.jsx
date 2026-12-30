import { useEffect, useRef } from 'react';
import { Crown, Home, Lightbulb, Play, Undo2 } from 'lucide-react';
import OwlTalk from '../../shared/OwlTalk.jsx';
import SideCard from '../../shared/fine/SideCard.jsx';

const MEN = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' };
const takenBy = (side, lost, pictures) =>
  (lost?.[side === 'w' ? 'b' : 'w'] ?? []).map((kind, i, all) => (
    <img key={`${kind}-${i}`} src={pictures[kind]} alt="" draggable={false} data-new={kind !== all[i - 1] || undefined} />
  ));
// The moves so far, written the way grown-ups write them, with little pictures for the pieces.
function Moves({ said }) {
  const list = useRef(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [said]);
  const show = (one) =>
    one && (
      <span data-last={one === said.at(-1) || undefined}>
        {MEN[one.text[0]] ? (
          <>
            <i aria-hidden="true">{MEN[one.text[0]]}</i>
            {one.text.slice(1)}
          </>
        ) : (
          one.text
        )}
      </span>
    );
  return (
    <ol className="ct-moves" ref={list} aria-label="The moves">
      {Array.from({ length: Math.ceil(said.length / 2) }, (_, n) => (
        <li key={n}>
          <em>{n + 1}.</em>
          {show(said[n * 2])}
          {show(said[n * 2 + 1])}
        </li>
      ))}
    </ol>
  );
}

// Everything around the board stands on one card.
export default function ChessTable({
  ui,
  mode,
  level,
  pictures,
  me,
  them,
  names,
  onUndo,
  onHint,
  onKeep,
  onAgain,
  onHome,
  onOwl,
}) {
  const { owl, turn, lost, back, end, how, thinking } = ui,
    guided = mode.who === 'dino' && mode.help;
  return (
    <>
      <SideCard
        icon={<Crown aria-hidden="true" />}
        title="Chess"
        note={mode.who === 'dino' ? level : 'Two players'}
        ask={Boolean(owl?.ask)}
        owl={guided}
        players={[
          {
            side: 'b',
            name: names[1],
            face: them,
            now: turn === 2 && !end && !owl?.ask,
            thinking: thinking && mode.who === 'dino',
            extra: takenBy('b', lost, pictures),
            extraName: 'Pieces taken',
          },
          {
            side: 'w',
            name: names[0],
            face: me,
            now: turn === 1 && !end,
            extra: takenBy('w', lost, pictures),
            extraName: 'Pieces taken',
          },
        ]}
      >
        <Moves said={ui.said ?? []} />
        {(guided || owl) && !end && <OwlTalk picture={pictures.owl} owl={owl} onOwl={onOwl} onBack={onUndo} onKeep={onKeep} />}
        <nav className="ct-tools" aria-label="Help">
          <button type="button" onClick={onUndo} disabled={!back || Boolean(end)} aria-label="Take the move back">
            <Undo2 aria-hidden="true" />
            Undo
          </button>
          {mode.who === 'dino' && !guided && (
            <button
              type="button"
              className="ct-hint"
              onClick={onHint}
              disabled={turn !== 1 || Boolean(end)}
              aria-label="Show me a good move"
            >
              <Lightbulb aria-hidden="true" />
              Hint
            </button>
          )}
        </nav>
      </SideCard>
      {end && (
        <section className="ct-end" data-how={how} aria-label="The game is over">
          <img src={turn === 2 ? them : me} alt="" draggable={false} />
          {how === 'draw' && <img src={them} alt="" draggable={false} />}
          <h2>{how === 'draw' ? 'A draw!' : turn === 1 ? `${names[0]} wins!` : `${names[1]} wins!`}</h2>
          <button type="button" className="ct-again" data-keep-going="round" onClick={onAgain}>
            <Play aria-hidden="true" />
            Play again
          </button>
          <button type="button" className="ct-home" onClick={onHome} aria-label="Choose another game">
            <Home aria-hidden="true" />
          </button>
        </section>
      )}
    </>
  );
}
