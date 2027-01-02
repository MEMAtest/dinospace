import {
  AmbientLight,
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
import { clamp, createActor, ease, lerp, takes } from './storyActor.js';
import { isPast, placeOf } from './storyPlan.js';
import { SETS, buildSet, stars } from './storySets.js';
import { buildStar } from './storyModels.js';
import { glossy, brightRoom } from '../../shared/polish.js';
import { ground as grain } from '../../shared/texture.js';

const PARTY = ['#ff5d6c', '#ffe04a', '#5fe07a', '#4fc3ff', '#c78bff'];
const NIGHT = ['#10164a', '#4b3f9e'],
  RAIN = ['#5f7295', '#b9c8da'],
  // Another hour of the day: its sky, and the colour and strength of the sun.
  HOURS = {
    gold: { sky: ['#5f9fe8', '#ffe2b0', '#fff3d6'], sun: '#ffd08a', air: '#fff3e0', much: 2.5 },
    dusk: { sky: ['#5b55b8', '#ff9e8a', '#ffd3a8'], sun: '#ffa06a', air: '#ffe2dc', much: 2.3 },
  };
// What a feeling looks like in a thought bubble.
const THINKS = {
  happy: 'heart',
  sad: 'storm',
  cross: 'volcano',
  hungry: 'cake',
  sleepy: 'moon',
  asleep: 'moon',
  scared: 'ghost',
};

export function createStoryWorld(canvas, { reduced = false, onLost } = {}) {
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
    camera = new PerspectiveCamera(30, 1, 0.5, 200),
    air = new HemisphereLight('#ffffff', '#cfe0b0', 1.9),
    sun = new DirectionalLight('#fff4d8', 2.2),
    flash = new AmbientLight('#dfe8ff', 0);
  sun.position.set(-7, 12, 12);
  scene.add(air, sun, flash);
  own(brightRoom(renderer, scene, air));

  // ---- the set ---------------------------------------------------------------------------------
  const skies = new Map();
  const skyFor = (colours, dots) => {
    const id = colours.join() + Boolean(dots);
    if (skies.has(id)) return skies.get(id);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d'),
      paint = g.createLinearGradient(0, 0, 0, 210);
    colours.forEach((colour, i) => paint.addColorStop(i / (colours.length - 1), colour));
    g.fillStyle = paint;
    g.fillRect(0, 0, 512, 256);
    if (dots)
      for (const [x, y, r, a] of stars()) {
        g.globalAlpha = a;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(x * 512, y * 256, r, 0, TAU);
        g.fill();
      }
    const map = own(new CanvasTexture(c));
    map.colorSpace = SRGBColorSpace;
    skies.set(id, map);
    return map;
  };
  const landPaint = grain(own, own(new MeshStandardMaterial({ roughness: 0.95 }))),
    hillPaint = grain(own, own(new MeshStandardMaterial({ roughness: 0.95 }))),
    round = own(new SphereGeometry(1, 56, 30));
  const ground = new Group();
  scene.add(ground);
  const mound = (paint, x, y, z, w, h, d) => {
    const m = new Mesh(round, paint);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    ground.add(m);
    return m;
  };
  mound(landPaint, 0, -6, -4, 70, 6, 34);
  const hills = [
    mound(hillPaint, -15, -2, -20, 15, 5.4, 6),
    mound(hillPaint, 14, -2, -22, 17, 6, 6),
    mound(hillPaint, 0, -2.4, -25, 17, 5, 5),
  ];
  let place = null,
    set = null,
    mood = 'day',
    hour = null; // the light this film is made in
  const light = () => {
    const now = SETS[place],
      night = mood === 'night',
      rain = mood === 'rain',
      late = !night && !rain && !now.dim && !now.stars ? HOURS[hour] : null,
      colours = night ? NIGHT : rain && !now.dim ? RAIN : (late?.sky ?? now.sky);
    scene.background = skyFor(colours, now.stars || night);
    scene.fog ??= new Fog('#ffffff', 20, 60);
    scene.fog.color.set(colours[1]);
    air.intensity = night ? 1.15 : rain || now.dim ? 1.5 : 1.9;
    sun.intensity = night ? 0.8 : rain ? 1 : now.dim ? 1.7 : (late?.much ?? 2.2);
    sun.color.set(late?.sun ?? '#fff4d8');
    air.color.set(night || now.dim ? '#b5bcff' : (late?.air ?? '#ffffff'));
  };
  function setPlace(id) {
    if (id === place) return;
    if (set) {
      unbake(set);
      set.removeFromParent();
    }
    place = id;
    set = bake(buildSet(k, low, id), solid, glow);
    scene.add(set);
    landPaint.userData.lay(landPaint.color.set(SETS[id].land));
    hillPaint.userData.lay(hillPaint.color.set(SETS[id].hill));
    hills.forEach((one) => {
      one.visible = !['sea', 'city'].includes(id);
    });
    light();
  }

  // ---- bits, rain and snow -------------------------------------------------------------------
  const N = 240,
    bits = new InstancedMesh(own(new SphereGeometry(0.1, 6, 5)), own(new MeshBasicMaterial()), N),
    fly = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 5 })),
    tint = new Color(),
    m4 = new Matrix4(),
    q4 = new Quaternion(),
    v3 = new Vector3();
  let nextBit = 0;
  bits.frustumCulled = false;
  scene.add(bits);
  function burst(x, y, z, n, colours, { speed = 4, fall = 7, life = 0.9, size = 1, side = 0 } = {}) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = fly[nextBit],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.set(x, y, z);
      b.v.set(
        Math.cos(a) * speed * Math.random() + side,
        speed * (0.2 + Math.random()),
        Math.sin(a) * speed * 0.6 * Math.random(),
      );
      b.fall = fall;
      b.size = size * (0.6 + Math.random());
      bits.setColorAt(nextBit, tint.set(colours[i % colours.length]));
      nextBit = (nextBit + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }
  const magic = (x, y, z) => {
    burst(x, y + 0.8, z, 34, ['#ffe04a', '#ff8ad0', '#8fe8ff', '#ffffff'], { speed: 6.4 });
    burst(x, y + 0.5, z, 12, ['#ffffff'], { speed: 2.6, fall: -0.6, life: 0.7, size: 3.6 });
  };
  const DROPS = reduced ? 40 : 170,
    rain = new InstancedMesh(
      own(new CapsuleGeometry(0.018, 0.42, 2, 5)),
      own(new MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.85 })),
      DROPS,
    ),
    flakes = new InstancedMesh(own(new SphereGeometry(0.075, 6, 5)), own(new MeshBasicMaterial({ color: '#ffffff' })), DROPS),
    wet = Array.from({ length: DROPS }, (_, i) => new Vector3(Math.sin(i * 91.7) * 12, (i * 0.37) % 9, Math.cos(i * 47.3) * 6));
  for (const m of [rain, flakes]) {
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
  }
  function setMood(next) {
    mood = next;
    rain.visible = next === 'rain';
    flakes.visible = next === 'snow' || (SETS[place]?.weather === 'snow' && next !== 'rain');
    light();
  }

  // ---- the stars ------------------------------------------------------------------------------
  const cast = new Map(); // role -> actor
  let bubble = null,
    jobs = [],
    partyLeft = 0,
    shake = 0,
    wide = 4.6,
    top = 4.4,
    last = null;
  const look = { x: 0, y: 0, near: 1 },
    aim = { x: 0, y: 0, near: 1 };
  // Jobs run on the film's own clock, so a hidden page simply waits.
  const later = (t, run) => jobs.push({ at: clock + t, run });
  // Three stars on a tall, narrow screen stand closer together, seen from further back.
  const crowded = () => camera.aspect < 1.25 && cast.has('trouble');
  const spread = () => clamp(wide / (crowded() ? 5.7 : 4.6), 0.62, 1.15);
  // A storm stays up in the sky, whatever page he is on.
  const high = () => (cast.get('trouble')?.id === 'storm' ? Math.max(2, top - 2.2) : 0);
  const spot = (role, crowd = cast.size) => {
    const w = spread();
    if (role === 'hero') return [crowd > 1 ? -1.75 * w : 0, 0, 0.7];
    if (role === 'friend') return [1.55 * w, 0, 0.5];
    if (role === 'trouble') return [4.1 * w, high(), -1.3];
    const n = Number(role.slice(1)) || 0;
    return [[0, 3.5, -3.6, 1.9, -1.9][n % 5] * w, 0, n < 1 ? 1.9 : n < 3 ? -0.4 : 2.1];
  };
  function join(role, who, from) {
    leave(role);
    const one = createActor(k, { ...who, solid, glow, at: from ?? spot(role, 1) });
    cast.set(role, one);
    scene.add(one.group);
    return one;
  }
  function leave(role) {
    const one = cast.get(role);
    if (!one) return;
    if (bubble?.one === one) think(null);
    one.dispose();
    cast.delete(role);
    if (last === one) last = null;
  }
  function think(one, feel) {
    if (bubble) {
      unbake(bubble.group);
      bubble.group.removeFromParent();
      bubble = null;
    }
    if (!one || !THINKS[feel]) return;
    const cloud = new Group(),
      thing = buildStar(k, THINKS[feel]);
    for (const [x, y, r] of [
      [0, 0, 0.78],
      [-0.58, -0.08, 0.5],
      [0.58, -0.08, 0.5],
      [0, 0.42, 0.5],
      [-0.62, -0.86, 0.17],
      [-0.84, -1.2, 0.1],
    ]) {
      const puff = k.ball(cloud, r, k.paint('#ffffff', true), x, y, -0.4);
      puff.scale.z = 0.3;
    }
    thing.userData.wheels = undefined;
    thing.scale.multiplyScalar(0.44);
    thing.rotation.y = -Math.PI / 2;
    thing.position.set(0, -0.36, 0.1);
    cloud.add(thing);
    const group = bake(cloud, solid, glow);
    scene.add(group);
    bubble = { one, group, age: 0 };
  }
  const placeAll = () => cast.forEach((one, role) => one.go(spot(role), 4));
  const everybody = (kind, gap = 0.12) => [...cast.values()].forEach((one, i) => later(i * gap, () => one.do(kind)));
  // The camera moves in on whoever matters.
  const watch = (x = 0, near = 1, y = 0) => {
    // Tall stars need the camera to stand further back.
    const tallest = Math.max(
      1,
      ...[...cast.values()].filter(({ id }) => id !== 'storm').map(({ size, id }) => size * (id === 'giant' ? 1.25 : 1)),
    );
    Object.assign(aim, { x: x * spread(), near: Math.min(near, clamp(1.55 / tallest, 0.74, 1.4)) * (crowded() ? 0.88 : 1), y });
  };

  const TROUBLE = {
    storm(one) {
      one.goal[1] = high();
      later(0.5, () => setMood('rain'));
      for (const t of [1.1, 2, 3.3])
        later(t, () => {
          flash.intensity = reduced ? 0 : 2.4;
          shake = 0.5;
        });
    },
    snowball(one) {
      one.go([spot('trouble')[0] - 1.1, 0, -0.9], 5);
    },
    giant() {
      for (const t of [0.4, 0.9, 1.4, 1.9]) later(t, () => (shake = 0.7));
    },
  };
  const page = {
    who(s) {
      ['friend', 'trouble', 'x0', 'x1', 'x2', 'x3', 'x4'].forEach(leave);
      setMood('day');
      watch(0, 1.22, -0.1);
      const one = cast.get('hero') ?? join('hero', { id: s.hero, tint: s.colour, size: s.size });
      one.go(spot('hero', 1));
      watch(0, 1.22, -0.1);
      magic(0, 0, 1.4);
      one.do('spin');
      later(1.6, () => one.do('cheer'));
      return 4;
    },
    where() {
      const one = cast.get('hero');
      setMood('day');
      watch(0, 1);
      one.x = -wide - 2;
      one.go(spot('hero'), 3.2);
      later((wide + 2) / 3.2 + 0.2, () => one.do('cheer'));
      return 4.6;
    },
    can(s) {
      const one = cast.get('hero');
      watch(0, 1);
      if (s.verb === 'hide') bush(one);
      one.do(s.verb);
      later(takes(s.verb) + 0.1, () => one.do('nod'));
      return takes(s.verb) + 1;
    },
    met(s) {
      const hero = cast.get('hero'),
        friend = cast.get('friend') ?? join('friend', { id: s.friend }, [wide + 2, 0, 0.5]);
      watch(0, 1.08);
      placeAll();
      later(1.3, () => {
        hero.look = 1;
        friend.look = -1;
        hero.do('nod');
      });
      later(2, () => feel('friend', s.feel));
      return 5;
    },
    oh(s) {
      watch(0.6, 0.94);
      think(null);
      const bad = cast.get('trouble') ?? join('trouble', { id: s.trouble }, [wide + 4, s.trouble === 'storm' ? top : 0, -1.3]);
      watch(0.6, 0.94);
      bad.go(spot('trouble'), 3);
      bad.look = -1;
      TROUBLE[s.trouble]?.(bad);
      later(1, () => {
        for (const role of ['hero', 'friend']) {
          const one = cast.get(role);
          if (!one) continue;
          one.look = 1;
          one.do('jump');
          one.feel = 'scared';
        }
      });
      if (s.trouble !== 'storm') later(1.6, () => bad.do('cheer'));
      return 5;
    },
    end(s) {
      think(null);
      cast.forEach((one) => {
        one.feel = null;
        one.look = 0;
      });
      const bad = cast.get('trouble');
      watch(0, 1);
      if (s.ending === 'cake') {
        setMood('day');
        const cake = join('x0', { id: 'cake', size: 'big' }, [0, 0, 1.9]);
        cake.do('nod');
        magic(0, 0, 2);
        if (bad) bad.go([3.4 * spread(), 0, 0], 3);
        later(0.8, () => everybody('eat'));
        later(3.2, () => everybody('cheer'));
      }
      if (s.ending === 'danced') {
        setMood('night');
        if (bad) bad.go([3.6 * spread(), 0, 0], 3);
        later(0.8, () => everybody('dance'));
        later(1, () => (partyLeft = 4));
      }
      if (s.ending === 'friends') {
        setMood('day');
        if (bad) {
          bad.go([3.3 * spread(), 0, 0.2], 3);
          bad.look = -1;
          later(1.6, () => think(bad, 'happy'));
        }
        later(1.4, () => everybody('cheer'));
        later(2.4, () =>
          cast.forEach((one) =>
            burst(one.x, one.tall() + 0.4, one.z, 8, ['#ff5d8c', '#ffb3c8'], { speed: 2, fall: -1.4, life: 1.6, size: 1.6 }),
          ),
        );
      }
      if (s.ending === 'home') {
        setMood('day');
        everybody('fly', 0.35);
        later(4.9, () => cast.forEach((one) => one.go([wide + 5, top, -2], 7)));
      }
      if (s.ending === 'ran') {
        ['hero', 'friend'].forEach((role) => cast.get(role)?.go([-wide - 5, 0, 0.6], 6.5));
        later(1.4, () => bad?.go([-wide - 6, bad.goal[1], -0.6], 4.2));
        later(3.6, () => ['hero', 'friend'].forEach((role) => cast.get(role)?.go(spot(role), 5)));
      }
      if (s.ending === 'slept') {
        setMood('night');
        if (bad) bad.goal[1] = 0;
        watch(0, 1.1);
        later(1, () => cast.forEach((one) => (one.feel = 'asleep')));
        later(1.6, () => think(cast.get('hero'), 'asleep'));
      }
      later(s.ending === 'home' || s.ending === 'ran' ? 5.2 : 3.6, () => (partyLeft = 2.6));
      return 6.6;
    },
  };
  function bush(one) {
    const hedge = join('x4', { id: 'hedge' }, [one.x, 0, one.z + 0.8]);
    hedge.face = -Math.PI;
    later(takes('hide') + 1.4, () => {
      if (cast.get('x4') === hedge) leave('x4');
    });
  }
  function feel(role, id) {
    const one = cast.get(role);
    if (!one) return;
    one.feel = id;
    one.do('nod');
    think(one, id);
    if (id === 'happy') burst(one.x, 2, one.z, 10, ['#ff5d8c', '#ffb3c8'], { speed: 2, fall: -1.2, life: 1.4, size: 1.5 });
  }
  // One word of his own sentence. Colours, sizes and doing words belong to whoever was named last.
  function word({ kind, id }) {
    const hero = cast.get('hero'),
      now = last ?? hero;
    if (kind === 'who' || kind === 'thing') {
      const known = [...cast.values()].find((one) => one.id === id);
      if (known) {
        last = known;
        known.do('nod');
        return;
      }
      const used = ['x0', 'x1', 'x2', 'x3'].find((role) => !cast.has(role)) ?? 'x0';
      last = join(used, { id }, spot(used));
      if (['sun', 'moon', 'star'].includes(id)) last.goal[1] = Math.max(1.6, top - 2.4);
      magic(last.x, 0, last.z);
      return;
    }
    if (kind === 'trouble') {
      last =
        cast.get('trouble')?.id === id
          ? cast.get('trouble')
          : join('trouble', { id }, [wide + 3, id === 'storm' ? top : 0, -1.3]);
      last.go(spot('trouble'), 4);
      TROUBLE[id]?.(last);
      return;
    }
    if (kind === 'place') {
      setPlace(id);
      setMood(mood === 'night' ? 'night' : 'day');
      magic(0, 1, 1);
      return;
    }
    if (kind === 'sky') {
      setMood(id);
      return;
    }
    if (!now) return;
    if (kind === 'verb') {
      if (id === 'hide') bush(now);
      now.do(id);
    }
    if (kind === 'feel') {
      now.feel = id;
      now.do('nod');
      think(now, id);
    }
    if (kind === 'tint') {
      now.paint(id);
      now.do('spin');
      magic(now.x, now.y, now.z);
    }
    if (kind === 'size') {
      now.setSize(id);
      now.do('jump');
    }
  }

  // Put the set and the stars where a page begins, with nothing moving yet.
  function ready(id, s) {
    const met = isPast('met', id, s),
      oh = isPast('oh', id, s);
    hour = s.light;
    jobs = [];
    partyLeft = 0;
    think(null);
    [...cast.keys()].filter((role) => role.startsWith('x')).forEach(leave);
    setPlace(placeOf(id, s));
    setMood(oh && s.trouble === 'storm' ? 'rain' : 'day');
    const want = {
      hero: s.hero && { id: s.hero, tint: s.colour, size: s.size },
      friend: met && s.friend && { id: s.friend },
      trouble: oh && s.trouble && { id: s.trouble },
    };
    for (const [role, who] of Object.entries(want)) {
      const mark = who ? `${who.id}${who.tint ?? ''}${who.size ?? ''}` : '';
      if (cast.get(role)?.mark !== mark) {
        leave(role);
        if (who) join(role, who).mark = mark;
      }
    }
    cast.forEach((one, role) => {
      const at = spot(role);
      [one.x, one.y, one.z] = at;
      one.go(at);
      one.act = null;
      one.feel = role !== 'trouble' && oh ? 'scared' : role === 'friend' && met ? s.feel : null;
      one.look = oh ? (role === 'trouble' ? -1 : 1) : met && role !== 'trouble' ? (role === 'hero' ? 1 : -1) : 0;
      one.scale = one.size;
      one.age = 9;
    });
    last = null;
    watch(0, id === 'who' ? 1.22 : 1);
    Object.assign(look, aim);
  }

  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const frame = () => {
    const tall = Math.max(4.7, 8.4 / camera.aspect) / look.near,
      back = tall / 2 / Math.tan((camera.fov * Math.PI) / 360),
      // On a tall screen the stars stand higher up, with more ground in front of them.
      mid = tall / 2 - 0.75 - Math.max(0, tall - 5.6) * 0.24 + look.y,
      jolt = shake > 0 && !reduced ? Math.sin(clock * 70) * shake * 0.09 : 0;
    wide = (tall * camera.aspect) / 2;
    top = Math.min(6.4, mid + tall / 2 - 0.6);
    camera.position.set(look.x, mid + 1.1 + jolt, back + 1.4);
    camera.lookAt(look.x, mid + jolt, 0);
    if (scene.fog) {
      scene.fog.near = back + 18;
      scene.fog.far = back + 62;
    }
  };
  const watcher = new ResizeObserver(() => {
    resize();
    frame();
    cast.forEach((one, role) => {
      if (!one.act && !one.walking) one.go([...spot(role).slice(0, 1), one.goal[1], spot(role)[2]], 6);
    });
  });
  watcher.observe(canvas.parentElement);
  resize();
  setPlace('meadow');
  frame();
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);

  let smoke = 0;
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
    const due = jobs.filter(({ at }) => at <= clock);
    jobs = jobs.filter(({ at }) => at > clock);
    due.forEach(({ run }) => run());
    for (const key of ['x', 'y', 'near']) look[key] = lerp(look[key], aim[key], reduced ? 1 : Math.min(1, dt * 2.2));
    shake = Math.max(0, shake - dt * 1.6);
    flash.intensity = Math.max(0, flash.intensity - dt * 7);
    frame();
    cast.forEach((one) => {
      one.move(dt, clock, { calm: reduced, wide, top });
      const doing = one.act?.kind,
        { x, y, z } = one.group.position;
      if (doing === 'swim' && Math.random() < dt * 22)
        burst(x, y + 0.1, z + 0.3, 2, ['#8fe0ff', '#ffffff', '#4fc3ff'], { speed: 2.2, life: 0.7 });
      if (doing === 'sing' && Math.random() < dt * 9)
        burst(x, y + one.tall(), z + 0.3, 1, PARTY, { speed: 1.6, fall: -1.6, life: 1.7, size: 1.3 });
      if (doing === 'run' && Math.random() < dt * 16)
        burst(x - 0.4, 0.1, z, 1, ['#ffffff', '#e8dcc6'], { speed: 1, fall: 0, life: 0.6, size: 1.8 });
      if (doing === 'eat' && Math.random() < dt * 9)
        burst(x, y + one.tall() * 0.6, z + 0.5, 1, ['#ffd9ec', '#c9854a'], { speed: 1.6, life: 0.6 });
      if (one.feel === 'sad' && !doing && Math.random() < dt * 4)
        burst(x, y + one.tall() * 0.7, z + 0.5, 1, ['#5fb8ff'], { speed: 0.8, fall: 5, life: 0.7 });
    });
    if (bubble) {
      bubble.age += dt;
      const { one, group, age } = bubble,
        pop = reduced ? 1 : ease(clamp(age / 0.35, 0, 1));
      group.position.set(
        Math.min(wide + look.x - 1.1, one.group.position.x + 0.9 + one.scale * 0.35),
        Math.min(top - 0.75, one.group.position.y + (one.feel === 'asleep' ? 1.1 : one.tall()) + 0.75) +
          (reduced ? 0 : Math.sin(clock * 2) * 0.05),
        one.group.position.z + 0.2,
      );
      group.scale.setScalar(Math.max(0.001, pop * 0.82));
    }
    const chimney = SETS[place].smoke;
    if (chimney && !reduced && (smoke -= dt) < 0) {
      smoke = 0.16;
      burst(chimney[0], chimney[1], chimney[2], 1, ['#ffb27a', '#8a7078', '#6e5a66'], {
        speed: 1.5,
        fall: -1.5,
        life: 2.4,
        size: 6,
      });
    }
    if (rain.visible || flakes.visible) {
      for (const m of [rain, flakes].filter((one) => one.visible)) {
        const snow = m === flakes;
        wet.forEach((p, i) => {
          p.y -= dt * (snow ? 1.5 : 13);
          if (snow) p.x += Math.sin(clock + i) * dt * 0.5;
          if (p.y < 0) p.y += 9;
          m4.compose(p, q4, v3.setScalar(1));
          m.setMatrixAt(i, m4);
        });
        m.instanceMatrix.needsUpdate = true;
      }
    }
    if (partyLeft > 0) {
      partyLeft -= dt;
      if (!reduced && Math.random() < dt * 16)
        burst((Math.random() - 0.5) * wide * 1.8, top, 0, 3, PARTY, { speed: 1.4, fall: 2.4, life: 2.4, size: 1.3 });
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

  return {
    ready,
    // Act out one page. Returns how many seconds it takes.
    play: (id, s) => page[id]?.(s) ?? 3,
    word,
    // While he is still choosing: the thing he picked happens at once.
    choose(slot, id, s) {
      const hero = cast.get('hero'),
        friend = cast.get('friend');
      if (slot === 'hero') {
        join('hero', { id, tint: s.colour, size: s.size }, spot('hero', 1)).do('cheer');
        magic(0, 0, 1.4);
      }
      if (slot === 'colour' && hero) {
        hero.paint(id);
        hero.do('spin');
        magic(hero.x, 0, 1.2);
      }
      if (slot === 'size' && hero) {
        hero.setSize(id);
        hero.do('jump');
        watch(0, 1.22, -0.1);
        if (id === 'big') shake = 0.6;
      }
      if (slot === 'place') {
        setPlace(id);
        setMood('day');
        magic(0, 1, 1);
        hero?.do('cheer');
      }
      if (slot === 'verb' && hero) {
        if (id === 'hide') bush(hero);
        hero.do(id);
      }
      if (slot === 'friend') {
        join('friend', { id }, [wide + 2, 0, 0.5]);
        placeAll();
      }
      if (slot === 'feel' && friend) feel('friend', id);
      if (slot === 'trouble') {
        join('trouble', { id }, [wide + 4, id === 'storm' ? top : 0, -1.3]);
        page.oh({ ...s, trouble: id });
      }
      if (slot === 'ending') page.end({ ...s, ending: id });
    },
    cheer: () => cast.get('hero')?.do('cheer'),
    party: () => {
      partyLeft = 3;
    },
    tap(x, y) {
      const box = canvas.getBoundingClientRect();
      let best = null,
        near = 90;
      cast.forEach((one) => {
        v3.copy(one.group.position);
        v3.y += one.tall() / 2;
        v3.project(camera);
        const d = Math.hypot(((v3.x + 1) / 2) * box.width - (x - box.left), ((1 - v3.y) / 2) * box.height - (y - box.top));
        if (d < near) {
          near = d;
          best = one;
        }
      });
      if (best && !best.busy()) best.do(['jump', 'spin', 'dance'][Math.floor(clock * 7) % 3]);
      return best?.id ?? null;
    },
    state: () => ({
      place,
      mood,
      cast: [...cast].map(([role, one]) => ({
        role,
        id: one.id,
        act: one.act?.kind ?? null,
        feel: one.feel,
        at: one.group.position.toArray().map((n) => Math.round(n * 10) / 10),
        scale: Math.round(one.scale * 100) / 100,
      })),
      jobs: jobs.length,
      wide,
      ratio,
      info: { ...renderer.info.render },
      memory: { ...renderer.info.memory },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      jobs = [];
      think(null);
      [...cast.keys()].forEach(leave);
      if (set) unbake(set);
      owned.forEach((thing) => thing.dispose());
      for (const m of [bits, rain, flakes]) m.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
}
