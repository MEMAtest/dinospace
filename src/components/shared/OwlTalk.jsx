import { Check, Undo2 } from 'lucide-react';
import './owlTalk.css';

// The owl who helps, and what she says. When she asks something, he answers with one of two buttons.
export default function OwlTalk({ picture, owl, onOwl, onBack, onKeep }) {
  return (
    <div className="ow">
      {owl && (
        <p key={owl.text} role="status">
          {owl.text}
        </p>
      )}
      {owl?.ask && (
        <span className="ow-ask">
          <button type="button" className="ow-yes" onClick={onBack}>
            <Undo2 aria-hidden="true" />
            Take it back
          </button>
          <button type="button" onClick={onKeep}>
            <Check aria-hidden="true" />
            Keep it
          </button>
        </span>
      )}
      <button type="button" className="ow-bird" onClick={onOwl} aria-label="Ask the owl">
        {picture && <img src={picture} alt="" draggable={false} />}
      </button>
    </div>
  );
}
