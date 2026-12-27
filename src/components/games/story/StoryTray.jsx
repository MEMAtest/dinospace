import { ArrowRight, Delete } from 'lucide-react';
import { ROWS } from '../magicwords/magicPlan.js';
import { TINTS, pictureOf, wordOf } from './storyPlan.js';

// The endings are long, so their pictures wear short names.
const SHORT = {
  cake: 'had cake',
  danced: 'danced',
  friends: 'made friends',
  home: 'flew home',
  ran: 'ran away',
  slept: 'fell asleep',
};
// Colours and sizes are shown on his own star.
const faceOf = (slot, id, hero = 'dragon', colour) =>
  slot === 'colour' ? pictureOf('hero', hero, id) : slot === 'size' ? pictureOf('hero', hero, colour) : pictureOf(slot, id);
// A finger must not leave a letter in focus, or the Enter key would press it again.
const letGo = (event) => event.preventDefault();
export function Tiles({ slot, list, now, hero, colour, onPick }) {
  return (
    <div
      className="sm-tiles"
      data-slot={slot}
      data-many={list.length > 8 || undefined}
      data-few={list.length < 7 || undefined}
      data-tell="tray"
      role="group"
      aria-label="Pictures"
    >
      {list.map((id) => (
        <button
          key={id}
          type="button"
          className="sm-tile"
          data-id={id}
          aria-current={now === id || undefined}
          onClick={() => onPick(id)}
        >
          <img
            src={faceOf(slot, id, hero, colour)}
            style={slot === 'colour' ? { background: `${TINTS[id]}40` } : undefined}
            alt=""
            draggable={false}
          />
          <b>{slot === 'ending' ? SHORT[id] : wordOf(id)}</b>
        </button>
      ))}
    </div>
  );
}
// Ten letters, for writing one word.
export function Letters({ keys, want, dim, wrong, upper, onKey }) {
  return (
    <div className="sm-keys" onMouseDown={letGo} data-tell="keys" role="group" aria-label="Letters">
      {keys.map((letter) => (
        <button
          key={letter}
          type="button"
          data-key={letter}
          data-want={want === letter || undefined}
          data-dim={(dim && want !== letter) || undefined}
          data-wrong={wrong?.letter === letter ? wrong.id % 2 : undefined}
          onClick={() => onKey(letter)}
        >
          {upper ? letter.toUpperCase() : letter}
        </button>
      ))}
    </div>
  );
}
// The whole keyboard, for his own sentence. Words the film set knows light up.
export function OwnPage({ text, parts, onKey, onSkip }) {
  const wake = parts.filter(({ hit }) => hit).length;
  return (
    <div className="sm-own">
      <div className="sm-board" onMouseDown={letGo} data-tell="keys" role="group" aria-label="Keyboard">
        {ROWS.map((row, i) => (
          <div key={i}>
            {row.map((letter) => (
              <button key={letter} type="button" data-key={letter} onClick={() => onKey(letter)}>
                {letter}
              </button>
            ))}
            {i === 2 && (
              <button type="button" className="is-wide" aria-label="Rub out" onClick={() => onKey('back')}>
                <Delete aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        <div>
          <button type="button" className="is-mark" aria-label="Exclamation mark" onClick={() => onKey('!')}>
            !
          </button>
          <button type="button" className="is-mark" aria-label="Question mark" onClick={() => onKey('?')}>
            ?
          </button>
          <button type="button" className="is-space" onClick={() => onKey(' ')}>
            space
          </button>
          <button
            type="button"
            className="is-skip"
            aria-label={text ? 'Leave this page out' : 'Go to the ending'}
            onClick={onSkip}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <span className="sr-only" role="status">
        {wake} magic words
      </span>
    </div>
  );
}
