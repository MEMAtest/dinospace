import { sideOf } from './jigsawShape.js';

// A square cut into that many pieces.
export default function SizeIcon({ count }) {
  const n = sideOf(count), step = 40 / n;
  const lines = Array.from({ length: n - 1 }, (_, i) => 2 + step * (i + 1));
  return <svg viewBox="0 0 44 44" aria-hidden="true" className="jg-size-icon">
    <rect x="2" y="2" width="40" height="40" rx="4" />
    {lines.map((at) => <path key={at} d={`M${at} 2V42M2 ${at}H42`} style={{ strokeWidth: n > 7 ? 1 : n > 4 ? 1.5 : 2.5 }} />)}
  </svg>;
}
