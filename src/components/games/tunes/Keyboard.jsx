import { useEffect, useRef } from 'react';
import { COLOURS, letterOf } from './tunesPlan.js';
import { DRUM_WORD } from './tunesWords.js';

// The big coloured keys. Every finger is followed on its own, so he can play
// two at once, or slide along.
export default function Keyboard({ keys, voice, song, big, want, down, quiet, onPress }) {
  const board = useRef(null),
    fingers = useRef(new Map()),
    drums = voice === 'drums',
    last = down.at(-1);
  const keyAt = ({ clientX, clientY }) => {
    const box = board.current.getBoundingClientRect(),
      // On a tall phone the drums stand in two rows.
      rows = board.current.lastElementChild.offsetTop > board.current.firstElementChild.offsetTop ? 2 : 1,
      across = Math.ceil(keys.length / rows),
      x = Math.floor(((clientX - box.left) / box.width) * across),
      y = rows === 2 && clientY > box.top + box.height / 2 ? 1 : 0;
    return clientY > box.top - 12 && x >= 0 && x < across ? (keys[y * across + x] ?? null) : null;
  };
  const touch = (event) => {
    if (event.pointerType === 'mouse' && event.button) return;
    event.preventDefault();
    const key = keyAt(event);
    if (key === null) return;
    try {
      board.current.setPointerCapture(event.pointerId);
    } catch {
      /* the finger has gone already */
    }
    fingers.current.set(event.pointerId, key);
    onPress(key, false);
  };
  const slide = (event) => {
    if (!fingers.current.has(event.pointerId)) return;
    const key = keyAt(event);
    if (key === null || key === fingers.current.get(event.pointerId)) return;
    fingers.current.set(event.pointerId, key);
    onPress(key, true);
  };
  const lift = (event) => fingers.current.delete(event.pointerId);
  useEffect(() => {
    const typed = (event) => {
      const n = Number(event.key) - 1;
      if (event.repeat || event.metaKey || event.ctrlKey || keys[n] === undefined || document.querySelector('.mp-sheet,.sh-help'))
        return;
      onPress(keys[n], false);
    };
    window.addEventListener('keydown', typed);
    return () => window.removeEventListener('keydown', typed);
  }, [keys, onPress]);

  return (
    <div
      className="mp-keys"
      ref={board}
      data-tell="keys"
      data-voice={voice}
      data-quiet={quiet || undefined}
      style={{ '--half': Math.ceil(keys.length / 2) }}
      role="group"
      aria-label={drums ? 'Drums' : 'Keys'}
      onPointerDown={touch}
      onPointerMove={slide}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      {keys.map((key) => {
        const hit = down.findLast((one) => one.key === key),
          name = drums ? DRUM_WORD[key] : `${letterOf(key, song)}${key === 7 ? ', high' : ''}`;
        return (
          <button
            key={key}
            type="button"
            className="mp-key"
            data-key={key}
            data-want={want === key || undefined}
            data-dim={(want !== undefined && want !== key) || undefined}
            style={{ '--c': COLOURS[key], '--n': key }}
            aria-label={name}
            onClick={(event) => {
              if (event.detail === 0) onPress(key, false);
            }}
          >
            <span key={hit?.id ?? 0} className={hit ? 'is-hit' : ''} data-last={hit && hit === last ? '' : undefined}>
              {drums ? <b aria-hidden="true">{big ? DRUM_WORD[key].split(' ')[0] : ''}</b> : big ? letterOf(key, song) : ''}
            </span>
          </button>
        );
      })}
    </div>
  );
}
