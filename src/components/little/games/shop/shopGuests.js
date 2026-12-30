import { Box3, Group, Vector3 } from 'three';
import { buildCritter } from '../../../games/critters/critters.js';
import { buildAstro } from '../../../games/space/spaceModels.js';
import { bake, unbake } from '../train/trainModels.js';

// Everybody who comes shopping: twelve round animals and the two brothers. Their middle is their own place, so
// that a guest of size 1 is one unit tall wherever he stands.
const FRONT = -Math.PI / 2, // facing the child
  GOING = { in: -0.45, out: -Math.PI + 0.45 }; // from the door, and back to it
const BOYS = ['askia', 'amari'];

const HATS = {
  bow(k, g) {
    for (const s of [-1, 1]) k.egg(g, '#ff4f8f', [0, 0.07, s * 0.13], [0.12, 0.2, 0.24], 0);
    k.ball(g, 0.065, '#ffd23c', 0.03, 0.07, 0);
  },
  cap(k, g) {
    const top = k.ball(g, 0.3, '#2f7be0', -0.02, -0.02, 0);
    top.scale.set(1, 0.72, 1.05);
    k.egg(g, '#1f5fc0', [0.3, 0.0, 0], [0.42, 0.06, 0.46], -0.12);
    k.ball(g, 0.045, '#ffd23c', -0.02, 0.2, 0);
  },
  straw(k, g) {
    k.turned(
      g,
      'straw-hat',
      '#f5d27f',
      [
        [0, -0.02],
        [0.4, -0.03],
        [0.47, 0],
        [0.43, 0.03],
        [0.29, 0.03],
        [0.26, 0.1],
        [0.23, 0.2],
        [0.14, 0.26],
        [0, 0.27],
      ],
      36,
    );
    k.hoop(g, 0.265, 0.036, '#ff5d6c', 0, 0.075, 0).rotation.x = Math.PI / 2;
  },
  party(k, g) {
    k.cone(g, 0.19, 0.42, '#7a5cff', 0, 0.18, 0, 22);
    for (const [y, r] of [
      [0.08, 0.15],
      [0.2, 0.095],
    ])
      k.hoop(g, r, 0.022, '#ffd23c', 0, y, 0).rotation.x = Math.PI / 2;
    k.ball(g, 0.075, '#ff5d8f', 0, 0.4, 0);
  },
  flower(k, g) {
    for (let i = 0; i < 6; i += 1)
      k.egg(g, '#ffffff', [0.05, 0.04 + Math.cos(i * 1.047) * 0.11, Math.sin(i * 1.047) * 0.11], [0.07, 0.13, 0.13]);
    k.ball(g, 0.065, '#ffc21f', 0.08, 0.04, 0);
  },
};
export const HAT_NAMES = Object.freeze([null, ...Object.keys(HATS)]);

export function buildGuest(k, id, hat = null) {
  const g = BOYS.includes(id) ? buildAstro(k, id) : buildCritter(k, id);
  if (HATS[hat] && !BOYS.includes(id)) {
    const on = new Group();
    HATS[hat](k, on);
    // A bow and a flower sit beside an ear, everything else on top of the head.
    const side = hat === 'bow' || hat === 'flower';
    on.position.set(side ? 0.2 : 0.06, side ? 1.52 : 1.6, side ? 0.16 : 0);
    on.rotation.x = side ? 0.35 : 0.1;
    g.add(on);
  }
  return g;
}

const size = new Box3(),
  span = new Vector3();
// A guest who can stand, walk, jump and shake his head. `sprite` in the world is this whole group.
export const makeGuest = (k, id, hat, solid, glow) => guestOf(buildGuest(k, id, hat), solid, glow);
// The same for somebody who was built elsewhere, facing +x.
export function guestOf(built, solid, glow) {
  const all = new Group(),
    body = bake(built, solid, glow);
  size.setFromObject(body).getSize(span);
  const big = 1 / Math.min(2.02, Math.max(1.72, span.y));
  body.scale.setScalar(big);
  body.position.y = -0.5;
  body.rotation.y = FRONT;
  all.add(body);
  all.userData.body = body;
  let way = FRONT;
  return {
    all,
    // `going`: 'in', 'out' or nothing. Arms, ears and tails move by themselves.
    move(now, dt, { going = null, joy = 0, reduced = false } = {}) {
      way += ((going ? GOING[going] : FRONT) - way) * Math.min(1, dt * 7);
      body.rotation.y = way;
      if (reduced) return;
      const clock = now / 1000;
      body.rotation.z = going ? Math.sin(clock * 11) * 0.05 : 0;
      body.userData.wheels?.forEach((part) => {
        const { swing: s, arm, leg } = part.userData;
        if (!s) return;
        if (leg && !going)
          part.rotation[s[0]] = 0; // he stands still
        else if (joy > 0 && arm) part.rotation.x = -arm * (2.2 + Math.sin(clock * 9 + arm) * 0.35);
        else part.rotation[s[0]] = Math.sin(clock * s[2] * (going ? 1.7 : 0.45) + s[3]) * s[1];
      });
    },
    free() {
      unbake(all);
      all.removeFromParent();
    },
  };
}
