import { useEffect, useRef } from 'react';
import { ArrowLeft, Lock, Play, Volume2, VolumeX, X } from 'lucide-react';

const pictureFor = ({ label, button, disabled }) => {
  if (disabled) return Lock;
  if (/sound off$/i.test(label)) return VolumeX;
  if (/sound on$|^hear |^read /i.test(label)) return Volume2;
  if (/^(back|leave|exit)\b/i.test(label)) return ArrowLeft;
  return /^(start|play)/i.test(button || '') || /^(start|play|replay|next|new)\b|level$/i.test(label) ? Play : null;
};

// Every choice is one big button: one tap does it.
export function FocusMenu({ choices, onBack }) {
  const heading = useRef(null);
  useEffect(() => { heading.current?.focus(); }, []);

  return <div className="focus-game-menu is-choices">
    <div className="focus-choice-top">
      <h2 ref={heading} tabIndex={-1}>Options</h2>
      {onBack && <button type="button" className="focus-choice-close" onClick={onBack} aria-label="Close options"><X size={30} strokeWidth={3.4} aria-hidden="true" /></button>}
    </div>
    <div className="focus-choice-list">
      {choices.map((choice) => {
        const Picture = pictureFor(choice);
        return <button key={choice.label} type="button" className="focus-choice" disabled={choice.disabled} onClick={choice.action}>
          {Picture && <i><Picture size={22} strokeWidth={3} aria-hidden="true" /></i>}
          <span><b>{choice.label}</b>{choice.description && <small>{choice.description}</small>}</span>
        </button>;
      })}
    </div>
  </div>;
}
