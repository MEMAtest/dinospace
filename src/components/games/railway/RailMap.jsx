import { useEffect, useRef, useState } from 'react';
import { LAKE, LINE_IDS, MAP, PEAK, STOPS, spot, stopAt } from './railMap.js';
import StopPic from './StopPic.jsx';
import { STOP_NAME } from './railWords.js';

// The whole railway from above. He taps a stop, and the train finds the way there.
const ALL = LINE_IDS.flatMap((id) => MAP[id].list),
  low = (key) => Math.min(...ALL.map((p) => p[key])) - 26,
  high = (key) => Math.max(...ALL.map((p) => p[key])) + 26,
  X0 = low('x'),
  Z0 = low('z'),
  WIDE = high('x') - X0,
  TALL = high('z') - Z0;
const wayOf = (id) => MAP[id].list.map(({ x, z }, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${z.toFixed(1)}`).join('');
const PATHS = LINE_IDS.map((id) => ({ id, d: wayOf(id) }));
const at = (p) => ({ left: `${((p.x - X0) / WIDE) * 100}%`, top: `${((p.z - Z0) / TALL) * 100}%` });
const PLACES = STOPS.map((stop) => ({ ...stop, style: at(spot(stop.line, stopAt(stop))) }));

export default function RailMap({ save, goal, here, rider, face, where, sky, onPick, onClose }) {
  const [train, setTrain] = useState(() => at(where())),
    shut = useRef(null);
  useEffect(() => {
    shut.current?.focus({ preventScroll: true });
    const timer = setInterval(() => setTrain(at(where())), 200);
    return () => clearInterval(timer);
  }, [where]);
  return (
    <div
      className="br-map"
      role="dialog"
      aria-label="Map of your railway"
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <div className="br-sheet" style={{ '--ratio': WIDE / TALL }}>
        <svg viewBox={`${X0} ${Z0} ${WIDE} ${TALL}`} aria-hidden="true">
          <rect x={X0} y={Z0} width={WIDE} height={TALL} rx="26" fill="#58c1f0" />
          <rect x={X0 + 9} y={Z0 + 9} width={WIDE - 18} height={TALL - 18} rx="70" fill="#f4dfa6" />
          <rect x={X0 + 14} y={Z0 + 14} width={WIDE - 28} height={TALL - 28} rx="66" fill="#93d86f" />
          <ellipse cx={LAKE.x} cy={LAKE.z} rx={LAKE.r} ry={LAKE.r * 0.9} fill="#58c1f0" />
          <path d={`M${PEAK.x - 40} ${PEAK.z + 26}L${PEAK.x} ${PEAK.z - 34}L${PEAK.x + 34} ${PEAK.z + 26}Z`} fill="#a49a94" />
          <path d={`M${PEAK.x - 13} ${PEAK.z - 14}L${PEAK.x} ${PEAK.z - 34}L${PEAK.x + 11} ${PEAK.z - 14}Z`} fill="#fff" />
          {PATHS.map(({ id, d }) =>
            id === 'sky' ? (
              <path key={id} d={d} fill="none" stroke="#fff" strokeWidth="3.4" strokeDasharray="7 5" opacity=".85" />
            ) : (
              <g key={id} fill="none">
                <path d={d} stroke="#8a5a34" strokeWidth="9" strokeDasharray="2.6 3" />
                <path d={d} stroke="#f7fafc" strokeWidth="3.4" />
              </g>
            ),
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
            disabled={sky}
            aria-pressed={goal === id}
            aria-label={`${STOP_NAME[id]}${save.gold.includes(id) ? ', gold stamp' : ''}`}
            onClick={() => onPick(id)}
          >
            <i aria-hidden="true">
              <StopPic id={id} />
            </i>
            {save.gold.includes(id) && <b aria-hidden="true">⭐</b>}
            {rider?.to === id && face && <img className="br-face" src={face} alt="" />}
          </button>
        ))}
        <span className="br-now" style={train} aria-hidden="true">
          🚂
        </span>
        <button ref={shut} type="button" className="br-shut" onClick={onClose} aria-label="Close the map">
          ✕
        </button>
      </div>
    </div>
  );
}
