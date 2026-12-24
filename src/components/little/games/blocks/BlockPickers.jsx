import { X } from 'lucide-react';
import { WORLDS, worldArt } from './blockCatalog.js';
import { CHALLENGES, STARTS } from './blockPlans.js';

const Sheet = ({ label, onClose, children }) => (
  <div className="bk-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <button type="button" className="bk-close" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button>
    <div className="bk-cards">{children}</div>
  </div>
);

const Card = ({ word, img, star, label, ...rest }) => (
  <button type="button" className="bk-card" aria-label={label ?? word} {...rest}>
    {img ? <img src={img} alt="" draggable={false} /> : <i />}
    {word && <b aria-hidden="true">{word}</b>}
    {star && <em aria-hidden="true">★</em>}
  </button>
);

export default function BlockPickers({ open, thumbs, save, hasBlocks, onStart, onEmpty, onOld, onWorld, onCopy, onClose }) {
  if (!open) return null;
  if (open === 'start') {
    return (
      <Sheet label="Ready-made builds" onClose={onClose}>
        {STARTS.map((s) => <Card key={s.id} word={s.word} img={thumbs[s.id]} onClick={() => onStart(s)} />)}
        {thumbs.kept && <Card word="Mine" label="Bring back my build" img={thumbs.kept} onClick={onOld} />}
        {hasBlocks && <Card word="Empty" label="Start with an empty board" onClick={onEmpty} />}
      </Sheet>
    );
  }
  if (open === 'worlds') {
    return (
      <Sheet label="Choose a world" onClose={onClose}>
        {WORLDS.map((w) => <Card key={w.id} word={w.word} img={worldArt(w.id)} aria-current={save.world === w.id} onClick={() => onWorld(w.id)} />)}
      </Sheet>
    );
  }
  return (
    <Sheet label="Pictures to copy" onClose={onClose}>
      {CHALLENGES.map((c, i) => <Card key={c.id} label={`Picture ${i + 1}`} word={'●'.repeat(i + 1)} img={thumbs[c.id]} star={save.done.includes(c.id)} onClick={() => onCopy(c)} />)}
    </Sheet>
  );
}
