import { BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Group, PlaneGeometry, RepeatWrapping, SRGBColorSpace, SphereGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeKit } from '../train/trainModels.js';
import { buildGood } from './shopGoods.js';
import { GOODS } from './shopPlan.js';
import { COINS, isNote, price } from './money.js';

const TAU = Math.PI * 2;

// The train's box of shapes, with fewer triangles in the small ones: a seed on
// a strawberry does not need to be as round as an apple.
export function shopKit() {
  const k = makeKit();
  return {
    ...k,
    ball: (parent, r, colour, x, y, z, glow) => (r >= 0.13 ? k.ball(parent, r, colour, x, y, z, glow) : k.put(parent, k.shape(`small${r}`, () => new SphereGeometry(r, r < 0.05 ? 8 : 12, r < 0.05 ? 5 : 8)), colour, x, y, z, glow)),
    box: (parent, w, h, d, colour, x, y, z, r = 0.06) => k.put(parent, k.shape(`box${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, Math.min(w, h, d) > 0.25 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), colour, x, y, z),
    pill: (parent, r, h, colour, x, y, z) => (r > 0.12 ? k.pill(parent, r, h, colour, x, y, z) : k.put(parent, k.shape(`tab${r},${h}`, () => new CapsuleGeometry(r, h, 3, 10)), colour, x, y, z)),
    hoop: (parent, r, t, colour, x, y, z) => ((r > 0.25 && t > 0.04) || r > 0.9 ? k.hoop(parent, r, t, colour, x, y, z) : k.put(parent, k.shape(`ring${r},${t}`, () => new TorusGeometry(r, t, 5, 20)), colour, x, y, z)),
  };
}

// What makes each shop look like itself.
export const LOOKS = Object.freeze({
  fruit: { wall: ['#cdeab0', '#b7de95'], pattern: 'stripes', post: '#b9793f', board: '#d39a5c', back: '#fff1cf', edge: ['#3ea85a', '#ffffff'], counter: ['#4fae62', '#5fbd70'], top: '#d9a066', till: '#ff6b57', bag: '#ffb347', door: '#3ea85a', air: '#eaf8ff' },
  toys: { wall: ['#ffd873', '#ffcb52'], pattern: 'dots', post: '#ff5d5d', board: '#4a90f0', back: '#fff9e3', edge: ['#ff5d5d', '#ffffff', '#2f9bff', '#ffffff'], counter: ['#ff6b5e', '#ff7d70'], top: '#ffd23c', till: '#3f7fe8', bag: '#6cc5ff', door: '#e84d5b', air: '#fff6dc' },
  bakery: { wall: ['#ffc3d9', '#ffaeca'], pattern: 'checks', post: '#fff1e4', board: '#f3dcc6', back: '#b87b56', edge: ['#ff8fbb', '#ffffff'], counter: ['#8a5a3c', '#97674a'], top: '#fff0dc', till: '#5cc7c0', bag: '#ffd98a', door: '#c2688c', air: '#fff0f6' },
  space: { wall: ['#1d2460', '#232b70'], pattern: 'stars', post: '#aab6ee', board: '#6f7fd8', back: '#30398a', edge: ['#38e0d0', '#7a5cff'], counter: ['#4a3fa8', '#5548b8'], top: '#c3ccf7', till: '#ff7a3d', bag: '#38cfc0', door: '#7a5cff', air: '#dfe4ff' },
  dino: { wall: ['#f1cd93', '#e8bd7c'], pattern: 'rocks', post: '#fff1d6', board: '#9a6a3f', back: '#7f9a55', edge: ['#5aa544', '#79c25c'], counter: ['#a9835a', '#b58f65'], top: '#7a5433', till: '#5fae4e', bag: '#f08a4b', door: '#6d8a3f', air: '#fff2dc' },
  ices: { wall: ['#aee6ee', '#93d9e6'], pattern: 'waves', post: '#fff4e8', board: '#ff9fc6', back: '#fff6fb', edge: ['#ff8fc4', '#ffffff', '#6fd3e8', '#ffffff'], counter: ['#3fb9c9', '#53c8d6'], top: '#fff4e2', till: '#ff7fb2', bag: '#8fe3cf', door: '#ff8fc4', air: '#e4fbff' },
  garden: { wall: ['#f5e2b0', '#e6cd8c'], pattern: 'leaves', post: '#f6eddc', board: '#8fbb6c', back: '#f3f9e4', edge: ['#5fae4e', '#79c25c'], counter: ['#c9744a', '#d5835a'], top: '#e9c08c', till: '#b57bff', bag: '#ffc83c', door: '#5f9f56', air: '#f2ffe4' },
});
// Pots of paint for a shop that has everything else. The first is its own.
export const PAINT_POTS = Object.freeze([null, ['#bfe6ff', '#a9dbfb'], ['#dccbff', '#cfbaff'], ['#ffd3b8', '#ffc5a3'], ['#b9efd9', '#a4e6cb'], ['#ffc2c9', '#ffb0b9']]);

const canvasMap = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
  return map;
};
const odd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function wallPaper(shop, paint) {
  const { pattern, wall } = LOOKS[shop], [a, b] = PAINT_POTS[paint] ?? wall, night = pattern === 'stars' && !paint;
  const map = canvasMap(512, 512, (g, S) => {
    g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b;
    if (pattern === 'stripes') for (let i = 0; i < 4; i += 1) g.fillRect(i * 128, 0, 64, S);
    if (pattern === 'checks') for (let i = 0; i < 8; i += 1) for (let j = 0; j < 8; j += 1) if ((i + j) % 2) { g.beginPath(); g.moveTo(i * 64 + 32, j * 64); g.lineTo(i * 64 + 64, j * 64 + 32); g.lineTo(i * 64 + 32, j * 64 + 64); g.lineTo(i * 64, j * 64 + 32); g.fill(); }
    if (pattern === 'dots') for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) { g.fillStyle = paint ? b : ['#ff9d8a', '#8fd0ff', '#a5e3ac', '#ffffff'][(i + j * 3) % 4]; g.beginPath(); g.arc(i * 128 + (j % 2 ? 96 : 32), j * 128 + 64, 17, 0, 7); g.fill(); }
    if (pattern === 'stars') for (let i = 0; i < 46; i += 1) { const x = odd(i) * S, y = odd(i + 50) * S, r = 1.5 + odd(i + 90) * 3.4; g.fillStyle = night ? (i % 5 ? '#ffffffcc' : '#ffe08a') : '#ffffffd0'; g.beginPath(); if (i % 6) g.arc(x, y, r, 0, 7); else for (let k = 0; k < 8; k += 1) g.lineTo(x + Math.cos(k * Math.PI / 4) * (k % 2 ? r * 0.9 : r * 3), y + Math.sin(k * Math.PI / 4) * (k % 2 ? r * 0.9 : r * 3)); g.fill(); }
    if (pattern === 'waves') for (let j = 0; j < 8; j += 1) { g.lineWidth = 15; g.strokeStyle = b; g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, j * 64 + 32 + Math.sin(x / S * TAU * 4) * 11); g.stroke(); }
    if (pattern === 'leaves') for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) for (const side of [-1, 1]) { g.beginPath(); g.ellipse(i * 128 + (j % 2 ? 96 : 32) + side * 13, j * 128 + 64, 20, 9, side * -0.7, 0, 7); g.fill(); }
    if (pattern === 'rocks') for (let j = 0; j < 4; j += 1) { g.beginPath(); g.moveTo(0, j * 128 + 40); for (let i = 0; i <= 8; i += 1) g.lineTo(i * 64, j * 128 + 40 + Math.sin(i / 8 * TAU + j) * 14); for (let i = 8; i >= 0; i -= 1) g.lineTo(i * 64, j * 128 + 92 + Math.sin(i / 8 * TAU + j + 0.8) * 12); g.fill(); }
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}
export function counterFront(shop) {
  const { counter: [a, b] } = LOOKS[shop], map = canvasMap(256, 256, (g, S) => { g.fillStyle = a; g.fillRect(0, 0, S, S); g.fillStyle = b; g.fillRect(6, 0, 116, S); g.fillRect(134, 0, 116, S); g.fillStyle = '#00000018'; g.fillRect(124, 0, 8, S); g.fillRect(0, 0, 4, S); g.fillRect(252, 0, 4, S); });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

// ---- coins: our own simple toys, with the right sizes, shapes and colours ----
const MM = { 1: 20.3, 2: 25.9, 5: 18, 10: 24.5, 20: 21.4, 50: 27.3, 100: 23.4, 200: 28.4 };
// Notes are drawn wider than any coin. NOTE is width and height.
const NOTE = Object.freeze({ 500: [1.5, 0.8], 1000: [1.62, 0.85] });
export const coinSize = (value) => (isNote(value) ? 1 : MM[value] / MM[200]);
const METAL = { copper: ['#c9773f', '#eaa66f', '#6a3113'], silver: ['#cdd6e2', '#f4f8fd', '#36425e'], gold: ['#e9b32f', '#ffdf7d', '#36425e'] };
const metalOf = (value) => (value < 5 ? 'copper' : value < 100 ? 'silver' : 'gold');
const SIDES = { 20: 7, 50: 7, 100: 12 };
// How far the edge is from the middle, in each direction.
const edgeAt = (value, angle) => {
  const n = SIDES[value];
  if (!n) return 1;
  const part = TAU / n, a = ((angle % part) + part) % part, flat = Math.cos(part / 2) / Math.cos(a - part / 2);
  return n === 7 ? flat * 0.62 + 0.38 : flat;
};
function coinPath(g, value, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 168; i += 1) { const a = i / 168 * TAU, d = r * edgeAt(value, a); g.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d); }
  g.closePath();
}
export const coinFaces = () => canvasMap(1024, 512, (g) => COINS.forEach((value, i) => {
  const x = (i % 4) * 256 + 128, y = Math.floor(i / 4) * 256 + 128, [base, light, ink] = METAL[metalOf(value)], big = value >= 100;
  g.fillStyle = base; g.fillRect(x - 128, y - 128, 256, 256);
  g.fillStyle = light; coinPath(g, value, x, y, 120); g.fill();
  g.fillStyle = base; coinPath(g, value, x, y, 106); g.fill();
  if (big) { g.fillStyle = '#f0f4fa'; g.beginPath(); g.arc(x, y, 82, 0, 7); g.fill(); g.fillStyle = '#d5dde8'; g.beginPath(); g.arc(x, y, 76, 0, 7); g.fill(); }
  g.fillStyle = light;
  for (let k = 0; k < 28; k += 1) { const a = k / 28 * TAU, d = (big ? 94 : 97) * edgeAt(value, a); g.beginPath(); g.arc(x + Math.sin(a) * d, y - Math.cos(a) * d, 3.6, 0, 7); g.fill(); }
  const text = price(value);
  g.font = `900 ${text.length > 2 ? 88 : 112}px "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = big ? '#f4f8fd' : light; g.lineWidth = 12; g.strokeText(text, x, y + 7); g.fillStyle = ink; g.fillText(text, x, y + 7);
}));
export function coinShape(value) {
  const at = COINS.indexOf(value), cx = ((at % 4) * 256 + 128) / 1024, cy = 1 - (Math.floor(at / 4) * 256 + 128) / 512, size = coinSize(value) / 2, thick = 0.075, N = SIDES[value] ? 84 : 40;
  const position = [], uv = [], corner = (x, y, z, u = x / size, v = y / size) => { position.push(x, y, z); uv.push(cx + u * 120 / 1024, cy + v * 120 / 512); };
  for (let i = 0; i < N; i += 1) {
    const [p, q] = [i, i + 1].map((n) => { const a = n / N * TAU, d = size * edgeAt(value, a); return [Math.sin(a) * d, Math.cos(a) * d]; }), f = 0.955, h = thick / 2;
    for (const s of [1, -1]) { const [a, b] = s > 0 ? [q, p] : [p, q]; corner(0, 0, s * h); corner(a[0] * f, a[1] * f, s * h); corner(b[0] * f, b[1] * f, s * h); }
    const ring = [[f, h], [1, h * 0.45], [1, -h * 0.45], [f, -h]];
    for (let k = 0; k < 3; k += 1) { const [r0, z0] = ring[k], [r1, z1] = ring[k + 1], quad = [[p, r0, z0], [q, r0, z0], [q, r1, z1], [p, r0, z0], [q, r1, z1], [p, r1, z1]]; for (const [c, r, z] of quad) corner(c[0] * r, c[1] * r, z, c[0] / size * 0.95, c[1] / size * 0.95); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.computeVertexNormals();
  return geometry;
}

// ---- notes: a five and a ten of our own, with a dinosaur on the front --------
const NOTE_LOOK = { 500: ['#7cc7c3', '#d9f3ef', '#0f5a63'], 1000: ['#eeb06e', '#fdebd3', '#7a3d0d'] };
export const noteFace = (value) => canvasMap(512, 272, (g) => {
  const [base, light, ink] = NOTE_LOOK[value];
  g.fillStyle = light; g.fillRect(0, 0, 512, 272);
  g.fillStyle = base; g.fillRect(14, 14, 484, 244);
  g.strokeStyle = light; g.lineWidth = 5;
  for (let i = 0; i < 9; i += 1) { g.beginPath(); for (let x = 14; x <= 498; x += 8) g.lineTo(x, 44 + i * 24 + Math.sin(x / 42 + i) * 9); g.globalAlpha = 0.45; g.stroke(); }
  g.globalAlpha = 1;
  g.fillStyle = light; g.beginPath(); g.ellipse(386, 136, 88, 98, 0, 0, 7); g.fill();
  // The long-necked dinosaur in the window.
  g.fillStyle = ink; g.beginPath(); g.ellipse(384, 168, 47, 27, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(412, 162); g.quadraticCurveTo(424, 120, 412, 82); g.lineTo(438, 78); g.lineTo(444, 94); g.lineTo(426, 100); g.quadraticCurveTo(444, 140, 426, 178); g.fill();
  g.beginPath(); g.moveTo(350, 154); g.quadraticCurveTo(318, 152, 306, 184); g.quadraticCurveTo(326, 180, 350, 182); g.fill();
  for (const x of [354, 374, 394, 411]) g.fillRect(x, 180, 13, 36);
  g.fillStyle = light; g.beginPath(); g.arc(428, 87, 3.6, 0, 7); g.fill();
  const text = price(value);
  g.font = `900 ${value === 500 ? 158 : 132}px "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#fff'; g.lineWidth = 20; g.strokeText(text, 158, 146); g.fillStyle = ink; g.fillText(text, 158, 146);
});
export function noteShape(value) {
  const [w, h] = NOTE[value], geometry = new PlaneGeometry(w, h, 14, 1), at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) at.setZ(i, Math.sin((at.getX(i) / w + 0.5) * Math.PI * 2) * 0.035);
  geometry.computeVertexNormals();
  return geometry;
}

// ---- the shop itself ------------------------------------------------------
export const PITCH = 1.2;
// Three places wide and two high. The front middle of each board is z = 0.
export function buildShelf(k, shop) {
  const g = new Group(), { post, board, back } = LOOKS[shop], W = PITCH * 3 + 0.1, H = PITCH * 2;
  k.box(g, W, H, 0.08, back, 0, H / 2, -0.86, 0.03);
  for (const y of [0, PITCH]) { k.box(g, W + 0.16, 0.12, 0.96, board, 0, y - 0.06, -0.4, 0.04); k.box(g, W + 0.18, 0.2, 0.06, board, 0, y - 0.09, 0.09, 0.025); }
  for (const x of [-PITCH / 2, PITCH / 2]) k.box(g, 0.05, H, 0.7, board, x, H / 2, -0.5, 0.02);
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.1);
    if (shop === 'toys') for (let i = 0; i < 5; i += 1) k.box(g, 0.3, H / 5 - 0.01, 0.5, ['#ff5d5d', '#ffd23c', '#2f9bff', '#3ecb74', '#b57bff'][(i + (side > 0 ? 2 : 0)) % 5], x, (i + 0.5) * H / 5, -0.3, 0.05);
    else if (shop === 'dino') { k.pill(g, 0.11, H - 0.5, post, x, H / 2, -0.3); for (const y of [0.1, H - 0.1]) for (const o of [-1, 1]) k.ball(g, 0.16, post, x + o * 0.1, y, -0.3); } else if (shop === 'space') { k.drum(g, 0.12, 0.12, H, post, x, H / 2, -0.3); for (let i = 0; i < 5; i += 1) { const ring = k.hoop(g, 0.13, 0.025, k.paint(i % 2 ? '#38e0d0' : '#ff7ad0', true), x, 0.25 + i * 0.47, -0.3); ring.rotation.x = Math.PI / 2; } } else if (shop === 'bakery') { k.drum(g, 0.11, 0.11, H, post, x, H / 2, -0.3); for (let i = 0; i < 9; i += 1) { const ring = k.hoop(g, 0.1, 0.035, '#ff8fbb', x, 0.12 + i * 0.27, -0.3); ring.rotation.set(Math.PI / 2, 0.42, 0); } } else k.box(g, 0.2, H, 0.5, post, x, H / 2, -0.3, 0.05);
  }
  return g;
}
// A high ledge right round the shop, with a toy railway on it.
export function buildLedge(k, shop) {
  const g = new Group(), { edge, board } = LOOKS[shop], from = -9, to = 9;
  k.box(g, to - from, 0.1, 1, board, 0, -0.05, -0.38, 0.03);
  for (const z of [-0.24, 0.06]) k.pane(g, to - from, 0.035, 0.03, '#e8eefc', 0, 0.055, z);
  for (let x = from; x < to; x += 0.28) k.pane(g, 0.1, 0.03, 0.42, '#8a5a34', x, 0.015, -0.09);
  for (let i = 0, x = from; x < to; i += 1, x += 0.36) {
    const colour = edge[i % edge.length];
    if (shop === 'space') { k.pane(g, 0.3, 0.07, 0.04, k.paint(colour, true), x, -0.06, 0.14); continue; }
    if (shop === 'bakery') { k.pill(g, 0.09, 0.05 + (i % 3) * 0.055, '#ff8fbb', x, -0.12 - (i % 3) * 0.03, 0.12); k.pill(g, 0.09, 0.02, '#ff8fbb', x + 0.18, -0.09, 0.12); continue; }
    if (shop === 'dino' || shop === 'garden') { if (shop === 'garden' && i % 4 === 2) k.ball(g, 0.1, i % 8 === 2 ? '#ff7fb2' : '#fffdf4', x, -0.2, 0.22); const l = k.ball(g, 0.2, colour, x, -0.16, 0.13); l.scale.set(0.75, 1.1, 0.3); l.rotation.z = (i % 2 ? 1 : -1) * 0.5; continue; }
    k.pane(g, 0.36, 0.2, 0.05, colour, x, -0.13, 0.13); const round = k.drum(g, 0.18, 0.18, 0.05, colour, x, -0.23, 0.13, 20); round.rotation.x = Math.PI / 2;
  }
  return g;
}
export function buildTill(k, shop) {
  const g = new Group(), { till } = LOOKS[shop], cream = '#fff6e6';
  k.box(g, 1.2, 0.3, 0.86, till, 0, 0.17, 0, 0.07); k.box(g, 1.28, 0.06, 0.92, '#39425f', 0, 0.03, 0, 0.03);
  const slope = k.box(g, 1.06, 0.36, 0.5, cream, 0, 0.44, 0.06, 0.06); slope.rotation.x = -0.62;
  const keys = ['#ff5d5d', '#ffd23c', '#3ecb74', '#2f9bff', '#b57bff'];
  for (let i = 0; i < 10; i += 1) { const key = k.box(g, 0.13, 0.05, 0.1, keys[i % 5], -0.32 + (i % 5) * 0.16, i < 5 ? 0.6 : 0.5, i < 5 ? 0.16 : 0.3, 0.02); key.rotation.x = 0.95; }
  k.box(g, 0.16, 0.24, 0.16, '#39425f', 0, 0.76, -0.24, 0.03); k.box(g, 0.94, 0.42, 0.16, till, 0, 1.02, -0.22, 0.07); k.box(g, 0.8, 0.29, 0.04, '#16324f', 0, 1.02, -0.13, 0.03);
  k.drum(g, 0.05, 0.05, 0.04, '#ffffff', 0.42, 1.25, -0.22, 12); k.ball(g, 0.1, '#ffcf2e', 0.42, 1.27, -0.22).scale.y = 0.75; k.ball(g, 0.026, '#39425f', 0.42, 1.36, -0.22);
  const drawer = new Group(); g.add(drawer); g.userData.wheels = [drawer]; g.userData.drawer = drawer;
  k.box(drawer, 1.04, 0.2, 0.06, cream, 0, 0.18, 0.44, 0.03); k.box(drawer, 0.98, 0.05, 0.7, '#8d99bb', 0, 0.11, 0.08, 0.01); k.box(drawer, 0.28, 0.06, 0.07, '#ffcf2e', 0, 0.18, 0.48, 0.025);
  for (const [x, c] of [[-0.3, '#c9773f'], [0, '#cdd6e2'], [0.3, '#e9b32f']]) for (let i = 0; i < 3; i += 1) k.drum(drawer, 0.09, 0.09, 0.03, c, x + (i - 1) * 0.05, 0.16 + i * 0.012, 0.3 - i * 0.03, 14);
  return g;
}
export function buildBag(k, shop, what = GOODS[shop][0]) {
  const g = new Group(), { bag } = LOOKS[shop], w = 0.86, h = 0.72, d = 0.48;
  k.box(g, w, h, 0.05, bag, 0, h / 2, d / 2, 0.02); k.box(g, w, h, 0.05, shade(bag, -0.16), 0, h / 2, -d / 2, 0.02);
  for (const x of [-1, 1]) k.box(g, 0.05, h, d, shade(bag, -0.08), x * (w / 2 - 0.02), h / 2, 0, 0.02); k.box(g, w - 0.04, 0.05, d, shade(bag, -0.3), 0, 0.03, 0, 0.01);
  for (const [z, tone] of [[d / 2 + 0.02, -0.25], [-d / 2 - 0.02, -0.35]]) { const handle = k.put(g, k.shape('handle', () => new TorusGeometry(0.19, 0.027, 8, 20, Math.PI)), shade(bag, tone), 0, h - 0.03, z); handle.scale.y = 1.25; }
  const badge = k.drum(g, 0.21, 0.21, 0.02, '#ffffff', 0, h * 0.44, d / 2 + 0.03, 26); badge.rotation.x = Math.PI / 2;
  const mark = buildGood(k, what); mark.scale.set(0.33, 0.33, 0.12); mark.position.set(0, h * 0.44 - 0.14, d / 2 + 0.05); g.add(mark);
  return g;
}
export function shade(colour, by) {
  const n = parseInt(colour.slice(1), 16), f = (v) => Math.round(Math.max(0, Math.min(255, by < 0 ? v * (1 + by) : v + (255 - v) * by)));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('')}`;
}
// Coins stand on this little slope, so their numbers face the child.
export const RACK = { w: 1.5, h: 0.74, lean: 0.36 };
export function buildRack(k, shop) {
  const g = new Group(), { top, bag } = LOOKS[shop], { w, h, lean } = RACK, frame = shade(bag, -0.12), slope = new Group();
  g.add(slope); slope.rotation.x = -lean; slope.position.set(0, 0.05, 0.12);
  k.box(slope, w, h, 0.07, '#24458a', 0, h / 2, -0.045, 0.04); for (const y of [0.02, h]) k.box(slope, w + 0.1, 0.07, 0.15, frame, 0, y, 0, 0.03); for (const x of [-1, 1]) k.box(slope, 0.07, h, 0.15, frame, x * w / 2, h / 2, 0, 0.03);
  k.box(g, w * 0.7, 0.06, 0.6, shade(top, -0.3), 0, 0.03, -0.12, 0.02); k.box(g, 0.12, 0.5, 0.08, shade(top, -0.3), 0, 0.27, -0.27, 0.02).rotation.x = 0.35;
  return g;
}
export function buildDoor(k, shop) {
  const g = new Group(), { door, post } = LOOKS[shop];
  k.box(g, 1.5, 0.18, 0.2, post, 0, 2.9, 0, 0.04); for (const x of [-0.68, 0.68]) k.box(g, 0.14, 2.9, 0.2, post, x, 1.45, 0, 0.04); k.pane(g, 1.3, 2.8, 0.04, shop === 'space' ? '#0d1240' : '#9fdcff', 0, 1.4, -0.06);
  if (shop === 'space') for (let i = 0; i < 12; i += 1) k.ball(g, 0.03, k.paint('#ffffff', true), -0.5 + odd(i) , 0.4 + odd(i + 9) * 2.2, -0.03); else k.box(g, 1.2, 0.9, 0.03, '#8fd766', 0, 0.75, -0.04, 0.01);
  const leaf = new Group(); leaf.position.set(-0.6, 0, 0.06); g.add(leaf); g.userData.wheels = [leaf]; g.userData.leaf = leaf;
  k.box(leaf, 1.18, 1.2, 0.09, door, 0.6, 0.62, 0, 0.04); k.box(leaf, 1.18, 0.16, 0.09, door, 0.6, 2.72, 0, 0.04); for (const x of [0.08, 1.12]) k.box(leaf, 0.16, 1.7, 0.09, door, x, 1.95, 0, 0.04); k.box(leaf, 1, 0.08, 0.07, door, 0.6, 1.95, 0, 0.02);
  k.ball(leaf, 0.08, '#ffcf2e', 1.05, 1.15, 0.09); k.box(leaf, 0.52, 0.24, 0.05, '#ffffff', 0.6, 2.3, 0.05, 0.04); k.ball(leaf, 0.08, '#3ecb74', 0.6, 2.3, 0.08);
  return g;
}
export function buildWagon(k) {
  const g = new Group(); k.box(g, 1.2, 0.12, 0.7, '#ffcf2e', 0, 0.34, 0, 0.04); k.box(g, 1.1, 0.1, 0.5, '#39425f', 0, 0.24, 0, 0.03);
  for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3]) { const w = k.drum(g, 0.16, 0.16, 0.1, '#37405c', x, 0.16, z, 18); w.rotation.x = Math.PI / 2; const c = k.drum(g, 0.08, 0.08, 0.12, '#ffffff', x, 0.16, z, 14); c.rotation.x = Math.PI / 2; }
  return g;
}

// ---- pretty things --------------------------------------------------------
const TRIM = {
  bunting(k, g) {
    const N = 13, W = 4.6, sag = (x) => 0.42 * (1 - (x / (W / 2)) ** 2);
    for (let i = 0; i < N; i += 1) {
      const x = -W / 2 + (i + 0.5) * W / N, y = -sag(x), slope = Math.atan(0.84 * x / (W / 2) ** 2);
      const flag = k.cone(g, 0.2, 0.4, ['#ff5d6c', '#ffd23c', '#3fa9ff', '#4fcf86', '#b57bff'][i % 5], x, y - 0.2, 0, 3); flag.rotation.set(Math.PI, 0, slope); flag.scale.z = 0.12;
      const cord = k.box(g, W / N + 0.03, 0.03, 0.03, '#ffffff', x, y, 0.01, 0.01); cord.rotation.z = slope;
    }
  },
  plant(k, g) {
    k.drum(g, 0.3, 0.22, 0.4, '#ff8f5c', 0, 0.2, 0); k.drum(g, 0.33, 0.33, 0.09, '#ffa678', 0, 0.42, 0); k.drum(g, 0.27, 0.27, 0.03, '#6b4424', 0, 0.46, 0);
    for (let i = 0; i < 9; i += 1) { const a = i * 2.4, up = i / 9, l = k.ball(g, 0.3, i % 2 ? '#3fae5a' : '#62cc6c', Math.sin(a) * (0.3 - up * 0.16), 0.66 + up * 0.5, Math.cos(a) * (0.3 - up * 0.16)); l.scale.set(0.36, 1.05, 0.15); l.rotation.set(0.75 - up * 0.55, a, 0, 'YXZ'); }
    for (const [a, y] of [[0.3, 1.05], [2.4, 0.9], [4.4, 1.12]]) { for (let p = 0; p < 5; p += 1) k.ball(g, 0.07, '#ff7fb2', Math.sin(a) * 0.24 + Math.cos(p * 1.257) * 0.085, y + Math.sin(p * 1.257) * 0.085, 0.2 + Math.cos(a) * 0.1); k.ball(g, 0.055, '#ffd23c', Math.sin(a) * 0.24, y, 0.25 + Math.cos(a) * 0.1); }
  },
  lamps(k, g) {
    const N = 11, W = PITCH * 3 + 0.3;
    for (let i = 0; i < N; i += 1) { const x = -W / 2 + (i + 0.5) * W / N, y = -Math.abs(Math.sin((i + 0.5) / N * Math.PI * 3)) * 0.12; k.box(g, W / N + 0.02, 0.025, 0.025, '#39425f', x, y, 0, 0.008); k.drum(g, 0.035, 0.045, 0.07, '#39425f', x, y - 0.05, 0, 10); k.ball(g, 0.075, k.paint(['#fff1a0', '#ff9fc6', '#9fe8ff', '#b8ff9f'][i % 4], true), x, y - 0.14, 0).scale.y = 1.2; }
  },
  balloons(k, g) {
    [[-0.27, 1.05, 0, '#ff5d6c'], [0.26, 1.18, 0.05, '#3fa9ff'], [0.02, 1.52, -0.08, '#ffd23c']].forEach(([x, y, z, c]) => { k.ball(g, 0.28, c, x, y, z).scale.y = 1.18; k.cone(g, 0.05, 0.07, c, x, y - 0.35, z, 8); const cord = k.drum(g, 0.009, 0.009, y - 0.36, '#ffffff', x / 2, (y - 0.36) / 2, z / 2, 5); cord.rotation.set(z / y, 0, -x / (y - 0.36)); const shine = k.ball(g, 0.06, '#ffffff', x - 0.1, y + 0.13, z + 0.22); shine.scale.set(0.8, 1.4, 0.4); });
  },
  clock(k, g) {
    const disc = (r, t, c, z) => { const m = k.drum(g, r, r, t, c, 0, 0.5, z, 34); m.rotation.x = Math.PI / 2; };
    disc(0.48, 0.14, '#ff7a3d', 0); disc(0.4, 0.05, '#fffdf4', 0.07); for (let i = 0; i < 12; i += 1) { const a = i / 12 * TAU; k.ball(g, i % 3 ? 0.022 : 0.04, i % 3 ? '#8d99bb' : '#24305c', Math.sin(a) * 0.32, 0.5 + Math.cos(a) * 0.32, 0.1); }
    for (const x of [-1, 1]) { k.ball(g, 0.13, '#ffcf2e', x * 0.3, 0.97, 0); k.ball(g, 0.06, '#ff7a3d', x * 0.3, 0.05, 0.02); }
    g.userData.wheels = [];
    for (const [r, w, c] of [[0.2, 0.065, '#ff4f5e'], [0.29, 0.045, '#24305c']]) { const hand = new Group(); hand.position.set(0, 0.5, 0.12); g.add(hand); k.box(hand, w, r, 0.03, c, 0, r / 2 - 0.02, 0, 0.015); g.userData.wheels.push(hand); }
    k.ball(g, 0.045, '#24305c', 0, 0.5, 0.14);
  },
  fish(k, g) {
    k.box(g, 1.1, 0.1, 0.56, '#39425f', 0, 0.05, 0, 0.03); k.box(g, 1.04, 0.72, 0.05, '#7fd8f7', 0, 0.44, -0.23, 0.02); for (const x of [-1, 1]) { k.box(g, 0.04, 0.72, 0.5, '#a9e6fb', x * 0.52, 0.44, 0, 0.015); k.box(g, 0.05, 0.74, 0.05, '#39425f', x * 0.52, 0.44, 0.25, 0.015); } k.box(g, 1.1, 0.07, 0.56, '#39425f', 0, 0.83, 0, 0.03);
    k.box(g, 1, 0.1, 0.46, '#f6d58c', 0, 0.13, 0, 0.03); for (const [x, h, c] of [[-0.36, 0.34, '#3fae5a'], [-0.27, 0.24, '#62cc6c'], [0.38, 0.3, '#ff7fb2']]) k.cone(g, 0.05, h, c, x, 0.16 + h / 2, -0.08, 6);
    g.userData.wheels = [];
    for (const [c, y] of [['#ff8f1c', 0.56], ['#ffd23c', 0.36]]) { const one = new Group(); one.position.set(0, y, 0.08); g.add(one); const body = k.ball(one, 0.12, c, 0, 0, 0); body.scale.set(1.25, 0.85, 0.5); const tail = k.cone(one, 0.1, 0.13, c, -0.19, 0, 0, 4); tail.rotation.z = -Math.PI / 2; tail.scale.z = 0.35; k.ball(one, 0.026, '#24305c', 0.08, 0.03, 0.055); g.userData.wheels.push(one); }
  },
};
export const buildDecor = (k, id) => { const g = new Group(); TRIM[id](k, g); return g; };

// The outside of a shop, for choosing one and for the picture on the shelf.
export function buildFront(k, shop, { full = true } = {}) {
  const g = new Group(), { wall, edge, door, counter, top, post } = LOOKS[shop], light = k.paint(shop === 'space' ? '#8fa0ff' : '#fff3cf', true);
  if (full) k.box(g, 3.3, 0.16, 1.9, shop === 'space' ? '#8d8dac' : '#b9c4d2', 0, 0.02, 0.25, 0.06);
  k.box(g, 3, 2.5, 1.2, shop === 'space' ? '#4a55b8' : wall[1], 0, 1.3, -0.1, 0.08); k.box(g, 3.2, 0.24, 1.36, counter[0], 0, 2.6, -0.1, 0.07);
  k.box(g, 1.72, 1.12, 0.1, post, -0.5, 1.12, 0.5, 0.05); k.pane(g, 1.54, 0.94, 0.04, light, -0.5, 1.12, 0.55); k.box(g, 1.9, 0.12, 0.5, top, -0.5, 0.54, 0.68, 0.04);
  k.box(g, 0.82, 1.62, 0.1, post, 0.95, 0.86, 0.5, 0.05); k.box(g, 0.66, 1.48, 0.1, door, 0.95, 0.82, 0.54, 0.05); k.pane(g, 0.42, 0.6, 0.04, light, 0.95, 1.12, 0.6); k.ball(g, 0.055, '#ffcf2e', 1.18, 0.74, 0.62);
  for (let i = 0; i < 9; i += 1) { const x = -1.44 + i * 0.36, c = edge[i % edge.length], slant = k.box(g, 0.355, 0.06, 0.86, c, x, 2.12, 0.82, 0.02); slant.rotation.x = 0.55; const lip = k.drum(g, 0.178, 0.178, 0.06, c, x, 1.86, 1.18, 18); lip.rotation.x = Math.PI / 2; }
  [0, 2].forEach((n, i) => { const good = buildGood(k, GOODS[shop][n]); good.scale.setScalar(0.72); good.position.set(-0.88 + i * 0.76, 0.6, 0.74); g.add(good); });
  k.drum(g, 0.44, 0.44, 0.1, '#ffffff', 0, 3, 0.42, 30).rotation.x = Math.PI / 2; k.hoop(g, 0.44, 0.06, edge[0], 0, 3, 0.45); const mark = buildGood(k, GOODS[shop][0]); mark.scale.set(0.66, 0.66, 0.4); mark.position.set(0, 2.7, 0.52); g.add(mark);
  return g;
}
