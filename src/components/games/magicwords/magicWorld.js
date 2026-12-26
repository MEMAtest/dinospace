import {
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  Fog,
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
import { buildAny } from '../critters/things.js';
import { artOf, TINTS } from './magicPlan.js';

const lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PLACE = [
  [-2.9, 0.9],
  [2.9, 0.9],
  [-5.9, 0.9],
  [5.9, 0.9],
  [1.5, -2.3],
  [-1.5, -2.3],
  [4.6, -2.3],
  [-4.6, -2.3],
  [7.7, -2.3],
];
const WHEELS = ['bus', 'car', 'van'],
  WINGS = ['bee', 'jet', 'rocket', 'planet'],
  UP = ['sun', 'moon', 'star'],
  SIDE = [
    ...WHEELS,
    'jet',
    'boat',
    'bed',
    'fish',
    'whale',
    'crab',
    'turtle',
    'dinosaur',
    'lion',
    'zebra',
    'elephant',
    'giraffe',
    'camel',
    'squid',
    'guitar',
    'piano',
    'planet',
  ];
const SKY = {
  day: ['#54b8ff', '#d8f3ff', '#ffffff', 1.9, 2.2],
  night: ['#141a4f', '#5b4bb5', '#8a9bff', 1.5, 0.9],
  rain: ['#7f97b8', '#c6d5e6', '#dfe9ff', 1.7, 1.1],
  snow: ['#9ec4ea', '#eef6ff', '#f2f8ff', 1.9, 1.6],
};
const LAND = { day: '#7ed35e', night: '#4c8d62', rain: '#67b755', snow: '#f6fbff' },
  HILL = { day: '#a5e27c', night: '#56a06c', rain: '#83c56e', snow: '#e3eefa' };

export function createMagicWorld(canvas, { reduced = false, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    clock = 0,
    slow = 0,
    frames = 0,
    sky = 'day',
    skyTop = 5;
  renderer.setPixelRatio(ratio);
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    },
    solid = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(30, 1, 0.5, 160),
    air = new HemisphereLight('#ffffff', '#cfe8a8', 1.9),
    sun = new DirectionalLight('#fff4d8', 2.2);
  sun.position.set(-7, 12, 12);
  scene.add(air, sun);
  const backs = Object.fromEntries(
    Object.entries(SKY).map(([id, [top, bottom]]) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d'),
        paint = g.createLinearGradient(0, 0, 0, 200);
      paint.addColorStop(0, top);
      paint.addColorStop(1, bottom);
      g.fillStyle = paint;
      g.fillRect(0, 0, 256, 256);
      if (id === 'night')
        for (let i = 0; i < 60; i += 1) {
          g.fillStyle = '#ffffff';
          g.globalAlpha = 0.35 + (i % 5) * 0.14;
          g.beginPath();
          g.arc((i * 97) % 256, (i * 53) % 150, 0.6 + (i % 3) * 0.35, 0, TAU);
          g.fill();
        }
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      return [id, map];
    }),
  );
  scene.background = backs.day;
  scene.fog = new Fog('#d8f3ff', 26, 60);

  // The meadow. The ground is plain paint, so snow can turn it white.
  const landPaint = own(new MeshStandardMaterial({ color: LAND.day, roughness: 0.95 })),
    hillPaint = own(new MeshStandardMaterial({ color: HILL.day, roughness: 0.95 })),
    round = own(new SphereGeometry(1, 56, 36)),
    stage = new Group();
  scene.add(stage);
  const hill = (paint, x, y, z, w, h, d) => {
    const m = new Mesh(round, paint);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    stage.add(m);
  };
  hill(landPaint, 0, -3, 0, 40, 3, 17);
  hill(hillPaint, -13, -1.5, -15, 13, 4.2, 6);
  hill(hillPaint, 12, -1.5, -17, 15, 4.8, 6);
  hill(hillPaint, 0, -2, -19, 14, 4, 5);
  {
    const all = new Group();
    [
      [-10.4, -5.4, 1.3],
      [-8.9, -7, 1],
      [9.6, -5.8, 1.35],
      [11.6, -4.4, 1],
      [-13.4, -3.6, 1.2],
      [14, -6.6, 1.3],
      [-2.6, -9.4, 1],
      [3.4, -9.8, 1.15],
    ].forEach(([x, z, s], i) => {
      const t = new Group();
      t.position.set(x, -0.15 - Math.abs(x) * 0.02, z);
      t.scale.setScalar(s);
      low.drum(t, 0.16, 0.22, 1, '#9a6a3c', 0, 0.5, 0, 9);
      low.ball(t, 0.8, ['#3faf55', '#58c264', '#2f9a4c'][i % 3], 0, 1.55, 0);
      low.ball(t, 0.55, '#4bb95c', 0.5, 1.2, 0.2);
      low.ball(t, 0.5, '#4bb95c', -0.48, 1.25, 0.1);
      all.add(t);
    });
    for (let i = 0; i < 34; i += 1) {
      const x = Math.sin(i * 12.9) * 12,
        z = 2.6 + Math.cos(i * 7.3) * 3.4 - (Math.abs(x) > 6 ? 1.6 : 0),
        y = -0.03 - (x * x + z * z * 5) * 0.001;
      low.limb(all, '#3f9d4a', [x, y, z], [x, y + 0.2, z], 0.02);
      low.ball(all, 0.085, ['#ff6fa5', '#ffe04a', '#ffffff', '#b48cff'][i % 4], x, y + 0.24, z);
    }
    bake(all, solid, glow);
    stage.add(all);
  }

  const N = 200,
    bits = new InstancedMesh(own(new SphereGeometry(0.1, 6, 5)), own(new MeshBasicMaterial()), N),
    fly = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 5 })),
    tint = new Color(),
    m4 = new Matrix4(),
    q4 = new Quaternion(),
    v3 = new Vector3();
  let nextBit = 0;
  bits.frustumCulled = false;
  scene.add(bits);
  function burst(x, y, z, n, colours, { speed = 4, fall = 7, life = 0.9, size = 1 } = {}) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = fly[nextBit],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.set(x, y, z);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * (0.2 + Math.random()), Math.sin(a) * speed * 0.6 * Math.random());
      b.fall = fall;
      b.size = size * (0.6 + Math.random());
      bits.setColorAt(nextBit, tint.set(colours[i % colours.length]));
      nextBit = (nextBit + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }
  const magic = (x, y, z) => {
    burst(x, y + 0.7, z, 30, ['#ffe04a', '#ff8ad0', '#8fe8ff', '#ffffff'], { speed: 6 });
    burst(x, y + 0.4, z, 12, ['#ffffff'], { speed: 2.4, fall: -0.6, life: 0.7, size: 3.4 });
  };
  const DROPS = reduced ? 40 : 130,
    dropMat = own(new MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.85 })),
    rain = new InstancedMesh(own(new CapsuleGeometry(0.018, 0.42, 2, 5)), dropMat, DROPS),
    flakes = new InstancedMesh(own(new SphereGeometry(0.075, 6, 5)), own(new MeshBasicMaterial({ color: '#ffffff' })), DROPS),
    wet = Array.from(
      { length: DROPS },
      (_, i) => new Vector3(Math.sin(i * 91.7) * 11, (i * 0.37) % 8, Math.cos(i * 47.3) * 5 + 1),
    );
  for (const m of [rain, flakes]) {
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
  }

  // ---- what he has made ---------------------------------------------------------
  let made = [],
    blocks = [],
    squeeze = 1,
    partyLeft = 0;
  const blockShape = own(new BoxGeometry(0.9, 0.9, 0.9));
  function recolour(one, id) {
    const want = new Color(TINTS[id]).getHSL({}),
      c = new Color(),
      hsl = {};
    one.body.traverse((node) => {
      const shade = node.userData.baked && node.geometry.attributes.color;
      if (!shade) return;
      for (let i = 0; i < shade.count; i += 1) {
        c.fromArray(shade.array, i * 3).getHSL(hsl);
        if (hsl.l < 0.24) continue;
        c.setHSL(want.h, want.s, clamp(hsl.s < 0.25 && hsl.l > 0.85 ? 0.9 : want.l + (hsl.l - 0.55) * 0.45, 0.28, 0.92));
        c.toArray(shade.array, i * 3);
      }
      shade.needsUpdate = true;
    });
  }
  function make({ id, spot, tint: hue, size }, arrive) {
    const body = bake(buildAny(k, artOf(id)), solid, glow),
      group = new Group(),
      turn = new Group();
    turn.add(body);
    group.add(turn);
    scene.add(group);
    const one = {
      id,
      spot,
      body,
      group,
      turn,
      size: size === 'big' ? 1.6 : size === 'tiny' ? 0.5 : 1,
      scale: arrive ? 0 : 1,
      face: UP.includes(id) || !SIDE.includes(id) ? -Math.PI / 2 : spot % 2 ? -2.45 : -0.6,
      act: null,
      come: arrive ? 0 : 9,
      x: 0,
      z: 0,
      up: UP.includes(id),
      wag: spot,
    };
    one.scale = arrive ? 0 : one.size;
    if (hue) recolour(one, hue);
    made.push(one);
    return one;
  }
  const home = (one) => {
    if (one.up) {
      const i = UP.indexOf(one.id);
      return [[4.6, -2.2, -5][i] * squeeze, skyTop - 1.9, -3];
    }
    const [x, z] = PLACE[one.spot];
    return [x * squeeze, -0.02 - (x * x + z * z * 5) * 0.0009, z];
  };
  const drop = (one) => {
    magic(one.group.position.x, one.group.position.y, one.group.position.z);
    unbake(one.body);
    one.group.removeFromParent();
    made = made.filter((other) => other !== one);
  };
  const act = (one, kind) => {
    one.act = { kind, t: 0, long: { jump: 1.5, spin: 1.1, dance: 3, fly: 3.4, drive: 3.4 }[kind] };
  };
  const nature = (id) =>
    WHEELS.includes(id)
      ? 'drive'
      : WINGS.includes(id)
        ? 'fly'
        : ['hat', 'cup', 'bell', 'drum', 'moon', 'star', 'sun', 'heart', 'planet'].includes(id)
          ? 'spin'
          : 'jump';
  function move(one, dt) {
    one.come += dt;
    const [hx, hy, hz] = home(one),
      p = one.group.position;
    let x = hx,
      y = hy,
      z = hz,
      turn = one.face,
      lean = 0,
      puff = 1;
    // It arrives in the middle, says hello, then hops to its own place.
    if (one.come < 2.9) {
      const go = ease(clamp((one.come - 2.1) / 0.8, 0, 1));
      x = lerp(0, hx, go);
      z = lerp(2.4, hz, go);
      y = lerp(0, hy, go) + Math.sin(go * Math.PI) * 1.4;
      const t = clamp(one.come / 0.55, 0, 1);
      one.scale =
        one.size * lerp(1.35, 1, go) * (reduced ? 1 : t < 1 ? Math.max(0, 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2) : 1);
      if (one.come > 0.55 && one.come < 2) {
        y += Math.abs(Math.sin((one.come - 0.55) * 6.5)) * 0.28;
      }
    } else one.scale = lerp(one.scale, one.size, Math.min(1, dt * 6));
    if (one.act && one.come > 2.2) {
      one.act.t += dt;
      const { kind, t, long } = one.act,
        q = clamp(t / long, 0, 1);
      if (kind === 'jump') {
        y += Math.abs(Math.sin(q * Math.PI * 3)) * 1.15;
        puff = 1 + Math.cos(q * Math.PI * 6) * -0.05;
      }
      if (kind === 'spin') turn += ease(q) * TAU * 2;
      if (kind === 'dance') {
        lean = Math.sin(t * 8) * 0.2;
        y += Math.abs(Math.sin(t * 8)) * 0.3;
        turn += Math.sin(t * 4) * 0.4;
      }
      if (kind === 'fly' || kind === 'drive') {
        const a = ease(q) * TAU,
          wide = Math.min(4.2, 5.6 * squeeze);
        const nx = hx + Math.sin(a) * wide * (hx > 0 ? -1 : 1),
          nz = hz + (1 - Math.cos(a)) * (kind === 'fly' ? 1.1 : 1.3);
        if (q > 0.02 && q < 0.98) {
          const dx = Math.cos(a) * wide * (hx > 0 ? -1 : 1),
            dz = Math.sin(a) * 1.3;
          const go = Math.atan2(-dz, dx),
            blend = Math.min(1, q * 9, (1 - q) * 9),
            diff = Math.atan2(Math.sin(go - turn), Math.cos(go - turn));
          turn += diff * blend;
        }
        x = nx;
        z = nz;
        if (kind === 'fly') {
          y += Math.sin(q * Math.PI) * Math.min(2.3, skyTop - 2.4);
          lean = Math.sin(a) * 0.25;
        }
        one.roll = 7;
      }
      if (q >= 1) {
        one.act = null;
        one.roll = 0;
      }
    }
    if (one.up && !reduced) y += Math.sin(clock * 1.1 + one.wag) * 0.12;
    if (['bee', 'planet'].includes(one.id) && one.come > 2.9) y += 0.35 + (reduced ? 0 : Math.sin(clock * 2.6 + one.wag) * 0.16);
    p.set(x, y, z);
    const breath = reduced ? 0 : Math.sin(clock * 2.1 + one.wag) * 0.013;
    one.group.scale.set(one.scale * (1 - breath), one.scale * (1 + breath) * puff, one.scale * (1 - breath));
    one.turn.rotation.set(0, turn, 0);
    one.group.rotation.z = lean;
    one.body.userData.wheels?.forEach((part) => {
      if (part.userData.roll) {
        part.rotation.z -= (((one.roll ?? 0) * dt) / part.userData.roll) * 0.4;
        return;
      }
      const s = part.userData.swing;
      if (!s || reduced) return;
      const [axis, far, fast, when] = s,
        lively = one.act || one.come < 2.2 ? 2.2 : 0.7;
      part.rotation[axis] =
        Math.sin(clock * fast + when) * far * (part.userData.flap ? 1 : lively) +
        (part.userData.arm && (one.act || one.come < 2.2) ? -part.userData.arm * 1.3 : 0);
    });
  }
  function setSky(id, now = false) {
    sky = id;
    scene.background = backs[id];
    scene.fog.color.set(SKY[id][1]);
    rain.visible = id === 'rain';
    flakes.visible = id === 'snow';
    if (now) {
      landPaint.color.set(LAND[id]);
      hillPaint.color.set(HILL[id]);
    }
  }
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const tall = Math.max(4.5, 9.2 / camera.aspect),
      back = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
    squeeze = clamp((tall * camera.aspect) / 16.4, 0.5, 1.15);
    const mid = tall / 2 - 0.85;
    camera.position.set(0, mid + 1.6, back + 2);
    camera.lookAt(0, mid, 0);
    camera.updateProjectionMatrix();
    skyTop = mid + tall / 2 + 0.5;
    scene.fog.near = back + 16;
    scene.fog.far = back + 46;
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  resize();
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  const cool = new Color(),
    hillCool = new Color();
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
    const [, , light, a, b] = SKY[sky],
      e = Math.min(1, dt * 2.4);
    landPaint.color.lerp(cool.set(LAND[sky]), e);
    hillPaint.color.lerp(hillCool.set(HILL[sky]), e);
    air.intensity = lerp(air.intensity, a, e);
    sun.intensity = lerp(sun.intensity, b, e);
    air.color.lerp(tint.set(light), e);
    [...made].forEach((one) => move(one, dt));
    blocks = blocks.filter((one) => {
      one.t += dt;
      const { mesh } = one;
      if (one.t < 0) return true;
      mesh.visible = true;
      one.vy -= 16 * dt;
      mesh.position.y += one.vy * dt;
      if (mesh.position.y < 0.45 && one.t < 1.9) {
        mesh.position.y = 0.45;
        one.vy = Math.abs(one.vy) * 0.62 + 0.8;
      }
      mesh.rotation.z += one.turn * dt;
      mesh.rotation.y += one.turn * 0.6 * dt;
      if (one.t > 1.9) {
        mesh.scale.multiplyScalar(1 - dt * 5);
      }
      if (one.t < 2.5) return true;
      mesh.removeFromParent();
      mesh.material.map.dispose();
      mesh.material.dispose();
      return false;
    });
    if (rain.visible || flakes.visible) {
      const snow = flakes.visible,
        m = snow ? flakes : rain;
      wet.forEach((p, i) => {
        p.y -= dt * (snow ? 1.5 : 13);
        if (snow) p.x += Math.sin(clock + i) * dt * 0.5;
        if (p.y < 0) p.y += 8.5;
        m4.compose(p, q4, v3.setScalar(1));
        m.setMatrixAt(i, m4);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    if (partyLeft > 0) {
      partyLeft -= dt;
      if (!reduced && Math.random() < dt * 14)
        burst((Math.random() - 0.5) * 12 * squeeze, skyTop - 0.6, 0, 3, ['#ff5d6c', '#ffe04a', '#5fe07a', '#4fc3ff', '#c78bff'], {
          speed: 1.4,
          fall: 2.4,
          life: 2.2,
          size: 1.2,
        });
    }
    fly.forEach((one, i) => {
      one.t += dt;
      const left = 1 - one.t / one.life;
      if (left > 0) {
        one.v.y -= one.fall * dt;
        one.p.addScaledVector(one.v, dt);
      }
      m4.compose(one.p, q4, v3.setScalar(left > 0 ? one.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);
  const face = (letter, i) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = ['#ff5d6c', '#ff9f3d', '#46c04d', '#2f8cff', '#8d5cf6'][i % 5];
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff';
    g.font = '900 96px ui-rounded, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letter, 64, 66);
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    return new MeshBasicMaterial({ map });
  };
  return {
    load(list, id) {
      setSky(id, true);
      list.forEach((one) => make(one, false));
    },
    // Bring the picture into line with the save after a word has been cast.
    make(list, item) {
      made
        .filter((one) => !list.some((two) => two.spot === one.spot && two.id === one.id) || one.spot === item.spot)
        .forEach(drop);
      if (item.id === 'sun' || item.id === 'moon' || item.id === 'star') made.filter((one) => one.id === item.id).forEach(drop);
      make(item, true);
      magic(0, 0, 2.4);
    },
    sky: setSky,
    spell(id, kind) {
      const last = made.at(-1);
      if (kind === 'sky') {
        setSky(id);
        return;
      }
      if (id === 'dance') {
        made.forEach((one) => act(one, 'dance'));
        partyLeft = 2.8;
        return;
      }
      if (!last) return;
      const { x, y, z } = last.group.position;
      last.come = Math.max(last.come, 2.95);
      magic(x, y, z);
      if (kind === 'act') act(last, id);
      if (kind === 'size') last.size = id === 'big' ? 1.6 : 0.5;
      if (kind === 'tint') {
        recolour(last, id);
        act(last, 'spin');
      }
    },
    silly(text) {
      [...text].slice(0, 8).forEach((letter, i, all) => {
        const mesh = new Mesh(blockShape, face(letter, i));
        mesh.position.set((i - (all.length - 1) / 2) * 1.05, skyTop, 2.6);
        mesh.visible = false;
        scene.add(mesh);
        blocks.push({ mesh, t: -i * 0.08, vy: 0, turn: (i % 2 ? 1 : -1) * (1 + i * 0.3) });
      });
    },
    tap(x, y) {
      const box = canvas.getBoundingClientRect();
      let best = null,
        near = 72;
      made.forEach((one) => {
        const p = v3.copy(one.group.position);
        p.y += 0.75 * one.scale;
        p.project(camera);
        const d = Math.hypot(((p.x + 1) / 2) * box.width - (x - box.left), ((1 - p.y) / 2) * box.height - (y - box.top));
        if (d < near) {
          near = d;
          best = one;
        }
      });
      if (!best) return null;
      act(best, nature(best.id));
      return best.id;
    },
    state: () => ({
      made: made.map(({ id, spot, size, act: now, come, group }) => ({
        id,
        spot,
        size,
        act: now?.kind,
        come,
        at: group.position.toArray().map((n) => Math.round(n * 10) / 10),
      })),
      sky,
      ratio,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      made.forEach((one) => unbake(one.body));
      blocks.forEach(({ mesh }) => {
        mesh.material.map.dispose();
        mesh.material.dispose();
      });
      stage.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      owned.forEach((thing) => thing.dispose());
      for (const m of [bits, rain, flakes]) m.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
}
