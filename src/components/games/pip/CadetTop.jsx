// The cream bar at the top of every screen.
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { Icon } from './cadetIcons.jsx';

export function Top({ title, dots, onBack, soundOn, onSound, children }) {
  return (
    <header className="cc-top game-back-bar">
      <GameBackButton onClick={onBack} label="Back" />
      <h1>
        <span className="cc-brand">DinoSpace</span>
        <span className="cc-brand-dash"> — </span>Code Cadets
      </h1>
      {title ? <p className="cc-mode">{title}</p> : null}
      <div className="cc-top-end">
        {dots ? (
          <p className="cc-dots" aria-label={`Mission ${dots.at} of ${dots.of}`}>
            {Array.from({ length: dots.of }, (_, i) => (
              <i key={i} data-done={i < dots.done || undefined} data-now={i === dots.at - 1 || undefined}>
                {i < dots.done ? <Icon name="tick" /> : i === dots.at - 1 ? i + 1 : null}
              </i>
            ))}
            <span>
              {dots.at} of {dots.of}
            </span>
          </p>
        ) : null}
        {children}
        <button type="button" className="cc-round" onClick={onSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
    </header>
  );
}
