// To look at the heads: window.show(name, { yaw, pitch, mood, light }) gives a picture.
import { Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, SphereGeometry, WebGLRenderer } from 'three';
import { openHead } from '/src/components/games/faces/headFile.js';
import { newLight } from '/src/components/games/faces/furCoat.js';
import { buildHead } from '/src/components/games/faces/heads.js';
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
  camera = new PerspectiveCamera(28, 1, 0.1, 100),
  kept = new Map();
document.body.append(renderer.domElement);
const HATS = new Set(['hero', 'astro', 'pirate', 'knight', 'pharaoh', 'king', 'wizard']);
const REST = { mouth: 0, brow: 0, smile: 0, shut: 0, yaw: 0, pitch: 0, roll: 0 };
window.show = async (name, { yaw = 0, pitch = 0, mood = {}, back = '#c9d3dc', dots = 460, far = 10.4, y = 0.16, skins = 16 } = {}) => {
  if (!kept.has(name)) kept.set(name, await openHead(`/face/heads1/${name}.bin?${Date.now()}`));
  const scene = new Scene(),
    head = buildHead(kept.get(name), newLight(), { skins });
  renderer.setSize(dots, dots);
  scene.background = new Color(back);
  head.group.rotation.set(pitch, yaw, 0, 'YXZ');
  scene.add(head.group);
  if (HATS.has(name)) {
    const skin = new MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.7 }),
      skull = new Mesh(new SphereGeometry(1, 40, 30), skin),
      nose = new Mesh(new SphereGeometry(0.14, 20, 16), skin);
    skull.position.set(0, 0.08, -0.12);
    skull.scale.set(0.8, 0.97, 0.66);
    nose.position.set(0, -0.08, 0.6);
    head.group.add(skull, nose);
    for (const s of [-1, 1]) {
      const eye = new Mesh(new SphereGeometry(0.1, 20, 16), new MeshStandardMaterial({ color: '#ffffff' }));
      eye.position.set(s * 0.33, 0.26, 0.45);
      head.group.add(eye);
    }
    const sun = new DirectionalLight('#ffffff', 2);
    sun.position.set(-3, 5, 6);
    scene.add(sun, new HemisphereLight('#ffffff', '#997766', 1.4));
  }
  camera.position.set(0, y, far);
  for (let i = 0; i < 30; i += 1) head.move({ ...REST, ...mood }, 0.03, true);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.92);
  head.dispose();
  return url;
};
window.ready = true;
