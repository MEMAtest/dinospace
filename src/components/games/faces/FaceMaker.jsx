import { useState } from 'react';
import { Heart } from 'lucide-react';
import DiceArt from '../memory/DiceArt.jsx';
import { COLOURS, PARTS } from './facesPlan.js';
import { picture } from './facePictures.js';
import { NAMES, PART_NAMES } from './faceWords.js';

const TABS = [
  ['top', 'top-bunny'],
  ['nose', 'nose-elephant'],
  ['paint', 'paint-tiger'],
  ['extra', 'extra-crown'],
  ['colour', null],
];
const EXTRA_NAMES = {
  none: 'Nothing',
  mane: 'Mane',
  crown: 'Crown',
  party: 'Party hat',
  stars: 'Star glasses',
  flowers: 'Flowers',
  bow: 'Bow tie',
  phones: 'Headphones',
};

// Ears from one animal, a nose from another. He sees himself in it at once.
export default function FaceMaker({ mix, mine, pictures, onPut, onRoll, onKeep, onMine }) {
  const [tab, setTab] = useState('top'),
    keyOf = (one) => Object.values(one).join('-'),
    newest = mine.length ? pictures[keyOf(mine.at(-1))] : null;
  return (
    <section className="ff-maker" aria-label="Make your own creature">
      <div className="ff-tabs" role="group" aria-label="What to change">
        {TABS.map(([id, show]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} aria-label={PART_NAMES[id]}>
            {show ? <img src={picture(show)} alt="" draggable={false} /> : <i className="ff-rainbow" />}
          </button>
        ))}
        {mine.length > 0 && (
          <button type="button" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')} aria-label={PART_NAMES.mine}>
            {newest ? <img src={newest} alt="" draggable={false} /> : <Heart className="ff-heart" aria-hidden="true" />}
          </button>
        )}
        <button type="button" className="ff-dice" onClick={onRoll} aria-label="Surprise me">
          <DiceArt />
        </button>
        <button type="button" className="ff-keep" onClick={onKeep} aria-label="Keep this creature">
          <Heart aria-hidden="true" />
        </button>
      </div>
      <div className="ff-options" key={tab} data-tab={tab}>
        {tab === 'mine'
          ? mine.map((one, i) => {
              const key = keyOf(one);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={keyOf(mix) === key}
                  onClick={() => onMine(i)}
                  aria-label={`Creature ${i + 1}`}
                >
                  {pictures[key] ? (
                    <img src={pictures[key]} alt="" draggable={false} />
                  ) : (
                    <Heart className="ff-heart" aria-hidden="true" />
                  )}
                </button>
              );
            })
          : PARTS[tab].map((id) => (
              <button
                key={id}
                type="button"
                data-id={id}
                aria-pressed={mix[tab] === id}
                onClick={() => onPut(tab, id)}
                aria-label={tab === 'extra' ? EXTRA_NAMES[id] : tab === 'colour' ? id : NAMES[id]}
              >
                {tab === 'colour' ? (
                  <i className="ff-blob" style={{ '--a': COLOURS[id][0], '--b': COLOURS[id][1], '--c': COLOURS[id][2] }} />
                ) : id === 'none' ? (
                  <i className="ff-none" />
                ) : (
                  <img src={picture(`${tab}-${id}`)} alt="" draggable={false} />
                )}
              </button>
            ))}
      </div>
    </section>
  );
}
