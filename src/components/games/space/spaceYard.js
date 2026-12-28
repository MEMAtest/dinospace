import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { launchSite, softShade } from './launchSite.js';
import { buildPart, firstOf } from './rocketBuild.js';
import { STEAM } from './rocketFire.js';
import { NEEDED, nextKind } from './rocketParts.js';
import { lerp } from './spaceTools.js';

const FIRE = ['#ffd23c', '#ff8a2e', '#ffffff'];
// How high up each part is, for its sparkles.
const HIGH = { body: 2.6, nose: 5.2, wings: 2, engine: 0.8, paint: 3, badge: 2.3 };
const R = 2.9, // how big the stage is
  DEEP = -0.58, // and how far down the ground of the painting
  GIFT = [2.95, DEEP, 2.9];

// The launch pad at home, where he puts his rocket together and where every trip takes off.
export function makeYard({ S, scene, camera, reduced, on, tools, ship }) {
  const { k, own, make, v4, burst } = tools,
    { rocket, burn, smoke } = ship,
    yard = new Group(),
    glass = own(new MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.4, depthWrite: false })),
    now = { yaw: 0.25, want: 0.25, hop: 0, gone: 0, power: 0, puff: 0 };
  let ghost = null,
    ghostKind = null;
  scene.add(yard);
  // A blue stage with rings of light. Everything round it is a painting.
  yard.add(
    make((g) => {
      const light = (c) => k.paint(c, true);
      k.drum(g, R * 1.0, R * 1.08, 0.36, '#1d35a4', 0, -0.4, 0, 64);
      k.drum(g, R * 0.95, R, 0.14, '#6d8dff', 0, -0.17, 0, 64);
      k.drum(g, R * 0.9, R * 0.93, 0.1, '#162a8c', 0, -0.06, 0, 64);
      k.hoop(g, R * 0.86, 0.055, light('#57f8ff'), 0, 0, 0).rotation.x = Math.PI / 2;
      k.hoop(g, R * 0.46, 0.04, light('#ffc21a'), 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 20; i += 1) {
        const a = ((i + 0.5) / 20) * Math.PI * 2;
        k.egg(
          g,
          light(i % 2 ? '#ffdb3c' : '#4cffff'),
          [Math.sin(a) * R * 1.05, -0.38, Math.cos(a) * R * 1.05],
          [0.26, 0.17, 0.26],
        );
      }
    }),
  );
  const shade = new Mesh(own(new CircleGeometry(R * 1.35, 48)), own(softShade(own)));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = DEEP;
  yard.add(shade);
  const site = launchSite({ S, scene, own, camera });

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
      if (now.gone < 9) {
        smoke.puff(now.gone ? 40 : 6 + now.power * 16, dt, STEAM, { strong: now.gone ? 1.35 : 0.8 });
        if (now.gone) burst(v4.set(0, 0.3, 0), 1, { colours: FIRE, speed: 8, up: 0.5, life: 0.7, size: 0.8 });
      }
    } else {
      rocket.position.set(0, 0, 0);
      // A new engine is tried out for a moment.
      now.puff = Math.max(0, now.puff - dt);
      burn(now.puff > 0 ? 0.55 : 0, dt);
    }
    rocket.rotation.set(0, now.yaw, 0);
    if (ghost) ghost.visible = S.mode === 'yard';
    glass.opacity = reduced ? 0.42 : 0.4 + Math.sin(S.clock * 3) * 0.12;
    site.tick();
    if (gift.visible) {
      if (opened) {
        opened += dt;
        lid.position.set(-opened * 3, 1.2 + opened * 6 - opened * opened * 6, 0);
        lid.rotation.z = opened * 5;
        box.scale.setScalar(Math.max(0.01, 1 - Math.max(0, opened - 0.5) * 2.4));
        if (opened > 0.95) gift.visible = false;
      } else {
        const t = reduced ? 0 : Math.abs(Math.sin(S.clock * 2.6)) ** 3;
        gift.position.y = DEEP + t * 0.3;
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
      burst(v4.set(GIFT[0], 0.9, GIFT[2]), 40, { speed: 8, fall: 5, life: 1.3 });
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
    giftAt: () => (gift.visible && !opened ? v4.set(GIFT[0], 0.2, GIFT[2]) : null),
    state: () => ({ gone: now.gone, yaw: now.want, gift: gift.visible, ghost: ghostKind }),
  };
}
