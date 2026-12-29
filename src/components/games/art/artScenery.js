// The five worlds where his pictures wake up.
import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { disc, landOf, plant, sheet, water } from '../dinos/jungle.js';
import { odd } from '../dinos/stage.js';
import { cloudTop, goldPaint } from '../gamestable/cloudTop.js';

const TAU = Math.PI * 2;
export const SKY = {
  meadow: { top: '#3f9ff2', low: '#d3f0ff', fog: '#cdeee4', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] },
  sea: { top: '#2fc3ee', low: '#1484c6', fog: '#1b8fce', air: ['#d9f8ff', '#5fb3c9', 1.9], sun: ['#e4fbff', 2.1] },
  sky: { top: '#4a86ee', low: '#cde4ff', fog: '#dcebff', air: ['#ffffff', '#b9cdf5', 1.9], sun: ['#fff3d8', 2.3] },
  space: { top: '#0c1140', low: '#3b2a78', fog: '#33256a', air: ['#dfe0ff', '#7a6bb8', 1.8], sun: ['#fff3da', 2.6] },
  town: { top: '#4eaaf6', low: '#ffe9cf', fog: '#e6efe6', air: ['#ffffff', '#b9c4a0', 1.75], sun: ['#fff1cf', 2.5] },
};
export const NIGHT = { top: '#101a4d', low: '#4a5fb0', fog: '#3a4c94', air: ['#aebfff', '#3d4b7a', 1.05], sun: ['#c4d2ff', 0.8] };

function rainbow(stage, z, big) {
  const g = new Group();
  ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((c, i) => {
    stage.k.hoop(g, big - i * big * 0.042, big * 0.021, stage.k.paint(c, true), 0, 0, 0);
  });
  bake(g, stage.solid, stage.glow);
  g.position.set(-6, -4, z);
  g.traverse((n) => {
    if (!n.isMesh) return;
    n.castShadow = false;
    n.material = stage.own(
      new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, fog: false }),
    );
  });
  stage.scene.add(g);
}
// Plants stand behind and at the sides, never in front of the friends.
const around = (kinds, { many, seed = 1, near = -6.5, far = -26, wide = 26 }) =>
  Array.from({ length: many }, (_, i) => {
    const z = near + (far - near) * odd(seed + i * 1.7),
      x = (odd(seed * 3 + i * 2.3) * 2 - 1) * (wide * (0.55 + (-z / 26) * 0.6));
    return [kinds[i % kinds.length], x, z, 0.75 + odd(seed + i * 5) * 0.6, seed + i];
  });

