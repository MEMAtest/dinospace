import { useEffect, useRef, useState } from 'react';
import { STOP_NAME } from './carWords.js';
import StopPic from './StopPic.jsx';
import { BAY, MIDDLE, NODES, STOPS, STREET_IDS, onStreet, stopAt } from './streets.js';

// The whole town from above. He taps a place, and the car finds the way there.
const X0 = -118,
  Z0 = -84,
  WIDE = 240,
  TALL = 170;
const PATHS = STREET_IDS.map((id) => {
  const { a, b, list } = MIDDLE[id],
    way = [[NODES[a].x, NODES[a].z], ...list, [NODES[b].x, NODES[b].z]];
  return { id, d: way.map(([x, z], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${z.toFixed(1)}`).join('') };
});
const at = (p) => ({ left: `${((p.x - X0) / WIDE) * 100}%`, top: `${((p.z - Z0) / TALL) * 100}%` });
const PLACES = STOPS.map((stop) => ({
  ...stop,
  style: at(onStreet(stop.street, stopAt(stop, `${stop.street}+`), stop.side * BAY)),
}));
// Little houses and trees between the streets.
const HOUSES = [[-40, -46], [-8, -40], [12, -30], [30, -22], [66, -38], [82, -20], [-66, 30], [-38, 46], [4, 22], [24, 46], [62, 24], [84, 46], [-70, -44]], // prettier-ignore
  TREES = [[-50, -34], [-6, -20], [62, -18], [90, -34], [-74, 48], [-40, 14], [6, 48], [28, 18], [62, 48], [90, 26], [116, -20], [112, 60], [20, -76], [70, 78], [-30, 78]]; // prettier-ignore

export default function TownMap({ save, goal, here, face, where, onPick, onClose }) {
  const [car, setCar] = useState(() => at(where())),
    shut = useRef(null);
  useEffect(() => {
    shut.current?.focus({ preventScroll: true });
    const timer = setInterval(() => setCar(at(where())), 200);
    return () => clearInterval(timer);
  }, [where]);
  return (
    <div
      className="br-map"
      role="dialog"
      aria-label="Map of the town"
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div className="br-sheet" style={{ '--ratio': WIDE / TALL }}>
        <svg viewBox={`${X0} ${Z0} ${WIDE} ${TALL}`} aria-hidden="true">
          <rect x={X0} y={Z0} width={WIDE} height={TALL} rx="14" fill="#93d86f" />
          <path d={`M${X0} ${Z0}h16c8 40-6 60 0 90s-4 50 2 80h-18Z`} fill="#58c1f0" stroke="#f4dfa6" strokeWidth="7" />
          <ellipse cx="-52" cy="34" rx="10" ry="8" fill="#58c1f0" />
          {TREES.map(([x, z]) => (
            <circle key={`${x},${z}`} cx={x} cy={z} r="5" fill="#57b85c" />
          ))}
          {HOUSES.map(([x, z], i) => (
            <g key={`${x},${z}`}>
              <rect x={x - 5} y={z - 3} width="10" height="8" fill={['#ffe2b0', '#ffd0d9', '#cfe2ff'][i % 3]} />
              <path d={`M${x - 7} ${z - 3}L${x} ${z - 10}L${x + 7} ${z - 3}Z`} fill={['#ef6a5b', '#5b8def', '#a06ae0'][i % 3]} />
            </g>
          ))}
          <g fill="none" strokeLinecap="round">
            {PATHS.map(({ id, d }) => (
              <path key={id} d={d} stroke="#f3ead9" strokeWidth="12" />
            ))}
            {PATHS.map(({ id, d }) => (
              <path key={id} d={d} stroke="#69718f" strokeWidth="8.4" />
            ))}
            {PATHS.map(({ id, d }) => (
              <path key={id} d={d} stroke="#fff" strokeWidth="1" strokeDasharray="3 4" />
            ))}
          </g>
          {Object.entries(NODES).map(([id, { x, z, kind }]) =>
            kind === 'ring' ? (
              <g key={id}>
                <circle cx={x} cy={z} r="11" fill="#69718f" />
                <circle cx={x} cy={z} r="5" fill="#7ecb5c" stroke="#fff" strokeWidth="1.4" />
              </g>
            ) : kind === 'lights' ? (
              <g key={id}>
                <rect x={x - 3.4} y={z - 7} width="6.8" height="14" rx="2.4" fill="#2b3350" />
                {['#ff3b3b', '#ffc91f', '#2fe06a'].map((c, i) => (
                  <circle key={c} cx={x} cy={z - 4.2 + i * 4.2} r="1.8" fill={c} />
                ))}
              </g>
            ) : null,
          )}
        </svg>
        {PLACES.map(({ id, style }) => (
          <button
            key={id}
            type="button"
            className="br-place"
            style={style}
            data-stop={id}
            data-seen={save.seen.includes(id) || undefined}
            data-gold={save.gold.includes(id) || undefined}
            data-goal={goal === id || undefined}
            data-here={here === id || undefined}
            aria-pressed={goal === id}
            aria-label={`${STOP_NAME[id]}${save.gold.includes(id) ? ', gold stamp' : ''}`}
            onClick={() => onPick(id)}
          >
            <i aria-hidden="true">
              <StopPic id={id} />
            </i>
            {save.gold.includes(id) && <b aria-hidden="true">⭐</b>}
            {save.rider?.to === id && face && <img className="br-face" src={face} alt="" />}
          </button>
        ))}
        <span className="br-now" style={car} aria-hidden="true">
          🚗
        </span>
        <button ref={shut} type="button" className="br-shut" onClick={onClose} aria-label="Close the map">
          ✕
        </button>
      </div>
    </div>
  );
}
