// What both railways share: how each land looks, the trees, mountains and
// landmarks built from the toy kit, the lights, the night sky and the camera.
import { AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { shadowSize } from '../../../shared/graphics.js';
import { arrowShape, bake, buildRails, buildSignal } from './trainModels.js';
import { CELL, centre, COLS, colOf, piece, ROWS, rowOf } from './track.js';
import { turnOf } from './network.js';

export const NIGHT = ['#070d33', '#2b3a7c'];
export const LOOKS = {
  meadow: { sky: ['#3fa9ff', '#d9f4ff'], ground: '#86cf5f', light: '#8fd766', dark: '#83cd5b', bank: '#e8d49a', water: '#45b9f2', far: '#7cc558' },
  dino: { sky: ['#ff9a5a', '#ffe7b0'], ground: '#a8c25a', light: '#b3cc62', dark: '#a6c057', bank: '#d8a869', water: '#ff7a2f', far: '#c98f4e' },
  snow: { sky: ['#6fb4ee', '#f2faff'], ground: '#d3e3f3', light: '#e3eefa', dark: '#d2e2f3', bank: '#f7fbff', water: '#6fc4f0', far: '#c9dcee', dot: '#3d8fe0' },
  beach: { sky: ['#28b0f5', '#c9f6ff'], ground: '#ffe2a3', light: '#ffe8b1', dark: '#fbdc98', bank: '#fff3d0', water: '#2cc3dd', far: '#35bfd8', dot: '#ff7a3d' },
  city: { sky: ['#4aa8f5', '#e4f3ff'], ground: '#9aa7b5', light: '#c3ccd6', dark: '#b5bfcb', bank: '#e9edf2', water: '#4ba8e8', far: '#93a58c', dot: '#ff7a3d' },
  jungle: { sky: ['#1fa38a', '#d8f7c8'], ground: '#4f9a3f', light: '#6bb552', dark: '#5ca746', bank: '#b98d56', water: '#2fae9f', far: '#3d8a3c' },
  moon: { sky: NIGHT, ground: '#a8a8bf', light: '#c2c2d6', dark: '#b3b3c9', bank: '#d8d8e6', water: '#4a4a6b', far: '#8f8fa8', dot: '#5b3fd6', space: true },
  candy: { sky: ['#ff9ed2', '#fff0f8'], ground: '#ffc4de', light: '#ffd9ea', dark: '#ffcbe2', bank: '#fff6e0', water: '#8a4f2d', far: '#c9f0dd', dot: '#d6338a' },
};
export const seeded = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function lightScene(scene) {
  const sky = new HemisphereLight('#ffffff', '#b7cf9a', 1.7), all = new AmbientLight('#ffffff', 0.35);
  scene.add(sky, all);
  const sun = new DirectionalLight('#fff4d8', 2.5);
  sun.position.set(-7, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(shadowSize(2048));
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  sun.userData = { sky, all };
  return sun;
}

export function dayOrNight(sun, night) {
  const { sky, all } = sun.userData;
  sky.color.set(night ? '#8fa6ff' : '#ffffff'); sky.groundColor.set(night ? '#2b3560' : '#b7cf9a'); sky.intensity = night ? 0.62 : 1.7;
  all.intensity = night ? 0.3 : 0.35; sun.color.set(night ? '#a9bcff' : '#fff4d8'); sun.intensity = night ? 0.75 : 2.5;
}

export function makeScenery(kit) {
  const lit = kit.paint('#ffe58a', true);
  function plant(id, group, seed) {
    const { cone, ball, drum, box, pane, rock, hoop } = kit;
    if (id === 'city') {
      if (seed > 0.42) { const tall = 0.9 + ((seed * 7) % 1) * 1.1, wall = ['#e8896b', '#6d9bd1', '#e9c46a', '#8fbf9a', '#b49bd6'][Math.floor(seed * 50) % 5]; box(group, 0.8, tall, 0.8, wall, 0, tall / 2, 0, 0.04); box(group, 0.88, 0.09, 0.88, '#ffffff', 0, tall, 0, 0.03); for (let y = 0.28; y < tall - 0.15; y += 0.34) for (const x of [-0.22, 0.05 + (seed % 0.1), 0.26]) for (const z of [-1, 1]) { pane(group, 0.14, 0.18, 0.03, lit, x, y, z * 0.405); pane(group, 0.03, 0.18, 0.14, lit, z * 0.405, y, x); } } else { drum(group, 0.05, 0.06, 1.2, '#5a6478', 0, 0.6, 0, 8); box(group, 0.36, 0.05, 0.08, '#5a6478', 0.13, 1.2, 0, 0.02); ball(group, 0.1, lit, 0.28, 1.13, 0); ball(group, 0.3, '#5fae57', -0.4, 0.26, 0.3); }
      return;
    }
    if (id === 'jungle') { drum(group, 0.09, 0.15, 0.95, '#7a4f2b', 0, 0.47, 0, 9); for (let i = 0; i < 6; i += 1) { const a = i * 1.05 + seed * 3, leaf = ball(group, 0.4, i % 2 ? '#2f8f3e' : '#49ad4a', Math.cos(a) * 0.36, 1.05 + (i % 3) * 0.13, Math.sin(a) * 0.36); leaf.scale.y = 0.55; } if (seed > 0.5) for (let i = 0; i < 3; i += 1) ball(group, 0.09, ['#ff5d9e', '#ffb53d', '#c07bff'][i], Math.cos(i * 2.1) * 0.5, 0.95, Math.sin(i * 2.1) * 0.5); if (seed < 0.35) { cone(group, 0.05, 0.7, '#3f9b45', 0.4, 0.3, 0.3, 6).rotation.z = -0.5; cone(group, 0.05, 0.6, '#3f9b45', -0.4, 0.26, 0.2, 6).rotation.z = 0.5; } return; }
    if (id === 'moon') { if (seed > 0.72) { for (let i = 0; i < 4; i += 1) { const c = cone(group, 0.11, 0.75 - i * 0.12, kit.paint(['#8ef0ff', '#c9a2ff', '#8effc7'][i % 3], true), Math.cos(i * 1.7) * 0.18, 0.32, Math.sin(i * 1.7) * 0.18, 5); c.rotation.set(Math.sin(i * 1.7) * 0.4, 0, -Math.cos(i * 1.7) * 0.4); } } else if (seed > 0.3) { rock(group, 0.3, '#8d8da8', 0, 0.17, 0).scale.y = 0.7; rock(group, 0.17, '#a3a3bd', 0.32, 0.1, 0.12); } else { const rim = hoop(group, 0.36, 0.1, '#d2d2e2', 0, 0.03, 0); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.7; drum(group, 0.33, 0.33, 0.03, '#77778f', 0, 0.015, 0); } return; }
    if (id === 'candy') { const sweet = ['#ff5d8f', '#4fc3ff', '#ffc928', '#9a6bff', '#5fd08a'][Math.floor(seed * 5)]; if (seed > 0.4) { drum(group, 0.045, 0.045, 0.95, '#ffffff', 0, 0.47, 0, 10); const disc = drum(group, 0.4, 0.4, 0.13, sweet, 0, 1.15, 0, 26); disc.rotation.x = Math.PI / 2; for (const [q, colour] of [[0.29, '#ffffff'], [0.15, '#ffffff']]) hoop(group, q, 0.035, colour, 0, 1.15, 0.06).scale.z = 0.7; for (const q of [0.29, 0.15]) hoop(group, q, 0.035, '#ffffff', 0, 1.15, -0.06).scale.z = 0.7; } else { for (const [x, z, q] of [[0, 0, 0.3], [0.36, 0.2, 0.2], [-0.3, 0.24, 0.22]]) { const drop = ball(group, q, ['#ff5d8f', '#5fd08a', '#ffc928'][Math.round(q * 20) % 3], x, q * 0.75, z); drop.scale.y = 1.15; } } return; }
    if (id === 'snow') { drum(group, 0.07, 0.09, 0.3, '#8a5a34', 0, 0.15, 0, 10); for (const [r, y] of [[0.42, 0.52], [0.34, 0.82], [0.23, 1.1]]) { cone(group, r, 0.46, '#4fa37c', 0, y, 0, 12); cone(group, r * 0.72, 0.3, '#ffffff', 0, y + 0.11, 0, 12); } return; }
    if (id === 'dino') { if (seed > 0.55) { for (let i = 0; i < 7; i += 1) { const leaf = cone(group, 0.09, 0.75, i % 2 ? '#4aa34a' : '#6cc04f', Math.cos(i * 0.9) * 0.22, 0.36, Math.sin(i * 0.9) * 0.22, 6); leaf.rotation.set(Math.sin(i * 0.9) * 0.75, 0, -Math.cos(i * 0.9) * 0.75); } } else { rock(group, 0.36, '#c98a5b', 0, 0.2, 0).scale.y = 0.75; rock(group, 0.2, '#dda376', 0.36, 0.12, 0.16); } return; }
    if (id === 'beach') { if (seed > 0.4) { for (let i = 0; i < 5; i += 1) drum(group, 0.075, 0.09, 0.27, i % 2 ? '#b97f45' : '#a86f38', i * i * 0.022, 0.13 + i * 0.25, 0, 10); for (let i = 0; i < 6; i += 1) { const leaf = ball(group, 0.3, i % 2 ? '#3fae5a' : '#56c46a', 0.35 + Math.cos(i * 1.05) * 0.3, 1.3, Math.sin(i * 1.05) * 0.3); leaf.scale.set(1.15, 0.2, 0.42); leaf.rotation.set(0, -i * 1.05, -0.35, 'YXZ'); } ball(group, 0.09, '#8a5426', 0.36, 1.18, 0.1); } else { cone(group, 0.6, 0.24, '#ff5d7a', 0, 0.95, 0, 8); cone(group, 0.36, 0.17, '#ffffff', 0, 1.0, 0, 8); drum(group, 0.03, 0.03, 0.95, '#ffffff', 0, 0.47, 0, 8); box(group, 0.4, 0.04, 0.7, '#4fc3ff', 0.32, 0.03, 0.1, 0.02); } return; }
    drum(group, 0.08, 0.1, 0.42, '#9a6233', 0, 0.2, 0, 10);
    const leaf = ['#55b04a', '#6cc255', '#48a353'][Math.floor(seed * 3)];
    ball(group, 0.4, leaf, 0, 0.72, 0); ball(group, 0.28, leaf, 0.24, 0.58, 0.12); ball(group, 0.26, leaf, -0.22, 0.6, -0.1);
    if (seed > 0.5) for (let i = 0; i < 5; i += 1) ball(group, 0.055, '#ff4f55', Math.cos(i * 1.3) * 0.36, 0.7 + Math.sin(i * 2) * 0.16, Math.sin(i * 1.3) * 0.36);
  }
  function mountain(id, group) {
    const { cone, rock } = kit;
    if (id === 'city') { for (const [x, z, h, colour] of [[0, 0, 2.5, '#c9765a'], [0.55, 0.3, 1.6, '#6d9bd1'], [-0.5, 0.35, 1.3, '#e9c46a']]) { kit.box(group, 0.8, h, 0.8, colour, x, h / 2, z, 0.04); kit.box(group, 0.88, 0.09, 0.88, '#ffffff', x, h, z, 0.03); for (let y = 0.3; y < h - 0.2; y += 0.36) for (const o of [-0.22, 0.05, 0.27]) for (const side of [-1, 1]) { kit.pane(group, 0.14, 0.18, 0.03, lit, x + o, y, z + side * 0.405); kit.pane(group, 0.03, 0.18, 0.14, lit, x + side * 0.405, y, z + o); } } return; }
    if (id === 'candy') { for (const [x, z, q, colour] of [[0, 0, 0.92, '#ff7fb2'], [0.62, 0.42, 0.52, '#9a6bff'], [-0.6, 0.45, 0.45, '#5fd08a']]) { const hill = kit.ball(group, q, colour, x, q * 0.35, z); hill.scale.y = 1.35; for (let i = 0; i < 9; i += 1) kit.ball(group, 0.05, '#ffffff', x + Math.cos(i * 2.4) * q * 0.72, q * (0.75 + (i % 4) * 0.14), z + Math.sin(i * 2.4) * q * 0.72); } return; }
    const body = { meadow: '#7f8bb0', dino: '#8a5a3c', snow: '#a9bfe0', beach: '#d9a767', jungle: '#4f8f56', moon: '#9292ad' }[id];
    cone(group, 0.95, 1.9, body, 0, 0.95, 0, 7); cone(group, 0.62, 1.2, body, 0.42, 0.6, 0.35, 6).rotation.y = 0.5;
    if (id === 'dino') { cone(group, 0.34, 0.5, '#ff7a2f', 0, 1.72, 0, 7); rock(group, 0.16, '#ffd23c', 0, 1.95, 0); } else if (id !== 'beach') { cone(group, 0.42, 0.84, '#ffffff', 0, 1.49, 0, 7); }
  }
  function landmark(id, group) {
    const { ball, box, cone, drum, hoop, pane, rock } = kit;
    if (id === 'dino') { // a friendly long neck in the middle of the valley
      ball(group, 0.95, '#6bbf59', 0, 0.95, 0).scale.set(1.35, 0.85, 0.85);
      for (let i = 0; i < 7; i += 1) ball(group, 0.36 - i * 0.022, '#6bbf59', 1 + i * 0.12, 1.25 + i * 0.27, 0);
      const head = ball(group, 0.34, '#6bbf59', 2.05, 3.05, 0); head.scale.x = 1.35;
      for (const z of [-1, 1]) { ball(group, 0.09, '#ffffff', 2.24, 3.18, z * 0.22); ball(group, 0.05, '#24305c', 2.3, 3.19, z * 0.27); for (const x of [-0.7, 0.7]) drum(group, 0.2, 0.24, 0.7, '#5aac4b', x, 0.35, z * 0.42, 14); }
      for (let i = 0; i < 6; i += 1) ball(group, 0.34 - i * 0.045, '#6bbf59', -1.2 - i * 0.2, 0.85 - i * 0.1, 0);
      for (let i = 0; i < 5; i += 1) cone(group, 0.12, 0.26, '#ffb13d', -0.75 + i * 0.36, 1.78 - Math.abs(i - 2) * 0.07, 0, 4);
      return;
    }
    if (id === 'snow') { ball(group, 0.52, '#ffffff', 0, 0.45, 0); ball(group, 0.37, '#ffffff', 0, 1.13, 0); ball(group, 0.27, '#ffffff', 0, 1.6, 0); cone(group, 0.05, 0.26, '#ff8a3d', 0, 1.6, 0.34, 8).rotation.x = Math.PI / 2; for (const x of [-1, 1]) ball(group, 0.045, '#24305c', x * 0.1, 1.68, 0.24); drum(group, 0.27, 0.27, 0.05, '#e53935', 0, 1.36, 0); drum(group, 0.2, 0.2, 0.26, '#39425f', 0, 1.95, 0); drum(group, 0.32, 0.32, 0.04, '#39425f', 0, 1.83, 0); return; }
    if (id === 'city') { // a clock tower beside a glass tower
      box(group, 1.1, 2.6, 1.1, '#7fc4e8', -0.95, 1.3, 0, 0.06); for (let y = 0.3; y < 2.5; y += 0.32) for (const side of [-1, 1]) { pane(group, 0.94, 0.17, 0.03, lit, -0.95, y, side * 0.555); pane(group, 0.03, 0.17, 0.94, lit, -0.95 + side * 0.555, y, 0); }
      box(group, 0.86, 2.9, 0.86, '#d9a066', 0.95, 1.45, 0, 0.05); cone(group, 0.72, 0.8, '#3c7f6b', 0.95, 3.3, 0, 4).rotation.y = Math.PI / 4;
      for (const [x, z, turn] of [[0.95, 0.44, 0], [0.95, -0.44, 0], [1.39, 0, 1], [0.51, 0, 1]]) { const face = drum(group, 0.32, 0.32, 0.05, lit, x, 2.35, z); if (turn) face.rotation.z = Math.PI / 2; else face.rotation.x = Math.PI / 2; }
      return;
    }
    if (id === 'jungle') { // a mossy temple with steps
      for (let i = 0; i < 4; i += 1) box(group, 1.7 - i * 0.38, 0.42, 1.7 - i * 0.38, i % 2 ? '#c8b27a' : '#b59d68', 0, 0.21 + i * 0.42, 0, 0.04);
      box(group, 0.36, 1.7, 0.95, '#d8c48e', 0, 0.62, 0.42, 0.03).rotation.x = -0.62; pane(group, 0.3, 0.34, 0.04, lit, 0, 1.86, 0.27); box(group, 0.56, 0.4, 0.5, '#c8b27a', 0, 1.86, 0, 0.03);
      for (const [x, y, z] of [[0.8, 0.45, 0.6], [-0.75, 0.45, -0.5], [-0.55, 0.88, 0.5]]) ball(group, 0.17, '#4fae4a', x, y, z).scale.y = 0.6;
      return;
    }
    if (id === 'moon') { // a rocket on its pad and a dome to live in
      drum(group, 0.75, 0.85, 0.12, '#5d6288', -0.95, 0.06, 0); drum(group, 0.34, 0.4, 1.7, '#ffffff', -0.95, 1.25, 0); cone(group, 0.34, 0.75, '#ff4f6d', -0.95, 2.47, 0, 22); drum(group, 0.2, 0.32, 0.3, '#39425f', -0.95, 0.32, 0);
      for (let i = 0; i < 3; i += 1) { const a = i * 2.09 + 0.5, fin = cone(group, 0.24, 0.75, '#ff4f6d', -0.95 + Math.cos(a) * 0.4, 0.62, Math.sin(a) * 0.4, 4); fin.scale.z = 0.4; fin.rotation.y = -a; }
      for (const side of [-1, 1]) ball(group, 0.15, lit, -0.95, 1.6, side * 0.28);
      const dome = ball(group, 0.85, '#bfe6ff', 0.95, 0.1, 0); dome.scale.y = 0.95; hoop(group, 0.85, 0.08, '#ffffff', 0.95, 0.12, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i += 1) ball(group, 0.13, lit, 0.95 + Math.cos(i * 1.05) * 0.7, 0.52, Math.sin(i * 1.05) * 0.7);
      return;
    }
    if (id === 'candy') { // a giant ice cream cake
      drum(group, 0.92, 0.95, 0.55, '#ffd9a8', 0, 0.28, 0, 28); drum(group, 0.95, 0.93, 0.14, '#ff7fb2', 0, 0.6, 0, 28); drum(group, 0.62, 0.64, 0.5, '#ffffff', 0, 0.9, 0, 26); drum(group, 0.65, 0.63, 0.12, '#9a6bff', 0, 1.18, 0, 26);
      ball(group, 0.42, '#8ee0c4', 0, 1.5, 0); ball(group, 0.13, '#e53935', 0, 1.98, 0); for (let i = 0; i < 8; i += 1) ball(group, 0.11, ['#ffc928', '#4fc3ff', '#ff5d8f'][i % 3], Math.cos(i * 0.785) * 0.82, 0.74, Math.sin(i * 0.785) * 0.82);
      for (const [x, z] of [[0.4, 0.3], [-0.4, 0.3], [0, -0.48]]) { drum(group, 0.035, 0.035, 0.42, '#ffffff', x, 1.4, z, 8); ball(group, 0.06, kit.paint('#ffd23c', true), x, 1.66, z); }
      return;
    }
    box(group, 1.2, 0.5, 1.2, '#f0c878', 0, 0.25, 0, 0.05); box(group, 0.7, 0.5, 0.7, '#f5d38c', 0, 0.7, 0, 0.05);
    for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) { drum(group, 0.2, 0.23, 0.9, '#f5d38c', x, 0.45, z, 12); cone(group, 0.24, 0.32, '#ff5d7a', x, 1.05, z, 12); }
    drum(group, 0.02, 0.02, 0.5, '#8a5426', 0, 1.15, 0, 6); rock(group, 0.1, '#4fc3ff', 0, 1.45, 0);
  }
  return { plant, mountain, landmark };
}

// Stars, a moon, and the Earth for the moon base.
export function makeNight(own) {
  const starry = new Group(), speck = new BufferGeometry(), starAt = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i += 1) { const a = seeded(i) * Math.PI * 2, up = 0.06 + seeded(i + 500) * 0.92, flat = Math.sqrt(1 - up * up); starAt.set([Math.cos(a) * flat * 108, up * 108, Math.sin(a) * flat * 108], i * 3); }
  speck.setAttribute('position', new BufferAttribute(starAt, 3)); own(speck);
  starry.add(new Points(speck, own(new PointsMaterial({ color: '#ffffff', size: 2.6, sizeAttenuation: false, fog: false }))));
  const moonBall = new Mesh(own(new SphereGeometry(5.2, 28, 20)), own(new MeshBasicMaterial({ color: '#fff6d2', fog: false }))), halo = document.createElement('canvas');
  halo.width = halo.height = 128;
  { const g = halo.getContext('2d'), fade = g.createRadialGradient(64, 64, 4, 64, 64, 64); fade.addColorStop(0, 'rgba(255,236,170,1)'); fade.addColorStop(0.35, 'rgba(255,214,120,.42)'); fade.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128); }
  const haloMap = own(new CanvasTexture(halo)); haloMap.colorSpace = SRGBColorSpace;
  moonBall.position.set(-34, 40, -62); starry.add(moonBall);
  const earth = new Group(); earth.add(new Mesh(own(new SphereGeometry(7, 30, 22)), own(new MeshBasicMaterial({ color: '#3f97ea', fog: false }))));
  for (const [x, y, z, q] of [[2.4, 3.2, 5.2, 2.6], [-3.4, -0.8, 5.4, 2.9], [3.2, -3.6, 4.4, 2.1], [-1.6, 4.9, 3.8, 1.6]]) { const patch = new Mesh(own(new SphereGeometry(q, 14, 10)), own(new MeshBasicMaterial({ color: '#6fd07a', fog: false }))); patch.position.set(x, y, z).multiplyScalar(0.8); earth.add(patch); }
  earth.position.set(26, 30, -68); starry.add(earth);
  return { starry, moonBall, earth, haloMap };
}

