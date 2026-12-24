import {
  Group,
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  BoxGeometry,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toolkit } from '../shared/toyParts.js';

import { sharpness } from '../shared/graphics.js';
function release(root) {
  const assets = new Set();
  root.traverse((m) => {
    if (!m.isMesh) return;
    assets.add(m.geometry);
    for (const material of [m.material].flat()) {
      assets.add(material);
      for (const texture of Object.values(material)) if (texture?.isTexture) assets.add(texture);
    }
  });
  assets.forEach((r) => r.dispose());
}

export function buildSpace(canvas, refresh) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  const light = new DirectionalLight(0xfff8ee, 2.4);
  camera.position.z = 2300;
  light.position.set(-3, 6, 5);
  scene.add(light, new HemisphereLight(0xf3fdff, 0x8195ef, 1.75));
  const { ball, add, ring, band } = toolkit();
  const box = new BoxGeometry(),
    snow = 0xf2faff,
    ink = 0x243b75,
    gold = 0xff9c15,
    blue = 0x1481de;
  function block(parent, c, x, y, z, a, b, d) {
    const piece = add(parent, box, c, x, y, z);
    piece.scale.set(a, b, d);
    return piece;
  }
  const pilot = new Group(),
    station = new Group(),
    planet = new Group(),
    jets = new Group();
  scene.add(pilot, station, planet);
  pilot.add(jets);
  block(pilot, blue, 0, -0.15, -0.32, 1.28, 1.14, 0.55);
  ball(pilot, snow, 0, -0.28, 0, 0.57, 0.63, 0.45);
  ball(pilot, ink, 0, -0.21, 0.39, 0.32, 0.2, 0.08);
  for (const i of [-1, 0, 1])
    ball(pilot, [0xff6633, 0xffdd44, 0x2efec7][i + 1], i * 0.16, -0.21, 0.47, 0.052, 0.052, 0.052, true);
  for (const s of [-1, 1]) {
    ball(pilot, snow, s * 0.29, -0.85, 0, 0.235, 0.39, 0.25).rotation.z = s * 0.22;
    ball(pilot, ink, s * 0.34, -1.09, 0.07, 0.25, 0.19, 0.29);
    ball(pilot, snow, s * 0.6, -0.24, 0, 0.19, 0.405, 0.22).rotation.z = s * 0.84;
    ball(pilot, gold, s * 0.86, -0.46, 0.06, 0.21, 0.22, 0.24);
    ball(jets, 0x53daff, s * 0.555, -1.04, -0.35, 0.115, 0.46, 0.12, true);
    ball(jets, snow, s * 0.555, -0.92, -0.24, 0.054, 0.26, 0.07, true);
  }
  ball(pilot, snow, 0, 0.56, 0, 0.83, 0.79, 0.76);
  ball(pilot, gold, 0, 0.55, 0.4, 0.762, 0.623, 0.425);
  ball(pilot, 0x0c2157, 0, 0.55, 0.46, 0.707, 0.567, 0.45);
  for (const s of [-1, 1]) {
    ball(pilot, blue, s * 0.78, 0.54, 0, 0.135, 0.245, 0.265);
    ball(pilot, 0x98faff, s * 0.222, 0.53, 0.886, 0.068, 0.128, 0.051, true);
  }
  ball(pilot, snow, -0.31, 0.836, 0.776, 0.149, 0.063, 0.032, true).rotation.z = 0.41;
  ball(pilot, snow, 0.02, 0.356, 0.909, 0.103, 0.029, 0.013, true);
  const module = band(station, snow, 0, 1.08, 4.2);
  module.rotation.z = Math.PI / 2;
  for (const i of [-1, 1]) {
    block(station, ink, i * 2.9, 0, 0, 2.1, 0.34, 0.4);
    const rim = band(station, blue, 0, 1.115, 0.19);
    rim.position.x = i * 1.65;
    rim.rotation.z = Math.PI / 2;
    block(station, gold, i * 4.45, 0, 0, 2.42, 2.58, 0.16);
    for (let x = -1; x <= 1; x++)
      for (let y = -2; y <= 2; y++)
        block(station, y % 2 === 0 ? 0x274eb6 : 0x437de8, i * 4.45 + x * 0.768, y * 0.49, 0.11, 0.72, 0.447, 0.14);
    ball(station, ink, i * 1.19, 0, 0.98, 0.309, 0.309, 0.13);
    ball(station, 0x48faff, i * 1.19, 0, 1.03, 0.228, 0.228, 0.12, true);
    block(station, snow, i * 1.51, 1.47, 0, 0.065, 1, 0.065);
    ball(station, 0xff6633, i * 1.51, 1.98, 0, 0.119, 0.119, 0.119, true);
  }
  ball(station, ink, 0, 0, 0.95, 0.87, 0.87, 0.24);
  ring(station, 0x55ecff, 0, 0.84, 0.084, true).rotation.x = 0;
  const earth = ball(planet, 0x0c79ef, 0, 0, 0, 1);
  let disposed = false;
  new GLTFLoader().load(
    '/models/solar-v3/earth.glb',
    ({ scene: model }) => {
      if (disposed) {
        release(model);
        return;
      }
      earth.visible = false;
      planet.add(model);
      model.rotation.y = -0.42;
      model.rotation.x = 0.44;
      refresh();
    },
    undefined,
    () => {},
  );
  let width, height, scale;
  return {
    resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      scale = Math.min(width, height);
      renderer.setPixelRatio(Math.min(sharpness(1.65), 1500 / Math.max(width, height)));
      renderer.setSize(width, height, false);
      Object.assign(camera, { left: 0, right: width, top: height, bottom: 0 });
      camera.updateProjectionMatrix();
      const radius = Math.min(850, Math.max(width * 0.49, height * 0.76));
      planet.position.set(width * 0.67, height * 0.165 - radius, -radius - 70);
      planet.scale.setScalar(radius);
      station.position.set(width * 0.5, height * 0.73, 0);
      station.scale.setScalar(Math.min(width * 0.068, height * 0.115));
    },
    draw(pos, dx, moving, ms) {
      pilot.position.set(pos.x * width, (1 - pos.y) * height, scale * 0.31);
      pilot.rotation.y = dx * 0.45;
      pilot.rotation.z = -dx * 0.26 + Math.sin(ms / 600) * 0.052;
      pilot.scale.setScalar(scale * 0.071);
      jets.visible = moving;
      jets.scale.y = 1 + Math.sin(ms / 70) * 0.12;
      planet.rotation.z = 0.18 + Math.sin(ms / 23000) * 0.25;
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      release(scene);
      renderer.dispose();
    },
  };
}
