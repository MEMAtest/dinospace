import { CanvasTexture, ExtrudeGeometry, Group, Shape, SRGBColorSpace } from 'three';
import { INK } from '../../../games/worldquest/questKit.js';
import { buildKid } from '../../../games/worldquest/crewModels.js';

// Everything on Rescue Street. The road runs along x, houses look towards +z
// and the fire engine drives towards +x.
export const HOUSE_X = [-2.3, 0, 2.3], HOUSE_Y = [4.35, 1.75], FRONT = 2;
export const FLOOR = 2.5;
export const slotAt = (slot) => [HOUSE_X[slot % 3], HOUSE_Y[slot < 3 ? 0 : 1]];
export const floorAt = (floor) => 3 + floor * FLOOR;
export const PIVOT = [0.5, 3.42, 0], NOZZLE = [2.2, 3.66, 0], LADDER = 3.3;
// Where each rescued animal sits on the back of the engine.
export const SEATS = [[-2.7, 1.45, 0.42], [-1.75, 1.45, 0.42], [-0.8, 1.45, 0.42], [-2.25, 1.45, -0.45], [-1.2, 1.45, -0.45]];

const GLASS = '#8fdcff', WHITE = '#ffffff';
const darker = { '#fca5a5': '#d8636b', '#fde68a': '#e0a63a', '#bfdbfe': '#5f93dd', '#c4b5fd': '#8a6fe0', '#bbf7d0': '#4fb877' };
const roofOf = (colour) => darker[colour] ?? '#c75b4a';

function windowAt(k, g, x, y, z, w = 1.35, h = 1.4, glass = GLASS) {
  k.box(g, w + 0.28, h + 0.28, 0.16, WHITE, x, y, z, 0.05); if (glass) { k.pane(g, w, h, 0.05, glass, x, y, z + 0.09); k.pane(g, 0.09, h, 0.05, WHITE, x, y, z + 0.13); k.pane(g, w, 0.09, 0.05, WHITE, x, y, z + 0.13); }
  k.box(g, w + 0.5, 0.16, 0.42, WHITE, x, y - h / 2 - 0.16, z + 0.14, 0.04);
}
const door = (k, g, x, z, colour) => { k.box(g, 1.3, 2.3, 0.2, WHITE, x, 1.15, z, 0.06); k.box(g, 1.02, 2.04, 0.2, colour, x, 1.04, z + 0.06, 0.06); k.ball(g, 0.09, '#ffcf2e', x + 0.34, 1, z + 0.2); k.box(g, 1.7, 0.16, 0.9, '#d9dfec', x, 0.08, z + 0.5, 0.03); };
// A roof whose slope faces the road.
const gable = (k, g, w, d, y, colour) => {
  for (const s of [-1, 1]) { const m = k.box(g, w * 0.62, 0.34, d + 0.8, colour, s * w * 0.255, y + w * 0.17, 0, 0.08); m.rotation.z = -s * 0.6; }
  k.put(g, k.shape(`gable${w},${d}`, () => { const t = new Shape(); t.moveTo(-w * 0.48, 0); t.lineTo(w * 0.48, 0); t.lineTo(0, w * 0.33); t.closePath(); const e = new ExtrudeGeometry(t, { depth: d - 0.1, bevelEnabled: false }); e.translate(0, 0, -(d - 0.1) / 2); return e; }), '#fff6e2', 0, y, 0);
};

