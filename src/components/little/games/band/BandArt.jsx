// The instruments and the button pictures. Instruments are drawn on the same
// square as their animal, so each one sits in its paws.
import { NOTE_COLOURS } from './bandPlan.js';

const Paw = ({ x, y, fill, r = 0 }) => <g transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="6.4" ry="5.2" fill={fill} stroke="#0003" strokeWidth=".8" /><path d="M-2.4 2v2.6M.4 2.4v2.8M3.2 2v2.4" stroke="#0004" strokeWidth=".7" /></g>;
const Stick = ({ x1, y1, x2, y2, ball, side }) => <g data-part={side} style={{ transformOrigin: `${x1}px ${y1}px` }}><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#c98a4b" strokeWidth="2.6" /><circle cx={x2} cy={y2} r="3.8" fill={ball} stroke="#0003" strokeWidth=".8" /></g>;

const DRAW = {
  uke: () => <>
    <g data-part="body" style={{ transformOrigin: '42px 76px' }}>
      <path d="M48 70 84 52l4 7-36 19Z" fill="#8a4b23" />
      <path d="m82 50 11-6 5 10-11 6Z" fill="#c8772f" /><circle cx="88" cy="46" r="1.8" fill="#fff" /><circle cx="95" cy="56" r="1.8" fill="#fff" />
      <path d="M43 61c9-2 13 6 11 11 9 3 9 17-1 24s-26 6-31-4 2-18 9-18c1-6 5-12 12-13Z" fill="#f2a33c" stroke="#8a4b23" strokeWidth="2.4" />
      <circle cx="39" cy="80" r="7" fill="#5b2d12" /><circle cx="39" cy="80" r="8.6" fill="none" stroke="#ffe3a8" strokeWidth="1.4" />
      <path d="m27 87 60-34M29 90l59-34M31 93l58-33" stroke="#fff8e6" strokeWidth=".7" />
    </g>
    <g data-part="right" style={{ transformOrigin: '30px 70px' }}><Paw x={28} y={76} fill="#f0a352" r={30} /></g>
    <Paw x={72} y={61} fill="#f0a352" r={-25} />
  </>,
  xylo: () => <>
    <path d="M10 80 90 84v5L10 94ZM14 92l-3 7M86 88l3 9" stroke="#8a4b23" strokeWidth="3.4" fill="#a65d2e" />
    {NOTE_COLOURS.map((colour, i) => <g key={colour} data-part={`note${i}`} style={{ transformOrigin: `${19 + i * 15.5}px 85px` }}>
      <rect x={13 + i * 15.5} y={70 + i * 2.2} width="12.4" height={30 - i * 4.4} rx="3.4" fill={colour} stroke="#0004" strokeWidth=".8" />
      <circle cx={19.2 + i * 15.5} cy={73.6 + i * 2.2} r="1.3" fill="#fff" /><circle cx={19.2 + i * 15.5} cy={96.4 - i * 2.2} r="1.3" fill="#fff" />
    </g>)}
    <Stick side="left" x1={22} y1={62} x2={38} y2={72} ball="#ec4899" /><Stick side="right" x1={78} y1={62} x2={62} y2={73} ball="#8b5cf6" />
    <Paw x={22} y={63} fill="#f3e4cc" r={35} /><Paw x={78} y={63} fill="#f3e4cc" r={-35} />
  </>,
  drum: () => <>
    <g data-part="body" style={{ transformOrigin: '50px 99px' }}>
      <path d="M23 74v17c0 11 54 11 54 0V74Z" fill="#e5394b" />
      <path d="m24 79 9 16 9-14 8 16 8-16 9 14 9-16" stroke="#ffe27a" strokeWidth="1.7" fill="none" />
      <path d="M23 89c0 11 54 11 54 0v5c0 11-54 11-54 0Z" fill="#2563eb" />
      <ellipse cx="50" cy="74" rx="27" ry="8.4" fill="#fff6e0" stroke="#2563eb" strokeWidth="3.4" />
    </g>
    <Stick side="left" x1={21} y1={59} x2={39} y2={72} ball="#fff1c9" /><Stick side="right" x1={79} y1={59} x2={61} y2={72} ball="#fff1c9" />
    <Paw x={21} y={60} fill="#e2ab68" r={35} /><Paw x={79} y={60} fill="#e2ab68" r={-35} />
  </>,
  trumpet: () => <>
    <g data-part="body" style={{ transformOrigin: '50px 49px' }}>
      <path d="M49 49 80 59" stroke="#b7791f" strokeWidth="6" /><path d="M49 49 80 59" stroke="#ffd34d" strokeWidth="3.6" />
      <path d="M58 56v11q0 4 5 5l9 3q6 1 6-5v-8" stroke="#e0a526" strokeWidth="3.4" fill="none" />
      <path d="M61 49v10M67 51v10M73 53v10" stroke="#e0a526" strokeWidth="3.2" />
      <path d="M59.4 48.6h3.4M65.4 50.4h3.4M71.4 52.4h3.4" stroke="#fff3c4" strokeWidth="2.8" />
      <ellipse cx="49" cy="49" rx="2.6" ry="4" transform="rotate(18 49 49)" fill="#ffe27a" stroke="#b7791f" />
      <path d="M77 55q9 1 15-8l6 30q-10-7-20-12Z" fill="#ffd34d" stroke="#b7791f" strokeWidth="1.6" />
      <ellipse cx="95" cy="62" rx="3.6" ry="15.4" transform="rotate(-11 95 62)" fill="#f6b92b" stroke="#fff0b8" strokeWidth="1.4" />
    </g>
    <Paw x={62} y={67} fill="#332e2e" r={12} /><Paw x={74} y={70} fill="#332e2e" r={12} />
  </>,
  shaker: () => <>
    {[['left', 16, -28, '#22c55e'], ['right', 84, 28, '#ef4444']].map(([side, x, tilt, colour]) => <g key={side} data-part={side} style={{ transformOrigin: `${x}px 72px` }}>
      <g transform={`rotate(${tilt} ${x} 72)`}>
        <path d={`M${x} 56v24`} stroke="#c98a4b" strokeWidth="4.6" />
        <ellipse cx={x} cy="48" rx="10" ry="12.4" fill={colour} stroke="#0003" />
        <path d={`M${x - 9.6} 45q9.6 4 19.2 0M${x - 9.4} 52q9.4 4 18.8 0`} stroke="#ffe27a" strokeWidth="2" fill="none" />
        <circle cx={x - 4} cy="40.6" r="2" fill="#fff9" />
      </g>
      <Paw x={x} y={72} fill="#ffd93b" r={tilt} />
    </g>)}
  </>,
};
export const Instrument = ({ id, className }) => <svg className={className} viewBox="0 0 100 100" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">{DRAW[id]()}</svg>;

