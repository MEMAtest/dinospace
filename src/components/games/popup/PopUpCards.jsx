// The pop-up books on the shelf of Storybook Studio.
import { useState } from 'react';
import { bookOf, endsOf, readShelf, TALES } from './popPlan.js';
import './popUpCards.css';

const src = (pic) => (pic[0] === '@' ? `/art/things/${pic.slice(1)}.webp` : `/art/story/${pic}.webp`);
export function PopUpCards({ playerId, onOpen }) {
  const [shelf] = useState(() => readShelf(playerId));
  return (
    <>
      <h2 className="pick-book">Pop-up stories</h2>
      <section className="stories-focus-library pc-row" aria-label="Pop-up stories">
        {TALES.map((tale) => {
          const all = endsOf(tale).length,
            { ends } = bookOf(shelf, tale.id),
            begun = shelf.open?.id === tale.id;
          return (
            <button
              key={tale.id}
              type="button"
              className="pc-card"
              style={{ '--paint': tale.cover.paint }}
              aria-label={`${begun ? 'Carry on with' : 'Open'} ${tale.title}. ${ends.length} of ${all} endings found`}
              onClick={() => onOpen(tale.id)}
            >
              <span className="pc-scene" style={{ backgroundImage: `url(/art/story/place-${tale.cover.place}.webp)` }}>
                <i aria-hidden="true" />
                <img src={src(tale.cover.pic)} alt="" draggable={false} />
              </span>
              <strong>{tale.title}</strong>
              <span className="pc-stars" aria-hidden="true">
                {Array.from({ length: all }, (_, i) => (
                  <svg key={i} viewBox="0 0 48 48" data-on={i < ends.length || undefined}>
                    <path d="M24 3 L30 17 L45 18.5 L33.5 28.5 L37 43.5 L24 35.5 L11 43.5 L14.5 28.5 L3 18.5 L18 17 Z" />
                  </svg>
                ))}
              </span>
            </button>
          );
        })}
      </section>
    </>
  );
}
