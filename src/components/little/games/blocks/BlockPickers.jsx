import { createElement } from 'react';
import { ArrowLeft, Blocks, Dices, House, Target } from 'lucide-react';
import { worldArt } from './blockCatalog.js';
import { missionKey, MISSIONS } from './blockMissions.js';
import { CHALLENGES, STARTS } from './blockPlans.js';

// What is behind "Build a challenge": things to build, missions, and ready-made towns. What he made himself is in BlockCreations.jsx.
const TABS = [
  ['build', Blocks, 'Pictures'],
  ['missions', Target, 'Missions'],
  ['places', House, 'Towns'],
];
const Sheet = ({ open, label, onTab, onClose, children }) => (
  <div className="bk-sheet" role="dialog" aria-modal="true" aria-label={label}>
    <div className="bk-menu" role="tablist" aria-label="What shall we build?">
      <button type="button" className="bk-close" aria-label="Close" onClick={onClose}>
        <ArrowLeft aria-hidden="true" />
      </button>
      {TABS.map(([id, icon, word]) => (
        <button key={id} type="button" role="tab" className="bk-choice" aria-selected={open === id} onClick={() => onTab(id)}>
          {createElement(icon, { 'aria-hidden': true })}
          <b>{word}</b>
        </button>
      ))}
    </div>
    <div className="bk-cards" key={open}>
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

export default function BlockPickers({ open, thumbs, save, fresh, onTab, onStart, onCopy, onDice, onMission, onClose }) {
  if (!open) return null;
  const sheet = { open, onTab, onClose };
  if (open === 'places') {
    return (
      <Sheet {...sheet} label="Towns">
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
  const Picture = (c) => (
    <Card
      key={c.id}
      label={`Picture ${CHALLENGES.indexOf(c) + 1}`}
      img={thumbs[c.id]}
      star={save.done.includes(c.id)}
      className={c.lab ? 'is-lab' : ''}
      onClick={() => onCopy(c)}
    />
  );
  // After those: three that nobody has ever built before, and the dice for three more.
  return (
    <Sheet {...sheet} label="Things to build">
      {CHALLENGES.filter((c) => c.lab).map(Picture)}
      <hr />
      {fresh.map((s) => (
        <Card key={s.id} label={`Something new: a ${s.kind}`} img={thumbs[s.id]} className="is-fresh" onClick={() => onCopy(s)} />
      ))}
      <Card label="Three more new ones" className="is-dice" onClick={onDice}>
        <span className="bk-plus">
          <Dices aria-hidden="true" />
        </span>
      </Card>
      <hr />
      {CHALLENGES.filter((c) => !c.lab).map(Picture)}
    </Sheet>
  );
}