// Colours the sky dome and fog. True when it is dark enough for stars.
export function paintDome(dome, fog, look, night) {
  const dark = night || look.space, [high, wide] = dark ? NIGHT : look.sky;
  const top = new Color(high), low = new Color(wide), tint = new Color(), spots = dome.attributes.position, colours = dome.attributes.color;
  for (let i = 0; i < spots.count; i += 1) tint.copy(low).lerp(top, Math.min(1, Math.max(0, spots.getY(i) / 120) * 1.7)).toArray(colours.array, i * 3);
  colours.needsUpdate = true;
  fog.color.set(wide);
  return Boolean(dark);
}

// The nearest place, along one direction, from which every point is seen.
export function frameView(camera, points, yaw, pitch, eye, look, fill = 0.94) {
  const forward = new Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const side = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize(), rise = new Vector3().crossVectors(side, forward);
  const ty = Math.tan(camera.fov * Math.PI / 360) * fill, tx = ty * camera.aspect;
  let l = -Infinity, r = -Infinity, u = -Infinity, d = -Infinity;
  for (const p of points) { const f = p.dot(forward), x = p.dot(side), y = p.dot(rise); r = Math.max(r, x / tx - f); l = Math.max(l, -x / tx - f); u = Math.max(u, y / ty - f); d = Math.max(d, -y / ty - f); }
  const across = (r - l) / 2 * tx, upward = (u - d) / 2 * ty, away = Math.max((r + l) / 2, (u + d) / 2);
  eye.set(0, 0, 0).addScaledVector(side, across).addScaledVector(rise, upward).addScaledVector(forward, -away);
  look.copy(eye).addScaledVector(forward, 10);
}

