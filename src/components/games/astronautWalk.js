export const jobs = [
  {
    supply: 'battery',
    repair: 'solar panel',
    delivered: 'Power restored!',
    fact: 'Solar panels turn sunlight into electricity.',
  },
  {
    supply: 'oxygen tank',
    repair: 'air valve',
    delivered: 'Air tank filled!',
    fact: 'Astronauts need oxygen to breathe in space.',
  },
  {
    supply: 'spanner',
    repair: 'antenna',
    delivered: 'Signal restored!',
    fact: 'Antennas send messages back to Earth.',
  },
];
export const sequence = ['supply', 'repair', 'dock'];
export function targets(job) {
  const left = job !== 1;
  return {
    supply: { x: left ? 0.18 : 0.82, y: job === 2 ? 0.51 : 0.62 },
    repair: { x: left ? 0.8 : 0.2, y: 0.27 },
    dock: { x: 0.5, y: 0.27 },
  };
}
export function nearest(points, pos, w, h) {
  const radius = Math.max(28, Math.min(w, h) * 0.115);
  return sequence.find((id) => Math.hypot((points[id].x - pos.x) * w, (points[id].y - pos.y) * h) <= radius);
}
export function advance(pos, to, elapsed) {
  const d = Math.hypot(to.x - pos.x, to.y - pos.y);
  if (d <= elapsed) return to;
  return { x: pos.x + ((to.x - pos.x) * elapsed) / d, y: pos.y + ((to.y - pos.y) * elapsed) / d };
}
