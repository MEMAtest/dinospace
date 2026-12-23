import { memo } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import SizeIcon from './SizeIcon.jsx';
import { SIZES } from './jigsawShape.js';
import { marksFor } from './jigsawStore.js';
import { PICTURES } from './pictures.js';

const Card = memo(function Card({ picture, done, going, onOpen }) {
  const label = [picture.name, done.length ? `finished with ${done} pieces` : '', going.length ? `started with ${going} pieces` : ''].filter(Boolean).join(', ');
  return <button type="button" className="jg-card" data-picture={picture.id} aria-label={label} onClick={() => onOpen(picture.id)}>
    <img src={picture.background} alt="" loading="lazy" decoding="async" draggable={false} />
    {picture.character && <img src={picture.character} alt="" loading="lazy" decoding="async" draggable={false} className="jg-card-dino" />}
    <span className="jg-marks" aria-hidden="true">
      {done.split(',').filter(Boolean).map((size) => <i key={size} data-mark="done">★{size}</i>)}
      {going.split(',').filter(Boolean).map((size) => <i key={`g${size}`} data-mark="going">🧩{size}</i>)}
    </span>
  </button>;
});

export default function Shelf({ save, old, onSize, onOpen, onBack, soundOn, onToggleSound }) {
  return <div className="jg-shelf">
    <header className="jg-shelf-top">
      <GameBackButton onClick={onBack} label="Back to home" />
      <div className="jg-sizes" role="group" aria-label="How many pieces">
        {SIZES.map((size) => <button key={size} type="button" aria-pressed={save.size === size} aria-label={`${size} pieces`} data-size={size} onClick={() => onSize(size)}>
          <SizeIcon count={size} /><b>{size}</b>
        </button>)}
      </div>
      <button type="button" className="jg-sound" aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'} onClick={onToggleSound}>{soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>
    </header>
    <div className="jg-grid">
      {PICTURES.map((picture) => {
        const { done, going } = marksFor(save, old, picture.id);
        return <Card key={picture.id} picture={picture} done={String(done)} going={String(going)} onOpen={onOpen} />;
      })}
    </div>
  </div>;
}
