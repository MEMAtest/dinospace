import { Group, MeshBasicMaterial } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { buildPart, firstOf } from './rocketBuild.js';
import { NEEDED, nextKind } from './rocketParts.js';
import { lerp } from './spaceTools.js';

const FIRE = ['#ffd23c', '#ff8a2e', '#ffffff'];
// How high up each part is, for its sparkles.
const HIGH = { body: 2.6, nose: 5.2, wings: 2, engine: 0.8, paint: 3, badge: 2.3 };
const GIFT = [2.6, 0, 2.1];

// The launch pad at home, where he puts his rocket together and where every trip takes off.
export function makeYard({ S, scene, reduced, on, tools, sky, ship }) {
  const { k, low, own, make, v4, burst } = tools,
    { rocket, burn } = ship,
    yard = new Group(),
    glass = own(new MeshBasicMaterial({ color: '#a9d8ff', transparent: true, opacity: 0.3, depthWrite: false })),
    now = { yaw: 0.25, want: 0.25, hop: 0, gone: 0, power: 0, puff: 0 };
  let ghost = null,
    ghostKind = null;
  scene.add(yard);
  yard.add(
    make((g) => {
      k.drum(g, 60, 60, 0.4, '#2c6b55', 0, -0.9, 0, 60);
      k.drum(g, 9, 9.6, 0.4, '#3f4a78', 0, -0.52, 0, 48);
      k.drum(g, 5, 5.3, 0.34, '#69759f', 0, -0.17, 0, 44);
      k.hoop(g, 4.5, 0.09, '#ffd23c', 0, 0, 0).rotation.x = Math.PI / 2;
      k.hoop(g, 2.5, 0.07, '#ffffff', 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        k.ball(g, 0.16, i % 2 ? '#ffd23c' : '#6de0ff', Math.cos(a) * 7.2, -0.24, Math.sin(a) * 7.2, true);
      }
      // The tower that stands beside every rocket.
      const [x, z] = [-5.6, -3];
      for (const [dx, dz] of [
        [-0.7, -0.7],
        [0.7, -0.7],
        [-0.7, 0.7],
        [0.7, 0.7],
      ])
        k.drum(g, 0.11, 0.13, 8.6, '#e5483f', x + dx, 4, z + dz, 10);
      for (let i = 0; i < 5; i += 1) k.box(g, 1.7, 0.18, 1.7, i % 2 ? '#ffffff' : '#e5483f', x, 0.8 + i * 1.8, z, 0.05);
      k.ball(g, 0.26, '#ff5a5a', x, 8.7, z, true);
      k.box(g, 2.6, 0.24, 0.6, '#ffffff', x + 1.7, 6.2, z + 0.5, 0.06).rotation.y = -0.4;
      // Two sheds with lit windows.
      for (const [sx, sz, c] of [
        [-15, -18, '#5e6aa5'],
        [14, -20, '#7a5fa8'],
      ]) {
        k.box(g, 8, 4.4, 5, c, sx, 1.4, sz, 0.3);
        for (let i = -1; i < 2; i += 1) k.box(g, 1.2, 1.2, 0.1, '#ffe48a', sx + i * 2.3, 1.8, sz + 2.5, 0.05);
      }
      for (let i = 0; i < 16; i += 1) {
        const a = Math.PI + (i / 15) * Math.PI,
          r = 24 + (i % 4) * 3;
        low.drum(g, 0.24, 0.34, 1.6, '#7a4a2c', Math.cos(a) * r, 0, Math.sin(a) * r);
        low.ball(g, 1.5 + (i % 3) * 0.3, i % 2 ? '#2f8f5b' : '#3aa66a', Math.cos(a) * r, 1.8, Math.sin(a) * r);
      }
    }),
  );
  const moon = sky.globe('moon');
  moon.scale.setScalar(5);
  moon.position.set(9, 23, -60);
  yard.add(moon);

  // ---- a present from a planet
  const gift = new Group(),
    box = make((g) => {
      k.box(g, 1.5, 1.2, 1.5, '#8b4fe0', 0, 0.6, 0, 0.08);
      k.box(g, 0.3, 1.22, 1.54, '#ffd23c', 0, 0.6, 0, 0.03);
      k.box(g, 1.54, 1.22, 0.3, '#ffd23c', 0, 0.6, 0, 0.03);
    }),
    lid = make((g) => {
      k.box(g, 1.7, 0.34, 1.7, '#a066f0', 0, 0.17, 0, 0.08);
      k.box(g, 0.32, 0.36, 1.72, '#ffd23c', 0, 0.18, 0, 0.03);
      k.box(g, 1.72, 0.36, 0.32, '#ffd23c', 0, 0.18, 0, 0.03);
      for (const s of [-1, 1]) k.hoop(g, 0.26, 0.09, '#ffd23c', s * 0.26, 0.56, 0).rotation.z = s * 0.5;
    });
  gift.add(box, lid);
  gift.position.set(...GIFT);
  gift.visible = false;
  yard.add(gift);
  let opened = 0;

  function haunt(design) {
    const kind = nextKind(design),
      want = kind && NEEDED.includes(kind) ? kind : null;
    if (ghost) {
      unbake(ghost);
      ghost.removeFromParent();
      ghost = null;
    }
    ghostKind = want;
    if (!want) return;
    const g = new Group();
    buildPart(k, g, want, firstOf(want), design);
    ghost = bake(g, glass, glass);
    ghost.traverse((one) => {
      one.castShadow = one.receiveShadow = false;
    });
    rocket.add(ghost);
  }
  function tick(dt) {
    now.yaw = lerp(now.yaw, now.want, Math.min(1, dt * 9));
    now.hop = Math.max(0, now.hop - dt * 2.4);
    const s = reduced ? 0 : Math.sin(now.hop * Math.PI * 2) * now.hop;
    rocket.scale.set(1 + s * 0.09, 1 - s * 0.12, 1 + s * 0.09);
    if (S.mode === 'launch') {
      now.power = Math.min(1, now.power + dt * 0.5);
      if (now.gone > 0) {
        now.gone += dt * (2 + now.gone * 1.8);
        S.shake = Math.max(S.shake, 0.3);
        if (now.gone > 34) {
          now.gone = 0;
          on('up');
          return;
        }
      }
      rocket.position.set(0, now.gone, 0);
      S.high = now.gone;
      burn(now.gone ? 1.25 : 0.25 + now.power * 0.5, dt);
      if (now.gone < 8) burst(v4.set(0, 0.3, 0), now.gone ? 3 : 1, { colours: FIRE, speed: 6, up: 0.25, life: 0.7, size: 2 });
    } else {
      rocket.position.set(0, 0, 0);
      // A new engine is tried out for a moment.
      now.puff = Math.max(0, now.puff - dt);
      burn(now.puff > 0 ? 0.55 : 0, dt);
    }
    rocket.rotation.set(0, now.yaw, 0);
    if (ghost) ghost.visible = S.mode === 'yard';
    glass.opacity = reduced ? 0.32 : 0.28 + Math.sin(S.clock * 3) * 0.09;
    moon.children[0].rotation.y += dt * 0.03;
    if (gift.visible) {
      if (opened) {
        opened += dt;
        lid.position.set(-opened * 3, 1.2 + opened * 6 - opened * opened * 6, 0);
        lid.rotation.z = opened * 5;
        box.scale.setScalar(Math.max(0.01, 1 - Math.max(0, opened - 0.5) * 2.4));
        if (opened > 0.95) gift.visible = false;
      } else {
        const t = reduced ? 0 : Math.abs(Math.sin(S.clock * 2.6)) ** 3;
        gift.position.y = t * 0.3;
        lid.position.set(0, 1.2 + t * 0.12, 0);
      }
    }
  }
  return {
    yard,
    tick,
    ghost: () => ghostKind,
    enter(design, present) {
      Object.assign(now, { hop: 0, gone: 0, power: 0, puff: 0, yaw: 0.25, want: 0.25 });
      S.present = present;
      ship.wear(design);
      haunt(design);
      opened = 0;
      gift.visible = present;
      box.scale.setScalar(1);
      lid.rotation.z = 0;
    },
    // A part goes on: the rocket is made again with it, gives a hop, and sparkles.
    fit(design, kind) {
      ship.wear(design);
      haunt(design);
      now.hop = 1;
      if (kind === 'badge') now.want = 0;
      if (kind === 'engine') now.puff = 1.1;
      burst(v4.set(0, HIGH[kind], 1), 18, { speed: 5, fall: 3 });
    },
    open() {
      if (!gift.visible || opened) return false;
      opened = 0.01;
      burst(v4.set(GIFT[0], 1.4, GIFT[2]), 40, { speed: 8, fall: 5, life: 1.3 });
      return true;
    },
    spin(by) {
      now.want += by;
    },
    ready() {
      if (ghost) ghost.visible = false;
      now.want = 0.25;
      now.power = now.gone = S.high = 0;
    },
    lift() {
      now.gone = 0.02;
    },
    giftAt: () => (gift.visible && !opened ? v4.set(GIFT[0], 0.8, GIFT[2]) : null),
    state: () => ({ gone: now.gone, yaw: now.want, gift: gift.visible, ghost: ghostKind }),
  };
}
