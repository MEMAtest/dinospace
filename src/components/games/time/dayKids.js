import { Group, Vector3 } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { clamp, lerp } from '../dinos/stage.js';
import { addPart } from '../worldquest/crewModels.js';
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
// What he wears on his head. The coat's woolly hat hides most of his curls.
function hat(k, g, y, wear) {
  if (wear.warm) {
    k.egg(g, '#e5388a', [-0.03, y + 0.18, 0], [0.94, 0.66, 0.94]);
    k.hoop(g, 0.41, 0.075, '#ffffff', -0.02, y + 0.1, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.13, '#ffffff', -0.03, y + 0.56, 0);
  }
  if (wear.hat) {
    k.cone(g, 0.22, 0.52, '#e5388a', -0.02, y + 0.68, 0, 20);
    k.ball(g, 0.09, '#ffd23c', -0.02, y + 0.96, 0);
  }
}
function parts(k, who, name) {
  const { skin } = LOOKS[who],
    wear = CLOTHES[name],
    [top, legs] = wear[who],
    body = new Group(),
    edge = wear.warm ? '#ffd23c' : name === 'pyjamas' ? '#ffffff' : null,
    look = {
      top: top ?? skin,
      legs,
      skin,
      collar:
        wear.warm || wear.bare || name === 'party'
          ? wear.warm
            ? '#ffd23c'
            : null
          : name === 'school'
            ? '#ffffff'
            : (top ?? skin),
      belt: wear.bare ? '#ffffff' : (edge ?? legs),
      cuff: edge ?? (wear.bare ? null : name === 'school' ? '#ffffff' : (top ?? skin)),
      shoe: wear.feet,
      sole: name === 'day' ? '#ffcf2e' : wear.feet,
      lace: name === 'day' ? top : wear.feet,
    };
  addPart(k, body, 'torso', look);
  if (wear.straps) {
    k.egg(body, legs, [0.15, 0.76, 0], [0.2, 0.34, 0.36]);
    for (const s of [-1, 1]) k.limb(body, legs, [0.225, 0.84, s * 0.13], [0.06, 1.05, s * 0.16], 0.04);
  }
  if (name === 'pyjamas') for (const y of [0.7, 0.82, 0.94]) k.ball(body, 0.03, '#ffffff', y > 0.9 ? 0.175 : 0.222, y, 0);
  if (wear.warm) {
    k.hoop(body, 0.2, 0.09, '#ffd23c', 0, 1.07, 0).rotation.x = Math.PI / 2;
    k.box(body, 0.09, 0.36, 0.15, '#ffd23c', 0.24, 0.88, 0.12, 0.04);
  }
  if (wear.bag) k.box(body, 0.24, 0.5, 0.46, '#2f7df0', -0.3, 0.84, 0, 0.1);
  addPart(k, body, `${who}-head`, {}, [0, 1.38, 0]);
  hat(k, body, 1.45, wear);
  const limbs = (one) => {
      const g = new Group();
      addPart(k, g, one, { ...look, cuff: one === 'leg' ? legs : look.cuff });
      return g;
    },
    lids = new Group();
  // His eyelids when he blinks or sleeps: a little in front of the eyes of the sculpted head.
  for (const s of [-1, 1]) {
    k.egg(lids, skin, [0.258, 1.38, s * 0.131], [0.205, 0.2, 0.2]);
    k.limb(lids, INK, [0.35, 1.345, s * 0.131 - 0.055], [0.35, 1.345, s * 0.131 + 0.055], 0.011);
  }
  return {
    body,
    legs: [limbs(wear.bare ? 'leg-bare' : 'leg'), limbs(wear.bare ? 'leg-bare' : 'leg')],
    arms: [limbs('arm-left'), limbs('arm-right')],
    lids,
  };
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
      arms: arms.map((one, i) => hang(one, 0, 0.95, i ? 0.24 : -0.24)),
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
