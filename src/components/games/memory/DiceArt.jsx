// Two glossy dice: anything may come.
const DOTS = {
  5: [
    [-22, -22],
    [22, -22],
    [0, 0],
    [-22, 22],
    [22, 22],
  ],
  3: [
    [-22, -22],
    [0, 0],
    [22, 22],
  ],
};
const Die = ({ x, y, turn, size, face, id }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    <rect x="-46" y="-40" width="92" height="92" rx="24" fill="#7a1d12" opacity=".35" />
    <rect x="-46" y="-46" width="92" height="92" rx="24" fill={`url(#${id})`} stroke="#fff" strokeWidth="5" />
    <path d="M-34 -22 Q-32 -36 -18 -37 H18 Q31 -36 34 -24 Q0 -34 -34 -22Z" fill="#fff" opacity=".45" />
    {DOTS[face].map(([a, b]) => (
      <circle key={`${a}${b}`} cx={a} cy={b} r="9" fill="#fff" />
    ))}
  </g>
);
export default function DiceArt() {
  return (
    <svg className="mm-dice" viewBox="0 0 200 170" aria-hidden="true">
      <defs>
        <linearGradient id="mm-die-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a5c" />
          <stop offset="1" stopColor="#d6321f" />
        </linearGradient>
        <linearGradient id="mm-die-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#67b8ff" />
          <stop offset="1" stopColor="#1f5fd0" />
        </linearGradient>
      </defs>
      <Die x={138} y={64} turn={16} size={0.92} face={3} id="mm-die-b" />
      <Die x={68} y={96} turn={-11} size={1.08} face={5} id="mm-die-a" />
    </svg>
  );
}