// The painted squares of the board, with any river across them.
export function groundTexture(look3, land) {
  const c = document.createElement('canvas'), S = 128, g = c.getContext('2d');
  c.width = COLS * S; c.height = ROWS * S;
  for (let r = 0; r < ROWS; r += 1) for (let k = 0; k < COLS; k += 1) { g.fillStyle = (r + k) % 2 ? look3.light : look3.dark; g.fillRect(k * S, r * S, S, S); }
  const paint = (width, colour) => {
    g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const cell of land.water) {
      const x = (colOf(cell) + 0.5) * S, y = (rowOf(cell) + 0.5) * S;
      const ends = [[0, 0]];
      if (land.water.includes(cell + 1) && colOf(cell) < COLS - 1) ends.push([S, 0]);
      if (land.water.includes(cell + COLS)) ends.push([0, S]);
      if ([cell + 1, cell + COLS, cell + COLS + 1].every((other) => land.water.includes(other)) && colOf(cell) < COLS - 1) ends.push([S, S]);
      if (colOf(cell) === 0) ends.push([-S, 0]);
      if (colOf(cell) === COLS - 1) ends.push([S, 0]);
      if (rowOf(cell) === 0) ends.push([0, -S]);
      if (rowOf(cell) === ROWS - 1) ends.push([0, S]);
      for (const [dx, dy] of ends) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx + 0.01, y + dy); g.stroke(); }
    }
  };
  paint(S * 1.08, look3.bank); paint(S * 0.86, look3.water);
  g.strokeStyle = '#ffffff88'; g.lineWidth = 5; g.lineCap = 'round';
  for (const cell of land.water) for (const [ox, oy] of [[0.34, 0.3], [0.62, 0.68]]) { const x = (colOf(cell) + ox) * S, y = (rowOf(cell) + oy) * S; g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x - 7, y - 9, x, y); g.quadraticCurveTo(x + 7, y + 9, x + 15, y); g.stroke(); }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Steam from a chimney and bursts of confetti, for either railway.