// Two floors, six windows and a door at the side.
export function buildHouse(k, colour, busy = []) {
  const g = new Group(), roof = roofOf(colour);
  k.box(g, 7.4, 5.9, 3.8, colour, 0, 2.95, 0, 0.12); k.box(g, 7.6, 0.24, 4, WHITE, 0, 3.05, 0, 0.05); gable(k, g, 7.8, 3.8, 5.9, roof); k.box(g, 0.8, 1.9, 0.8, roof, 2.3, 7.7, -0.4, 0.08); k.box(g, 1, 0.24, 1, WHITE, 2.3, 8.6, -0.4, 0.05);
  k.box(g, 2, 3.2, 3, colour, 4.5, 1.6, -0.2, 0.1); k.box(g, 2.3, 0.3, 3.4, roof, 4.55, 3.3, -0.2, 0.08); door(k, g, 4.55, 1.3, roof);
  for (let slot = 0; slot < 6; slot += 1) { const [x, y] = slotAt(slot); windowAt(k, g, x, y, 1.9, 1.35, 1.4, busy.includes(slot) ? null : GLASS); }
  for (const x of [-3, -1.2, 1.2, 3]) { k.ball(g, 0.42, '#4fb04a', x, 0.3, 2.35); k.ball(g, 0.12, x % 2 ? '#ff6fa3' : '#ffd23c', x + 0.18, 0.62, 2.6); }
  return g;
}
// The inside of a window: dark while it burns, bright again afterwards.
export const buildPaneIn = (k, colour) => { const g = new Group(); k.pane(g, 1.35, 1.4, 0.05, colour, 0, 0, 0); if (colour === GLASS) { k.pane(g, 0.09, 1.4, 0.05, WHITE, 0, 0, 0.04); k.pane(g, 1.35, 0.09, 0.05, WHITE, 0, 0, 0.04); } return g; };
export const GLASS_COLOUR = GLASS;

// A tall thin tower with one big open window on each floor.
export function buildTower(k, colour, floors) {
  const g = new Group(), roof = roofOf(colour), high = floors * FLOOR + 1.95;
  k.box(g, 5, high, 3.8, colour, 0, high / 2, 0, 0.12); k.box(g, 5.4, 0.36, 4.2, roof, 0, high + 0.1, 0, 0.1); k.box(g, 3.4, 0.9, 2.6, roof, 0, high + 0.65, 0, 0.2); k.drum(g, 0.05, 0.05, 1.5, WHITE, 0, high + 1.7, 0, 10); k.box(g, 0.8, 0.46, 0.05, '#ef3b45', 0.42, high + 2.15, 0, 0.02);
  for (let i = 0; i < floors; i += 1) { const y = floorAt(i); k.box(g, 5.2, 0.18, 4, WHITE, 0, y - 1.4, 0, 0.04); k.box(g, 2.5, 2.1, 0.2, WHITE, 0.55, y, 1.86, 0.06); k.pane(g, 2.15, 1.75, 0.08, '#6a5690', 0.55, y, 1.94); k.box(g, 2.8, 0.22, 0.85, WHITE, 0.55, y - 0.98, 2.2, 0.06); }
  k.box(g, 2, 3, 3, colour, -3.4, 1.5, -0.2, 0.1); k.box(g, 2.3, 0.3, 3.4, roof, -3.4, 3.1, -0.2, 0.08); door(k, g, -3.4, 1.3, roof); return g;
}
export function numberPlate(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const p = c.getContext('2d'); p.fillStyle = '#ffcf2e'; p.beginPath(); p.arc(64, 64, 62, 0, Math.PI * 2); p.fill(); p.strokeStyle = '#ffffff'; p.lineWidth = 8; p.beginPath(); p.arc(64, 64, 57, 0, Math.PI * 2); p.stroke();
  p.fillStyle = INK; p.font = '900 88px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(n, 64, 69); const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; return map;
}

export function buildStation(k) {
  const g = new Group(), red = '#e5483f';
  k.box(g, 13, 5.4, 4.4, red, 0, 2.7, 0, 0.14); k.box(g, 13.4, 0.4, 4.8, WHITE, 0, 5.5, 0, 0.1); k.box(g, 4.4, 2.6, 3.6, red, 0, 6.8, 0, 0.14); k.box(g, 4.8, 0.36, 4, WHITE, 0, 8.2, 0, 0.1); k.drum(g, 0.9, 0.9, 0.3, '#ffcf2e', 0, 6.9, 1.85, 30).rotation.x = Math.PI / 2; const bell = k.turned(g, 'bell', '#e5483f', [[0, 0.44], [0.2, 0.4], [0.28, 0], [0.42, -0.2], [0, -0.2]], 20); bell.position.set(0, 6.85, 2.05); bell.scale.setScalar(1.1);
  for (const x of [-3.4, 3.4]) { k.box(g, 5, 4.2, 0.3, WHITE, x, 2.1, 2.12, 0.08); k.pane(g, 4.4, 3.8, 0.1, '#4a5474', x, 1.9, 2.26); }
  k.box(g, 13.4, 0.3, 0.3, '#ffcf2e', 0, 4.7, 2.3, 0.06); return g;
}
// It rolls up from the bottom, so it hangs from the top.
export function buildShutter(k) { const g = new Group(); for (let i = 0; i < 6; i += 1) k.box(g, 4.4, 0.6, 0.12, i % 2 ? '#fff3d9' : '#f3dcae', 0, -3.47 + i * 0.63, 0, 0.04); return g; }

