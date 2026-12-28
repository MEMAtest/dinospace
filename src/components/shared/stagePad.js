const TAU = Math.PI * 2;

// The blue stage with rings of light that the best things in the app stand on: his rocket, his racing car.
// Its top is at `y`, and `R` is how wide it is.
export function stagePad(k, g, R, y = 0) {
  const light = (c) => k.paint(c, true);
  k.drum(g, R, R * 1.08, 0.36, '#1d35a4', 0, y - 0.39, 0, 64);
  k.drum(g, R * 0.95, R, 0.14, '#6d8dff', 0, y - 0.16, 0, 64);
  k.drum(g, R * 0.9, R * 0.93, 0.1, '#162a8c', 0, y - 0.05, 0, 64);
  k.hoop(g, R * 0.86, 0.055, light('#57f8ff'), 0, y + 0.01, 0).rotation.x = Math.PI / 2;
  k.hoop(g, R * 0.46, 0.04, light('#ffc21a'), 0, y + 0.01, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 20; i += 1) {
    const a = ((i + 0.5) / 20) * TAU,
      lamp = k.ball(g, 0.5, light(i % 2 ? '#ffdb3c' : '#4cffff'), Math.sin(a) * R * 1.05, y - 0.37, Math.cos(a) * R * 1.05);
    lamp.scale.set(0.26, 0.17, 0.26);
  }
}
// The same, but flat on the floor of a workshop.
export function floorPad(k, g, R, y = 0) {
  const light = (c) => k.paint(c, true);
  k.drum(g, R, R, 0.03, '#6d8dff', 0, y, 0, 64);
  k.drum(g, R * 0.97, R * 0.97, 0.03, '#1d35a4', 0, y + 0.012, 0, 64);
  k.hoop(g, R * 0.9, 0.035, light('#57f8ff'), 0, y + 0.03, 0).rotation.x = Math.PI / 2;
  k.hoop(g, R * 0.55, 0.028, light('#ffc21a'), 0, y + 0.03, 0).rotation.x = Math.PI / 2;
}
