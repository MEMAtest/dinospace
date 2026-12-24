import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  HemisphereLight,
  DirectionalLight,
  Color,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  DodecahedronGeometry,
} from 'three';
import { DINO_SEARCH_SPOTS } from '../../data/dinoDetectiveBatch3.js';
import { coverSize } from './trackClues.js';

import { sharpness } from '../shared/graphics.js';
const palettes = {
  jungle: [0xb2db62, 0x25844a, 0x7cd934],
  river: [0x81e3dc, 0x188c8e, 0x9bc843],
  volcano: [0xe99c68, 0x853e42, 0xff813a],
  moonlight: [0x829ace, 0x263e7a, 0x5ac7bc],
  desert: [0xffd581, 0xc36f36, 0xe69940],
  rainbow: [0xa9e590, 0x519358, 0xbc83f2],
  swamp: [0x78beb3, 0x177461, 0x9bbb43],
  snow: [0xe3f7ff, 0x5391c4, 0x9edaed],
  cave: [0xa994da, 0x453d78, 0x829af6],
  fern: [0xa2db93, 0x157b63, 0x6ccb45],
  cliffs: [0xf0bf76, 0x9c6649, 0xe59556],
  shore: [0x7fddde, 0x187ca5, 0x62d5be],
};

// Project terrain onto the same percentage grid as the accessible search controls.
export function grove(canvas, theme, snapshot) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10000);
  camera.position.set(0, 3000, 4000);
  camera.lookAt(0, 0, 0);
  const sun = new DirectionalLight(0xfff4d6, 2);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new HemisphereLight(0xfffaff, 0xbecdeb, 1.95));
  const [field, forest, light] = palettes[theme];
  scene.background = new Color(field);
  const material = new MeshStandardMaterial({ roughness: 0.75 });
  const shapes = [new SphereGeometry(1, 16, 12), new DodecahedronGeometry(1)];
  const meshes = shapes.map((g) => new InstancedMesh(g, material, 620));
  scene.add(...meshes);
  const point = new Object3D();
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(sharpness(1.65), 1800 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    camera.updateProjectionMatrix();
    for (const mesh of meshes) mesh.count = 0;
    function add(c, x, y, z, a, b, d, angle = 0, rock = 0) {
      const mesh = meshes[rock],
        i = mesh.count++;
      point.position.set(x - w / 2, z, (y - h / 2) / 0.6);
      point.scale.set(a, b, d);
      point.rotation.set(0, rock * 0.26, angle);
      point.updateMatrix();
      mesh.setMatrixAt(i, point.matrix);
      mesh.setColorAt(i, new Color(c));
    }
    const s = coverSize(w, h);
    const wet = ['swamp', 'river', 'shore'].includes(theme);
    const rockLand = ['cave', 'volcano', 'cliffs', 'desert'].includes(theme);
    for (let i = 0; i < 72; i++) {
      const x = w * ((1 + Math.sin(i * 65.38)) * 0.5),
        y = h * ((1 + Math.sin(i * 11.74)) * 0.5);
      add(i % 2 ? field : wet ? 0x94e9ea : light, x, y, -s * 0.15, s * 0.085, 0.04, s * 0.05);
    }
    // Islands, shadows and foliage around the outside of the clearing.
    for (let i = 0; i < 45; i++) {
      const x = i < 15 ? (w * i) / 14 : i % 2 ? w : 0;
      const y = i < 15 ? 0 : (h * Math.floor((i - 15) / 2)) / 14;
      const r = s * (0.27 + 0.13 * Math.sin(i * 9));
      add(forest, x, y, 0, r, r, r, 0, Number(rockLand));
      add(light, x + r * 0.42, y, r * 0.5, r * 0.75, r * 0.8, r * 0.85, -0.6, Number(rockLand));
      if (i % 3 === 0)
        for (let k = -1; k <= 1; k++)
          add(k ? 0xffbd35 : 0xfff3cf, x + r * k * 0.33, y + r * 0.88, r * 0.65, r * 0.2, r * 0.2, r * 0.25);
    }
    DINO_SEARCH_SPOTS.forEach(({ x, y }, i) => {
      const u = (w * x) / 100,
        v = (h * y) / 100 + s * 0.2;
      add(forest, u, v, 0, s * 0.48, s * 0.055, s * 0.35);
      add(wet ? 0xffe09d : 0xe2c075, u, v, s * 0.035, s * 0.46, s * 0.06, s * 0.32);
      if (i === 1 || i === 4) {
        for (let j = -1; j <= 1; j++)
          add(
            [0x76859f, 0xb2aff0, 0x8592af][j + 1],
            u + j * s * 0.22,
            v,
            s * 0.2,
            s * 0.24,
            s * (0.52 - Math.abs(j) * 0.25),
            s * 0.28,
            -0.4 * j,
            1,
          );
      } else {
        for (let j = -3; j <= 3; j++)
          add(
            j % 2 ? 0x168059 : 0x54b933,
            u + j * s * 0.086,
            v,
            s * 0.28,
            s * 0.125,
            s * (0.44 - 0.046 * Math.abs(j)),
            s * 0.14,
            -j * 0.4,
          );
        for (let j = -1; j <= 1; j++)
          add(
            j ? 0x96d943 : 0xbfea50,
            u + j * s * 0.13,
            v + s * 0.16,
            s * 0.21,
            s * 0.11,
            s * 0.27,
            s * 0.12,
            -j * 0.9,
          );
      }
      for (let j = 0; j < 3; j++)
        add(
          i % 2 ? 0xffb139 : 0xff627c,
          u + s * (0.14 + j * 0.069),
          v + s * 0.16,
          s * (0.19 + (j % 2) * 0.09),
          s * 0.056,
          s * 0.06,
          s * 0.07,
        );
    });
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    renderer.render(scene, camera);
    // Copy before the WebGL drawing buffer is released. Lens movement
    // can then sample one small patch without re-rendering the forest.
    snapshot?.(canvas);
    canvas.dataset.ready = 'true';
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextrestored', draw);
  return () => {
    observer.disconnect();
    canvas.removeEventListener('webglcontextrestored', draw);
    meshes.forEach((m) => m.dispose());
    shapes.forEach((g) => g.dispose());
    material.dispose();
    renderer.dispose();
  };
}
