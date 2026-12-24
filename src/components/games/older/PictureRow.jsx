import { Check, Lock, X } from 'lucide-react';

// Choosing a level or a set: a row of pictures over the game, never a screen
// in the way. The row scrolls inside itself when it is wider than the screen.
export default function PictureRow({ label, items, onPick, onClose, extra }) {
  return <div className="ob-veil" role="dialog" aria-label={label} onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="ob-sheet">
      <button type="button" className="ob-close" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button>
      {extra}
      <div className="ob-row">
        {items.map((item) => <button key={item.id} type="button" className="ob-pick" disabled={item.locked}
          aria-label={item.locked ? `${item.label}, locked` : item.label} aria-current={item.current || undefined} onClick={() => onPick(item.id)}>
          <span className="ob-art" aria-hidden="true">{item.art}</span>
          <b aria-hidden="true">{item.word}</b>
          {item.locked && <Lock className="ob-mark" aria-hidden="true" />}
          {item.done && <Check className="ob-mark is-done" aria-hidden="true" />}
        </button>)}
      </div>
    </div>
  </div>;
}
