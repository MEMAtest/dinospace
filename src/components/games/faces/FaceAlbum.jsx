import { useRef, useState } from 'react';
import { Check, Play, Trash2, X } from 'lucide-react';

const DEAF = 700;
// His photos, big when he touches them. The bin asks once more, with a picture and not with words.
export default function FaceAlbum({ photos, onDrop }) {
  const [open, setOpen] = useState(null),
    [sure, setSure] = useState(false),
    asked = useRef(0),
    one = photos.find(({ id }) => id === open);
  const close = () => {
    setOpen(null);
    setSure(false);
  };
  return (
    <>
      <section className="ff-album" aria-label="My funny photos">
        {photos.length === 0 && (
          <p className="ff-none-yet">
            <i aria-hidden="true">📷</i>
            <span className="sr-only">No photos yet</span>
          </p>
        )}
        <ul>
          {photos.map(({ id, src, film }, i) => (
            <li key={id} style={{ '--turn': `${((i * 37) % 7) - 3}deg` }}>
              <button type="button" onClick={() => setOpen(id)} aria-label={`${film ? 'Film' : 'Photo'} ${i + 1}`}>
                <img src={src} alt="" draggable={false} />
                {film && <Play aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </section>
      {one && (
        <div className="ff-big" role="group" aria-label="One photo">
          {one.film ? (
            <video src={one.film} poster={one.src} autoPlay loop muted playsInline data-going={sure || undefined} />
          ) : (
            <img src={one.src} alt="" draggable={false} data-going={sure || undefined} />
          )}
          {/* The yes is on the other side, and deaf at first: a finger that taps the bin twice throws nothing away. */}
          <div data-sure={sure || undefined}>
            <button
              type="button"
              onClick={() => {
                if (!sure || Date.now() - asked.current > DEAF) close();
              }}
              aria-label={sure ? 'Keep the photo' : 'Close'}
              className="ff-close"
            >
              <X aria-hidden="true" />
            </button>
            {sure ? (
              <button
                type="button"
                className="ff-yes"
                onClick={() => {
                  if (Date.now() - asked.current < DEAF) return;
                  onDrop(one.id);
                  close();
                }}
                aria-label="Yes, throw it away"
              >
                <Trash2 aria-hidden="true" />
                <Check aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="ff-bin"
                onClick={() => {
                  asked.current = Date.now();
                  setSure(true);
                }}
                aria-label="Throw this photo away"
              >
                <Trash2 aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
