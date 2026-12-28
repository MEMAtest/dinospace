import { useEffect, useState } from 'react';
import { PLACES, PLACE_IDS, isOpen } from './eaglePlan.js';
import { NAME, PLACE_NAME } from './eagleWords.js';

// All the animals that he has found, place by place. The others are only shadows.
export default function EagleAlbum({ save, world, onMeet }) {
  const [place, setPlace] = useState(PLACE_IDS[0]),
    [faces, setFaces] = useState({});
  useEffect(() => {
    let on = true;
    // One picture at a time, so that turning a page is quick.
    const list = PLACES[place].filter((id) => !faces[id]);
    if (!list.length) return undefined;
    const timer = setTimeout(() => {
      if (on && world.current) setFaces((old) => ({ ...old, [list[0]]: world.current.picture(list[0], 260) }));
    }, 16);
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [faces, place, world]);
  return (
    <div className="ea-album">
      <nav className="ea-tabs" aria-label="Places">
        {PLACE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === place}
            data-shut={!isOpen(save, id) || undefined}
            onClick={() => setPlace(id)}
            aria-label={PLACE_NAME[id]}
          >
            <img src={`/art/eagle/${id}.webp`} alt="" draggable={false} />
          </button>
        ))}
      </nav>
      <div className="ea-page" data-n={PLACES[place].length} style={{ '--view': `url(/art/eagle/${place}.webp)` }}>
        {PLACES[place].map((id) => (
          <button
            key={id}
            type="button"
            data-seen={Boolean(save.seen[id]) || undefined}
            onClick={() => onMeet(id)}
            aria-label={save.seen[id] ? NAME[id] : 'Not found yet'}
          >
            {faces[id] && <img src={faces[id]} alt="" draggable={false} />}
          </button>
        ))}
      </div>
    </div>
  );
}
