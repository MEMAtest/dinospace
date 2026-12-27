import { useState } from 'react';
import { Plus, Trash2, VolumeX, X } from 'lucide-react';
import { trapTab } from '../../shared/trapTab.js';
import { SOUNDS, TUNE_SOUNDS } from './tunesPlan.js';
import { BEATS, shelfOf } from './studioPlan.js';
import { SOUND_WORD } from './tunesWords.js';

export const Tool = ({ id }) => <img src={`/art/instruments/${id}.webp`} alt="" draggable={false} />;
export const Pic = ({ id }) => <img src={`/art/things/${id}.webp`} alt="" draggable={false} />;

function Sheet({ label, onClose, children }) {
  return (
    <div
      className="mp-sheet"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onKeyDown={(event) => {
        trapTab(event);
        if (event.key === 'Escape') onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <button type="button" className="mp-close" autoFocus aria-label="Close" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
      <div className="mp-cards" onClick={(event) => event.target === event.currentTarget && onClose()}>
        {children}
      </div>
    </div>
  );
}
export function InstrumentPicker({ now, tunes, parts = {}, onPick, onClose }) {
  return (
    <Sheet label="Instruments" onClose={onClose}>
      {(tunes ? TUNE_SOUNDS : SOUNDS).map((id) => (
        <button
          key={id}
          type="button"
          className="mp-card"
          aria-current={now === id}
          data-part={Boolean(parts[id]) || undefined}
          onClick={() => onPick(id)}
        >
          <Tool id={id} />
          <b>{SOUND_WORD[id]}</b>
        </button>
      ))}
    </Sheet>
  );
}
export function BeatPicker({ now, onPick, onClose }) {
  return (
    <Sheet label="Beats" onClose={onClose}>
      {BEATS.map((beat) => (
        <button key={beat.id} type="button" className="mp-card" aria-current={now === beat.id} onClick={() => onPick(beat)}>
          <Pic id={beat.art} />
          <b>{beat.word}</b>
        </button>
      ))}
      <button type="button" className="mp-card" aria-current={!now} onClick={() => onPick(null)}>
        <VolumeX aria-hidden="true" />
        <b>No beat</b>
      </button>
    </Sheet>
  );
}
// Every song he made, with the instruments in it. The bin wants two taps.
export function MusicShelf({ save, onNew, onOpen, onBin, onArm, onClose }) {
  const [armed, setArmed] = useState(null);
  return (
    <Sheet label="My songs" onClose={onClose}>
      <button type="button" className="mp-card is-new" onClick={onNew}>
        <Plus aria-hidden="true" />
        <b>New song</b>
      </button>
      {shelfOf(save).map(({ id, parts, beat }, i) => {
        const who = Object.keys(parts),
          tune = BEATS.find((one) => one.id === beat);
        return (
          <div key={id} className="mp-mine" data-armed={armed === id || undefined}>
            <button
              type="button"
              className="mp-card"
              aria-label={`My song ${i + 1}: ${who.map((one) => SOUND_WORD[one]).join(', ')}`}
              aria-current={id === save.now}
              data-many={who.length > 1 || undefined}
              onClick={() => onOpen(id)}
            >
              <span>
                {who.slice(0, 4).map((one) => (
                  <Tool key={one} id={one} />
                ))}
              </span>
              {tune && <Pic id={tune.art} />}
            </button>
            <button
              type="button"
              className="mp-bin"
              aria-label={armed === id ? 'Yes, throw it away' : `Throw away song ${i + 1}`}
              onClick={() => {
                if (armed === id) onBin(id);
                else onArm();
                setArmed(armed === id ? null : id);
              }}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </Sheet>
  );
}
