import { createElement, useMemo, useState } from 'react';
import { ArrowLeft, Building2, Car, Cat, Heart, LayoutGrid, Mountain, Play, Plus, Trash2 } from 'lucide-react';
import { PLAYERS } from '../../../../data/players.js';
import { worldArt } from './blockCatalog.js';
import { kindOf } from './blockNames.js';
import { currentId, onShelf } from './blockStore.js';
import './blockGallery.css';

const KINDS = [
  ['all', LayoutGrid, 'All'],
  ['vehicle', Car, 'Vehicles'],
  ['building', Building2, 'Buildings'],
  ['creature', Cat, 'Creatures'],
  ['world', Mountain, 'Worlds'],
];

// One thing somebody made. Its picture opens it; the heart, or the bin when the shelf is full, is beside its name.
function Made({ id, item, img, latest, mine, full, armed, onLook, onGo, onHeart, onBin }) {
  return (
    <li className="bg-made" data-latest={latest || undefined} data-armed={armed || undefined}>
      <button type="button" className="bg-look" aria-label={`Look at ${item.name}`} onClick={() => onLook(id)}>
        <span className="bg-scene" style={{ backgroundImage: `url(${worldArt(item.cover?.w ?? item.world)})` }}>
          {img && <img src={img} alt="" draggable={false} />}
        </span>
      </button>
      <div className="bg-line">
        <b>{item.name}</b>
        {latest && !full && (
          <button type="button" className="bg-go" aria-label={`Go on with ${item.name}`} onClick={() => onGo(id)}>
            <Play aria-hidden="true" />
          </button>
        )}
        {mine && !full && (
          <button
            type="button"
            className="bg-heart"
            aria-label={`I love ${item.name}`}
            aria-pressed={Boolean(item.heart)}
            onClick={() => onHeart(id)}
          >
            <Heart aria-hidden="true" />
          </button>
        )}
        {mine && full && (
          <button
            type="button"
            className="bg-bin"
            aria-label={armed ? 'Yes, throw it away' : `Throw away ${item.name}`}
            onClick={() => onBin(id)}
          >
            <Trash2 aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}

// Everything the two boys have made. `owner` is whose shelf this is; on his brother's he can look and play.
export default function BlockGallery({
  playerId,
  owner,
  shelf,
  thumbs,
  full,
  kind,
  onKind,
  onOwner,
  onNew,
  onLook,
  onGo,
  onHeart,
  onBin,
  onArm,
  onClose,
}) {
  const [armed, setArmed] = useState(null); // { id, at }: he has tapped its bin once
  const mine = owner === playerId;
  const all = useMemo(() => onShelf(shelf).map((item) => ({ ...item, kind: kindOf(item.blocks) })), [shelf]);
  const shown = all.filter((item) => kind === 'all' || (kind === 'heart' ? item.heart : item.kind === kind));
  const has = (id) => id === 'all' || all.some((item) => item.kind === id);
  const hearts = all.some((item) => item.heart);
  return (
    <section className="bg" role="dialog" aria-modal="true" aria-label="My creations" data-full={full || undefined}>
      <header className="bg-top">
        <button type="button" className="bg-round" aria-label="Back" onClick={onClose}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1>My creations</h1>
        <div className="bg-who" role="group" aria-label="Whose">
          {PLAYERS.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === owner} onClick={() => onOwner(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
        <button type="button" className="bg-new" aria-label="New build" disabled={full} onClick={onNew}>
          <Plus aria-hidden="true" />
          <b>New build</b>
        </button>
      </header>
      <div className="bg-kinds" role="group" aria-label="What kind">
        {KINDS.map(([id, icon, word]) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            aria-label={word}
            data-kind={id}
            disabled={!has(id)}
            onClick={() => onKind(id)}
          >
            {createElement(icon, { 'aria-hidden': true })}
            <b>{word}</b>
          </button>
        ))}
        <button
          type="button"
          className="is-heart"
          aria-pressed={kind === 'heart'}
          aria-label="The ones with a heart"
          disabled={!hearts}
          onClick={() => onKind('heart')}
        >
          <Heart aria-hidden="true" />
        </button>
      </div>
      <ul className="bg-list" key={`${owner}-${kind}`}>
        {shown.map(({ id, ...item }) => (
          <Made
            key={id}
            {...{ id, item, mine, full, onLook, onGo, onHeart }}
            img={thumbs[`${owner}:${id}`]}
            latest={mine && id === currentId(shelf) && item.world === shelf.world}
            armed={armed?.id === id}
            onBin={() => {
              if (armed?.id === id) {
                if (performance.now() - armed.at < 450) return; // two quick taps are only one
                setArmed(null);
                onBin(id);
              } else {
                setArmed({ id, at: performance.now() });
                onArm();
              }
            }}
          />
        ))}
        {!all.length && (
          <li className="bg-none">
            <img src="/art/blocks/home-mine.webp" alt="" draggable={false} />
            {mine && (
              <button type="button" className="bg-new" onClick={onNew}>
                <Plus aria-hidden="true" />
                <b>New build</b>
              </button>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}
