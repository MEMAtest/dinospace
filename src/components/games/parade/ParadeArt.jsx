import { PATTERN_SHAPES } from '../../../data/patternAdventure.js';
import leaderArt from '../../../assets/little/askia-detective.webp';

// Smiling toy shapes. The names stay the ones the recorded clues use.
const FACE_AT = { circle: 52, square: 52, star: 55, diamond: 51, sun: 51, drum: 60 };

export function PatternShape({ token, count = 1 }) {
  const item = PATTERN_SHAPES[token];
  if (!item) return null;
  const paths = {
    star: <polygon points="50,7 61,37 94,38 68,58 78,91 50,72 22,91 32,58 6,38 39,37" />,
    leaf: <path d="M18 72C15 35 43 10 84 16c2 40-23 68-62 56l38-39" />,
    diamond: <polygon points="50,5 92,50 50,95 8,50" />,
    sun: <><circle cx="50" cy="50" r="24" /><path d="M50 4v14m0 64v14M4 50h14m64 0h14M17 17l10 10m46 46 10 10m0-66L73 27M27 73 17 83" fill="none" stroke={item.color} strokeWidth="9" strokeLinecap="round" /></>,
    drum: <><ellipse cx="50" cy="27" rx="34" ry="13" /><path d="M16 27v44c0 8 15 15 34 15s34-7 34-15V27M16 45c0 8 15 14 34 14s34-6 34-14" fill="none" stroke="#633d53" strokeWidth="5" /><path d="M32 27v44m36-44v44" stroke="#fff" strokeWidth="4" opacity=".8" /></>,
  };
  return <span className="pp-shape" data-count={count} role="img" aria-label={`${count} ${item.name}${count === 1 ? '' : 's'}`}>
    {Array.from({ length: count }, (_, index) => <svg key={index} aria-hidden="true" viewBox="0 0 100 100" style={{ fill: item.color }}>
      <g stroke="#0003" strokeWidth="3">
        {item.shape === 'circle' && <circle cx="50" cy="50" r="41" />}
        {item.shape === 'square' && <rect x="10" y="10" width="80" height="80" rx="13" />}
        {paths[item.shape]}
      </g>
      {FACE_AT[item.shape] && <g fill="#2b1a4d" transform={`translate(50 ${FACE_AT[item.shape]})`}>
        <ellipse cx="-11" cy="-3" rx="4.6" ry="6.4" /><ellipse cx="11" cy="-3" rx="4.6" ry="6.4" />
        <circle cx="-9.6" cy="-5.4" r="1.7" fill="#fff" /><circle cx="12.4" cy="-5.4" r="1.7" fill="#fff" />
        <path d="M-8 7Q0 15 8 7" fill="none" stroke="#2b1a4d" strokeWidth="3.4" strokeLinecap="round" />
      </g>}
    </svg>)}
  </span>;
}

export const Leader = () => <div className="pp-leader" aria-hidden="true"><img src={leaderArt} alt="" draggable="false" /></div>;
