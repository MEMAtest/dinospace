import { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';

// His photos, big when he touches them. The bin asks once more, with a picture and not with words.
export default function FaceAlbum({ photos, onDrop }) {
  const [open, setOpen] = useState(null),
    [sure, setSure] = useState(false),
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
          {photos.map(({ id, src }, i) => (
            <li key={id} style={{ '--turn': `${((i * 37) % 7) - 3}deg` }}>
              <button type="button" onClick={() => setOpen(id)} aria-label={`Photo ${i + 1}`}>
                <img src={src} alt="" draggable={false} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {one && (
        <div className="ff-big" role="group" aria-label="One photo">
          <img src={one.src} alt="" draggable={false} data-going={sure || undefined} />
          <div>
            <button type="button" onClick={close} aria-label={sure ? 'Keep the photo' : 'Close'} className="ff-close">
              <X aria-hidden="true" />
            </button>
            {sure ? (
              <button
                type="button"
                className="ff-yes"
                onClick={() => {
                  onDrop(one.id);
                  close();
                }}
                aria-label="Yes, throw it away"
              >
                <Trash2 aria-hidden="true" />
                <Check aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="ff-bin" onClick={() => setSure(true)} aria-label="Throw this photo away">
                <Trash2 aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