const MAKE = {
  meadow(stage) {
    disc(stage, '#86cf62', 0, 0, -20, 120);
    disc(stage, '#e9cf94', 0, 0.02, 0.5, 13, 5.2);
    disc(stage, '#9ddb74', 0, 0.035, 0.3, 11.6, 4.2);
    const pond = sheet(stage, water(stage), 1, 1);
    pond.geometry = stage.own(new CircleGeometry(1, 40));
    pond.scale.set(5.4, 2.2, 1);
    pond.position.set(9, 0.05, -8.5);
    stage.scene.add(pond);
    landOf(stage, { far: 130, hill: 44, volcano: [-46, -96] });
    rainbow(stage, -70, 46);
    plant(stage, [
      ...around(['giant', 'palm', 'fern', 'giant', 'leaves', 'palm'], { many: 26, seed: 3, near: -9 }),
      ...around(['bloom', 'mushroom', 'bloom', 'rock', 'fern'], { many: 18, seed: 11, near: -5.4, far: -9, wide: 20 }),
      ...[-12, -9.6, 9.8, 12.2].map((x, i) => [i % 2 ? 'mushroom' : 'bloom', x, 2 + (i % 3), 0.8, 60 + i]),
    ]);
    return null;
  },
  sea(stage) {
    stage.scene.fog.near = 22;
    stage.scene.fog.far = 90;
    disc(stage, '#f0d9a0', 0, 0, -20, 120);
    const g = new Group();
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 15 - 0.5) * 2;
      stage.low.egg(
        g,
        ['#dcbf82', '#7f93b5', '#e6cb92'][i % 3],
        [a * 34, -1, -20 - odd(i) * 16],
        [9 + odd(i + 4) * 8, 5 + odd(i + 8) * 9, 7],
      );
    }
    bake(g, stage.solid, stage.glow);
    stage.scene.add(g);
    plant(stage, [
      ...around(['coral', 'fancoral', 'braincoral', 'anemone', 'seagrass', 'coral'], {
        many: 30,
        seed: 5,
        near: -5.5,
        far: -17,
        wide: 18,
      }).map(([a, x, z, s, n]) => [a, x, z, s * 2.3, n]),
      ...around(['starfish', 'shell', 'seagrass'], { many: 12, seed: 23, near: -4, far: 4.5, wide: 14 }).map(
        ([a, x, z, s, n]) => [a, x, z, s * 0.7, n],
      ),
    ]);
    // Light falls through the water.
    const ray = stage.own(new ConeGeometry(3.4, 30, 20, 1, true)),
      beams = [];
    for (let i = 0; i < 5; i += 1) {
      const one = new Mesh(
        ray,
        stage.own(
          new MeshBasicMaterial({
            color: '#c9f6ff',
            transparent: true,
            opacity: 0.07,
            blending: AdditiveBlending,
            depthWrite: false,
            fog: false,
            side: 2,
          }),
        ),
      );
      one.position.set(i * 7 - 15, 13, -9 - (i % 2) * 4);
      one.rotation.z = 0.25;
      stage.scene.add(one);
      beams.push(one);
    }
    // Bubbles go up for ever.
    const many = 46,
      bubbles = new InstancedMesh(
        stage.own(new SphereGeometry(0.13, 10, 8)),
        stage.own(new MeshStandardMaterial({ color: '#eafcff', roughness: 0.05, transparent: true, opacity: 0.55 })),
        many,
      ),
      m4 = new Matrix4(),
      q = new Quaternion(),
      v = new Vector3(),
      s = new Vector3();
    bubbles.frustumCulled = false;
    stage.scene.add(bubbles);
    return (clock) => {
      beams.forEach((one, i) => {
        one.material.opacity = 0.055 + Math.sin(clock * 0.5 + i * 1.9) * 0.025;
      });
      for (let i = 0; i < many; i += 1) {
        const up = (clock * (0.5 + odd(i) * 0.6) + odd(i + 9) * 14) % 14;
        m4.compose(
          v.set((odd(i + 2) * 2 - 1) * 14 + Math.sin(clock + i) * 0.25, up, -9 + odd(i + 5) * 11),
          q,
          s.setScalar(0.5 + odd(i + 3) * 1.4),
        );
        bubbles.setMatrixAt(i, m4);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    };
  },
  sky(stage) {
    disc(stage, '#eaf1ff', 0, -7, -2, 21);
    const clouds = cloudTop(stage, goldPaint(stage), { edge: 8.5 });
    rainbow(stage, -46, 30);
    const g = new Group();
    for (let i = 0; i < 9; i += 1)
      stage.low.ball(g, 3.4, stage.low.paint('#eef3ff', true), (i - 4) * 4.4, -4.6 - (i % 2) * 0.8, -4 - (i % 3) * 3).scale.y =
        0.62;
    bake(g, stage.solid, stage.glow);
    stage.scene.add(g);
    return (clock) => clouds.tick(clock);
  },
  space(stage) {
    stage.scene.fog.near = 60;
    disc(stage, '#b7b3cf', 0, 0, -26, 60, 46);
    const g = new Group(),
      { k, low } = stage;
    for (let i = 0; i < 15; i += 1) {
      const x = (odd(i + 3) * 2 - 1) * 24,
        z = i < 5 ? 1 + odd(i) * 4 : -7 - odd(i) * 22,
        r = 0.7 + odd(i + 7) * 1.7;
      k.ball(g, 1, '#c9c5de', x, 0, z).scale.set(r * 1.25, 0.17, r * 0.95);
      k.ball(g, 1, '#8f8bb0', x, 0.12, z).scale.set(r * 0.9, 0.08, r * 0.65);
    }
    const planet = (c, x, y, z, r, ring) => {
      k.ball(g, 1, c, x, y, z).scale.setScalar(r);
      if (ring) k.hoop(g, 1.55, 0.13, ring, x, y, z).scale.setScalar(r);
      if (ring) g.children.at(-1).rotation.set(1.25, 0.3, 0);
    };
    planet('#ff9d5c', -20, 12.5, -48, 5, '#ffe0a8');
    planet('#5ec8ff', 20, 10.5, -42, 4);
    planet('#ff7ab8', 8, 14.5, -56, 2.6);
    planet('#8fe08a', -7, 9.5, -60, 2);
    for (let i = 0; i < 90; i += 1) {
      const a = odd(i + 1) * Math.PI;
      low
        .ball(
          g,
          0.2,
          low.paint(i % 6 ? '#ffffff' : '#ffe28a', true),
          Math.cos(a) * 62,
          5 + odd(i + 40) * 46,
          -30 - Math.sin(a) * 50,
        )
        .scale.setScalar(0.7 + odd(i + 80) * 1.3);
    }
    bake(g, stage.solid, stage.glow);
    g.children.forEach((one) => {
      one.castShadow = false;
    });
    stage.scene.add(g);
    return null;
  },
  town(stage) {
    disc(stage, '#8fd26a', 0, 0, -20, 120);
    const { k, low } = stage,
      g = new Group(),
      far = new Group();
    k.box(g, 90, 0.08, 6.6, '#5d6680', 0, 0.02, 0.4, 0.02);
    for (const z of [-3.25, 4.05]) k.box(g, 90, 0.16, 0.7, '#e8e2d6', 0, 0.06, z, 0.04);
    for (let i = -14; i <= 14; i += 1) k.box(g, 1.5, 0.05, 0.22, '#ffffff', i * 3, 0.06, 0.4, 0.02);
    const WALLS = ['#ffd06b', '#ff9e8a', '#9ad4ff', '#c3b1ff', '#a6e3b0', '#ffb7d5'],
      ROOFS = ['#e4574f', '#4f7fe0', '#8d5cf6', '#f08a35'];
    for (let i = 0; i < 9; i += 1) {
      const x = (i - 4) * 6.1,
        tall = 3.4 + odd(i) * 3,
        z = -8.6 - (i % 2) * 1.6;
      k.box(g, 4.4, tall, 3.6, WALLS[i % 6], x, tall / 2, z, 0.2);
      if (i % 3 === 1) k.box(g, 4.8, 0.5, 4, ROOFS[i % 4], x, tall + 0.2, z, 0.16);
      else k.cone(g, 3.55, 2.1, ROOFS[i % 4], x, tall + 1.03, z, 4).rotation.y = Math.PI / 4;
      k.box(g, 0.95, 1.6, 0.14, '#8a5a3c', x, 0.8, z + 1.83, 0.1);
      k.ball(g, 0.09, '#ffd23c', x + 0.3, 0.8, z + 1.94);
      for (let y = 2.3; y < tall - 0.4; y += 1.35)
        for (const s of [-1.2, 1.2]) {
          k.box(g, 0.95, 0.85, 0.12, '#ffffff', x + s, y, z + 1.82, 0.08);
          k.box(g, 0.74, 0.64, 0.14, '#bfe8ff', x + s, y, z + 1.84, 0.05);
        }
      k.box(g, 5, 0.3, 0.9, ['#ffffff', '#ffe28a'][i % 2], x, 1.95, z + 2.05, 0.1);
    }
    for (let i = 0; i < 8; i += 1) {
      const x = (i - 3.5) * 6.1;
      k.drum(g, 0.08, 0.11, 3, '#4c5a80', x, 1.5, -3.6, 12);
      k.ball(g, 0.3, k.paint('#fff2b8', true), x, 3.1, -3.6);
    }
    for (let i = 0; i < 24; i += 1)
      low.egg(
        far,
        ['#63b85a', '#4fa858', '#7cc96a'][i % 3],
        [Math.cos(0.3 + (i / 23) * 2.6) * 96, -4, -Math.sin(0.3 + (i / 23) * 2.6) * 96],
        [40, 24 + odd(i) * 22, 40],
      );
    [g, far].forEach((one) => {
      bake(one, stage.solid, stage.glow);
      stage.scene.add(one);
    });
    plant(stage, [
      ...around(['giant', 'leaves', 'giant'], { many: 16, seed: 31, near: -13, far: -26 }),
      ...[-13, -10, 9, 12.5].map((x, i) => [i % 2 ? 'bloom' : 'leaves', x, 6.4, 0.9, 70 + i]),
    ]);
    return null;
  },
};
export function buildLand(stage, land) {
  const tick = MAKE[land](stage),
    // Soft round shade under whoever stands on the ground, also where the tablet draws no shadows.
    shade = stage.own(new MeshBasicMaterial({ color: new Color('#12304a'), transparent: true, opacity: 0.2, depthWrite: false })),
    round = stage.own(new CircleGeometry(1, 28));
  stage.sky(`art-${land}`, SKY[land]);
  return {
    tick,
    shadow() {
      const one = new Mesh(round, shade);
      one.rotation.x = -TAU / 4;
      stage.scene.add(one);
      return one;
    },
  };
}
