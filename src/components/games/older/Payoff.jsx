const COLOURS = ['#f97316', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#8b5cf6'];

// A short burst of confetti. It is only paint: it never catches a finger.
export default function Confetti() {
  return <div className="ob-confetti" aria-hidden="true">
    {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 100}%`, background: COLOURS[i % COLOURS.length], animationDelay: `${(i % 6) * 90}ms` }} />)}
  </div>;
}

export function Dots({ total, done, label }) {
  return <div className="ob-dots" role="img" aria-label={label ?? `${done} of ${total}`}>
    {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < done || undefined} />)}
  </div>;
}
