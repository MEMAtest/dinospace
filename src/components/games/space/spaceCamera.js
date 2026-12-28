import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { tall0 } from './spaceGround.js';
import { FIELD } from './spacePlan.js';
import { clamp, lerp, smooth, turnTo } from './spaceTools.js';

// Where the camera stands in each part of the trip, and what is under his finger.
export function makeCamera({ S, camera, reduced, go, walk, tools, map, walker }) {
  const { v3, v4 } = tools,
    { astro } = walker,
    { lay } = map;
  const view = { p: new Vector3(0, 0, 40), l: new Vector3(), p0: new Vector3(), l0: new Vector3(), t: 1, key: '' },
    wantP = new Vector3(),
    wantL = new Vector3();
  const dodge = { by: 0, side: 1 };
  function aim(dt) {
    const tall = camera.aspect < 0.9;
    if (S.mode === 'map') {
      lay();
      wantP.set(0, 0, 40);
      wantL.set(0, 0, 0);
      S.lens = 42;
      return 'map';
    }
    if (S.mode === 'yard' || S.mode === 'launch') {
      // The whole rocket fits in what the tray leaves free.
      const { bottom, right } = S.mode === 'yard' ? S.under : { bottom: 0, right: 0 },
        free = { w: 1 - right / S.width, h: 1 - bottom / S.height },
        gift = S.mode === 'yard' && S.present, // the present stands in front, so there is more to see below
        span = Math.max((gift ? 9.6 : 9) / free.h, 9.2 / free.w / camera.aspect),
        off = { x: (right / S.width / 2) * span * camera.aspect, y: (bottom / S.height / 2) * span + (gift ? 0.7 : 0.35) },
        far = span / 2 / Math.tan((19 / 180) * Math.PI);
      S.lens = 38;
      wantP.set(off.x, 3.1 - off.y + far * 0.12, far);
      wantL.set(off.x, 3.1 - off.y, 0);
      if (S.mode === 'launch') wantL.y += Math.min(9, S.high ?? 0) * 0.6;
      return S.mode;
    }
    if (S.mode === 'fly') {
      wantP.set(go.x * 0.62, go.y * 0.55 + 5.4, tall ? 20 : 15);
      wantL.set(go.x * 0.8, go.y * 0.8 + 1, -16);
      S.lens = lerp(S.lens, 48 + go.speed * 0.5, Math.min(1, dt * 3));
      return 'fly';
    }
    S.lens = tall ? 56 : 44;
    if (S.mode === 'land' || S.mode === 'leave') {
      const far = tall ? 21 : 17;
      wantP.set(far * 0.5, 4.6 + S.drop * 0.5, far);
      wantL.set(0, 3 + S.drop * 0.85, 0);
      return S.mode === 'land' ? 'land' : 'leave';
    }
    if (S.mode === 'camp') {
      const see = S.campView?.();
      if (see) {
        wantP.copy(see.p);
        wantL.copy(see.l);
      }
      S.lens = 42;
      return 'camp';
    }
    if (walk.goal) S.facing = false;
    if (S.facing) walk.cam = turnTo(walk.cam, Math.atan2(-walk.z, -walk.x), Math.min(1, dt * 2.2));
    else if (S.mode !== 'drill') walk.cam = turnTo(walk.cam, walk.yaw, Math.min(1, dt * 0.9 * walk.moving));
    if (S.gaze > 0) {
      S.gaze -= dt;
      if (S.skyThing) {
        v3.copy(S.skyThing.position).sub(astro.position).setY(0).normalize();
        wantP
          .copy(astro.position)
          .addScaledVector(v3, tall ? -9.5 : -7.5)
          .add(v4.set(0, 2, 0));
        wantL
          .copy(astro.position)
          .addScaledVector(v3, 20)
          .add(v4.set(0, tall ? 9 : 8.4, 0));
        return 'gaze';
      }
    }
    const far = tall ? 11 : 9.2,
      blocked = (a) => {
        const cx = Math.cos(a),
          cz = Math.sin(a),
          along = clamp(walk.x * cx + walk.z * cz, 0, far + 2);
        return along > 0.6 && Math.hypot(walk.x - cx * along, walk.z - cz * along) < 2.9;
      };
    // The rocket never stands between him and the camera: it looks round the side instead.
    let turn = 0;
    if (blocked(walk.cam))
      for (let i = 1; i < 14; i += 1) {
        const by = i * 0.2;
        if (!blocked(walk.cam + by * dodge.side)) {
          turn = by * dodge.side;
          break;
        }
        if (!blocked(walk.cam - by * dodge.side)) {
          turn = -by * dodge.side;
          break;
        }
      }
    if (turn) dodge.side = Math.sign(turn);
    dodge.by = view.key === 'walk' ? lerp(dodge.by, turn, Math.min(1, dt * 3)) : turn;
    const c = Math.cos(walk.cam + dodge.by),
      s = Math.sin(walk.cam + dodge.by);
    wantP.set(walk.x - c * far, tall0(walk.x, walk.z) + (tall ? 6.4 : 5), walk.z - s * far);
    wantL.set(walk.x + c * 3.4, tall0(walk.x, walk.z) + 1.4, walk.z + s * 3.4);
    return S.mode === 'drill' ? 'drill' : 'walk';
  }
  function lookAt(dt) {
    const key = aim(dt);
    if (key !== view.key) {
      view.p0.copy(view.p);
      view.l0.copy(view.l);
      const cut = !view.key || ['map', 'fly', 'land', 'drill', 'yard', 'launch'].includes(key);
      view.t = cut ? 1 : 0;
      view.key = key;
      if (cut) {
        view.p.copy(wantP);
        view.l.copy(wantL);
      }
    }
    view.t = Math.min(1, view.t + dt / (reduced ? 0.01 : 1.1));
    if (view.t < 1) {
      const e = smooth(view.t);
      view.p.lerpVectors(view.p0, wantP, e);
      view.l.lerpVectors(view.l0, wantL, e);
    } else {
      const e = Math.min(1, dt * (S.mode === 'fly' ? 6 : 4.5));
      view.p.lerp(wantP, e);
      view.l.lerp(wantL, e);
    }
    if (Math.abs(camera.fov - S.lens) > 0.05) {
      camera.fov = lerp(camera.fov, S.lens, ['map', 'yard', 'launch'].includes(key) ? 1 : Math.min(1, dt * 4));
      camera.updateProjectionMatrix();
    }
    camera.position.copy(view.p);
    S.shake = Math.max(0, S.shake - dt * 1.6);
    if (S.shake > 0 && !reduced)
      camera.position.add(v3.set(Math.sin(S.clock * 61), Math.cos(S.clock * 53), 0).multiplyScalar(S.shake * 0.1));
    camera.lookAt(view.l);
    camera.updateMatrixWorld();
  }

  const project = (p) => {
      const q = p.clone().project(camera);
      return { x: ((q.x + 1) / 2) * S.width, y: ((1 - q.y) / 2) * S.height, back: q.z > 1 };
    },
    ray = new Raycaster(),
    flat = new Plane(new Vector3(0, 1, 0), 0);
  // Where on the ground his finger is. Above the horizon means "that way".
  const groundAt = (x, y) => {
    ray.setFromCamera(new Vector2((x / S.width) * 2 - 1, 1 - (y / S.height) * 2), camera);
    const hit = ray.ray.intersectPlane(flat, new Vector3());
    if (hit && Math.hypot(hit.x - walk.x, hit.z - walk.z) < 30) return hit;
    const d = ray.ray.direction;
    const n = Math.hypot(d.x, d.z) || 1;
    return new Vector3(walk.x + (d.x / n) * 14, 0, walk.z + (d.z / n) * 14);
  };
  const heading = (p) => {
    const r = Math.hypot(p.x, p.z);
    return r > FIELD - 0.5 ? { x: (p.x * (FIELD - 0.5)) / r, z: (p.z * (FIELD - 0.5)) / r } : { x: p.x, z: p.z };
  };
  const thingSpot = (one) => project(v4.set(one.x, one.y + (one.type === 'rocket' ? 2.4 : 1), one.z));
  // Is his finger on the rocket, from its feet to its nose?
  const onRocket = (x, y) => {
    const foot = project(v4.set(0, 0.3, 0)),
      nose = project(v4.set(0, 5.4, 0));
    if (foot.back || nose.back) return false;
    const tall = Math.abs(foot.y - nose.y),
      wide = Math.max(44, tall * 0.34);
    return Math.abs(x - (foot.x + nose.x) / 2) < wide && y > nose.y - 24 && y < foot.y + 24;
  };
  return {
    onRocket,
    lookAt,
    project,
    groundAt,
    heading,
    thingSpot,
    cut: () => {
      view.key = '';
    },
    settled: () => view.t >= 1,
  };
}
