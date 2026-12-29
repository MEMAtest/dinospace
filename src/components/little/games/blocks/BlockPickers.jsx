import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { WORLDS, worldArt } from './blockCatalog.js';
import { missionKey, MISSIONS } from './blockMissions.js';
import { CHALLENGES, STARTS } from './blockPlans.js';
import { currentId, onShelf } from './blockStore.js';

const Sheet = ({ label, full, onClose, children }) => (
  <div
    ref={(el) => full && el?.scrollTo({ top: 0, behavior: 'smooth' })}
    className="bk-sheet"
    data-full={full || undefined}
    role="dialog"
    aria-modal="true"
    aria-label={label}
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <button type="button" className="bk-close" aria-label="Close" onClick={onClose}>
      <X aria-hidden="true" />
    </button>
    <div className="bk-cards">{children}</div>
  </div>
);

const Card = ({ word, img, star, label, children, className = '', ...rest }) => (
  <button type="button" className={`bk-card ${className}`} aria-label={label ?? word} {...rest}>
    {children ?? (img ? <img src={img} alt="" draggable={false} /> : <i />)}
    {word && <b aria-hidden="true">{word}</b>}
    {star && <em aria-hidden="true">★</em>}
  </button>
);

// His own builds, with a picture of each. The bin wants two taps.
function MyShelf({ thumbs, save, onOpen, onBin, onArm }) {
  const [armed, setArmed] = useState(null);
  return onShelf(save).map(({ id, world }, i) => (
    <div key={id} className="bk-mine" data-armed={armed === id || undefined}>
      <Card
        label={`My build ${i + 1}`}
        aria-current={id === currentId(save) && world === save.world}
        onClick={() => onOpen(id)}
        className="is-mine"
      >
        <span className="bk-scene" style={{ backgroundImage: `url(${worldArt(world)})` }}>
          {thumbs[id] && <img src={thumbs[id]} alt="" draggable={false} />}
        </span>
      </Card>
      <button
        type="button"
        className="bk-bin"
        aria-label={armed === id ? 'Yes, throw it away' : `Throw away build ${i + 1}`}
        onClick={() => {
          if (armed === id) {
            setArmed(null);
            onBin(id);
          } else {
            setArmed(id);
            onArm();
          }
        }}
      >
        <Trash2 aria-hidden="true" />
      </button>
    </div>
  ));
}

export default function BlockPickers({
  open,
  full,
  thumbs,
  save,
  onStart,
  onEmpty,
  onOpen,
  onBin,
  onArm,
  onWorld,
  onCopy,
  onMission,
  onClose,
}) {
  if (!open) return null;
  if (open === 'start') {
    return (
      <Sheet label="My builds" full={full} onClose={onClose}>
        <Card word="New" label="Start something new" className="is-new" onClick={onEmpty}>
          <span className="bk-plus">
            <Plus aria-hidden="true" />
          </span>
        </Card>
        <MyShelf {...{ thumbs, save, onOpen, onBin, onArm }} />
        {[...STARTS]
          .sort((a, z) => (z.world === save.world) - (a.world === save.world))
          .map((s) => (
            <Card key={s.id} word={s.word} img={thumbs[s.id]} onClick={() => onStart(s)} />
          ))}
      </Sheet>
    );
  }
  if (open === 'worlds') {
    return (
      <Sheet label="Choose a world" onClose={onClose}>
        {WORLDS.map((w) => (
          <Card
            key={w.id}
            word={w.word}
            img={worldArt(w.id)}
            aria-current={save.world === w.id}
            className="is-world"
            onClick={() => onWorld(w.id)}
          />
        ))}
      </Sheet>
    );
  }
  if (open === 'missions') {
    // The next one he has not done yet stands out.
    const next = MISSIONS.find((m) => !save.done.includes(missionKey(m.id)));
    return (
      <Sheet label="Missions" onClose={onClose}>
        {MISSIONS.map((m, i) => (
          <Card
            key={m.id}
            label={`Mission ${i + 1}: ${m.say}`}
            star={save.done.includes(missionKey(m.id))}
            className="is-mission"
            data-next={m === next || undefined}
            onClick={() => onMission(m)}
          >
            <span className="bk-scene" data-night={m.night || undefined} style={{ backgroundImage: `url(${worldArt(m.world)})` }}>
              {thumbs[missionKey(m.id)] && <img src={thumbs[missionKey(m.id)]} alt="" draggable={false} />}
            </span>
          </Card>
        ))}
      </Sheet>
    );
  }
  return (
    <Sheet label="Pictures to copy" onClose={onClose}>
      {CHALLENGES.map((c, i) => (
        <Card
          key={c.id}
          label={`Picture ${i + 1}`}
          img={thumbs[c.id]}
          star={save.done.includes(c.id)}
          onClick={() => onCopy(c)}
        />
      ))}
    </Sheet>
  );
}