export function makeEffects(own, parent, reduced) {
  const m4 = new Matrix4(), q4 = new Quaternion(), axis = new Vector3(0.4, 1, 0.2).normalize(), size4 = new Vector3();
  const puffPaint = Array.from({ length: 14 }, () => own(new MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0, roughness: 1, depthWrite: false }))), puffShape = own(new SphereGeometry(0.2, 12, 9));
  const puffs = puffPaint.map((material) => { const mesh = new Mesh(puffShape, material); mesh.visible = false; mesh.userData.t = 9; return mesh; });
  let puffAt = 0;
  function puffAtSpot(at, size = 1) {
    const mesh = puffs[puffAt = (puffAt + 1) % puffs.length];
    mesh.position.copy(at); mesh.userData = { t: 0, size }; mesh.visible = true;
  }
  const BITS = 90, bitShape = own(new RoundedBoxGeometry(0.13, 0.13, 0.03, 1, 0.01)), bits = new InstancedMesh(bitShape, own(new MeshBasicMaterial({ color: '#ffffff' })), BITS);
  const bitState = Array.from({ length: BITS }, () => ({ t: 9, p: new Vector3(), v: new Vector3(), r: 0 }));
  let bitAt = 0;
  bits.frustumCulled = false; bits.visible = false;
  for (let i = 0; i < BITS; i += 1) bits.setColorAt(i, new Color(['#ffd23c', '#ff5d7a', '#4fc3ff', '#7ee081', '#c07bff', '#ffffff'][i % 6]));
  function sparkle(x, y, z, count = 20, spread = 1) {
    if (reduced) return;
    for (let i = 0; i < count; i += 1) { const b = bitState[bitAt = (bitAt + 1) % BITS], a = Math.random() * 7; b.t = 0; b.p.set(x, y, z); b.v.set(Math.cos(a) * (0.6 + Math.random()) * spread, 2 + Math.random() * 2 * spread, Math.sin(a) * (0.6 + Math.random()) * spread); b.r = Math.random() * 6; }
    bits.visible = true;
  }
  puffs.forEach((mesh) => parent.add(mesh));
  parent.add(bits);
  function step(dt) {
    puffs.forEach((mesh) => { const u = mesh.userData; if (!mesh.visible) return; u.t += dt; const k = u.t / 1.5; if (k >= 1) { mesh.visible = false; return; } mesh.position.y += dt * (1.1 - k * 0.6); mesh.scale.setScalar((0.6 + k * 1.05) * (u.size ?? 1)); mesh.material.opacity = 0.95 * (1 - k * k); });
    if (bits.visible) { let live = 0; bitState.forEach((b, i) => { b.t += dt; const on = b.t < 1.4; if (on) { live += 1; b.v.y -= 6.5 * dt; b.p.addScaledVector(b.v, dt); } m4.compose(b.p, q4.setFromAxisAngle(axis, b.r + b.t * 7), size4.setScalar(on ? Math.min(1, (1.4 - b.t) * 3) : 0)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; bits.visible = live > 0; }
  }
  return {
    puff: puffAtSpot, sparkle, step,
    move: (to) => { puffs.forEach((mesh) => { to.add(mesh); mesh.visible = false; }); to.add(bits); },
    night: (dark) => puffPaint.forEach((paint) => paint.color.set(dark ? '#c9d2f2' : '#ffffff')),
  };
}

// A platform with a roof, a lamp for the night and a numbered sign.
export const STOP_COLOURS = ['#ff4f6d', '#2f9bff', '#f5a300', '#8e44ad', '#12a37f'];
export function makeStations(kit, own, toy, haloMap) {
  const haloPaint = own(new SpriteMaterial({ map: haloMap, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  const poolPaint = own(new MeshBasicMaterial({ map: haloMap, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: false })), poolShape = own(new PlaneGeometry(3.6, 3.6));
  const ticketPaint = STOP_COLOURS.map((colour, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 45, 0, 7); g.fill(); g.fillStyle = colour; g.beginPath(); g.arc(48, 48, 36, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '900 52px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 48, 52);
    const map = own(new CanvasTexture(c)); map.colorSpace = SRGBColorSpace;
    return own(new SpriteMaterial({ map, depthTest: true, fog: false }));
  });
  const build = (index, night) => {
    const group = new Group(), colour = STOP_COLOURS[index];
    kit.box(group, 1.7, 0.2, 0.56, '#f4ecdd', 0, 0.1, 0, 0.05); kit.box(group, 1.72, 0.06, 0.1, colour, 0, 0.19, -0.23, 0.02);
    for (const x of [-0.62, 0.62]) kit.drum(group, 0.035, 0.035, 1.35, '#ffffff', x, 0.82, -0.1, 10);
    kit.box(group, 1.75, 0.09, 0.5, colour, 0, 1.5, -0.1, 0.045); kit.box(group, 1.3, 0.09, 0.28, '#ffffff', 0, 1.57, -0.1, 0.04);
    bake(group, toy);
    const shine = new Sprite(haloPaint), pool = new Mesh(poolShape, poolPaint);
    shine.scale.setScalar(1.05); shine.position.set(0, 1.32, -0.25); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.23, 0.1);
    for (const lamp of [shine, pool]) { lamp.userData.night = true; lamp.visible = night; group.add(lamp); }
    const sign = new Sprite(ticketPaint[index]); sign.scale.setScalar(0.62); sign.position.set(0, 1.93, -0.1); group.add(sign);
    return group;
  };
  return { build, ticketPaint };
}

// A small picture of a real toy, for a button. Drawn in a corner of the
// canvas and copied out.
export function snapToy(renderer, group, { focus = [0.03, 0.62, 3.75], ratio, width, height, lift = 0.22, side = 0.42, raw = false }) {
  const set = new Scene(); set.add(group, new HemisphereLight('#ffffff', '#c9d6f5', 2.3)); const sun = new DirectionalLight('#fff4d8', 2.4); sun.position.set(-3, 6, 5); set.add(sun);
  const cam = new PerspectiveCamera(26, 1, 0.1, 60);
  cam.position.set(focus[0] + focus[2] * side, focus[1] + focus[2] * lift, focus[2]); cam.lookAt(focus[0], focus[1], 0);
  const px = Math.min(240, renderer.domElement.width, renderer.domElement.height), out = document.createElement('canvas');
  out.width = out.height = px;
  const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  renderer.setViewport(0, 0, px / ratio, px / ratio); renderer.setScissor(0, 0, px / ratio, px / ratio); renderer.setScissorTest(true);
  renderer.clear(); renderer.render(set, cam);
  out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, px, px);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, width, height); renderer.shadowMap.enabled = shadows;
  return raw ? out : out.toDataURL('image/webp', 0.9);
}

// The signal and arrow at a set of points.
export function makeSignals(kit, own, toy, glow) {
  const arrowGeometry = own(arrowShape()), openPaint = own(new MeshStandardMaterial({ color: '#25d366', emissive: '#12b04c', emissiveIntensity: 0.75, roughness: 0.4 }));
  const greenLamp = kit.paint('#2dff7a', true), redLamp = kit.paint('#ff3b4e', true), bulb = own(new SphereGeometry(0.13, 16, 12));
  return (root, k, straight, turn) => {
    const group = new Group(), arrow = new Mesh(arrowGeometry, openPaint), p = straight.points[0];
    const size = Math.hypot(p.dx, p.dz), fx = p.dx / size, fz = p.dz / size, c = centre(straight.cell);
    // Stand on the side no way leads to, just before the points.
    const way = (part) => part.points[10], used = [way(straight), way(turn)].map((q) => Math.sign(Math.round((q.dx * -fz + q.dz * fx) * 10)));
    const side = !used.includes(1) ? 1 : !used.includes(-1) ? -1 : 1;
    const post = bake(buildSignal(kit), toy, glow);
    post.position.set(c.x - fx * 0.86 - fz * 0.84 * side, 0, c.z - fz * 0.86 + fx * 0.84 * side);
    post.rotation.y = Math.atan2(-fx, -fz);
    const left = turnOf(turn) === 'left' || turnOf(straight) === 'right', lamps = [0, 1].map((i) => { const lamp = new Mesh(bulb, redLamp); lamp.position.set((left ? (i ? -1 : 1) : (i ? 1 : -1)) * 0.22, 1.6, 0.07); post.add(lamp); return lamp; });
    arrow.castShadow = true;
    group.add(post, arrow); root.add(group);
    const light = (way) => lamps.forEach((lamp, i) => { lamp.material = Boolean(i) === way ? greenLamp : redLamp; });
    return { k, straight, turn, arrow, light, cell: straight.cell };
  };
}

// The engine's headlight: one real light and a soft cone.
export function makeBeam(own) {
  const beam = new Group(), spotLight = new SpotLight('#ffe9b0', 0, 13, 0.52, 0.65, 1.1), cone3 = new ConeGeometry(1.15, 4.4, 22, 6, true);
  { const spots = cone3.attributes.position, fade = new Float32Array(spots.count * 3); for (let i = 0; i < spots.count; i += 1) fade.fill(((spots.getY(i) + 2.2) / 4.4) ** 1.6, i * 3, i * 3 + 3); cone3.setAttribute('color', new BufferAttribute(fade, 3)); }
  cone3.translate(0, -2.2, 0); cone3.rotateZ(Math.PI / 2); own(cone3);
  const ray3 = new Mesh(cone3, own(new MeshBasicMaterial({ color: '#ffe9a8', vertexColors: true, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false })));
  spotLight.position.set(0.7, 0.75, 0); spotLight.target.position.set(6, -0.3, 0); ray3.position.set(0.66, 0.7, 0); ray3.rotation.z = -0.06;
  beam.add(spotLight, spotLight.target, ray3);
  return { beam, spotLight, ray3 };
}

// The engine shed: a straight line of track on a round green floor.
export function makeShop(shop, own, toy) {
  const shopTrack = { root: new Group() };
  shop.add(shopTrack.root);
  {
    const long = Array.from({ length: 11 }, (_, i) => i), fake = { id: 'meadow', water: [], hills: [] };
    // A straight row of sleepers, longer than any train.
    for (const i of long) { const part = piece([24, 25, 26], 1, false, fake), mesh = buildRails(part, fake, toy), c = centre(25); mesh.position.set(-c.x + (i - 7) * CELL, 0, -c.z); shopTrack.root.add(mesh); }
    const plate = new Mesh(own(new CylinderGeometry(30, 30, 0.1, 48)), own(new MeshStandardMaterial({ color: '#8fd6c0', roughness: 0.95 })));
    plate.position.y = -0.06; plate.receiveShadow = true; shop.add(plate);
    shop.fog = new Fog('#d9f6ff', 17, 30);
  }
}
