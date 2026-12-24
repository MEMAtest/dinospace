// Stroke paths in UK school order and direction. Letters sit in a box 100 wide:
// capitals and tall letters from y 0 to 100, small letters from 50 to 100,
// tails down to 145. Angles are as on screen: 0 is right, 90 is down, so a
// growing angle goes clockwise.
const line = (...points) => points;
const arc = (cx, cy, rx, ry, from, to) => {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 12));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (from + (to - from) * (i / steps)) * Math.PI / 180;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  });
};
const curve = (a, b, c, d) => Array.from({ length: 17 }, (_, i) => {
  const t = i / 16, u = 1 - t;
  return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
});
const join = (...parts) => parts.flat();
const dot = (x, y) => [[x, y], [x, y]];

// The round part shared by a, d, g and q: from the top right, anticlockwise.
const bowl = arc(50, 75, 25, 25, -40, -360);

export const LETTER_STROKES = Object.freeze({
  A: [line([50, 0], [16, 100]), line([50, 0], [84, 100]), line([30, 62], [70, 62])],
  S: [join(curve([76, 18], [64, -6], [22, -4], [24, 24]), curve([24, 24], [26, 50], [78, 46], [78, 74]), curve([78, 74], [78, 104], [32, 108], [20, 82]))],
  K: [line([26, 0], [26, 100]), line([76, 0], [28, 56], [78, 100])],
  I: [line([50, 0], [50, 100]), line([22, 0], [78, 0]), line([22, 100], [78, 100])],
  a: [join(bowl, line([75, 55], [75, 100]))],
  b: [join(line([28, 0], [28, 100], [28, 75]), arc(52, 75, 24, 25, 180, 500))],
  c: [arc(52, 75, 25, 25, -40, -320)],
  d: [join(bowl, line([75, 55], [75, 0], [75, 100]))],
  e: [join(line([26, 75], [76, 75]), arc(51, 75, 25, 25, 0, -315))],
  f: [join(arc(58, 18, 18, 18, -20, -180), line([40, 100])), line([20, 50], [66, 50])],
  g: [join(bowl, line([75, 55], [75, 124]), arc(52, 124, 23, 21, 0, 160))],
  h: [join(line([28, 0], [28, 100], [28, 72]), arc(50, 72, 22, 22, 180, 360), line([72, 100]))],
  i: [line([50, 50], [50, 100]), dot(50, 25)],
  j: [join(line([60, 50], [60, 124]), arc(42, 124, 18, 21, 0, 160)), dot(60, 25)],
  k: [line([28, 0], [28, 100]), line([72, 50], [30, 76], [74, 100])],
  l: [join(line([46, 0], [46, 88]), arc(60, 88, 14, 12, 180, 70))],
  m: [join(line([14, 50], [14, 100], [14, 68]), arc(32, 68, 18, 18, 180, 360), line([50, 100], [50, 68]), arc(68, 68, 18, 18, 180, 360), line([86, 100]))],
  n: [join(line([28, 50], [28, 100], [28, 72]), arc(50, 72, 22, 22, 180, 360), line([72, 100]))],
  o: [arc(50, 75, 26, 25, -90, -450)],
  p: [join(line([28, 50], [28, 145], [28, 75]), arc(52, 75, 24, 25, 180, 500))],
  q: [join(bowl, line([75, 55], [75, 142], [90, 128]))],
  r: [join(line([34, 50], [34, 100], [34, 72]), arc(56, 72, 22, 22, 180, 320))],
  s: [join(curve([70, 57], [60, 45], [30, 47], [31, 62]), curve([31, 62], [32, 76], [70, 72], [71, 87]), curve([71, 87], [72, 103], [40, 106], [28, 93]))],
  t: [join(line([46, 18], [46, 86]), arc(60, 86, 14, 14, 180, 60)), line([24, 50], [70, 50])],
  u: [join(line([28, 50], [28, 78]), arc(50, 78, 22, 22, 180, 0), line([72, 50], [72, 100]))],
  v: [line([24, 50], [50, 100], [76, 50])],
  w: [line([10, 50], [30, 100], [50, 58], [70, 100], [90, 50])],
  x: [line([26, 50], [74, 100]), line([74, 50], [26, 100])],
  y: [line([26, 50], [50, 100]), line([74, 50], [38, 142])],
  z: [line([26, 50], [74, 50], [26, 100], [74, 100])],
});

export const LINE_STROKES = Object.freeze({
  road: [line([0, 50], [200, 50])],
  hills: [Array.from({ length: 61 }, (_, i) => [i * 200 / 60, 50 - 34 * Math.sin(i * Math.PI / 30)])],
  rocket: [curve([0, 100], [20, 20], [100, -10], [200, 8])],
  steps: [join(curve([0, 70], [30, -10], [70, -10], [100, 50]), curve([100, 50], [130, 110], [170, 110], [200, 30]))],
  circle: [arc(50, 50, 50, 50, -90, -450)],
  cross: [line([50, 0], [50, 100]), line([0, 50], [100, 50])],
  square: [line([0, 0], [0, 100], [100, 100], [100, 0], [0, 0])],
  triangle: [line([50, 0], [0, 90], [100, 90], [50, 0])],
});
