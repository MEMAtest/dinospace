import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { along } from '../dinos/jungle.js';
import { TAU } from '../worldquest/questKit.js';
import { clamp, odd, smooth } from '../dinos/stage.js';
import { buildPicture } from './rescuePictures.js';

export const GAP = 9.6, // the hole in the road, where the river runs
  ARCH = 6; // how far apart the ways through are
const FONT = '"Arial Rounded MT Bold", "Nunito", ui-rounded, system-ui, sans-serif';

const canvasOf = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const board = (stage, w, h) => {
  const c = canvasOf(w, h),
    map = stage.own(new CanvasTexture(c));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return { c, g: c.getContext('2d'), map };
};

// The same picture, all in one dark colour.
function shadowOf(image) {
  const c = canvasOf(420, 420),
    g = c.getContext('2d');
  g.drawImage(image, 0, 0, 420, 420);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#25324a';
  g.fillRect(0, 0, 420, 420);
  return c;
}

// ---- three ways through a stone wall. Each one has a sign on top. -------------------------------
export function makeForks(stage, track) {
  const { k, solid, glow, scene } = stage;
  const model = () => {
    const g = new Group();
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i += 1)
        k.box(
          g,
          1.1,
          0.98,
          1,
          ['#a9b0a4', '#98a394', '#b5baa9'][(i + s + 1) % 3],
          odd(i + s) * 0.12,
          0.5 + i * 0.96,
          s * 2.25,
          0.2,
        );
      k.egg(g, '#63b85a', [0, 3.95, s * 2.3], [1.2, 0.4, 1.2]);
      k.hose(
        g,
        '#3fa552',
        [
          [0.5, 3.9, s * 2.5],
          [0.62, 2.7, s * 2.72],
          [0.55, 1.5, s * 2.5],
        ],
        [0.09, 0.08, 0.03],
        5,
        8,
      );
    }
    k.box(g, 1.2, 0.8, 5.6, '#a3ab9d', 0, 4.15, 0, 0.24);
    k.box(g, 0.3, 3.5, 3.9, '#8a5a34', -0.35, 5.7, 0, 0.12);
    k.box(g, 0.1, 3.2, 3.6, '#fff8e6', -0.5, 5.7, 0, 0.1);
    return bake(g, solid, glow);
  };
  // Logs that come down when it is not the way.
  const logs = () => {
    const g = new Group();
    for (let i = 0; i < 4; i += 1) {
      const log = k.drum(g, 0.34, 0.34, 3.9, i % 2 ? '#8a5a34' : '#a06a3e', 0, 0.45 + i * 0.72, 0, 12);
      log.rotation.x = Math.PI / 2;
    }
    return bake(g, solid, glow);
  };
  const face = stage.own(new PlaneGeometry(3.4, 3)),
    arch = model(),
    bars = logs();
  return (s) => {
    const group = new Group(),
      p = track.spot(s),
      ways = [-1, 0, 1].map((n) => {
        const one = new Group(),
          { c, g, map } = board(stage, 512, 452),
          sign = new Mesh(face, stage.own(new MeshBasicMaterial({ map }))),
          gate = bars.clone();
        one.add(arch.clone(), sign, gate);
        sign.position.set(-0.57, 5.7, 0);
        sign.rotation.y = -Math.PI / 2;
        gate.position.y = 5;
        gate.visible = false;
        one.position.z = n * ARCH;
        group.add(one);
        return { one, sign, gate, c, g, map, n, shut: 0, want: 0 };
      });
    group.position.copy(p);
    group.rotation.y = along(p);
    scene.add(group);
    const wide = (x, y, z) => group.localToWorld(new Vector3(x, y, z));
    let used = [];
    const blank = ({ g, map }) => {
      g.fillStyle = '#fff8e6';
      g.fillRect(0, 0, 512, 452);
      map.needsUpdate = true;
    };
    ways.forEach(blank);
    return {
      s,
      group,
      show(on) {
        group.visible = on;
      },
      clear() {
        used = [];
        ways.forEach((way) => {
          way.id = null;
          way.one.visible = true;
          way.one.position.z = [-1, 0, 1][ways.indexOf(way)] * ARCH;
          way.gate.visible = false;
          blank(way);
        });
      },
      // `cards` is [{ id, url } or { id, word }], from left to right.
      set(cards) {
        // All the words are written the same size, so that size is never a clue.
        const g0 = ways[0].g;
        g0.font = `900 100px ${FONT}`;
        const size = Math.min(200, 46000 / Math.max(1, ...cards.map(({ word }) => (word ? g0.measureText(word).width : 1)))),
          spots = cards.length === 2 ? [-0.5, 0.5] : [-1, 0, 1];
        used = [];
        ways.forEach((way, i) => {
          const card = cards[i];
          way.one.visible = Boolean(card);
          way.shut = way.want = 0;
          way.gate.visible = false;
          if (!card) return;
          way.n = spots[i];
          way.one.position.z = way.n * ARCH;
          way.id = card.id;
          used.push(way);
          blank(way);
          if (card.word) {
            way.g.fillStyle = '#24305c';
            way.g.textAlign = 'center';
            way.g.textBaseline = 'middle';
            way.g.font = `900 ${size}px ${FONT}`;
            way.g.fillText(card.word, 256, 236);
            way.map.needsUpdate = true;
          } else {
            const image = new Image();
            image.onload = () => {
              if (way.id !== card.id) return;
              if (card.dark) way.g.drawImage(shadowOf(image), 4, -26, 504, 504);
              else way.g.drawImage(image, 46, 16, 420, 420);
              way.map.needsUpdate = true;
            };
            image.src = card.url;
          }
        });
        group.updateMatrixWorld(true);
      },
      side: (id) => (used.find((way) => way.id === id)?.n ?? 0) * ARCH,
      block(id) {
        const way = used.find((one) => one.id === id);
        way.want = 1;
        way.gate.visible = true;
      },
      corners: () =>
        used.flatMap(({ n }) => [
          wide(0, 7.6, n * ARCH - 2.7),
          wide(0, 7.6, n * ARCH + 2.7),
          wide(0, 0, n * ARCH - 2.7),
          wide(0, 0, n * ARCH + 2.7),
        ]),
      // The box round each way, for a finger.
      boxes: () =>
        used.map((way) => ({
          id: way.id,
          points: [
            wide(-0.6, 7.5, way.n * ARCH - 2),
            wide(-0.6, 7.5, way.n * ARCH + 2),
            wide(-0.6, 0.2, way.n * ARCH - 2),
            wide(-0.6, 0.2, way.n * ARCH + 2),
          ],
        })),
      tick(dt) {
        used.forEach((way) => {
          if (way.shut === way.want) return;
          way.shut = clamp(way.shut + dt * 3.4, 0, 1);
          way.gate.position.y = 4.4 * (1 - way.shut * way.shut);
          if (way.shut === 1)
            stage.burst(wide(-0.5, 0.3, way.n * ARCH), 12, { colours: ['#e8cd9b', '#c79a63'], speed: 3, size: 1.6 });
        });
      },
    };
  };
}

