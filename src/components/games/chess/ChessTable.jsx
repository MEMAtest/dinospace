import { Home, Lightbulb, Play, Undo2 } from 'lucide-react';
import OwlTalk from '../../shared/OwlTalk.jsx';
import './chessTable.css';

// Everything around the wooden board: who plays, what has been taken, and the owl who helps.
function Player({ side, name, face, lost, now, thinking, pictures }) {
  const other = side === 'w' ? 'b' : 'w';
  return (
    <section className="ct-player" data-side={side} data-now={now || undefined} aria-label={`${name}${now ? ', plays now' : ''}`}>
      <span className="ct-face">
        {face && <img src={face} alt="" draggable={false} />}
        {pictures[`${side}k`] && <img className="ct-king" src={pictures[`${side}k`]} alt="" draggable={false} />}
      </span>
      <b>{name}</b>
      {thinking && (
        <i className="ct-dots" aria-label="is thinking">
          <u />
          <u />
          <u />
        </i>
      )}
      <span className="ct-taken" aria-label={`${lost?.[other]?.length ?? 0} pieces taken`}>
        {(lost?.[other] ?? []).map((kind, i, all) => (
          <img key={`${kind}-${i}`} src={pictures[kind]} alt="" draggable={false} data-new={kind !== all[i - 1] || undefined} />
        ))}
      </span>
    </section>
  );
}

export default function ChessTable({ ui, mode, pictures, me, them, names, onUndo, onHint, onKeep, onAgain, onHome, onOwl }) {
  const { owl, turn, lost, back, end, how, thinking } = ui,
    guided = mode.who === 'dino' && mode.help;
  return (
    <>
      <div className="ct-side ct-left">
        <Player
          side="b"
          name={names[1]}
          face={them}
          lost={lost}
          now={turn === 2 && !end && !owl?.ask}
          thinking={thinking && mode.who === 'dino'}
          pictures={pictures}
        />
        <Player side="w" name={names[0]} face={me} lost={lost} now={turn === 1 && !end} pictures={pictures} />
      </div>
      <div className="ct-side ct-right" data-ask={owl?.ask || undefined}>
        {!end && (
          <nav className="ct-tools" aria-label="Help">
            <button type="button" onClick={onUndo} disabled={!back} aria-label="Take the move back">
              <Undo2 aria-hidden="true" />
            </button>
            {mode.who === 'dino' && !guided && (
              <button type="button" className="ct-hint" onClick={onHint} disabled={turn !== 1} aria-label="Show me a good move">
                <Lightbulb aria-hidden="true" />
              </button>
            )}
          </nav>
        )}
        {(guided || owl) && !end && <OwlTalk picture={pictures.owl} owl={owl} onOwl={onOwl} onBack={onUndo} onKeep={onKeep} />}
      </div>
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
