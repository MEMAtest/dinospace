import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { sharpness } from '../../shared/graphics.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { buildCritter } from '../critters/critters.js';
import { buildPlayer } from './instrumentModels.js';
import { COLOURS, SINGERS } from './tunesPlan.js';
import { glossy, brightRoom } from '../../shared/polish.js';

// Each animal stands exactly above its own key, so he can see who is singing.
const PITCH = 1.42,
  TALL = 5.5, // room for the notes above the singers
  LOW = 3.05, // the band has nothing above it
  APART = 2.3,
  FOOT = 0.42,
  lerp = (a, b, t) => a + (b - a) * t,
  ROWS = 7;
export function createPartyWorld(canvas, { reduced = false, onLost, onSpots } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    clock = 0,
    slow = 0,
    frames = 0;
  renderer.setPixelRatio(ratio);
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    },
    solid = own(glossy()),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(24, 1, 0.5, 200),
    air = new HemisphereLight('#ffffff', '#d9b8ff', 1.9),
    sun = new DirectionalLight('#fff1d6', 2.1);
  sun.position.set(-6, 12, 14);
  scene.add(air, sun);
  own(brightRoom(renderer, scene, air));
  const sky = document.createElement('canvas');
  sky.width = 16;
  sky.height = 256;
  const g = sky.getContext('2d'),
    paint = g.createLinearGradient(0, 0, 0, 256);
  [
    ['#5b3bd6', 0],
    ['#a855f7', 0.45],
    ['#ff8ac4', 0.8],
    ['#ffd08a', 1],
  ].forEach(([c, at]) => paint.addColorStop(at, c));
  g.fillStyle = paint;
  g.fillRect(0, 0, 16, 256);
  const back = own(new CanvasTexture(sky));
  back.colorSpace = SRGBColorSpace;
  scene.background = back;

  const stage = new Group();
  scene.add(stage);
  {
    const all = new Group();
    k.drum(all, 17, 17, 0.7, '#7c3aed', 0, -0.36, -9, 64);
    k.drum(all, 16.6, 16.6, 0.1, '#c98a4b', 0, 0, -9, 64);
    for (let i = 0; i < 17; i += 1) k.box(all, 0.05, 0.02, 30, '#b87a3e', (i - 8) * 1.9, 0.055, -9, 0.01);
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 25 - 0.5) * 2.1;
      low.ball(
        all,
        0.2,
        low.paint(['#ffe04a', '#ffffff', '#7df0ff'][i % 3], true),
        Math.sin(a) * 16.9,
        0.1,
        -9 + Math.cos(a) * 16.9,
      );
    }
    // Bunting and big speakers behind the band.
    for (let row = 0; row < 2; row += 1)
      for (let i = 0; i < 25; i += 1) {
        const t = i / 24,
          flag = low.cone(
            all,
            0.4,
            0.95,
            COLOURS[(i + row * 3) % 8],
            (t - 0.5) * 34,
            8.4 + row * 3.4 - Math.sin((t * Math.PI * 3) % Math.PI) * 1.1,
            -10,
            3,
          );
        flag.rotation.set(Math.PI, 0.52, 0);
        flag.scale.z = 0.15;
      }
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i += 1) {
        k.box(all, 3, 3.2, 2, '#322a57', s * (9.4 + i * 3.4), 1.6, -8, 0.2);
        for (const [y, r] of [
          [1.05, 0.95],
          [2.45, 0.5],
        ]) {
          const c = k.drum(all, r, r, 0.2, '#8f7cf0', s * (9.4 + i * 3.4), y, -6.95, 28);
          c.rotation.x = Math.PI / 2;
          const d = k.drum(all, r * 0.45, r * 0.45, 0.3, '#ffcf2e', s * (9.4 + i * 3.4), y, -6.9, 20);
          d.rotation.x = Math.PI / 2;
        }
      }
    bake(all, solid, glow);
    stage.add(all);
  }
  // Coloured light beams that swing when the band plays.
  const beamShape = own(new ConeGeometry(2.1, 20, 28, 1, true));
  beamShape.translate(0, -10, 0);
  const beams = [0, 1, 2, 3].map((i) => {
    const m = new Mesh(
      beamShape,
      own(
        new MeshBasicMaterial({
          color: COLOURS[[0, 5, 2, 7][i]],
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
      ),
    );
    m.position.set((i - 1.5) * 6.4, 17, -7);
    scene.add(m);
    return m;
  });

  // Bits that fly: stars when a key is right, confetti at the end.
  const N = 150,
    bits = new InstancedMesh(own(new SphereGeometry(0.1, 6, 5)), own(new MeshBasicMaterial()), N),
    fly = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 5 })),
    tint = new Color(),
    m4 = new Matrix4(),
    q4 = new Quaternion(),
    v3 = new Vector3();
  let nextBit = 0;
  bits.frustumCulled = false;
  scene.add(bits);
  function burst(x, y, z, n, colours, { speed = 4, fall = 8, life = 0.8, size = 1 } = {}) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = fly[nextBit],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.set(x, y, z);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * (0.3 + Math.random()), Math.sin(a) * speed * 0.6 * Math.random());
      b.fall = fall;
      b.size = size * near * (0.6 + Math.random());
      bits.setColorAt(nextBit, tint.set(colours[i % colours.length]));
      nextBit = (nextBit + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }

  const ballShape = own(new SphereGeometry(0.44, 24, 18)),
    ballPaint = COLOURS.map((c) =>
      own(new MeshStandardMaterial({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0.18 })),
    );
  let keys = [],
    band = [],
    balls = [],
    dancing = null,
    isBand = false,
    chosen = null,
    wide = 8,
    near = 1, // how close the camera is, so confetti stays small
    pitch = PITCH;
  const xOf = (key) => (keys.indexOf(key) - (keys.length - 1) / 2) * pitch;
  const clear = () => {
    band.forEach((one) => {
      unbake(one.body);
      one.group.removeFromParent();
    });
    band = [];
    balls.forEach((b) => b.removeFromParent());
    balls = [];
  };
  // Who is on stage: a singer for every key, or a player for every instrument.
  function setKeys(list, players = false) {
    if (list.join() === keys.join() && band.length && players === isBand) return;
    const asleep = new Set(band.filter(({ off }) => off).map(({ key }) => key)),
      stay = players && isBand ? band.filter(({ key }) => list.includes(key)) : [];
    band = band.filter((one) => !stay.includes(one));
    clear();
    keys = [...list];
    isBand = players;
    wide = Math.max(1, keys.length);
    band = keys.map((key) => {
      const here = stay.find((one) => one.key === key);
      if (here) return here;
      const group = new Group(),
        body = bake(players ? buildPlayer(k, key) : buildCritter(k, SINGERS[key]), solid, glow),
        drum = new Group();
      body.rotation.y = -Math.PI / 2;
      k.drum(drum, 0.62, 0.62, FOOT, players ? '#8f7cf0' : COLOURS[key], 0, FOOT / 2, 0, 32);
      k.drum(drum, 0.55, 0.55, 0.05, '#ffffff', 0, FOOT, 0, 32);
      bake(drum, solid, glow);
      body.position.y = FOOT;
      body.scale.setScalar(0.86);
      group.add(body, drum);
      group.position.x = xOf(key);
      scene.add(group);
      return { key, group, body, up: 0, vy: 0, spin: 0, no: 0, glow: 0, off: asleep.has(key), nap: 0 };
    });
    resize();
  }
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const w = Math.max(wide * PITCH, (isBand ? LOW : TALL) * camera.aspect),
      h = w / camera.aspect,
      back2 = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, h / 2 - 0.42, back2);
    camera.lookAt(0, h / 2 - 0.42, 0);
    camera.far = back2 + 90;
    camera.updateProjectionMatrix();
    near = Math.min(1, w / 11);
    pitch = isBand ? Math.min(w / wide, APART) : w / wide;
    band.forEach((one) => {
      one.group.position.x = xOf(one.key);
    });
    // Where each player stands, as parts of the width, so a finger can find it.
    if (isBand) onSpots?.(keys.map((id) => ({ id, left: 0.5 + (xOf(id) - pitch / 2) / w, width: pitch / w })));
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const jump = (key, how = 1) => {
    const one = band.find((b) => b.key === key);
    if (!one) return;
    one.vy = 4.6 * how;
    one.glow = 1;
    if (how > 1 && !reduced) one.spin = 1;
  };
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gone = (now - before) / 1000,
      dt = Math.min(0.05, gone);
    before = now;
    clock += dt;
    if (gone < 0.4) {
      frames += 1;
      slow += gone;
      if (frames === 60) {
        if (slow / 60 > 1 / 36 && ratio > 0.6) {
          ratio = Math.max(0.6, ratio * 0.82);
          renderer.setPixelRatio(ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    const beat = dancing ? (now / 1000 - dancing.from) / dancing.beat : 0;
    band.forEach((one, i) => {
      one.vy -= 19 * dt;
      one.up = Math.max(0, one.up + one.vy * dt);
      if (!one.up && one.vy < 0) one.vy = 0;
      one.spin = Math.max(0, one.spin - dt / 0.5);
      one.no = Math.max(0, one.no - dt / 0.5);
      one.glow = Math.max(0, one.glow - dt * 3);
      one.nap = lerp(one.nap, one.off ? 1 : 0, Math.min(1, dt * 7));
      const bop = dancing && !reduced && !one.off ? Math.abs(Math.sin(beat * Math.PI)) : 0,
        lean = dancing && !reduced && !one.off ? Math.sin(beat * Math.PI + (i % 2) * Math.PI) * 0.16 : 0,
        idle = reduced ? 0 : Math.sin(clock * 2 + i) * 0.012;
      one.body.position.y = FOOT + one.up + bop * 0.2;
      one.body.scale.set(0.86 * (1 - idle), 0.86 * (1 + idle + bop * 0.05 + Math.min(0.12, one.up * 0.1)), 0.86);
      one.body.rotation.set(0, -Math.PI / 2 + one.spin * TAU + Math.sin(one.no * 20) * 0.35 * one.no, 0);
      // Asleep, it sinks down and leans over. The chosen one stands a little nearer.
      one.group.rotation.z = lean + one.nap * 0.32;
      one.group.scale.setScalar(1 - one.nap * 0.2);
      one.group.position.z = lerp(one.group.position.z, isBand && one.key === chosen ? 0.5 : 0, Math.min(1, dt * 8));
      one.body.userData.wheels?.forEach((part) => {
        const s = part.userData.swing;
        if (!s) return;
        const [axis, far, fast, when] = s,
          lively = one.up > 0 || dancing ? 2.4 : 0.6;
        part.rotation[axis] =
          (part.userData.arm ? -part.userData.arm * Math.min(1.7, one.up * 2.6 + (dancing ? 1.2 : 0)) : 0) +
          (reduced ? 0 : Math.sin(clock * fast * (dancing ? 1.6 : 1) + when) * far * lively * 0.5);
      });
    });
    balls.forEach((ball) => {
      const { row, key } = ball.userData,
        y = 2.62 + row * 1.02;
      ball.position.y = lerp(ball.position.y, y, Math.min(1, dt * 11));
      const first = row === 0,
        pulse = first && !reduced ? 1.12 + Math.sin(clock * 7) * 0.1 : 1;
      ball.scale.setScalar(pulse);
      ball.position.x = xOf(key);
    });
    beams.forEach((beam, i) => {
      beam.material.opacity = lerp(beam.material.opacity, dancing ? 0.24 : 0.05, dt * 3);
      beam.rotation.z = Math.sin(clock * (dancing ? 1.7 : 0.4) + i * 1.4) * 0.34;
    });
    if (dancing && !reduced && Math.random() < dt * 9)
      burst((Math.random() - 0.5) * wide * pitch, camera.position.y * 2 - 0.5, -1, 3, COLOURS, {
        speed: 1.4,
        fall: 2.4,
        life: 2.6,
        size: 1.2,
      });
    fly.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, q4, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);
  return {
    setKeys,
    // The next few notes wait above the animals. Nothing falls too soon.
    queue(list) {
      while (balls.length > list.length) balls.pop().removeFromParent();
      list.forEach((key, row) => {
        let ball = balls[row];
        if (!ball) {
          ball = new Mesh(ballShape, ballPaint[key]);
          ball.position.y = 3 + ROWS * 1.3;
          balls.push(ball);
          scene.add(ball);
        }
        ball.material = ballPaint[key];
        ball.userData = { row, key };
        ball.position.x = xOf(key);
      });
    },
    // The first ball is played: it pops, and the others move down.
    pop() {
      const ball = balls.shift();
      if (!ball) return;
      const { key } = ball.userData;
      burst(xOf(key), ball.position.y, 0.4, 14, [COLOURS[key], '#ffffff', '#ffe04a']);
      ball.removeFromParent();
    },
    jump,
    // The band: which one he is playing now, and who is having a rest.
    choose: (key) => {
      chosen = key;
    },
    rest: (list) =>
      band.forEach((one) => {
        one.off = list.includes(one.key);
      }),
    no: (key) => {
      const one = band.find((b) => b.key === key);
      if (one) one.no = 1;
    },
    dance: (beat) => {
      dancing = beat ? { beat, from: performance.now() / 1000 } : null;
    },
    party() {
      for (let i = 0; i < 6; i += 1)
        burst((i - 2.5) * wide * pitch * 0.17, 3.4, 0, 18, COLOURS, { speed: 7, fall: 5, life: 1.9, size: 1.5 });
      band.forEach((one) => jump(one.key, 1.3));
    },
    state: () => ({
      keys: [...keys],
      resting: band.filter(({ off }) => off).map(({ key }) => key),
      chosen,
      balls: balls.map((b) => b.userData.key),
      dancing: Boolean(dancing),
      ratio,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      clear();
      stage.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      owned.forEach((thing) => thing.dispose());
      bits.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
}