const wheel = (k, g, x, z) => { const w = k.part(g, [x, 0.62, z], null); w.userData.roll = 0.62; const t = k.drum(w, 0.62, 0.62, 0.42, '#2f3654', 0, 0, 0, 26); t.rotation.x = Math.PI / 2; const c = k.drum(w, 0.36, 0.36, 0.46, '#ffcf2e', 0, 0, 0, 20); c.rotation.x = Math.PI / 2; for (let i = 0; i < 2; i += 1) k.box(w, 0.62, 0.12, 0.49, WHITE, 0, 0, 0, 0.02).rotation.z = i * Math.PI / 2; };
const helmet = (k, g, x, y, z) => { const h = k.ball(g, 0.42, '#ffcf2e', x, y, z); h.scale.set(1, 0.62, 1); k.drum(g, 0.5, 0.52, 0.06, '#ffcf2e', x + 0.03, y - 0.05, z, 22); k.egg(g, '#e5483f', [x + 0.38, y + 0.1, z], [0.1, 0.24, 0.22]); };
// One engine for everything: it drives, sprays, and carries the ladder.
export function buildEngine(k, driver) {
  const g = new Group(), red = '#e8352c';
  k.box(g, 6.3, 0.3, 1.9, '#39425f', 0, 0.72, 0, 0.1); k.box(g, 4, 0.72, 2, red, -1.25, 1.12, 0, 0.12); for (const s of [-1, 1]) { k.box(g, 4, 0.5, 0.14, red, -1.25, 1.66, s * 0.94, 0.05); k.box(g, 6.2, 0.14, 0.06, WHITE, 0, 1.02, s * 1.02, 0.02); for (const x of [-2.6, -1.6, -0.6]) { k.box(g, 0.78, 0.5, 0.06, '#ffd54a', x, 1.36, s * 1.03, 0.04); k.box(g, 0.3, 0.07, 0.05, '#39425f', x, 1.36, s * 1.08, 0.01); } }
  k.box(g, 0.14, 0.6, 1.9, red, -3.2, 1.6, 0, 0.05); k.box(g, 2.1, 1.05, 2.04, red, 1.95, 1.3, 0, 0.2); k.box(g, 0.24, 0.3, 2.1, '#dfe6f5', 3.12, 0.82, 0, 0.08); k.box(g, 0.08, 0.36, 1.1, '#dfe6f5', 3.02, 1.24, 0, 0.03);
  for (const s of [-1, 1]) { k.egg(g, k.paint('#fff7b8', true), [3.02, 1.24, s * 0.76], [0.14, 0.34, 0.34]); for (const x of [1, 2.82]) k.limb(g, red, [x, 1.7, s * 0.9], [x - (x > 2 ? 0.16 : 0), 3.4, s * 0.86], 0.075); wheel(k, g, 2.05, s * 0.86); wheel(k, g, -2.2, s * 0.86); wheel(k, g, -0.75, s * 0.86); }
  k.box(g, 2.1, 0.18, 2, WHITE, 1.88, 3.46, 0, 0.08);
  const kids = driver === 'askia' ? [['askia', 2.05, 0.42], ['amari', 1.4, -0.4]] : [['amari', 2.05, 0.42], ['askia', 1.4, -0.4]];
  for (const [who, x, z] of kids) { const kid = buildKid(k, who, true); kid.scale.setScalar(1.02); kid.position.set(x, 1.5, z); kid.rotation.y = -0.5; helmet(k, kid, -0.05, 1.2, 0); g.add(kid); }
  k.hoop(g, 0.26, 0.05, INK, 2.55, 1.98, 0.42).rotation.y = Math.PI / 2;
  // The rack which holds the ladder.
  for (const x of [-2.9, -0.4]) for (const s of [-1, 1]) k.limb(g, '#dfe6f5', [x, 1.9, s * 0.88], [x, 3.3, s * 0.42], 0.05); g.userData.wheels ??= []; return g;
}
export function buildLamp(k, colour) { const g = new Group(); k.drum(g, 0.2, 0.24, 0.12, '#39425f', 0, 0, 0, 16); k.ball(g, 0.2, k.paint(colour, true), 0, 0.12, 0); return g; }
export function buildCannon(k) { const g = new Group(); k.drum(g, 0.2, 0.26, 0.2, '#8a94ad', 0, -0.04, 0, 16); const b = k.drum(g, 0.1, 0.17, 0.9, '#dfe6f5', 0.4, 0.06, 0, 16); b.rotation.z = -Math.PI / 2; const t = k.drum(g, 0.16, 0.13, 0.16, '#ffcf2e', 0.86, 0.06, 0, 16); t.rotation.z = -Math.PI / 2; return g; }
// Ladders lie along +x from their foot.
export function buildLadder(k, colour, long = LADDER, wide = 0.62) { const g = new Group(); for (const s of [-1, 1]) k.box(g, long, 0.13, 0.1, colour, long / 2, 0, s * wide / 2, 0.04); const n = Math.round(long / 0.42); for (let i = 0; i < n; i += 1) k.box(g, 0.08, 0.08, wide, colour, 0.22 + i * (long - 0.4) / (n - 1), 0, 0, 0.02); return g; }

