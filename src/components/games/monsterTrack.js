// Reserve room for the monster's arms at both ends. The light remains on the exact tick.
export function monsterTrack(width, height, index, length) {
  const size = Math.min(height * 0.33, width * 0.14);
  const tick = ((index + 0.5) / length - 0.5) * width;
  const limit = width / 2 - size * 1.16;
  return { size, tick, centre: Math.max(-limit, Math.min(limit, tick)) };
}
