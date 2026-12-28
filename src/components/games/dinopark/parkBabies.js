import { CircleGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { plate } from '../carnival/carnivalModels.js';
import { createDino } from '../dinos/dinoActor.js';
import { odd } from '../dinos/stage.js';

const NEAR = 2.7, // so near he must ride to a baby
  APART = 1.9; // between two of them in the line
// Where they have run to, seen from their mum. All of them are on the screen, or nearly.
const WIDE = [
    [-1.6, -10.5],
    [12, -6],
    [-9, 7],
    [11, 6],
    [5.5, -11],
  ],
  // An upright screen is narrow, but shows more of what lies ahead.
  TALL = [
    [-4.3, -6],
    [4.6, -9],
    [-4, 0.5],
    [4.7, -2.5],
    [0, -14],
  ];

// The babies have run away. They follow him one behind the other, back to their mum.
export function makeBabies(stage, [mx, mz]) {
  const { scene, own, burst } = stage,
    round = own(new CircleGeometry(0.95, 34)),
    coats = new Map(),
    coat = (n) => {
      if (!coats.has(n)) coats.set(n, own(new MeshBasicMaterial({ map: own(plate(n, '#c2410c')), transparent: true })));
      return coats.get(n);
    };
  let mum = null,
    all = [],
    path = [],
    count = 0,
    home = false,
    sorted = null;
  function clear() {
    mum?.leave();
    all.forEach(({ one, sign }) => {
      one.leave();
      sign?.removeFromParent();
    });
    mum = sorted = null;
    all = [];
    path = [];
    count = 0;
    home = false;
  }
  const left = () => all.filter((it) => !it.after),
    next = () => (sorted ? left().find((it) => it.tag === sorted[count]) : null);
  return {
    clear,
    // `kept`: so many of them follow him already.
    begin({ dino, want, tags }, rider, kept = 0) {
      clear();
      mum = createDino(stage, dino, { size: 1.05, seed: 9 });
      [mum.x, mum.z, mum.turn, mum.face, mum.wait] = [mx, mz, -1.1, -1.1, 999];
      scene.add(mum.body);
      sorted = tags && [...tags].sort((a, b) => a - b);
      const run = stage.size.width < stage.size.height ? TALL : WIDE;
      all = Array.from({ length: want }, (_, i) => {
        const one = createDino(stage, dino, { size: 0.62, seed: i * 3 + 1 }),
          sign = tags ? new Mesh(round, coat(tags[i])) : null;
        [one.x, one.z, one.turn, one.wait] = [mx + run[i][0], mz + run[i][1], odd(i) * 6, 999];
        one.face = one.turn;
        scene.add(one.body);
        if (sign) scene.add(sign);
        return { one, sign, tag: tags?.[i] ?? null, after: 0, told: false, no: 0, show: 1 };
      });
      path = [[rider.x, rider.z]];
      for (; count < kept; count += 1) {
        const it = next() ?? left()[0];
        it.after = count + 1;
        it.show = 0;
        [it.one.x, it.one.z] = [rider.x - 1.2 - it.after * APART, rider.z + 0.5];
      }
      if (kept) for (let i = 1; i < 34; i += 1) path.push([rider.x - i * 0.4, rider.z + 0.5]);
    },
    count: () => count,
    all: () => all.length > 0 && count === all.length,
    // The next one he should fetch: with numbers there is only one, otherwise the nearest.
    next(rider) {
      const far = (it) => Math.hypot(it.one.x - rider.x, it.one.z - rider.z),
        it = next() ?? left().sort((a, b) => far(a) - far(b))[0];
      return it ? [it.one.x, it.one.z] : null;
    },
    places: () => all.map(({ one, tag, after }) => ({ x: one.x, z: one.z, tag, after })),
    // Has he come to one of them? Gives 'yes', 'no' or nothing.
    meet(rider) {
      for (const it of left()) {
        const far = Math.hypot(it.one.x - rider.x, it.one.z - rider.z);
        if (far > NEAR + 1.4) it.told = false;
        if (far > NEAR + rider.big * 0.3 || it.told) continue;
        it.told = true;
        if (sorted && it.tag !== sorted[count]) {
          it.no = 1;
          return 'no';
        }
        count += 1;
        it.after = count;
        it.one.joy = 0.9;
        // The next one may be standing beside him already, and was told to wait before.
        if (next()) next().told = false;
        burst(new Vector3(it.one.x, 1.6, it.one.z), 14, { speed: 4 });
        return 'yes';
      }
      return null;
    },
    // Back with their mum: they stand round her and jump.
    arrive() {
      home = true;
      mum.joy = 4;
      all.forEach(({ one }, i) => {
        const a = 0.5 + (i / Math.max(1, all.length - 1)) * 2.2;
        one.speed = 7;
        one.to = [mx + Math.cos(a) * 3.4, mz + Math.sin(a) * 2.8];
        one.onArrive = () => (one.joy = 3);
      });
    },
    tick(dt, clock, rider) {
      if (!mum) return;
      mum.wait = 999;
      if (!home) mum.face = Math.atan2(-(rider.z - mum.z), rider.x - mum.x);
      mum.tick(dt, clock);
      const [px, pz] = path[0] ?? [rider.x, rider.z];
      if (Math.hypot(px - rider.x, pz - rider.z) > 0.3) path.unshift([rider.x, rider.z]);
      if (path.length > 90) path.length = 90;
      all.forEach((it) => {
        const { one, sign } = it;
        one.wait = 999;
        it.no = Math.max(0, it.no - dt * 1.4);
        if (it.after && !home) {
          // His place in the line: so far back along the way the rider came.
          let need = 1.2 + it.after * APART,
            at = path.at(-1);
          for (let i = 0; i < path.length; i += 1) {
            const from = i ? path[i - 1] : [rider.x, rider.z];
            need -= Math.hypot(path[i][0] - from[0], path[i][1] - from[1]);
            if (need > 0) continue;
            at = path[i];
            break;
          }
          const far = Math.hypot(at[0] - one.x, at[1] - one.z);
          if (far > 0.5) {
            one.to = at;
            one.speed = Math.min(13, 2 + far * 3);
          } else one.to = null;
        } else if (!it.after && !stage.reduced)
          one.y = Math.abs(Math.sin(clock * 3 + it.tag + one.x)) * 0.18 + Math.abs(Math.sin(clock * 20)) * 0.3 * it.no;
        if (it.after) one.y = 0;
        one.tick(dt, clock);
        if (!sign) return;
        sign.position.set(one.x + (stage.reduced ? 0 : Math.sin(clock * 30) * 0.25 * it.no), one.y + 2.5, one.z);
        sign.rotation.x = -0.6;
        // Whoever follows him needs no number any more: in the line they would hide each other.
        if (it.after) it.show = Math.max(0, it.show - dt * 1.6);
        sign.visible = it.show > 0;
        sign.scale.setScalar(Math.max(0.01, it.show) * 1.1);
      });
    },
  };
}
