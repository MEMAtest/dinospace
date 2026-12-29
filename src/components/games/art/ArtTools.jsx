import { Volume2 } from 'lucide-react';
import { COLOURING_PICTURES } from '../../../data/colouringPictures.js';
import { stampPath, STAMPS, TEXTURES } from '../../../data/colouringEffects.js';
import { STICKERS } from '../../../data/artStickers.js';
import { Sample, Tap, Thumb } from '../StudioBits.jsx';
import { faceOf, sampleOf } from './wishFace.js';
import { lifeOf } from './artLands.js';
import { hexOf, mix, nameOf, PAINTS, recipeFor } from './paintMixer.js';
import { stickerUrl } from './stickerArt.js';

// The friend who wishes, and what the picture should look like.
export function WishCard({ wish, state, own, joy, onSay }) {
  const missing = wish.mixes.filter((name) => !own.includes(hexOf(name)));
  return (
    <button
      type="button"
      className="wish-now"
      data-joy={joy || undefined}
      aria-label={`Hear the wish again: ${wish.say}`}
      onClick={onSay}
    >
      <span className="wish-who">
        <img src={faceOf(wish.who)} alt="" />
        <Volume2 aria-hidden="true" />
      </span>
      <span className="wish-want" data-ground={lifeOf(wish.picture).land}>
        <Thumb picture={COLOURING_PICTURES[wish.picture]} sheet={sampleOf(wish)} />
      </span>
      <span className="wish-dots" aria-hidden="true">
        {Array.from({ length: state.all }, (_, i) => (
          <i key={i} data-on={i < state.right.length || undefined} />
        ))}
      </span>
      {missing.length > 0 && (
        <span className="wish-mixes" aria-hidden="true">
          {missing.map((name) => {
            const [a, b] = recipeFor(name);
            return (
              <span key={name}>
                <i style={{ '--ink': hexOf(a) }} />+<i style={{ '--ink': hexOf(b) }} />=<i style={{ '--ink': mix(a, b).hex }} />
              </span>
            );
          })}
        </span>
      )}
    </button>
  );
}

export function PaintPots({ colour, erasing, own, glow, glowMix, onColour, onMix }) {
  const pots = [...PAINTS, ...own.map((hex) => [hex, nameOf(hex), true])];
  return (
    <div className="studio-grid studio-pots" role="group" aria-label="Colours">
      {pots.map(([value, name, mixed]) => (
        <Tap
          key={value}
          className="studio-blob"
          aria-label={`${name} paint`}
          data-mixed={mixed}
          data-glow={glow === value || undefined}
          style={{ '--ink': value }}
          aria-pressed={colour === value && !erasing}
          onTap={() => onColour(value, name, mixed)}
        >
          <i />
        </Tap>
      ))}
      <Tap className="studio-pot" aria-label="Mix colours" data-glow={glowMix || undefined} onTap={onMix}>
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="23" cy="19" r="13" fill="#e45152" />
          <circle cx="41" cy="19" r="13" fill="#4386cf" />
          <path d="M32 9.6a13 13 0 0 1 0 18.8a13 13 0 0 1 0 -18.8Z" fill="#8658b8" />
          <path d="M6 32H58Q56 58 32 58Q8 58 6 32Z" fill="#fff" stroke="#302459" strokeWidth="3" strokeLinejoin="round" />
          <path d="M12 38H52Q48 52 32 52Q16 52 12 38Z" fill="#8658b8" />
          <ellipse cx="24" cy="41" rx="7" ry="2.4" fill="#fff" opacity=".6" />
        </svg>
      </Tap>
    </div>
  );
}

export function StickerSheet({ stamp, colour, material, onStamp }) {
  return (
    <div className="studio-grid studio-stickers" role="group" aria-label="Stickers">
      {STICKERS.map(({ id, name }) => (
        <Tap key={id} aria-label={`${name.replace(/-/g, ' ')} sticker`} aria-pressed={stamp === id} onTap={() => onStamp(id)}>
          <img src={stickerUrl(id)} alt="" loading="lazy" draggable={false} />
        </Tap>
      ))}
      {STAMPS.map((item) => (
        <Tap key={item.id} aria-label={`${item.label} stamp`} aria-pressed={stamp === item.id} onTap={() => onStamp(item.id)}>
          <Sample colour={colour} material={material} path={stampPath(item.id)} viewBox="-36 -36 72 72" />
        </Tap>
      ))}
    </div>
  );
}

export function TexturePots({ colour, material, erasing, onMaterial }) {
  return (
    <div className="studio-grid studio-textures" role="group" aria-label="Paint textures">
      {TEXTURES.map((item) => (
        <Tap
          key={item.id}
          aria-label={`${item.label} paint`}
          data-material-button={item.id}
          aria-pressed={material === item.id && !erasing}
          onTap={() => onMaterial(item.id)}
        >
          <Sample colour={colour} material={item.id} />
        </Tap>
      ))}
    </div>
  );
}
