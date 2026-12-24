import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import './older.css';

// The one bar above the four older games: back, what has been done so far,
// and picture buttons. Nothing else sits between the child and the play.
export function BarButton({ label, word, children, ...rest }) {
  return <button type="button" className="ob-btn" aria-label={label} {...rest}>{children}<b aria-hidden="true">{word}</b></button>;
}

export default function PlayBar({ onBack, backLabel = 'Back to home', children, tools, soundOn, onToggleSound }) {
  return <header className="ob-bar">
    <GameBackButton onClick={onBack} label={backLabel} />
    <div className="ob-mid">{children}</div>
    <div className="ob-tools">
      {tools}
      <BarButton label={soundOn ? 'Turn sound off' : 'Turn sound on'} word="Sound" onClick={onToggleSound}>
        {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </BarButton>
    </div>
  </header>;
}
