import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { trapTab } from '../../shared/trapTab.js';
import { Tap } from '../StudioBits.jsx';
import { mix, NAME_OF, recipeFor } from './paintMixer.js';

// Two paints go into the bowl and become a new one. He taps everything himself.
// `want`: the name of a paint that a wish needs; its two paints glow.
export default function MixBowl({ paints, want, say, playSfx, onTake, onLab, onClose }) {
  const [drops, setDrops] = useState([]),
    [made, setMade] = useState(null),
    box = useRef(null),
    timer = useRef(null),
    recipe = want ? recipeFor(want) : null;
  useEffect(() => {
    box.current?.focus();
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    const leave = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [onClose]);
  const drop = (hex) => {
    if (drops.length > 1) return;
    const next = [...drops, hex];
    setDrops(next);
    playSfx?.('pop');
    if (next.length < 2) {
      say(NAME_OF.get(hex));
      return;
    }
    const one = mix(...next.map((each) => NAME_OF.get(each)));
    timer.current = setTimeout(() => {
      setMade(one);
      playSfx?.('chime');
      say(one.fresh ? `${one.name}!` : one.name);
    }, 950);
  };
  const again = () => {
    setDrops([]);
    setMade(null);
  };
  const helps = (hex) => {
    if (!recipe || drops.length > 1) return undefined;
    const left = [...recipe];
    drops.forEach((one) => {
      const at = left.indexOf(NAME_OF.get(one));
      if (at >= 0) left.splice(at, 1);
    });
    return left.includes(NAME_OF.get(hex)) || undefined;
  };
  return (
    <div className="mix-veil" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section
        ref={box}
        className="mix-box"
        role="dialog"
        aria-modal="true"
        aria-label="Mix paints"
        tabIndex={-1}
        onKeyDown={(e) => trapTab(e, box.current)}
      >
        {/* Taps of their own: the finger that opened the bowl must not press what appears under it. */}
        <Tap className="mix-close" aria-label="Close" onTap={onClose}>
          ✕
        </Tap>
        <div className="mix-pots" role="group" aria-label="Paints to mix">
          {paints.map(([hex, name]) => (
            <Tap
              key={hex}
              className="studio-blob"
              aria-label={`Put ${name.toLowerCase()} in the bowl`}
              data-glow={helps(hex)}
              style={{ '--ink': hex }}
              disabled={drops.length > 1}
              onTap={() => drop(hex)}
            >
              <i />
            </Tap>
          ))}
        </div>
        <div
          className="mix-bowl"
          data-state={made ? 'made' : drops.length > 1 ? 'stir' : 'wait'}
          style={{ '--made': made?.hex, '--a': drops[0], '--b': drops[1] ?? drops[0] }}
        >
          <span className="mix-paint">
            {drops.map((hex, i) => (
              <i key={i} style={{ '--ink': hex }} />
            ))}
            <b />
          </span>
        </div>
        <div className="mix-foot">
          {want && <span className="mix-want" style={{ '--ink': recipe && mix(...recipe).hex }} aria-hidden="true" />}
          <Tap className="mix-again" aria-label="Mix again" disabled={!drops.length} onTap={again}>
            <RotateCcw aria-hidden="true" />
          </Tap>
          <Tap
            className="mix-take"
            aria-label={made ? `Use ${made.name.toLowerCase()}` : 'Use this paint'}
            disabled={!made}
            onTap={() => onTake(made.hex)}
          >
            <Check aria-hidden="true" />
          </Tap>
          {onLab && (
            <Tap className="mix-lab" aria-label="Paint splash lab" onTap={onLab}>
              <img src="/art/catalog-v3/game-colormix.webp" alt="" draggable={false} />
            </Tap>
          )}
        </div>
      </section>
    </div>
  );
}
