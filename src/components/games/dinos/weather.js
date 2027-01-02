// The weather of a dinosaur day: its sky, what falls or floats in the air, and a rainbow after the rain.
// Which one it is today: see weatherPlan.js.
import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { odd } from './stage.js';
import { WEATHERS } from './weatherPlan.js';

const WIDE = 46, // the air around him in which things fall
  HIGH = 22;
// How each thing looks and moves: its size, its colours, how fast it falls, how far it sways.
const AIR = Object.freeze({
  rain: { size: [0.03, 0.8, 0.03], colours: ['#eef8ff', '#cfe6f7'], fall: 24, sway: 0, see: 0.6, share: 1 },
  drizzle: { size: [0.02, 0.4, 0.02], colours: ['#ffffff', '#d8efff'], fall: 15, sway: 0, see: 0.5, share: 0.3 },
  petals: { size: [0.27, 0.06, 0.19], colours: ['#ffb3d1', '#ff8dbb', '#ffe3ee'], fall: 1.5, sway: 1.5, see: 1, share: 0.85 },
  leaves: { size: [0.34, 0.05, 0.21], colours: ['#f59e2e', '#e0662b', '#ffcf4a'], fall: 2.1, sway: 1.9, see: 1, share: 0.75 },
  fireflies: { size: [0.13, 0.13, 0.13], colours: ['#fff48a', '#e2ff7a'], fall: 0, sway: 1.3, see: 1, share: 0.55, low: 5 },
  motes: { size: [0.07, 0.07, 0.07], colours: ['#fff6cf', '#ffffff'], fall: 0.25, sway: 1, see: 0.8, share: 0.5 },
});
const BOW = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'];

// `bow`: where the rainbow stands, [x, z], far away behind the trees.
export function makeWeather(stage, { bow = [-30, -140] } = {}) {
  const { scene, own, reduced, light } = stage,
    MOST = light ? 110 : 230,
    paint = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })),
    drops = new InstancedMesh(own(new SphereGeometry(1, 7, 5)), paint, MOST),
    rainbow = new Group(),
    tint = new Color(),
    m4 = new Matrix4(),
    turn = new Quaternion(),
    axis = new Vector3(0.5, 0.7, 0.5).normalize(),
    at = new Vector3(),
    size = new Vector3();
  drops.frustumCulled = false;
  drops.visible = false;
  scene.add(drops);
  own({ dispose: () => drops.dispose() });
  BOW.forEach((colour, i) => {
    const arc = new Mesh(
      own(new TorusGeometry(74 - i * 2.6, 1.35, 8, 48, Math.PI)),
      own(new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.5, fog: false, depthWrite: false })),
    );
    rainbow.add(arc);
  });
  rainbow.position.set(bow[0], -6, bow[1]);
  rainbow.visible = false;
  scene.add(rainbow);

  let now = null;
  return {
    set(name) {
      const day = WEATHERS[name] ?? WEATHERS.sunny;
      stage.sky(`weather-${name}`, day.sky);
      scene.fog.near = day.fog[0];
      scene.fog.far = day.fog[1];
      rainbow.visible = Boolean(day.rainbow);
      now = AIR[day.air] && !reduced ? AIR[day.air] : null;
      drops.visible = Boolean(now);
      if (!now) return;
      drops.count = Math.round(MOST * now.share);
      paint.opacity = now.see;
      for (let i = 0; i < drops.count; i += 1) drops.setColorAt(i, tint.set(now.colours[i % now.colours.length]));
      drops.instanceColor.needsUpdate = true;
    },
    // `mid`: where he is. The air goes along with him, and what leaves on one side comes in on the other.
    tick(clock, mid) {
      if (!now) return;
      const high = now.low ?? HIGH,
        wrap = (v, span) => ((v % span) + span) % span;
      for (let i = 0; i < drops.count; i += 1) {
        const a = odd(i),
          b = odd(i + 400),
          c = odd(i + 900),
          lean = now.sway * Math.sin(clock * (0.5 + a) + i);
        at.set(
          mid.x - WIDE / 2 + wrap(a * WIDE + lean - mid.x, WIDE),
          now.fall
            ? wrap(c * high - clock * now.fall * (0.75 + b * 0.5), high)
            : 0.6 + c * high + Math.sin(clock * 0.7 + i) * 0.5,
          mid.z - WIDE / 2 + wrap(b * WIDE + lean * 0.6 - mid.z, WIDE),
        );
        if (now.sway) turn.setFromAxisAngle(axis, clock * (0.6 + a) + i);
        else turn.identity();
        // A firefly glows and goes out again.
        const big = now.low ? Math.max(0.05, Math.sin(clock * (0.9 + a) + i * 2)) : 0.75 + c * 0.5;
        drops.setMatrixAt(i, m4.compose(at, turn, size.set(...now.size).multiplyScalar(big)));
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}
