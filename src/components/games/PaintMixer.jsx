import { useState } from 'react';
import { PaintBucket } from 'lucide-react';
import { COLOUR_PAINTS } from '../../data/colourLabAdventure.js';

export default function PaintMixer({ scoops, mixed, onAdd, onUse, onFill, onBack }) {
  const [apply, setApply] = useState('paint');
  const counts = new Map();
  for (const name of scoops) counts.set(name, (counts.get(name) || 0) + 1);

  return <section className="focus-game-menu creative-paint-mixer" aria-label="Paint mixer">
    <p className="creative-mixer-instruction">{mixed ? 'Add another colour or use your mix on the paper.' : 'Tap a colour to add a scoop.'}</p>
    <div role="img" aria-label={mixed ? 'Your mixed paint' : 'Empty paint bucket'} data-mix-swatch
      className="creative-paint-bucket" style={{ backgroundColor: mixed || '#fff' }}>
      <PaintBucket size={34} aria-hidden="true" />
    </div>
    <p className="creative-mixer-recipe" role="status">{scoops.length ? [...counts].map(([name, count]) => `${count} ${name.toLowerCase()}`).join(' + ') : 'Empty bucket'}</p>
    <div className="creative-paint-palette" role="group" aria-label="Paint to add">
      {Object.entries(COLOUR_PAINTS).map(([name, colour]) => <button key={name} type="button"
        className="focus-game-button" style={{ '--scoop-colour': colour }} onClick={() => onAdd(name)}
        disabled={scoops.length >= 24} aria-label={`Add ${name.toLowerCase()}`}>
        <span aria-hidden="true" />{name}
      </button>)}
    </div>
    {mixed && <>
      <label htmlFor="use-mixed-paint">Use my mix to</label>
      <select id="use-mixed-paint" value={apply} onChange={event => setApply(event.target.value)}>
        <option value="paint">Paint on the paper</option>
        <option value="fill">Fill the background</option>
      </select>
    </>}
    <div className="focus-game-actions">
      {mixed && <button type="button" className="focus-game-button is-primary" onClick={apply === 'fill' ? onFill : onUse}>{apply === 'fill' ? 'Fill background' : 'Use this mix'}</button>}
      <button type="button" className="focus-game-button" onClick={onBack}>Back to paper</button>
    </div>
  </section>;
}
