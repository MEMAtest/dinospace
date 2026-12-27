import { useState } from 'react';
import { NotebookPen, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { trapTab } from '../../shared/trapTab.js';
import { pictureOf, shelfOf, titleOf } from './storyPlan.js';

const Still = ({ story }) => (
  <span className="sm-still" style={story.place ? { backgroundImage: `url(${pictureOf('place', story.place)})` } : undefined}>
    <img src={pictureOf('hero', story.hero, story.colour)} alt="" draggable={false} />
  </span>
);
// Every film he made. The bin wants two taps.
export default function FilmShelf({ save, onNew, onCarryOn, onOpen, onBin, onArm, onDesk, onClose }) {
  const [armed, setArmed] = useState(null);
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
      <div className="sm-films">
        <button type="button" className="sm-film is-new" onClick={onNew}>
          <Plus aria-hidden="true" />
          <b>New film</b>
        </button>
        {save.draft.hero && (
          <button type="button" className="sm-film is-draft" onClick={onCarryOn}>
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
              onClick={() => {
                if (armed === id) onBin(id);
                else onArm();
                setArmed(armed === id ? null : id);
              }}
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
