// The world where his pictures are alive: the friends, and the toys he can give them.
import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  Plane,
  Raycaster,
  SRGBColorSpace,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
} from 'three';
import { clamp, createStage } from '../dinos/stage.js';
import { GROUNDED, lifeOf, moveIn } from './artLands.js';
import { cutOut, stickerCut } from './artPicture.js';
import { makeFriend } from './artFriend.js';
import { NIGHT, SKY, buildLand } from './artScenery.js';
import { puffMesh } from './puffMesh.js';
import { loadSticker } from './stickerArt.js';
import { stickerOf } from '../../../data/artStickers.js';

const FOV = 38;
export const FOODS = Object.freeze([
  'pic-party-cake',
  'pic-watermelon',
  'pic-doughnut',
  'pic-strawberry',
  'pic-cupcake',
  'pic-pizza',
]);
const TREAT = 5; // how long a treat lasts

// `on`: { tap(friend), crunch(), bounce(), land() } for the sounds and the voice.
export function createArtWorld(canvas, { land, reduced = false, onLost, on = {} }) {
  const stage = createStage(canvas, { reduced, onLost, reach: 13, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera } = stage,
    friends = [],
    balls = [],
    signs = [],
    mood = { night: false, dance: 0 },
    eye = new Vector3(),
    mid = new Vector3();
  let gone = false,
    room = 7,
    treat = null,
    foods = 0,
    danceLeft = 0;
  camera.fov = FOV;
  camera.updateProjectionMatrix();
  const place = buildLand(stage, land);
  stage.shine(new Vector3(0, 0, -1));

  // ---- the camera: wide enough for everybody, on any screen ------------------------------------
  function aim(dt) {
    const wide = stage.size.width / stage.size.height,
      half = Math.tan((FOV * Math.PI) / 360),
      far = Math.max(15.5, 5.6 / (half * wide));
    room = clamp(half * wide * (far - 1) * 0.88, 3.6, 9.5);
    const sway = reduced ? 0 : Math.sin(stage.clock() * 0.16) * 0.7;
    eye.set(sway, 4.6 + far * 0.055, far);
    mid.set(0, wide > 1 ? 2.7 : 3.1, 0);
    stage.look('here', eye, mid, dt);
  }

  // ---- little pictures that float up: hearts, notes and Z -----------------------------------------
  const signOf = new Map();
  function signPaint(what) {
    if (!signOf.has(what)) {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const p = c.getContext('2d');
      p.font = '900 74px sans-serif';
      p.textAlign = 'center';
      p.textBaseline = 'middle';
      if (what === 'heart') {
        p.fillStyle = '#ff4f86';
        p.beginPath();
        p.moveTo(48, 84);
        p.bezierCurveTo(-16, 40, 18, -6, 48, 26);
        p.bezierCurveTo(78, -6, 112, 40, 48, 84);
        p.fill();
        p.fillStyle = '#ffffffb0';
        p.beginPath();
        p.ellipse(31, 32, 8, 6, -0.6, 0, 7);
        p.fill();
      } else {
        p.lineWidth = 12;
        p.lineJoin = 'round';
        p.strokeStyle = '#ffffff';
        p.fillStyle = what === 'Z' ? '#5b6fe0' : ['#ff5d8f', '#2f8cff', '#18b77a', '#ff9d1f'][signOf.size % 4];
        const text = what === 'Z' ? 'Z' : '♪';
        p.strokeText(text, 48, 52);
        p.fillText(text, 48, 52);
      }
      const map = stage.own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      signOf.set(what, map);
    }
    return signOf.get(what);
  }
  function sign(what, at, size = 0.9) {
    if (signs.length > 14) return;
    const one = new Sprite(new SpriteMaterial({ map: signPaint(what), transparent: true, depthWrite: false, fog: false }));
    one.position.copy(at);
    scene.add(one);
    signs.push({ one, t: 0, size, x: at.x, lean: Math.random() - 0.5 });
  }

  // ---- who lives here ------------------------------------------------------------------------------
  function join(puff, more) {
    friends.push(makeFriend({ stage, land, shade: place.shadow, puff, spot: more.spot, sound: (what) => on[what]?.(), ...more }));
    return friends.at(-1);
  }
  const small = stage.light;
  // One of his pictures. The main one gets the finest shape.
  async function addPicture(id, picture, sheet, { main = false, seat = 0, name }) {
    const life = lifeOf(id),
      cut = await cutOut(picture, sheet, { leave: life.leave, light: small });
    if (gone) return null;
    const puff = puffMesh(stage, cut, { step: main ? (small ? 7 : 5) : small ? 11 : 8 });
    if (puff) {
      const spots = [
          [0, 0.6],
          [-0.8, -2.6],
          [0.8, -2.8],
          [-0.42, -4.2],
        ],
        [x, z] = spots[seat % spots.length];
      join(puff, {
        id,
        name,
        main,
        move: moveIn(land, life.move),
        looks: life.looks,
        size: life.size * (main ? 1 : 0.62),
        spot: { x: x * room, z },
      });
    }
    return cut.loose;
  }
  // Stickers beside the picture wake up as well, each where it was stuck.
  async function addSticker({ kind, scale, at }, i, all = 1) {
    await loadSticker(kind).wait;
    const cut = gone ? null : stickerCut(kind),
      one = stickerOf(kind);
    if (!cut || !one) return;
    const puff = puffMesh(stage, cut, { step: (small ? 9 : 7) + (all > 8 ? 3 : 0), deep: 0.3, wide: 9 });
    if (!puff) return;
    join(puff, {
      id: `${kind}#${i}`,
      name: null,
      main: false,
      move: moveIn(land, one.move),
      looks: one.looks,
      size: clamp(scale, 0.7, 1.5) * (all < 4 ? 1.5 : all < 9 ? 1.2 : 0.92),
      spot: { x: ((at[0] / 1000) * 2 - 1) * room * 0.86, z: -2.6 + (at[1] / 700) * 4.4 },
    });
  }

  // ---- toys ------------------------------------------------------------------------------------------
  const stripes = document.createElement('canvas'),
    pen2 = stripes.getContext('2d');
  stripes.width = 192;
  stripes.height = 96;
  ['#ff5d5d', '#ffffff', '#ffd23c', '#ffffff', '#3fa9ff', '#ffffff'].forEach((c, i) => {
    pen2.fillStyle = c;
    pen2.fillRect(i * 32, 0, 32, 96);
  });
  pen2.fillStyle = '#ffffff';
  pen2.fillRect(0, 0, 192, 9);
  pen2.fillRect(0, 87, 192, 9);
  const panels = stage.own(new CanvasTexture(stripes)),
    ballShape = stage.own(new SphereGeometry(0.8, 30, 22)),
    ballPaint = stage.own(new MeshStandardMaterial({ map: panels, roughness: 0.25 }));
  panels.colorSpace = SRGBColorSpace;
  function ball(x = (Math.random() * 2 - 1) * room * 0.6) {
    if (balls.length > 2) scene.remove(balls.shift().one);
    const one = new Mesh(ballShape, ballPaint);
    one.castShadow = true;
    one.rotation.set(0.5, 0, 0.6);
    one.position.set(x, 8, 1.2);
    scene.add(one);
    balls.push({ one, v: new Vector3((Math.random() - 0.5) * 3, 0, 0), t: 0, still: 0 });
  }
  async function food() {
    if (treat) return;
    const kind = FOODS[foods % FOODS.length];
    foods += 1;
    treat = { t: -1 };
    await loadSticker(kind).wait;
    const puff = gone ? null : puffMesh(stage, stickerCut(kind), { step: small ? 8 : 6, deep: 0.34, wide: 9 });
    if (!puff) {
      treat = null;
      return;
    }
    scene.add(puff.mesh);
    treat = { t: 0, puff, x: 0, z: 1.7, bite: 0 };
    friends.forEach((one, i) => {
      const s = i % 2 ? 1 : -1;
      one.call({
        x: treat.x + s * (1.5 + one.half * 0.7 + Math.floor(i / 2) * 0.7),
        z: treat.z - 0.5 - Math.floor(i / 2) * 1.2,
        y: 1.7,
      });
    });
  }
  function dance(beats) {
    danceLeft = beats ? 14 : 0;
    mood.dance = beats;
  }
  function night(yes) {
    mood.night = yes;
    if (yes) dance(0);
    if (yes) stage.sky('art-night', NIGHT);
    else stage.sky(`art-${land}`, SKY[land]);
  }

  function toys(dt, clock) {
    const floor = land === 'sky' ? 0.2 : 0;
    balls.forEach((b) => {
      const { one, v } = b,
        water = land === 'sea' ? 0.4 : 1;
      v.y -= 13 * water * dt;
      one.position.addScaledVector(v, dt);
      if (one.position.y < 0.8 + floor) {
        one.position.y = 0.8 + floor;
        if (v.y < -1.6) {
          on.bounce?.();
          v.y *= -0.68;
        } else v.y = 0;
      }
      v.x *= 1 - dt * 0.35;
      v.z *= 1 - dt * 0.6;
      if (Math.abs(one.position.x) > room) {
        one.position.x = Math.sign(one.position.x) * room;
        v.x *= -0.8;
      }
      if (one.position.z > 3 || one.position.z < -4) {
        one.position.z = clamp(one.position.z, -4, 3);
        v.z *= -0.8;
      }
      one.rotation.z -= (v.x * dt) / 0.8;
      one.rotation.x += (v.z * dt) / 0.8;
      b.t += dt;
      // Whoever reaches the ball gives it a push.
      if (!mood.night)
        friends.forEach((f) => {
          const x = one.position.x - f.at.x,
            z = one.position.z - f.at.z;
          if (one.position.y < f.tall + 1 && Math.hypot(x, z) < 0.75 + f.half * 0.75 && b.t > 0.5) {
            b.t = 0;
            const a = Math.atan2(z * 0.4 + (Math.random() - 0.5), x || 0.1) + (Math.random() - 0.5) * 0.7;
            v.set(Math.cos(a) * 5.2, 6.4 + Math.random() * 2, Math.sin(a) * 2.2);
            f.please();
            sign('heart', f.head, 0.8);
            on.bounce?.();
          }
        });
    });
    // They run to the nearest ball, one or two at a time.
    if (balls.length && !treat && !mood.night)
      friends.forEach((f, i) => {
        const b = balls[i % balls.length].one.position;
        f.call(i < balls.length * 2 ? { x: b.x, z: b.z, y: b.y } : null);
      });
    if (treat?.puff) {
      treat.t += dt;
      const { mesh, tall } = treat.puff,
        fall = Math.min(1, treat.t / 0.6),
        left = clamp(1 - (treat.t - 2.2) / TREAT, 0, 1);
      mesh.scale.setScalar(Math.max(0.001, (0.35 + left * 0.65) * 1.15 * (left > 0 ? 1 : 0)));
      mesh.position.set(treat.x, (land === 'sky' ? 0.1 : 0.02) + (1 - fall) ** 2 * 8, treat.z);
      mesh.rotation.y = Math.sin(clock * 0.8) * 0.3;
      if (treat.t > 2.2 && treat.t - treat.bite > 0.55 && left > 0) {
        treat.bite = treat.t;
        stage.burst(new Vector3(treat.x, tall * 0.6, treat.z + 0.4), 9, {
          speed: 3,
          colours: ['#ffe2a8', '#ff8fb5', '#ffffff'],
          life: 0.6,
        });
        on.crunch?.();
        const f = friends[Math.floor(Math.random() * friends.length)];
        if (f) sign('heart', f.head, 0.9);
      }
      if (left <= 0) {
        scene.remove(mesh);
        treat = null;
        friends.forEach((f) => {
          f.call(null);
          f.trick();
        });
      }
    }
  }
  function tick(dt, clock) {
    aim(dt);
    place.tick?.(clock);
    if (danceLeft > 0) {
      danceLeft -= dt;
      if (danceLeft <= 0) dance(0);
      else if (Math.random() < dt * 3 && friends.length)
        sign('note', friends[Math.floor(Math.random() * friends.length)].head, 0.9);
    }
    toys(dt, clock);
    // They do not stand inside each other.
    friends.forEach((a, i) => {
      for (let j = i + 1; j < friends.length; j += 1) {
        const b = friends[j],
          gap = (a.half + b.half) * 0.75,
          x = b.at.x - a.at.x;
        if (Math.abs(x) < gap && Math.abs(b.at.z - a.at.z) < 1.1 && Math.abs(b.at.y - a.at.y) < 2) {
          const push = ((gap - Math.abs(x)) / gap) * dt * 1.6,
            s = b.at.z >= a.at.z ? 1 : -1;
          if (!balls.length && !treat) {
            b.at.x += push * (Math.sign(x) || 1) * 0.8;
            a.at.x -= push * (Math.sign(x) || 1) * 0.8;
          }
          b.at.z = clamp(b.at.z + push * s, -4.4, 2.6);
          a.at.z = clamp(a.at.z - push * s, -4.4, 2.6);
        }
      }
    });
    friends.forEach((f, i) => {
      const { asleep } = f.tick(dt, clock, room, mood);
      if (asleep > 0.95 && (clock + i * 1.3) % 2.6 < dt) sign('Z', f.head, 0.8);
    });
    for (let i = signs.length - 1; i >= 0; i -= 1) {
      const s = signs[i];
      s.t += dt / 1.7;
      s.one.position.y += dt * 1.15;
      s.one.position.x = s.x + Math.sin(s.t * 5) * 0.25 + s.lean * s.t;
      s.one.scale.setScalar(s.size * Math.min(1, s.t * 6) * (s.t > 0.75 ? (1 - s.t) * 4 : 1));
      if (s.t >= 1) {
        scene.remove(s.one);
        s.one.material.dispose();
        signs.splice(i, 1);
      }
    }
  }

  const ray = new Raycaster(),
    pen = new Vector2(),
    floor = new Plane(new Vector3(0, 1, 0), 0),
    wall = new Plane(new Vector3(0, 0, 1), 0),
    hit = new Vector3();
  return {
    addPicture,
    addSticker,
    ball,
    food,
    dance,
    night,
    mood: () => ({ ...mood, balls: balls.length, treat: Boolean(treat) }),
    celebrate(f) {
      stage.burst(f.at.clone().setY(f.at.y + f.tall * 0.6), 46, { speed: 6.5, life: 1.2 });
    },
    // He taps a friend: a trick. He taps somewhere else: his picture comes there.
    tap(x, y) {
      let best = null;
      friends.forEach((f) => {
        const low = stage.project(new Vector3(f.at.x, f.mesh.position.y, f.at.z)),
          top = stage.project(new Vector3(f.at.x, f.mesh.position.y + f.tall, f.at.z)),
          side = stage.project(new Vector3(f.at.x + f.half, f.mesh.position.y, f.at.z)),
          wide = Math.max(34, Math.abs(side.x - low.x) * 0.95);
        if (x > low.x - wide && x < low.x + wide && y > top.y - 16 && y < low.y + 16 && (!best || f.at.z > best.at.z)) best = f;
      });
      if (best) {
        if (mood.night) return best;
        if (best.trick()) {
          best.please();
          sign('heart', best.head, 1.1);
          stage.burst(best.head, 10, { speed: 3.4 });
        }
        return best;
      }
      const main = friends.find((f) => f.main) ?? friends[0];
      if (!main || mood.night) return null;
      pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
      ray.setFromCamera(pen, camera);
      const flat = GROUNDED.includes(main.move);
      if (ray.ray.intersectPlane(flat ? floor : wall, hit)) {
        if (flat) main.go(clamp(hit.x, -room, room), clamp(hit.z, -4, 2.4));
        else main.go(clamp(hit.x, -room, room), 0.4, hit.y);
        stage.burst(hit, 5, { speed: 1.6, life: 0.5, colours: ['#ffffff'] });
      }
      return null;
    },
    find() {
      const main = friends.find((f) => f.main) ?? friends[0];
      return main ? stage.project(new Vector3(main.at.x, main.mesh.position.y + main.tall * 0.5, main.at.z)) : null;
    },
    stats: () => ({
      land,
      friends: friends.map((f) => ({
        id: f.id,
        x: f.at.x,
        y: f.at.y,
        z: f.at.z,
        tall: f.tall,
        busy: f.moving(),
        asleep: f.asleep(),
        ...stage.project(f.head),
      })),
      room,
      ...mood,
      balls: balls.length,
      treat: Boolean(treat),
      ratio: stage.ratio(),
      triangles: stage.renderer.info.render.triangles,
      calls: stage.renderer.info.render.calls,
    }),
    dispose() {
      gone = true;
      signs.forEach(({ one }) => one.material.dispose());
      stage.dispose();
    },
  };
}
