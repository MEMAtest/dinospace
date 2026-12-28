import { Vector3 } from 'three';
import { JOB_WORDS, countWord } from '../streetWords.js';
import { fromLine, near, makePull } from './jobKit.js';

const DEEP = 1.75,
  FRONT_Z = -0.45;
const pumpBody = (k, g) => {
  k.box(g, 1.9, 0.24, 1.3, '#39425f', 0, 0.14, 0, 0.08);
  k.drum(g, 0.42, 0.5, 1.5, '#ef3b45', 0, 0.95, 0, 24);
  k.drum(g, 0.5, 0.5, 0.16, '#ffcf2e', 0, 1.72, 0, 24);
  k.box(g, 0.3, 0.7, 0.3, '#dfe6f5', 0, 2.05, 0, 0.06);
  k.limb(g, '#dfe6f5', [-0.35, 1.15, 0], [-1.05, 1, 0], 0.17);
  k.limb(g, '#dfe6f5', [-1.05, 1, 0], [-1.15, 0.62, 0], 0.17);
  k.hose(
    g,
    '#3a5bd0',
    [
      [0.3, 0.4, -0.2],
      [1, 0.2, -0.8],
      [1.2, 0.2, -2.4],
      [1.5, 0.3, -4],
    ],
    [0.15, 0.15, 0.15, 0.15],
    9,
    20,
  );
};
const pumpArm = (k, g) => {
  k.limb(g, '#ffcf2e', [-0.45, -0.1, 0], [2, 0.32, 0], 0.11);
  k.limb(g, '#24305c', [2, 0.32, -0.42], [2, 0.32, 0.42], 0.15);
};
const ring = (k, g) => {
  const r = k.hoop(g, 0.72, 0.26, '#ff5d73', 0, 0, 0);
  r.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    k.ball(g, 0.29, '#ffffff', Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72).scale.set(0.7, 1, 0.7);
  }
};
const duck = (k, g) => {
  k.egg(g, '#ffd23c', [0, 0.16, 0], [0.62, 0.44, 0.48]);
  k.ball(g, 0.2, '#ffd23c', 0.18, 0.5, 0);
  k.egg(g, '#ff8a2a', [0.4, 0.47, 0], [0.2, 0.09, 0.16]);
  for (const s of [-1, 1]) k.ball(g, 0.035, '#24305c', 0.32, 0.56, s * 0.1);
};

const post = (k, g) => {
  k.ball(g, 0.42, '#ff5d73', 0, 0.1, 0);
  k.drum(g, 0.07, 0.07, 1.5, '#ffffff', 0, 0.8, 0, 12);
};

// The garden is full of water. Every push on the handle takes one away (or two), and he hears what is left.
export function floodJob(ctx, home, safe) {
  const { x, put, water, sign } = ctx;
  let left = safe ? 0 : home.deep,
    high = safe ? 0 : DEEP,
    over = safe;
  const pool = water([12.4, 1, 2.7]);
  put(null, 1.3, 0, 0).add(pool);
  put(
    (k, g) => {
      for (let i = 0; i < 12; i += 1)
        k.egg(g, i % 2 ? '#d9c08a' : '#c8ab6d', [i * 1.02 - 4.3, 0.2, FRONT_Z + 0.25], [1.1, 0.42, 0.6]);
    },
    0,
    0,
    0,
  );
  put(pumpBody, -0.9, 0, 3.3);
  const arm = put(pumpArm, -0.9, 2.3, 3.3),
    float = put(ring, 4, 0, -1.7),
    toy = put(duck, 6.2, 0, -1.3),
    buoy = put(post, 0.9, 0, -1.2),
    marks = Array.from({ length: Math.round(home.deep / home.by) }, (_, i) => {
      const m = sign((i + 1) * home.by, 0, 1.55, 0.12, 0.62);
      buoy.add(m);
      return m;
    }),
    pet = safe ? null : ctx.pet(home.pet.id);
  if (pet) {
    pet.position.set(0, -0.35, 0);
    pet.scale.setScalar(1);
    float.add(pet);
  }
  float.visible = toy.visible = pool.visible = !safe;
  const tip = new Vector3(x - 2.1, 0.75, 3.3);
  const stroke = makePull({
    way: 'down',
    // The whole pump, from its foot to the end of the handle.
    on: (px, py) => {
      const foot = ctx.project(new Vector3(x - 0.9, 0.6, 3.3)),
        top = ctx.project(new Vector3(x + 0.4, 2.5, 3.3));
      return fromLine(px, py, foot, top) < Math.max(80, ctx.size().height * 0.14);
    },
    far: () => ctx.size().height * 0.13,
    onPull() {
      if (over || left <= 0) return;
      left = Math.max(0, left - home.by);
      ctx.burst(tip, 22, { colours: ['#8fe0ff', '#ffffff', '#5cc8ff'], speed: 3.4, life: 0.8, size: 1.3, up: 0.5 });
      if (left) ctx.tell(countWord(left), 'splash');
      else {
        over = true;
        ctx.finish(JOB_WORDS.dry);
      }
    },
  });
  return {
    guest: pet,
    look: { mid: 5.9, wide: 16.4, tall: 12.6, high: 10.4, up: 2.5 },
    ask: () => [home.by > 1 ? JOB_WORDS.pumpTwo : JOB_WORDS.pump],
    down: stroke.down,
    move: stroke.move,
    up: stroke.up,
    step: stroke.step,
    targets() {
      const hand = new Vector3(x + 1.1, 2.6, 3.3),
        one = ctx.project(hand);
      return [{ id: 'pump', ...one, to: { x: one.x, y: one.y + ctx.size().height * 0.16 } }];
    },
    state: () => ({ left }),
    tick(dt, clock) {
      arm.rotation.z = 0.42 - stroke.tick(dt) * 0.8;
      high = near(high, (left / home.deep) * DEEP, 4, dt);
      const wave = ctx.reduced ? 0 : Math.sin(clock * 2.2) * 0.04;
      pool.visible = high > 0.04;
      pool.scale.y = Math.max(0.01, high + wave);
      pool.position.set(0, pool.scale.y / 2, -1.75);
      float.position.y = high + 0.12 + wave;
      float.rotation.z = ctx.reduced ? 0 : Math.sin(clock * 1.7) * 0.07;
      toy.position.y = high + wave;
      buoy.position.y = high * 0.8 + wave;
      buoy.visible = left > 0;
      toy.rotation.y = Math.sin(clock * 0.6) * 0.5;
      marks.forEach((m, i) => {
        m.visible = (i + 1) * home.by === left;
      });
      if (pet?.parent === float) ctx.swing(pet, 1, over);
    },
  };
}
