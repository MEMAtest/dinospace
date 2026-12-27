import { Library, Play, Square, Undo2 } from 'lucide-react';
import { useQuickTap } from '../../shared/useQuickTap.js';
import { COLOURS } from './tunesPlan.js';
import { STEPS, beatOf, isOff } from './studioPlan.js';
import { SOUND_WORD } from './tunesWords.js';
import { Pic } from './MusicPickers.jsx';

export function BeatButton({ beat, onClick }) {
  const now = beatOf(beat);
  return (
    <button
      type="button"
      className="mp-tool mp-beat"
      data-tell="beat"
      aria-label={now ? `${now.word}. Change it` : 'Pick a beat'}
      onClick={onClick}
    >
      <Pic id={now?.art ?? 'drum'} />
      <b aria-hidden="true">Beat</b>
    </button>
  );
}
// Everything he needs to make a song, and the light that runs along it.
export function StudioBar({ studio, voice, onBeat, onRecord, onGo, onShelf, onUndo }) {
  const { song, now, canUndo, empty } = studio,
    notes = song.parts[voice] ?? [],
    goTap = useQuickTap(onGo),
    recordTap = useQuickTap(onRecord);
  return (
    <div className="mp-studio">
      <div className="mp-tools">
        <BeatButton beat={song.beat} onClick={onBeat} />
        <button
          type="button"
          className="mp-tool mp-go"
          data-tell="go"
          data-on={now.on || undefined}
          aria-label={now.on ? 'Stop' : 'Play my song'}
          {...goTap}
        >
          {now.on ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
          <b aria-hidden="true">{now.on ? 'Stop' : 'Go'}</b>
        </button>
        <button
          type="button"
          className="mp-record"
          data-tell="record"
          data-on={now.recording || undefined}
          data-ready={(now.armed && !now.recording) || undefined}
          data-first={(empty && !now.on) || undefined}
          aria-label={now.armed ? 'Finish recording' : `Record the ${SOUND_WORD[voice].toLowerCase()}`}
          {...recordTap}
        >
          <i aria-hidden="true">{now.count || ''}</i>
        </button>
        <button
          type="button"
          className="mp-tool"
          data-tell="undo"
          disabled={!canUndo || now.armed}
          aria-label="Undo"
          onClick={onUndo}
        >
          <Undo2 aria-hidden="true" />
          <b aria-hidden="true">Undo</b>
        </button>
        <button type="button" className="mp-tool" data-tell="shelf" aria-label="My songs" onClick={onShelf}>
          <Library aria-hidden="true" />
          <b aria-hidden="true">Songs</b>
        </button>
      </div>
      <div className="mp-line" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, i) => (
          <i key={i} data-now={(now.on && !now.count && now.step === i) || undefined} data-strong={i % 4 === 0 || undefined}>
            {notes
              .filter(([step]) => step === i)
              .slice(0, 3)
              .map(([, key]) => (
                <u key={key} style={{ background: COLOURS[key] }} />
              ))}
          </i>
        ))}
      </div>
    </div>
  );
}
// Tap an animal and it goes to sleep; tap again and it wakes up.
export function Players({ spots, song, onTap }) {
  return (
    <div className="mp-players" data-tell="band">
      {spots
        .filter(({ id }) => song.parts[id])
        .map(({ id, left, width }) => (
          <button
            key={id}
            type="button"
            data-off={isOff(song, id) || undefined}
            aria-label={
              isOff(song, id) ? `Wake up the ${SOUND_WORD[id].toLowerCase()}` : `Give the ${SOUND_WORD[id].toLowerCase()} a rest`
            }
            style={{ left: `${left * 100}%`, width: `${width * 100}%` }}
            onClick={() => onTap(id)}
          >
            {isOff(song, id) && <b aria-hidden="true">z z</b>}
          </button>
        ))}
    </div>
  );
}
