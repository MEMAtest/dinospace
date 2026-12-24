import './animatedGameArt.css';

const MOTION_BY_GAME = Object.freeze({
  codecadets: 'bounce',
  blockbuilder: 'float',
  trainbuilder: 'chuff',
  rocketbuilder: 'float',
  fuelup: 'float',
  astronaut: 'float',
  solar: 'float',
  jet: 'float',
  writingdesk: 'pulse',
  rescuestreet: 'chuff',
  firerescue: 'chuff',
  ladder: 'chuff',
  dinodiscovery: 'tilt',
  dino: 'tilt',
  dinojigsaw: 'tilt',
  shadowmatch: 'pulse',
  colormix: 'tilt',
  storybooks: 'float',
  timeteller: 'pulse',
});

// Seamless in-scene visual effects drawn directly over the artwork (no corner boxes!)
function SceneOverlay({ id }) {
  if (id === 'blockbuilder') {
    // Bricks arcing & snapping down onto the castle + twinkling lantern sparkles!
    return (
      <svg className="aga-fx" viewBox="0 0 160 106" fill="none" aria-hidden="true">
        <g className="aga-drop-brick">
          <rect x="74" y="20" width="16" height="9" rx="2.5" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
          <rect x="77" y="17" width="4" height="3" rx="1" fill="#ef4444" />
          <rect x="83" y="17" width="4" height="3" rx="1" fill="#ef4444" />
        </g>
        <g className="aga-drop-brick-2">
          <rect x="92" y="28" width="14" height="9" rx="2.5" fill="#facc15" stroke="#fff" strokeWidth="1.5" />
          <rect x="96" y="25" width="5" height="3" rx="1" fill="#facc15" />
        </g>
        <path className="aga-spark" d="M44 70l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fef08a" />
        <path className="aga-spark-2" d="M84 74l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fde047" />
        <path className="aga-spark-3" d="M112 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'codecadets') {
    // Glowing directional command arrows lighting up in sequence across Pip's path!
    return (
      <svg className="aga-fx" viewBox="0 0 160 106" fill="none" aria-hidden="true">
        <path className="aga-arrow-1" d="M26 78h16m-5-5l5 5-5 5" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aga-arrow-2" d="M56 78h16m-5-5l5 5-5 5" stroke="#fde047" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aga-arrow-3" d="M86 78h16m-5-5l5 5-5 5" stroke="#4ade80" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aga-spark" d="M126 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fef08a" />
      </svg>
    );
  }
  if (id === 'trainbuilder') {
    // Soft white steam puffs rising cleanly from the train scene!
    return (
      <svg className="aga-fx" viewBox="0 0 160 106" fill="none" aria-hidden="true">
        <circle className="aga-steam" cx="62" cy="40" r="7" fill="#ffffffcc" />
        <circle className="aga-steam-2" cx="76" cy="36" r="5.5" fill="#ffffffb8" />
        <path className="aga-spark-2" d="M124 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fef08a" />
      </svg>
    );
  }
  if (id === 'rescuestreet' || id === 'firerescue' || id === 'ladder') {
    return (
      <svg className="aga-fx" viewBox="0 0 160 106" fill="none" aria-hidden="true">
        <circle className="aga-beacon" cx="76" cy="30" r="10" fill="#ef4444" filter="blur(3px)" />
        <path className="aga-spark-2" d="M118 42l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#7dd3fc" />
      </svg>
    );
  }
  // Subtle twinkling sparkles directly on every other game scene
  return (
    <svg className="aga-fx" viewBox="0 0 160 106" fill="none" aria-hidden="true">
      <path className="aga-spark" d="M30 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fef08a" />
      <path className="aga-spark-2" d="M132 26l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#ffffff" />
      <path className="aga-spark-3" d="M124 76l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#bae6fd" />
    </svg>
  );
}

export default function AnimatedGameArt({ game }) {
  const motion = MOTION_BY_GAME[game.id] || 'bounce';
  return (
    <span className="aga-wrap" data-motion={motion}>
      <img
        className="catalogue-game-art"
        src={game.catalogueArt ?? `/art/catalog-v3/game-${game.id}.webp`}
        alt={`${game.title} illustration`}
        width="640"
        height="426"
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <SceneOverlay id={game.id} />
      <span className="aga-sheen" aria-hidden="true" />
    </span>
  );
}
