import { useEffect, useRef, useState } from 'react';
import { NotebookPen, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { trapTab } from '../../shared/trapTab.js';
import { pictureOf, shelfOf, titleOf } from './storyPlan.js';

const Still = ({ story }) => (
  <span className="sm-still" style={story.place ? { backgroundImage: `url(${pictureOf('place', story.place)})` } : undefined}>
    <img src={pictureOf('hero', story.hero, story.colour)} alt="" draggable={false} />
  </span>
);
// Every film he made. The bin wants two taps, and so does a new film while a story is
// half made. The second tap must come after a breath: a small child taps everything twice.
const BREATH = 900;
export default function FilmShelf({ save, onNew, onCarryOn, onOpen, onBin, onArm, onDesk, onClose, crammed }) {
  const [armed, setArmed] = useState(null),
    last = useRef(0);
  // He changed his mind: after a while the bin is only a bin again.
  useEffect(() => {
    if (armed === null) return undefined;
    const job = setTimeout(() => setArmed(null), 7000);
    return () => clearTimeout(job);
  }, [armed]);
  const twice = (what, run) => (event) => {
    const early = event.timeStamp - last.current < BREATH;
    last.current = event.timeStamp;
    if (armed !== what) {
      setArmed(what);
      onArm(what);
    } else if (!early) {
      setArmed(null);
      run();
    }
  };
  const halfMade = Boolean(save.draft.hero);
  return (
    <div
      className="sm-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="My films"
      onKeyDown={(event) => {
        trapTab(event);
        if (event.key === 'Escape') onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <button type="button" className="sm-close" autoFocus aria-label="Close" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
      <div className="sm-films" data-crammed={crammed || undefined}>
        {crammed && (
          <p className="sm-crammed" role="status">
            <Trash2 aria-hidden="true" /> Your shelf is full. Throw one away first!
          </p>
        )}
        <button
          type="button"
          className="sm-film is-new"
          data-armed={armed === 'new' || undefined}
          onClick={halfMade && !crammed ? twice('new', onNew) : onNew}
        >
          <Plus aria-hidden="true" />
          <b>New film</b>
        </button>
        {halfMade && (
          <button type="button" className="sm-film is-draft" data-beat={armed === 'new' || undefined} onClick={onCarryOn}>
            <Still story={save.draft} />
            <i aria-hidden="true">
              <Pencil />
            </i>
            <b>Carry on</b>
          </button>
        )}
        {shelfOf(save).map(({ id, ...story }) => (
          <div key={id} className="sm-mine" data-armed={armed === id || undefined}>
            <button type="button" className="sm-film" aria-label={`Watch ${titleOf(story)}`} onClick={() => onOpen(id)}>
              <Still story={story} />
              <i aria-hidden="true">
                <Play />
              </i>
              <b>{titleOf(story)}</b>
            </button>
            <button
              type="button"
              className="sm-bin"
              aria-label={armed === id ? 'Yes, throw it away' : `Throw away ${titleOf(story)}`}
              onClick={twice(id, () => onBin(id))}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        ))}
        {onDesk && (
          <button type="button" className="sm-film is-desk" onClick={onDesk}>
            <NotebookPen aria-hidden="true" />
            <b>Writing desk</b>
          </button>
        )}
      </div>
    </div>
  );
}
