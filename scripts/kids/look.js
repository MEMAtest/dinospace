// The shapes as the games light them: node scripts/kids/bake.mjs, then open /scripts/kids/look.html
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { glossy } from '/src/components/shared/polish.js';
import { kidPart } from '/src/components/games/worldquest/kidShapes.js';
const canvas = document.querySelector('canvas'),
  renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }),
  scene = new Scene(),
  camera = new PerspectiveCamera(20, 1500 / 560, 0.1, 50);
renderer.outputColorSpace = SRGBColorSpace;
scene.background = new Color('#9fd4ef');
scene.add(new HemisphereLight('#ffffff', '#b8d08a', 1.6), new AmbientLight('#ffffff', 0.35));
const sun = new DirectionalLight('#fff3d8', 2.2);
sun.position.set(6, 7, 4);
scene.add(sun);
const paint = glossy({ roughness: 0.62, clearcoat: 0.42, clearcoatRoughness: 0.35 }, true);
const SUIT = {
  amari: {
    top: '#ff7a2e',
    legs: '#ff7a2e',
    skin: '#8d5738',
    collar: '#ffffff',
    belt: '#ffffff',
    cuff: '#ffffff',
    shoe: '#ffffff',
    sole: '#ffcf2e',
    lace: '#ff7a2e',
  },
  askia: {
    top: '#22b5a4',
    legs: '#22b5a4',
    skin: '#9a6242',
    collar: '#ffffff',
    belt: '#ffffff',
    cuff: '#ffffff',
    shoe: '#ffffff',
    sole: '#ffcf2e',
    lace: '#22b5a4',
  },
};
const whole = (who, turn, x, sit = false) => {
  const g = new Group(),
    add = (name, [a, b, c], r = 0) => {
      const m = new Mesh(kidPart(name, name.includes('head') ? {} : SUIT[who]), paint);
      m.position.set(a, b, c);
      m.rotation.z = r;
      g.add(m);
    };
  add(`${who}-head`, [0, 1.42, 0]);
  add('torso', [0, 0, 0]);
  add(sit ? 'hold-left' : 'arm-left', [0, 0.95, -0.24]);
  add(sit ? 'hold-right' : 'arm-right', [0, 0.95, 0.24]);
  add('leg', [0, 0.48, -0.15], sit ? 1.4 : 0);
  add('leg', [0, 0.48, 0.15], sit ? 1.4 : 0);
  g.position.set(0, -0.95, x);
  g.rotation.y = turn;
  g.scale.setScalar(who === 'amari' ? 1 : 0.88);
  scene.add(g);
};
whole('amari', 0, 2.1);
whole('amari', 0.8, 1.05);
whole('amari', 2.6, 0.1);
whole('askia', 0, -0.85);
whole('askia', -0.9, -1.75, true);
whole('askia', 0.5, -2.6);
camera.fov = 22;
camera.updateProjectionMatrix();
camera.position.set(6.2, 0.5, 0);
camera.lookAt(0, 0.0, 0);
renderer.render(scene, camera);
window.ready = true;
