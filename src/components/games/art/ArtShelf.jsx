import { useEffect, useRef } from 'react';
import { ArrowLeft, Images, Star } from 'lucide-react';
import { COLOURING_PICTURES } from '../../../data/colouringPictures.js';
import { PICTURE_IDS } from '../../../data/studioPaper.js';
import { Thumb } from '../StudioBits.jsx';
import { lifeOf } from './artLands.js';
import { nextWish } from './artWishes.js';
import { faceOf, sampleOf } from './wishFace.js';

// The pictures to paint, or the wishes of his friends.
export default function ArtShelf({ art, wishes, wish, done, woke, tab, glowTab, onTab, onPicture, onWish, onBack }) {
  const list = useRef(null),
    next = nextWish(wishes, done);
  useEffect(() => {
    list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab, wish]);
  return (
    <nav className="studio-shelf" aria-label="Pictures">
      <div className="studio-tabs">
        <button type="button" className="studio-back" aria-label="Go back" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          className="studio-tab"
          data-tab="pictures"
          aria-label="My pictures"
          aria-pressed={tab === 'pictures'}
          onClick={() => onTab('pictures')}
        >
          <Images aria-hidden="true" />
        </button>
        <button
          type="button"
          className="studio-tab"
          data-tab="wishes"
          aria-label="Wishes"
          aria-pressed={tab === 'wishes'}
          data-glow={glowTab || undefined}
          onClick={() => onTab('wishes')}
        >
          <img src={faceOf((next ?? wishes[0]).who)} alt="" />
          <Star className="tab-star" aria-hidden="true" />
        </button>
      </div>
      <div ref={list} className="studio-pictures" key={tab}>
        {tab === 'pictures'
          ? PICTURE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                data-sheet={id}
                data-ground={id === 'blank' ? undefined : lifeOf(id).land}
                aria-label={COLOURING_PICTURES[id]?.label || 'Blank paper'}
                aria-pressed={!wish && id === art.template}
                onClick={() => onPicture(id)}
              >
                <Thumb picture={COLOURING_PICTURES[id]} sheet={art.sheets[id]} />
                {woke.includes(id) && <Star className="won-star" aria-hidden="true" />}
              </button>
            ))
          : wishes.map((one) => (
              <button
                key={one.id}
                type="button"
                className="wish-card"
                data-wish={one.id}
                data-ground={lifeOf(one.picture).land}
                aria-label={one.say}
                aria-pressed={wish?.id === one.id}
                data-glow={(!wish && one.id === next?.id) || undefined}
                onClick={() => onWish(one)}
              >
                <Thumb picture={COLOURING_PICTURES[one.picture]} sheet={sampleOf(one)} />
                <img className="wish-face" src={faceOf(one.who)} alt="" />
                {done.includes(one.id) && <Star className="won-star" aria-hidden="true" />}
              </button>
            ))}
      </div>
    </nav>
  );
}