// Beside the road.
export const SIDE = {
  tree(k, g, snow) { k.drum(g, 0.26, 0.36, 1.8, '#93602f', 0, 0.9, 0, 9); for (const [x, y, z, r, c] of [[0, 2.8, 0, 1.4, '#43ab47'], [0.8, 2.4, 0.3, 0.9, '#5cc455'], [-0.7, 2.5, -0.2, 0.95, '#379a40'], [0.05, 3.8, 0, 0.9, '#66cf5c']]) k.ball(g, r, snow ? (c === '#66cf5c' || c === '#5cc455' ? '#ffffff' : '#7fb8a4') : c, x, y, z); },
  bush(k, g, snow) { for (const [x, z, r, c] of [[0, 0, 0.62, '#47b04a'], [0.6, 0.1, 0.45, '#5fc857'], [-0.5, 0.2, 0.42, '#3aa043']]) k.ball(g, r, snow ? '#f2f8ff' : c, x, r * 0.6, z); },
  lamp(k, g) { k.drum(g, 0.08, 0.12, 3.6, '#39425f', 0, 1.8, 0, 10); k.box(g, 0.9, 0.12, 0.12, '#39425f', 0.4, 3.6, 0, 0.04); k.ball(g, 0.24, k.paint('#fff3b0', true), 0.8, 3.44, 0); },
  hydrant(k, g) { k.drum(g, 0.24, 0.28, 0.7, '#ef3b45', 0, 0.35, 0, 14); k.ball(g, 0.25, '#ef3b45', 0, 0.72, 0); k.drum(g, 0.1, 0.1, 0.7, '#ffcf2e', 0, 0.46, 0, 10).rotation.x = Math.PI / 2; },
  fence(k, g) { for (let i = 0; i < 6; i += 1) { k.box(g, 0.2, 0.9, 0.08, WHITE, -1.25 + i * 0.5, 0.45, 0, 0.03); } for (const y of [0.3, 0.66]) k.box(g, 3, 0.1, 0.06, WHITE, 0, y, -0.05, 0.02); },
  cottage(k, g, snow, n = 0) { const c = ['#ffe3b0', '#ffc9b5', '#cfe6ff', '#d9ccff', '#c9f0d4'][n % 5]; k.box(g, 4.4, 3, 3, c, 0, 1.5, 0); const r = k.cone(g, 3.7, 2.1, snow ? '#f4f9ff' : ['#e5533f', '#5f93dd', '#8a6fe0'][n % 3], 0, 4, 0, 4); r.rotation.y = Math.PI / 4; k.pane(g, 0.9, 1.7, 0.1, '#8a4b2d', 0, 0.85, 1.52); for (const x of [-1.4, 1.4]) k.pane(g, 0.9, 0.9, 0.1, GLASS, x, 1.8, 1.52); },
};
