import { createElement, useState } from 'react';
import { Blocks, Dices, Globe2, House, Moon, Plus, Sun, Target, Trash2, X } from 'lucide-react';
import { WORLDS, worldArt } from './blockCatalog.js';
import { missionKey, MISSIONS } from './blockMissions.js';
import { CHALLENGES, STARTS } from './blockPlans.js';
import { currentId, onShelf } from './blockStore.js';

// Four kinds of pictures behind one button: things to build, missions, places, and what he made himself.
const TABS = [
  ['build', Blocks, 'Build'],
  ['missions', Target, 'Missions'],
  ['places', Globe2, 'Places'],
  ['mine', House, 'Mine'],
];
const Sheet = ({ open, label, full, onTab, onClose, children }) => (
  <div className="bk-sheet" data-full={full || undefined} role="dialog" aria-modal="true" aria-label={label}>
    <div className="bk-menu" role="tablist" aria-label="What shall we build?">
      {TABS.map(([id, icon, word]) => (
        <button key={id} type="button" role="tab" className="bk-choice" aria-selected={open === id} onClick={() => onTab(id)}>
          {createElement(icon, { 'aria-hidden': true })}
          <b>{word}</b>
        </button>
      ))}
      <button type="button" className="bk-close" aria-label="Close" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
    </div>
    <div className="bk-cards" key={open} ref={(el) => full && el?.scrollTo({ top: 0, behavior: 'smooth' })}>
      {children}
    </div>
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
  fresh,
  onTab,
  onStart,
  onEmpty,
  onOpen,
  onBin,
  onArm,
  onWorld,
  onNight,
  onCopy,
  onDice,
  onMission,
  onClose,
}) {
  if (!open) return null;
  const sheet = { open, full, onTab, onClose };
  const New = (
    <Card word="My own" label="Build my own" className="is-new" onClick={onEmpty}>
      <span className="bk-plus">
        <Plus aria-hidden="true" />
      </span>
    </Card>
  );
  if (open === 'mine') {
    return (
      <Sheet {...sheet} label="My builds">
        {New}
        <MyShelf {...{ thumbs, save, onOpen, onBin, onArm }} />
      </Sheet>
    );
  }
  if (open === 'places') {
    const Sky = save.night ? Sun : Moon;
    return (
      <Sheet {...sheet} label="Places">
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
        <Card word={save.night ? 'Day' : 'Night'} className="is-sky" data-night={!save.night || undefined} onClick={onNight}>
          <span className="bk-plus">
            <Sky aria-hidden="true" />
          </span>
        </Card>
        <hr />
        {/* Ready-made towns, castles and railways to play in. */}
        {STARTS.map((s) => (
          <Card key={s.id} word={s.word} img={thumbs[s.id]} onClick={() => onStart(s)} />
        ))}
      </Sheet>
    );
  }
  if (open === 'missions') {
    // The next one he has not done yet stands out.
    const next = MISSIONS.find((m) => !save.done.includes(missionKey(m.id)));
    return (
      <Sheet {...sheet} label="Missions">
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
  // Three that nobody has ever built before, and the dice for three more.
  return (
    <Sheet {...sheet} label="Things to build">
      {New}
      {fresh.map((s) => (
        <Card key={s.id} label={`Something new: a ${s.kind}`} img={thumbs[s.id]} className="is-fresh" onClick={() => onCopy(s)} />
      ))}
      <Card label="Three more new ones" className="is-dice" onClick={onDice}>
        <span className="bk-plus">
          <Dices aria-hidden="true" />
        </span>
      </Card>
      <hr />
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
