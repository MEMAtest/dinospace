import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { arrowShape, bake, unbake } from '../../little/games/train/trainModels.js';
import { tall0 } from './spaceGround.js';
import { LOOK, buildAstro } from './spaceModels.js';
import { FIELD } from './spacePlan.js';
import { lerp, turnTo } from './spaceTools.js';

// How near he must be for each kind of thing to count as reached.
export const REACH = { find: 2.5, item: 1.7, machine: 2.8, rocket: 3.7 };

// The astronaut: walking, hopping, and the arrow that shows what is next.
export function makeWalker({ S, scene, reduced, who, on, walk, hand, tools }) {
  const { k, own, solid, glow, ringMat, v4, burst } = tools;
  const footing = (x, z) => tall0(x, z) + (S.floor?.(x, z) ?? 0); // the aliens' place is a little higher
  const suit = bake(buildAstro(k, who), solid, glow),
    astro = new Group(),
    body = new Group(),
    bubble = new Mesh(
      own(new SphereGeometry(0.56, 28, 20)),
      own(
        new MeshStandardMaterial({
          color: '#dff6ff',
          transparent: true,
          opacity: 0.34,
          roughness: 0.05,
          metalness: 0.1,
          depthWrite: false,
        }),
      ),
    );
  suit.traverse((m) => {
    if (m.isSkinnedMesh) m.frustumCulled = false;
  });
  bubble.position.set(0.02, 1.38, 0);
  hand.position.set(0, 1.95, 0);
  body.add(suit, bubble, hand);
  astro.add(body);
  astro.scale.setScalar(1.15);
  astro.visible = false;
  scene.add(astro);
  const dart = new Mesh(own(arrowShape()), own(new MeshBasicMaterial({ color: '#ffe27a', side: DoubleSide }))),
    spotRing = new Mesh(own(new TorusGeometry(0.55, 0.07, 8, 28)), ringMat);
  dart.visible = spotRing.visible = false;
  spotRing.rotation.x = Math.PI / 2;
  scene.add(dart, spotRing);
  const swing = (joy) =>
    suit.userData.wheels?.forEach((p) => {
      const { swing: s, leg, arm } = p.userData;
      if (!s) return;
      const [axis, by, rate, when] = s;
      p.rotation[axis] =
        reduced && !walk.moving
          ? 0
          : Math.sin(S.clock * rate * 1.3 + when) * by * (leg ? walk.moving * 1.5 : arm && joy > 0 ? 2 : 0.4);
    });
  // What he should walk to next: the things for the job, then the machine, then home.
  const wanted = () => {
    const list = S.things.filter((one) => one.on && one.type !== 'find');
    return list.sort((a, b) => Math.hypot(a.x - walk.x, a.z - walk.z) - Math.hypot(b.x - walk.x, b.z - walk.z))[0] ?? null;
  };
  function step(dt) {
    const speed = 5.4,
      one = walk.goal;
    let want = 0;
    if (one) {
      const tx = one.thing ? one.thing.x : one.x,
        tz = one.thing ? one.thing.z : one.z,
        dx = tx - walk.x,
        dz = tz - walk.z,
        far = Math.hypot(dx, dz);
      if (far < 0.3) walk.goal = null;
      else {
        want = 1;
        const go1 = Math.min(far, speed * walk.moving * dt),
          x0 = walk.x,
          z0 = walk.z;
        walk.yaw = turnTo(walk.yaw, Math.atan2(dz, dx), Math.min(1, dt * 9));
        walk.x += (dx / far) * go1;
        walk.z += (dz / far) * go1;
        for (const t of [...S.things, ...S.toys()]) {
          const r =
            t.r ??
            (t.type === 'rocket'
              ? 2.7
              : t.type === 'machine'
                ? 1.9
                : t.type === 'find' && !['prints', 'heart', 'cracks'].includes(t.kind)
                  ? 1.7
                  : 0);
          if (!r) continue;
          const ex = walk.x - t.x,
            ez = walk.z - t.z,
            e = Math.hypot(ex, ez);
          if (e < r && Math.hypot(tx - t.x, tz - t.z) < r + 0.35) {
            walk.x = t.x + (ex / e) * r;
            walk.z = t.z + (ez / e) * r;
            walk.goal = null;
          } else if (e < r) {
            const way = ex * dz - ez * dx >= 0 ? 1 : -1,
              side = Math.atan2(ez, ex) + (way * go1) / r;
            walk.x = t.x + Math.cos(side) * r;
            walk.z = t.z + Math.sin(side) * r;
          }
        }
        const out = Math.hypot(walk.x, walk.z);
        if (out > FIELD) {
          walk.x *= FIELD / out;
          walk.z *= FIELD / out;
        }
        walk.stuck = Math.hypot(walk.x - x0, walk.z - z0) < go1 * 0.15 ? walk.stuck + dt : 0;
        if (walk.stuck > 1.5) {
          walk.goal = null;
          walk.stuck = 0;
        }
      }
    }
    walk.moving = lerp(walk.moving, want, Math.min(1, dt * 6));
    const light0 = 1 - S.plan.pull,
      long = 0.42 + light0 * 0.34,
      high = 0.24 + light0 * 0.95,
      was = walk.hop;
    if (walk.moving > 0.2 || walk.hop % 1 > 0.05) walk.hop += dt / long;
    else walk.hop = 0;
    if (Math.floor(walk.hop) !== Math.floor(was)) {
      if (walk.moving < 0.25) walk.hop = 0;
      burst(v4.set(walk.x, footing(walk.x, walk.z) + 0.1, walk.z), 5, {
        colours: [LOOK[S.place].soil, LOOK[S.place].dark],
        speed: 1.8,
        fall: 2.5,
        up: 0.7,
        size: 1.2,
        life: 0.7,
      });
      on('hop');
    }
    const jump = Math.abs(Math.sin((walk.hop % 1) * Math.PI)) * high * (reduced ? 0.3 : 1);
    astro.position.set(
      walk.x,
      footing(walk.x, walk.z) + jump + (walk.joy > 0 && !reduced ? Math.abs(Math.sin(S.clock * 5)) * 0.7 : 0),
      walk.z,
    );
    body.rotation.y = -walk.yaw;
    walk.joy = Math.max(0, walk.joy - dt);
    swing(walk.joy);
    for (const t of S.things) {
      if (!t.on || t.near) {
        if (t.near && Math.hypot(t.x - walk.x, t.z - walk.z) > REACH[t.type] + 0.8) t.near = false;
        continue;
      }
      if (Math.hypot(t.x - walk.x, t.z - walk.z) < REACH[t.type]) {
        t.near = true;
        if (walk.goal?.thing === t || t.type !== 'find') walk.goal = null;
        on('near', t);
      }
    }
    const to = wanted();
    dart.visible = Boolean(to) && S.gaze <= 0;
    if (to) {
      const a = Math.atan2(to.z - walk.z, to.x - walk.x);
      dart.position.set(walk.x + Math.cos(a) * 1.5, footing(walk.x, walk.z) + 0.3, walk.z + Math.sin(a) * 1.5);
      dart.rotation.set(0, -a, 0);
      dart.scale.setScalar(1.25 + (reduced ? 0 : Math.sin(S.clock * 5) * 0.14));
    }
    spotRing.visible = Boolean(walk.goal) && !walk.goal.thing;
    if (spotRing.visible) spotRing.position.set(walk.goal.x, footing(walk.goal.x, walk.goal.z) + 0.12, walk.goal.z);
  }
  // He stands and watches while he plays with the aliens.
  function stand(dt) {
    walk.joy = Math.max(0, walk.joy - dt);
    walk.moving = 0;
    const up = walk.joy > 0 && !reduced ? Math.abs(Math.sin(S.clock * 5)) * 0.7 : 0;
    astro.position.set(walk.x, footing(walk.x, walk.z) + up, walk.z);
    body.rotation.y = -walk.yaw;
    swing(walk.joy);
    dart.visible = spotRing.visible = false;
  }
  const shown = (yes) => {
    // Beside the aliens there is no room for him on an upright screen.
    astro.visible = yes && (S.mode !== 'camp' || S.width >= S.height);
    if (!yes) dart.visible = spotRing.visible = false;
  };
  return { astro, step, stand, wanted, shown, dispose: () => unbake(suit) };
}