// ---- the broken bridge -----------------------------------------------------------------------------
export function makeBridge(stage, track, s) {
  const { k, solid, glow, scene, own } = stage,
    p = track.spot(s),
    group = new Group();
  group.position.copy(p);
  group.rotation.y = along(p);
  scene.add(group);
  const ends = new Group();
  for (const x of [-1, 1]) {
    for (let i = 0; i < 3; i += 1)
      k.box(ends, 1.5, 1.4, 2.1, ['#a9b0a4', '#98a394', '#b5baa9'][i], x * (GAP / 2 + 0.72), -0.72, (i - 1) * 2.05, 0.22);
    for (const z of [-1, 1]) {
      k.drum(ends, 0.2, 0.24, 1.7, '#8a5a34', x * (GAP / 2 + 0.6), 0.75, z * 3.05, 10);
      k.ball(ends, 0.27, '#ffd23c', x * (GAP / 2 + 0.6), 1.7, z * 3.05);
    }
  }
  for (const z of [-1, 1])
    k.hose(
      ends,
      '#c9a26a',
      [
        [-GAP / 2 - 0.6, 1.5, z * 3.05],
        [0, 0.85, z * 3.05],
        [GAP / 2 + 0.6, 1.5, z * 3.05],
      ],
      [0.07, 0.07],
      6,
      14,
    );
  bake(ends, solid, glow);
  group.add(ends);
  let planks = [],
    slots = [],
    friend = null,
    flying = [];
  const wood = own(new MeshStandardMaterial({ color: '#d99a52', roughness: 0.75 })),
    dim = own(new MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.34, depthWrite: false })),
    lit = own(new MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.8, depthWrite: false })),
    faces = new Map();
  const letterFace = (text, ghost) => {
    const id = `${text}${ghost}`;
    if (!faces.has(id)) {
      const { g, map } = board(stage, 256, 256);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `900 ${text.length > 1 ? 150 : 205}px ${FONT}`;
      g.lineJoin = 'round';
      if (ghost) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 12;
        g.strokeText(text, 128, 132);
      } else {
        g.fillStyle = '#4a2a12';
        g.fillText(text, 128, 132);
      }
      map.needsUpdate = true;
      faces.set(id, own(new MeshBasicMaterial({ map, transparent: true, depthWrite: false })));
    }
    return faces.get(id);
  };
  const flat = (w, d, material) => {
    const m = new Mesh(
      k.shape(`flat${w.toFixed(2)}-${d}`, () => new PlaneGeometry(w, d)),
      material,
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const wide = (x, y, z) => group.localToWorld(new Vector3(x, y, z));
  const clear = () => {
    [...planks, ...slots].forEach((one) => one.g.removeFromParent());
    planks = [];
    slots = [];
    flying = [];
    if (friend) {
      unbake(friend);
      friend.removeFromParent();
      friend = null;
    }
  };
  const width = () => GAP / Math.max(1, slots.length);
  const plank = (text, w) => {
    const g = new Group(),
      m = k.box(g, w * 0.94, 0.36, 4.7, wood, 0, -0.2, 0, 0.12),
      size = Math.min(w * 0.92, 3),
      face = flat(size, size, letterFace(text, false));
    m.castShadow = m.receiveShadow = true;
    face.position.y = 0.005;
    g.add(face);
    return g;
  };
  return {
    s,
    // `sounds` are the letters of the word, `shown` how many are down already.
    set(word, sounds, { ghosts = false } = {}) {
      clear();
      const w = GAP / sounds.length;
      slots = sounds.map((text, i) => {
        const g = new Group(),
          bed = flat(w * 0.88, 4.5, dim),
          x = -GAP / 2 + (i + 0.5) * w;
        g.add(bed);
        if (ghosts) {
          const size = Math.min(w * 0.92, 3),
            face = flat(size, size, letterFace(text, true));
          face.position.y = 0.01;
          g.add(face);
        }
        g.position.set(x, 0, 0);
        group.add(g);
        return { g, bed, x, text };
      });
      friend = buildPicture(stage, word);
      friend.position.set(GAP / 2 + 3.3, 0, -1.5);
      friend.rotation.y = -Math.PI * 0.72;
      friend.scale.setScalar(1.35);
      group.add(friend);
      group.updateMatrixWorld(true);
    },
    clear,
    next(i) {
      slots.forEach((one, n) => {
        one.bed.material = n === i ? lit : dim;
        one.g.visible = n >= i;
      });
    },
    lay(i, text) {
      const g = plank(text, width());
      g.position.set(slots[i].x, 7, 0);
      group.add(g);
      planks.push({ g, y: 7, v: 0, x: slots[i].x });
    },
    // The wrong one falls into the river and floats away.
    drop(i, text) {
      const g = plank(text, Math.min(2.4, width()));
      g.position.set(slots[i].x, 6, 1.2);
      group.add(g);
      const one = { g, y: 6, v: 0, wet: 0 };
      planks.push(one);
      flying.push(one);
    },
    corners: (narrow) => [
      wide(-GAP / 2 - (narrow ? 2.4 : 4.6), 2.6, 0),
      wide(-GAP / 2 - (narrow ? 2.4 : 4.6), 0, 3),
      wide(GAP / 2 + (narrow ? 4.2 : 5), 3, -1.5),
      wide(GAP / 2 + (narrow ? 3 : 4.4), 0, 3),
      wide(0, -1, 3.4),
    ],
    mid: () => wide(0, 0.6, 0),
    slotAt: (i) => wide(slots[Math.min(i, slots.length - 1)].x, 0, 0),
    friendAt: () => (friend ? wide(GAP / 2 + 3.3, 1.8, -1.5) : null),
    ready: () => planks.length > 0 && planks.every((one) => one.wet !== undefined || one.done),
    tick(dt, clock, happy) {
      planks.forEach((one) => {
        if (one.wet !== undefined) {
          if (one.wet === 0) {
            one.v += dt * 26;
            one.y -= one.v * dt;
            one.g.position.y = one.y;
            if (one.y < -0.75) {
              one.wet = 0.01;
              stage.burst(one.g.getWorldPosition(new Vector3()), 26, {
                colours: ['#ffffff', '#8fe0ff', '#4fc3ee'],
                speed: 5,
                up: 1.7,
              });
            }
          } else {
            one.wet += dt;
            one.g.position.set(one.g.position.x, -0.72 + Math.sin(clock * 5) * 0.06, 1.2 + one.wet * 7);
            one.g.rotation.y += dt * 0.8;
            one.g.scale.setScalar(clamp(2.6 - one.wet, 0.001, 1));
            if (one.wet > 2.6) one.g.removeFromParent();
          }
          return;
        }
        if (one.done) return;
        one.v += dt * 38;
        one.y -= one.v * dt;
        if (one.y <= 0) {
          one.y = 0;
          if (one.v < 5 || one.bounced) one.done = true;
          else {
            one.v *= -0.24;
            one.bounced = true;
            stage.burst(wide(one.x, 0.1, 2), 9, { colours: ['#e8cd9b', '#d99a52'], speed: 3 });
          }
        }
        one.g.position.y = one.y;
      });
      planks = planks.filter((one) => !(one.wet > 2.6));
      if (friend) {
        const hop = stage.reduced ? 0 : happy ? Math.abs(Math.sin(clock * 7)) * 0.7 : Math.abs(Math.sin(clock * 2.4)) ** 6 * 0.3;
        friend.position.y = hop;
      }
    },
  };
}

// ---- the cage ------------------------------------------------------------------------------------------
export const CAGE = 7.4;
export function makeCage(stage, track, s, side) {
  const { k, solid, glow, scene } = stage,
    group = new Group(),
    p = track.spot(s, side),
    q = track.spot(s, 0);
  group.position.set(p.x, 0, p.z);
  group.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); // its front looks at the road
  scene.add(group);
  const half = CAGE / 2,
    wall = (n = 8) => {
      const g = new Group();
      for (let i = 0; i <= n; i += 1) {
        const x = -half + (i / n) * CAGE;
        k.drum(g, 0.15, 0.17, 3.3, i % 2 ? '#a06a3e' : '#8a5a34', x, 1.65, 0, 9);
        k.cone(g, 0.17, 0.34, '#8a5a34', x, 3.46, 0, 9);
      }
      for (const y of [0.8, 2.6]) k.box(g, CAGE + 0.5, 0.26, 0.26, '#6f4526', 0, y, 0, 0.08);
      return bake(g, solid, glow);
    };
  const back = wall(),
    left = wall(),
    right = wall(),
    front = wall();
  back.position.z = -half;
  left.position.x = -half;
  left.rotation.y = Math.PI / 2;
  right.position.x = half;
  right.rotation.y = Math.PI / 2;
  const door = new Group();
  door.position.z = half;
  door.add(front);
  const lock = new Group();
  k.box(lock, 1.35, 1.2, 0.46, '#ffc52e', 0, 0, 0, 0.18);
  const ring = k.hoop(lock, 0.44, 0.12, '#c9d2e6', 0, 0.62, 0);
  ring.scale.y = 1.25;
  k.ball(lock, 0.17, '#5b3a12', 0, 0.06, 0.22);
  k.box(lock, 0.13, 0.4, 0.1, '#5b3a12', 0, -0.18, 0.22, 0.03);
  bake(lock, solid, glow);
  lock.position.set(0, 1.75, 0.42);
  door.add(lock);
  group.add(back, left, right, door);
  // Somewhere soft to lie, and the nest for an egg.
  const straw = new Group();
  for (let i = 0; i < 9; i += 1)
    k.egg(
      straw,
      ['#f0d48a', '#e2bf68'][i % 2],
      [Math.cos(i * 2.4) * 1.6 * odd(i + 1), 0.06, Math.sin(i * 2.4) * 1.6 * odd(i + 1)],
      [2.2, 0.2, 1.7],
    );
  bake(straw, solid, glow);
  group.add(straw);
  group.updateMatrixWorld(true);
  let open = 0,
    want = 0,
    shake = 0;
  const wide = (x, y, z) => group.localToWorld(new Vector3(x, y, z));
  return {
    s,
    side,
    group,
    turn: group.rotation.y,
    wide,
    shut() {
      open = want = shake = 0;
      door.rotation.x = 0;
      lock.visible = true;
      lock.position.set(0, 1.75, 0.42);
      lock.rotation.z = 0;
      group.visible = true;
    },
    rattle() {
      shake = 0.6;
    },
    unlock() {
      want = 1;
      stage.burst(wide(0, 1.8, half + 0.6), 30, { speed: 6 });
    },
    corners: () => [wide(-half - 1, 0, half), wide(half + 1, 0, half), wide(-half, 3.7, -half), wide(half, 3.7, -half)],
    tick(dt, clock) {
      if (shake > 0) {
        shake = Math.max(0, shake - dt);
        lock.rotation.z = Math.sin(clock * 42) * 0.24 * (shake / 0.6);
      }
      if (open < want) {
        open = Math.min(1, open + dt * 0.9);
        lock.position.y = 1.75 + Math.sin(Math.min(1, open * 2.2) * Math.PI) * 1.5;
        lock.position.z = 0.42 + open * 3;
        lock.rotation.z = open * TAU;
        lock.visible = open < 0.5;
        const fall = smooth(clamp((open - 0.3) / 0.7, 0, 1));
        door.rotation.x = (fall * fall * Math.PI) / 2;
        if (open === 1)
          stage.burst(wide(0, 0.3, half + 3), 26, { colours: ['#e8cd9b', '#c79a63', '#fff3d6'], speed: 6, size: 1.8 });
      }
    },
  };
}
