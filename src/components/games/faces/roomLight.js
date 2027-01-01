// The room he is in: how dark it is, which way the light comes, and what colour it has. Nothing here draws.
// All brightness here is as the eye sees it, 0 to 1.
const clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  seen = (d, i) => (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;

// A tiny copy of the picture, `w` by `h`, and where his cheeks are in it: [[left, right], ...] as [x, y] from 0 to 1.
export function readRoom(dots, w, h, cheeks = []) {
  let room = 0,
    n = 0;
  const sum = [0, 0, 0];
  for (let i = 0; i < dots.length; i += 12) {
    room += seen(dots, i);
    for (let c = 0; c < 3; c += 1) sum[c] += dots[i + c];
    n += 1;
  }
  const at = ([x, y]) => {
      const col = clamp(Math.floor(x * w), 0, w - 1),
        row = clamp(Math.floor(y * h), 0, h - 1);
      return seen(dots, (row * w + col) * 4);
    },
    faces = cheeks.map(([left, right]) => {
      const a = at(left),
        b = at(right);
      return { light: (a + b) / 2, side: (b - a) / Math.max(0.06, a + b) };
    }),
    most = Math.max(1, ...sum);
  return {
    room: room / n,
    face: faces.length ? faces.reduce((total, one) => total + one.light, 0) / faces.length : null,
    side: faces.length ? faces.reduce((total, one) => total + one.side, 0) / faces.length : 0,
    colour: sum.map((v) => v / most),
  };
}
const WANT = 0.41;
// How much the picture has to be lifted. 1 is not at all. A dark face before a bright window counts as dark.
export function lift({ room, face }) {
  const now = clamp(face === null ? room : Math.min((room + face) / 2, face * 1.35), 0.015, 1);
  return now >= WANT ? 1 : clamp((WANT * (1 - now)) / (now * (1 - WANT)), 1, 6);
}
// So dark that lifting the picture is not enough: then the screen itself becomes a lamp. It goes out again only when the
// room is clearly brighter, because the lamp makes it a little brighter too.
export const tooDark = ({ room, face }, was) => {
  const now = face === null ? room : Math.max(room * 0.6, face);
  return now < (was ? 0.26 : 0.13);
};
// What the light on a mask is like: how strong, from which side (-1 to 1), and a hint of the colour of the room.
export function lampOf(look) {
  const g = lift(look),
    raw = look.face ?? look.room,
    after = (raw * g) / (1 + raw * (g - 1));
  return {
    strong: clamp(0.66 + after * 0.72, 0.72, 1.16),
    side: clamp(look.side * 2.4, -1, 1),
    colour: look.colour.map((v) => 0.68 + 0.32 * v),
  };
}