// Just the instrument, for small places such as the song grid.
const CROP = { uke: '14 40 88 62', xylo: '8 66 84 36', drum: '18 58 64 46', trumpet: '44 40 58 40', shaker: '2 32 96 50' };
export const Mini = ({ id }) => <svg className="bd-mini" viewBox={CROP[id]} aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">{DRAW[id]()}</svg>;

const star = 'm32 6 8 16.6 18 2.4-13 12.6 3.2 18L32 47l-16.2 8.6 3.2-18L6 25l18-2.4Z';
const P = {
  play: <><circle cx="21" cy="47" r="9" fill="#8b5cf6" /><circle cx="47" cy="41" r="9" fill="#8b5cf6" /><path d="M27 47V14l26-6v33" stroke="#8b5cf6" strokeWidth="6" /><path d="M27 23l26-6" stroke="#ec4899" strokeWidth="7" /></>,
  copy: <><path d="M17 30a15 15 0 0 1 30 0c0 9-9 10-9 18a8 8 0 0 1-14 4" stroke="#0ea5e9" strokeWidth="6.5" /><path d="M25 31a7 7 0 0 1 14 0c0 4-6 4-6 9" stroke="#0ea5e9" strokeWidth="5" /><path d="M54 16q7 12 0 25M9 18q-6 11 0 23" stroke="#f59e0b" strokeWidth="5" /></>,
  song: <>{['#ef4444', '#facc15', '#e2e8f0', '#e2e8f0', '#22c55e', '#e2e8f0', '#3b82f6', '#e2e8f0', '#fb8c00'].map((fill, i) => <rect key={i} x={7 + (i % 3) * 17.5} y={7 + Math.floor(i / 3) * 17.5} width="15" height="15" rx="4" fill={fill} />)}</>,
  beat: <><path d="M22 8h20l10 48H12Z" fill="#f59e0b" /><path d="M24 14h16l3 17H21Z" fill="#fff6e2" /><path d="M32 46 46 12" stroke="#334a68" strokeWidth="5" /><circle cx="42" cy="22" r="5.5" fill="#ef4444" /><path d="M14 46h36" stroke="#8a4b23" strokeWidth="5" /></>,
  again: <><path d="M47 21a19 19 0 1 0 4 17" stroke="#334a68" strokeWidth="7" /><path d="M52 8v17H35Z" fill="#334a68" /></>,
  go: <path d="M18 9 54 32 18 55Z" fill="#fff" stroke="#fff" strokeWidth="6" />,
  stop: <rect x="14" y="14" width="36" height="36" rx="7" fill="#fff" />,
  sun: <><circle cx="32" cy="32" r="14" fill="#facc15" /><path d="M32 5v8M32 51v8M5 32h8M51 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6" stroke="#f59e0b" strokeWidth="5.5" /></>,
  moon: <path d="M40 7A26 26 0 1 0 57 44 21 21 0 0 1 40 7Z" fill="#a5b4fc" stroke="#6366f1" strokeWidth="3.5" />,
  star: <path d={star} fill="#f472b6" stroke="#db2777" strokeWidth="3.5" />,
  gold: <path d={star} fill="#facc15" stroke="#d97706" strokeWidth="3.5" />,
  clear: <><path d="M46 6 32 30" stroke="#8a4b23" strokeWidth="6" /><path d="m22 26 20 11-7 21q-15 0-27-12Z" fill="#facc15" /><path d="m17 38 9 8M26 33l12 7" stroke="#d97706" strokeWidth="4" /></>,
  undo: <path d="M25 14 11 27l14 13M12 27h25a14 14 0 0 1 0 28H24" stroke="#334a68" strokeWidth="7" />,
  more: <><path d="M8 32h38M34 16l18 16-18 16" stroke="#334a68" strokeWidth="8" /></>,
  on: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#334a68" /><path d="M42 23q8 9 0 18M49 15q15 17 0 34" stroke="#0ea5e9" strokeWidth="5.5" /></>,
  off: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#94a3b8" /><path d="m43 24 15 16M58 24 43 40" stroke="#e5484d" strokeWidth="6.5" /></>,
};
export const Icon = ({ id }) => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{P[id]}</svg>;
