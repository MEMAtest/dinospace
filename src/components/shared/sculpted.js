// Shapes that were sculpted beforehand (scripts/kids, scripts/street) and wait in a data file. They bring their own colours
// with soft shadows in them, and `bake` in trainModels.js takes them as they are.
import { BufferAttribute, BufferGeometry, Color } from 'three';

// Plain loops: these are long lists, and a slow tablet is waiting for them.
const bytes = (text) => {
  const raw = atob(text),
    list = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) list[i] = raw.charCodeAt(i);
  return list;
};
const scaled = (from, size) => {
  const list = new Float32Array(from.length);
  for (let i = 0; i < from.length; i += 1) list[i] = from[i] * size;
  return list;
};
const LIGHT = Float32Array.from({ length: 256 }, (_, v) => (v / 255) ** 2);
// `colours` paints the parts that have a name; null leaves a part out. `snow` lies on everything that faces the sky.
export function openShape({ n, fine, zones, spots, ways, tones, index }, colours = {}, snow = false) {
  const shape = new BufferGeometry(),
    flat = new Int16Array(bytes(spots).buffer),
    faces = new Int8Array(bytes(ways).buffer),
    dots = bytes(tones),
    tint = new Float32Array(dots.length),
    hidden = new Uint8Array(n),
    paint = new Color();
  for (let i = 0; i < dots.length; i += 1) tint[i] = LIGHT[dots[i]];
  for (const [zone, from, many] of zones) {
    if (colours[zone] === null) hidden.fill(1, from, from + many);
    paint.set(colours[zone] ?? '#ffffff');
    for (let i = from; i < from + many; i += 1) {
      tint[i * 3] *= paint.r;
      tint[i * 3 + 1] *= paint.g;
      tint[i * 3 + 2] *= paint.b;
    }
  }
  if (snow)
    for (let i = 0; i < n; i += 1) {
      const t = Math.min(1, Math.max(0, (faces[i * 3 + 1] / 127 - 0.25) * 4));
      [0.9, 0.95, 1].forEach((v, m) => (tint[i * 3 + m] += (v - tint[i * 3 + m]) * t));
    }
  shape.setAttribute('position', new BufferAttribute(scaled(flat, 1 / fine), 3));
  shape.setAttribute('normal', new BufferAttribute(scaled(faces, 1 / 127), 3));
  shape.setAttribute('color', new BufferAttribute(tint, 3));
  const all = new Uint16Array(bytes(index).buffer);
  let left = all.length;
  if (hidden.includes(1)) {
    left = 0;
    for (let i = 0; i < all.length; i += 3)
      if (!hidden[all[i]]) {
        all.copyWithin(left, i, i + 3);
        left += 3;
      }
  }
  shape.setIndex(new BufferAttribute(all.slice(0, left), 1));
  shape.userData.painted = true;
  return shape;
}
// A shelf of them: every shape is opened once for each set of colours, and then shared by all games.
export function shelf(shapes) {
  const made = new Map();
  return (name, colours = {}, snow = false) => {
    const key = `${name} ${snow} ${Object.values(colours).join()}`;
    if (!made.has(key)) made.set(key, openShape(shapes[name], colours, snow));
    return made.get(key);
  };
}
