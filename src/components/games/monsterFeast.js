// Screen fractions are shared between the toy positions and the touch targets.
export const trayTop = 0.42;
export function trayShape(count) {
  const cols = Math.min(count, Math.ceil(Math.sqrt(count * 1.3)));
  return { cols, rows: Math.ceil(count / cols) };
}
export function spot(index, count) {
  const { cols, rows } = trayShape(count);
  const row = Math.floor(index / cols);
  const width = Math.min(count - row * cols, cols);
  return {
    x: ((index % cols) + 0.5 + (cols - width) / 2) / cols,
    y: trayTop + ((row + 0.5) / rows) * (1 - trayTop),
  };
}
export function toggleSnack(marked, index) {
  return marked.includes(index) ? marked.filter((i) => i !== index) : [...marked, index];
}
export function feedingPose({ w, h, items, buddy, face, arms, eyes }, state, t) {
  const { marked, drag, flight } = state;
  const pick = drag || flight;
  const jump = flight && !drag ? Math.sin(Math.PI * t) : 0;
  const size = Math.min(w * 0.192, h * 0.18);
  buddy.position.set(0, h * 0.306 + size * 0.05 * jump, 0);
  buddy.scale.set(size * (1 + 0.04 * jump), size * (1 - 0.07 * jump), size * 0.63);
  const look = drag ? drag.x - 0.5 : 0;
  buddy.rotation.y = look * 0.7;
  face.scale.y = 0.15 + (drag ? 0.1 : 0.08 * jump);
  eyes.forEach((eye, i) => {
    eye.position.x = (i ? 1 : -1) * 0.27 + look * 0.13;
    eye.position.y = 0.14 - (drag ? 0.1 * (drag.y - 0.2) : 0);
  });
  arms.forEach((arm, i) => {
    arm.rotation.z = (i ? 1 : -1) * (0.68 + (drag ? 0.8 : jump * 1.1));
  });
  const { cols, rows } = trayShape(items.length);
  const r = Math.min(w / cols, (h * (1 - trayTop)) / rows) * 0.47;
  items.forEach((item, i) => {
    const p = spot(i, items.length);
    const held = i === pick?.index;
    const moving = held && flight && !drag && t < 1;
    item.visible = !marked.includes(i) || moving;
    if (!item.visible) return;
    let { x, y } = p;
    if (held && drag) ({ x, y } = drag);
    if (moving) {
      const start = flight.from || p;
      x = start.x + (0.5 - start.x) * t;
      y = start.y + (0.194 + (size * 0.25) / h - start.y) * t - 0.09 * jump;
    }
    item.position.set((x - 0.5) * w, (0.5 - y) * h, moving || (held && drag) ? size * 0.65 : 0);
    item.scale.setScalar(r * (moving ? 1 - t * t : held && drag ? 0.74 : 1));
    item.rotation.z = moving ? Math.PI * 2 * t : 0;
  });
  return !!flight && !drag && t < 1;
}
