import { useEffect, useRef } from 'react';
import { ArrowRight, Check, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import { tileArt, WORLDS } from './blockCatalog.js';
import './blockHome.css';

const Big = ({ art, title, line, children, ...rest }) => (
  <button type="button" className="bh-card" aria-label={title} {...rest}>
    <img src={`/art/blocks/home-${art}.webp`} alt="" draggable={false} />
    <span className="bh-words">
      <b>{title}</b>
      <small>{line}</small>
    </span>
    {children}
  </button>
);
const Rays = () => (
  <svg viewBox="0 0 30 50" aria-hidden="true">
    <path d="M25 6 17 15M26 25H8M25 44 17 35" />
  </svg>
);
const Arrow = () => (
  <i className="bh-arrow">
    <ArrowRight aria-hidden="true" />
  </i>
);

// The first screen: build what he likes, follow a few steps, or go on with what he made. Under it, where to build.
export default function BlockHome({ world, night, soundOn, onBack, onSound, onFree, onChallenge, onMine, onMyWorld, onWorld, onNight }) {
  const here = useRef(null);
  // The place he was in last stands in sight.
  useEffect(() => {
    here.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, []);
  const Sky = night ? Sun : Moon;
  return (
    <section className="bh" aria-label="Build anything">
      <header className="bh-top">
        <GameBackButton label="Back" onClick={onBack} />
        <div className="bh-title">
          <h1>
            <Rays />
            Build anything!
            <Rays />
          </h1>
          <p>What will you make today?</p>
        </div>
        <button type="button" className="bk-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onSound}>
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
      </header>
      <div className="bh-cards">
        <Big art="free" title="Free Build" line="Start with an empty world" data-first onClick={onFree}>
          <i className="bh-start">Start building</i>
        </Big>
        <Big art="challenge" title="Build a challenge" line="Follow a few easy steps" onClick={onChallenge}>
          <Arrow />
        </Big>
        <Big art="mine" title="My creations" line="Keep creating" onClick={onMine}>
          <Arrow />
        </Big>
        <Big art="world" title="My world" line="Put them all together" onClick={onMyWorld}>
          <Arrow />
        </Big>
      </div>
      <div className="bh-where">
        <h2>Pick a world</h2>
        <button type="button" className="bh-sky" aria-label={night ? 'Make it day' : 'Make it night'} onClick={onNight}>
          <Sky aria-hidden="true" />
        </button>
      </div>
      <div className="bh-worlds" ref={here} role="group" aria-label="Worlds">
        {WORLDS.map((w) => (
          <button key={w.id} type="button" className="bh-world" aria-pressed={w.id === world} onClick={() => onWorld(w.id)}>
            <img src={tileArt(w)} alt="" draggable={false} />
            <b>{w.word}</b>
            {w.id === world && (
              <i>
                <Check aria-hidden="true" />
              </i>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
