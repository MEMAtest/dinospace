import { Group, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { clamp, lerp } from '../dinos/stage.js';
import { INK, TAU } from '../worldquest/questKit.js';

// The two brothers in everyday clothes. They face +x, like everybody else in the 3D games.
const LOOKS = {
  amari: { skin: '#8d5738', hair: '#1d1620', size: 1.12 },
  askia: { skin: '#9a6242', hair: '#1d1620', size: 0.94 },
};
const CLOTHES = {
  pyjamas: { amari: ['#6f7be8', '#6f7be8'], askia: ['#58c3a5', '#58c3a5'], feet: '#ffe9a8' },
  day: { amari: ['#ff7a2e', '#3f5fb0'], askia: ['#22b5a4', '#6b4fb3'], feet: '#ffffff' },
  school: { amari: ['#d8333f', '#59637d'], askia: ['#d8333f', '#59637d'], feet: '#2c3350', bag: true },
  swim: { amari: [null, '#ff7a2e'], askia: [null, '#22b5a4'], feet: null, bare: true },
  coat: { amari: ['#ff7a2e', '#33457f'], askia: ['#22b5a4', '#5a3f95'], feet: '#59331f', warm: true },
  party: { amari: ['#ffffff', '#33457f'], askia: ['#ffd23c', '#33457f'], feet: '#2c3350', hat: true },
  farm: { amari: ['#e4504f', '#3f6fc4'], askia: ['#ffd23c', '#3f6fc4'], feet: '#2f9e44', straps: true },
};
function head(k, g, { skin, hair }, y, wear) {
  k.egg(g, skin, [0, y, 0], [0.72, 0.74, 0.7]);
  k.egg(g, hair, [-0.07, y + (wear.warm ? 0.06 : 0.14), 0], [0.74, 0.62, 0.75]);
  for (let i = 0; i < 9 && !wear.warm; i += 1) {
    const a = -1.5 + i * 0.375;
    k.ball(g, 0.1, hair, 0.12, y + 0.29 - Math.abs(a) * 0.04, a * 0.2);
  }
  for (let i = 0; i < 12 && !wear.warm; i += 1) {
    const a = (i / 12) * TAU,
      r = 0.2 + (i % 2) * 0.09;
    k.ball(g, 0.1, hair, Math.cos(a) * r - 0.06, y + 0.42 - (i % 2) * 0.07, Math.sin(a) * r);
  }
  k.eyes(g, 0.31, y + 0.02, 0.135, 0.085);
  k.smile(g, 0.09, 0.345, y - 0.13, '#5b2b1c');
  for (const s of [-1, 1]) {
    k.egg(g, skin, [0, y - 0.02, s * 0.36], [0.16, 0.2, 0.1]);
    k.egg(g, '#c9705a', [0.27, y - 0.11, s * 0.22], [0.08, 0.08, 0.1]);
  }
  k.egg(g, skin, [0.36, y - 0.05, 0], [0.09, 0.08, 0.1]);
  if (wear.warm) {
    k.egg(g, '#e5388a', [-0.05, y + 0.27, 0], [0.8, 0.52, 0.8]);
    k.hoop(g, 0.35, 0.075, '#ffffff', -0.03, y + 0.19, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.13, '#ffffff', -0.05, y + 0.57, 0);
  }
  if (wear.hat) {
    k.cone(g, 0.22, 0.52, '#e5388a', -0.04, y + 0.68, 0, 20);
    k.ball(g, 0.09, '#ffd23c', -0.04, y + 0.96, 0);
  }
}
function parts(k, who, name) {
  const look = LOOKS[who],
    wear = CLOTHES[name],
    [top, legs] = wear[who],
    body = new Group();
  k.egg(body, top ?? look.skin, [0, 0.78, 0], [0.5, 0.64, 0.6]);
  k.egg(body, legs, [0, 0.55, 0], [0.5, 0.36, 0.58]);
  if (wear.straps) {
    k.egg(body, legs, [0.12, 0.72, 0], [0.3, 0.36, 0.4]);
    for (const s of [-1, 1]) k.limb(body, legs, [0.2, 0.8, s * 0.14], [0.02, 1.04, s * 0.16], 0.04);
  }
  if (name === 'pyjamas') for (const y of [0.66, 0.8, 0.94]) k.ball(body, 0.035, '#ffffff', 0.24, y, 0);
  if (wear.warm) {
    k.hoop(body, 0.22, 0.1, '#ffd23c', 0, 1.06, 0).rotation.x = Math.PI / 2;
    k.box(body, 0.09, 0.36, 0.15, '#ffd23c', 0.26, 0.88, 0.12, 0.04);
  }
  if (wear.bag) k.box(body, 0.28, 0.5, 0.48, '#2f7df0', -0.33, 0.82, 0, 0.1);
  head(k, body, look, 1.35, wear);
  const leg = () => {
      const g = new Group();
      k.limb(g, legs, [0, 0, 0], [0, wear.bare ? -0.14 : -0.27, 0], 0.115);
      if (wear.bare) k.limb(g, look.skin, [0, -0.1, 0], [0, -0.34, 0], 0.09);
      k.egg(g, wear.feet ?? look.skin, [0.05, -0.4, 0], [0.36, 0.2, 0.24]);
      return g;
    },
    arm = (s) => {
      const g = new Group();
      k.limb(g, top ?? look.skin, [0, 0, 0], [0.05, -0.24, s * 0.13], 0.09);
      k.ball(g, 0.1, wear.warm ? '#ffd23c' : look.skin, 0.07, -0.34, s * 0.18);
      return g;
    },
    lids = new Group();
  for (const s of [-1, 1]) k.egg(lids, look.skin, [0.335, 1.38, s * 0.135], [0.17, 0.2, 0.19]);
  for (const s of [-1, 1]) k.limb(lids, INK, [0.425, 1.34, s * 0.135 - 0.05], [0.425, 1.34, s * 0.135 + 0.05], 0.012);
  return { body, legs: [leg(), leg()], arms: [arm(-1), arm(1)], lids };
}

// One brother. He can walk, stand, sit, lie down, sleep and jump for joy, and change his clothes.
export function createKid(stage, who, wardrobe) {
  const { k, solid, glow, reduced } = stage,
    root = new Group(),
    lean = new Group(),
    v = new Vector3(),
    suits = {};
  root.add(lean);
  for (const name of new Set(wardrobe)) {
    const { body, legs, arms, lids } = parts(k, who, name),
      suit = new Group(),
      hang = (one, x, y, z) => {
        const g = new Group();
        g.position.set(x, y, z);
        g.add(bake(one, solid, glow));
        suit.add(g);
        return g;
      };
    suit.add(bake(body, solid, glow));
    suits[name] = {
      suit,
      legs: legs.map((one, i) => hang(one, 0, 0.48, i ? 0.15 : -0.15)),
      arms: arms.map((one, i) => hang(one, 0, 0.98, i ? 0.25 : -0.25)),
      lids: hang(lids, 0, 0, 0),
    };
    suit.visible = false;
    lean.add(suit);
  }
  const kid = {
    who,
    root,
    at: new Vector3(),
    to: new Vector3(),
    turn: 0,
    face: 0,
    pose: 'stand',
    wear: wardrobe[0],
    asleep: false,
    joy: 0,
    here: true,
    speed: 7,
  };
  let step = 0,
    down = 0,
    seat = 0;
  kid.put = (x, y, z) => {
    kid.at.set(x, y, z);
    kid.to.copy(kid.at);
  };
  kid.tick = (dt, clock) => {
    v.copy(kid.to).sub(kid.at);
    const far = v.length(),
      going = Math.min(far, Math.max(1.4, Math.min(kid.speed, far * 6)) * dt);
    if (far > 0.001) kid.at.addScaledVector(v, going / far);
    const walking = far > 0.12;
    let want = walking ? Math.atan2(-v.z, v.x) : kid.face,
      by = want - kid.turn;
    by -= Math.round(by / TAU) * TAU;
    kid.turn += clamp(by, -dt * 9, dt * 9);
    kid.joy = Math.max(0, kid.joy - dt);
    const pose = walking ? 'stand' : kid.pose,
      soft = Math.min(1, dt * 8);
    down = lerp(down, pose === 'lie' ? 1 : 0, soft);
    seat = lerp(seat, pose === 'sit' ? 1 : 0, soft);
    step += walking ? dt * 11 : 0;
    const calm = reduced ? 0 : 1,
      hop = kid.joy > 0 ? Math.abs(Math.sin(clock * 8 + (who === 'amari' ? 0 : 1))) * 0.55 * calm : 0,
      s = LOOKS[who].size,
      swing = walking ? Math.sin(step) * 0.75 * calm : 0;
    root.visible = kid.here;
    root.position.set(kid.at.x, kid.at.y + hop * (1 - down) + down * 0.32 * s, kid.at.z);
    root.rotation.y = kid.turn;
    lean.rotation.z = (down * Math.PI) / 2;
    root.scale.set(s, s * (1 + Math.sin(clock * 2.1) * 0.01 * calm), s);
    const suit = suits[kid.wear] ?? Object.values(suits)[0];
    Object.values(suits).forEach((one) => (one.suit.visible = one === suit));
    suit.suit.position.y = -seat * 0.3;
    suit.legs.forEach((leg, i) => (leg.rotation.z = seat * 1.5 + (i ? swing : -swing)));
    suit.arms.forEach((arm, i) => {
      arm.rotation.z = (i ? -swing : swing) * 0.8 + (kid.joy > 0 ? 2.5 + Math.sin(clock * 16) * 0.3 * calm : 0);
    });
    suit.lids.visible = kid.asleep || (!reduced && clock % 4.3 > 4.16);
  };
  kid.leave = () => {
    unbake(root);
    root.removeFromParent();
  };
  return kid;
}
