import { useEffect, useRef } from 'react';
import DiceArt from '../memory/DiceArt.jsx';
import { picture } from './facePictures.js';
import { rowOf } from './facesPlan.js';
import { NAMES } from './faceWords.js';

// Everybody he can be, in one row that he pushes along with his finger. The dice stay where they are.
export default function FaceRow({ toy, who, coming, onWear, onRoll }) {
  const row = useRef(null);
  // The one he has on is always to be seen, also when the dice have chosen it.
  useEffect(() => {
    const box = row.current,
      one = box?.querySelector(`[data-id="${who}"]`);
    if (!one) return;
    const left = one.offsetLeft - box.offsetLeft,
      hidden = left < box.scrollLeft + 20 || left + one.offsetWidth > box.scrollLeft + box.clientWidth - 20;
    if (hidden) box.scrollTo({ left: left - (box.clientWidth - one.offsetWidth) / 2, behavior: 'smooth' });
  }, [toy, who]);
  return (
    <div className="ff-bar ff-panel">
      <div ref={row} className="ff-strip" role="group" aria-label="Who do you want to be?">
        {rowOf(toy).map(({ id, kind }) => (
          <button
            key={id}
            type="button"
            data-id={id}
            data-kind={kind}
            data-coming={(coming === id && who === id) || undefined}
            aria-pressed={who === id}
            onClick={() => onWear(id)}
            aria-label={NAMES[id]}
          >
            <img src={picture(`who-${id}`)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <button type="button" className="ff-dice" onClick={onRoll} aria-label="Surprise me">
        <DiceArt />
      </button>
    </div>
  );
}
