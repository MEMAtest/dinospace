import {
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { plant } from '../dinos/jungle.js';
import { clamp, lerp, odd, smooth } from '../dinos/stage.js';
import { ground as grain } from '../../shared/texture.js';

// The street of the day: the ground, the road, the hills, and a sky that knows what time it is.
export const GAP = 24;
const LAST = GAP * 5;

// The colours of the sky at some hours. Between two of them they flow into each other.
const NIGHT = { top: '#1d2f6f', low: '#5c7cc0', fog: '#5472b2', air: ['#d3e0ff', '#46707a', 1.8], sun: ['#cfe0ff', 1.3] },
  DAWN = { top: '#7a8fe0', low: '#ffd0b0', fog: '#f7d3bd', air: ['#ffeede', '#a9a08c', 1.7], sun: ['#ffcf9a', 2] },
  NOON = { top: '#4fb4f2', low: '#e6f7ee', fog: '#cfeee0', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] },
  DUSK = { top: '#6a6fd6', low: '#ffbd8a', fog: '#f3bd9b', air: ['#ffe6d3', '#b08a7c', 1.65], sun: ['#ffae66', 2.3] };
const HOURS = [
  [0, NIGHT],
  [5.6, NIGHT],
  [6.7, DAWN],
  [8, NOON],
  [16.4, NOON],
  [18.2, DUSK],
  [19.8, NIGHT],
  [24, NIGHT],
];
export const darkness = (t) => {
  const h = (((t / 60) % 24) + 24) % 24;
  return clamp(h < 12 ? (6.9 - h) / 1.1 : (h - 18) / 1.3, 0, 1);
};

const THEMES = {
  school: {
    ground: '#83c96a',
    road: '#f0dcae',
    hills: ['#6cb868', '#7dc473', '#5fae66'],
    tall: ['oak', 'cottage', 'oak'],
    small: ['bloom', 'grass'],
  },
  beach: {
    ground: '#a9d884',
    road: '#f7e2ad',
    hills: ['#6cc0a0', '#8ccf96', '#7dc4a8'],
    tall: ['palm', 'cottage', 'palm'],
    small: ['bloom', 'grass'],
  },
  snow: {
    ground: '#f1f8ff',
    road: '#dcecf8',
    hills: ['#d3e8f6', '#e6f3fc', '#c3dff1'],
    tall: ['pine', 'icepeak', 'pine'],
    small: ['rock', 'icepeak'],
  },
  birthday: {
    ground: '#8fd36f',
    road: '#ffe0ea',
    hills: ['#8bc97a', '#a4d685', '#7dbd74'],
    tall: ['sakura', 'cottage', 'oak'],
    small: ['bloom', 'bloom'],
  },
  farm: {
    ground: '#97cf62',
    road: '#e6c98d',
    hills: ['#d9c767', '#8fc262', '#c9b659'],
    tall: ['oak', 'cottage', 'hedge'],
    small: ['grass', 'bloom'],
  },
  camping: {
    ground: '#6fb563',
    road: '#d8c290',
    hills: ['#4d9168', '#5da173', '#44845f'],
    tall: ['pine', 'oak', 'pine'],
    small: ['fern', 'rock'],
  },
};

export function buildStreet(stage, day) {
  const { low, scene, solid, glow, k } = stage,
    theme = THEMES[day],
    made = [],
    all = [],
    own = (one) => (made.push(one), one),
    snowy = day === 'snow';
  const flat = (colour, w, d, x, y, z) => {
    const m = new Mesh(own(new PlaneGeometry(w, d)), grain(own, own(new MeshStandardMaterial({ color: colour, roughness: 1 }))));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    all.push(m);
  };
  flat(theme.ground, 720, 460, LAST / 2, -0.02, -90);
  flat(theme.road, 720, 2.6, LAST / 2, 0.01, 3.1);
  const back = new Group();
  for (let i = 0; i < 26; i += 1) {
    const row = i % 2;
    low.egg(
      back,
      theme.hills[i % 3],
      [-120 + i * 15, -4, -95 - row * 30],
      [44 + odd(i) * 22, 22 + odd(i + 9) * 22 + row * 18, 30],
    );
  }
  // Clouds, a long way off.
  for (let i = 0; i < 12; i += 1)
    for (let j = 0; j < 3; j += 1)
      low.egg(back, '#ffffff', [-110 + i * 30 + j * 7, 52 + odd(i) * 22 + (j === 1 ? 2 : 0), -150], [12, j === 1 ? 8 : 5, 5]);
  bake(back, solid, glow);
  back.traverse((m) => (m.castShadow = false));
  scene.add(back);
  all.push(back);
  // Trees and houses between the places and behind them, and lamps along the road.
  const list = [],
    size = { cottage: 1.5, hedge: 1.1, icepeak: 1, palm: 1.4, sakura: 1.5 };
  for (let i = -1; i < 7; i += 1)
    for (let j = 0; j < 3; j += 1) {
      const id = theme.tall[(i + j + 3) % 3],
        x = i * GAP + GAP / 2 - 4.4 + j * 4.4;
      list.push([id, x, -4.4 - (j % 2) * 2.4, (size[id] ?? 1.35) * (0.85 + odd(i * 5 + j) * 0.3), i * 7 + j]);
    }
  for (let i = 0; i < 34; i += 1)
    list.push([theme.tall[i % 3], -36 + i * 6 + odd(i) * 3, -17 - odd(i * 3 + 1) * 26, 1.3 + odd(i + 4) * 0.5, i + 90]);
  for (let i = 0; i < 36; i += 1)
    list.push([theme.small[i % 2], -30 + i * 5.4 + odd(i) * 2, i % 2 ? 5.1 : 1.6, 0.4 + odd(i + 2) * 0.15, i + 200]);
  // On a tall screen he sees far more of the ground in front.
  for (let i = 0; i < 44; i += 1)
    list.push([theme.small[(i + 1) % 2], -30 + i * 4.3 + odd(i) * 2, 6.6 + odd(i + 9) * 8, 0.5 + odd(i) * 0.25, i + 300]);
  // Nothing small may stand in front of a place.
  all.push(
    ...plant(
      stage,
      list.filter(([, x, z]) => z < 0 || z > 6 || Math.abs(x - Math.round(x / GAP) * GAP) > 5.4),
    ),
  );
  const posts = new Group();
  for (let i = -1; i < 6; i += 1) {
    const x = (i + 0.5) * GAP;
    low.limb(posts, '#37405c', [x, 0, 1.4], [x, 3, 1.4], 0.08);
    const bulb = k.ball(posts, 0.3, '#ffe9a0', x, 3.2, 1.4);
    bulb.userData.blink = bulb.userData.lamp = true;
    if (snowy) low.egg(posts, '#ffffff', [x, 3.48, 1.4], [0.5, 0.16, 0.5]);
  }
  bake(posts, solid, glow);
  scene.add(posts);
  all.push(posts);
  return {
    posts,
    leave() {
      all.forEach((one) => {
        unbake(one);
        one.removeFromParent();
      });
      made.forEach((one) => one.dispose());
    },
  };
}

// The sky. `at(t, x)` paints the hour of the day; the sun and the moon cross over the place that is looked at.
export function createHeaven(stage) {
  const { scene, own, camera } = stage,
    canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const g = canvas.getContext('2d'),
    map = own(new CanvasTexture(canvas)),
    c1 = new Color(),
    c2 = new Color(),
    mix = (a, b, e) => `#${c1.set(a).lerp(c2.set(b), e).getHexString()}`,
    ball = own(new SphereGeometry(1, 24, 16)),
    sun = new Mesh(ball, own(new MeshBasicMaterial({ color: '#ffe04a', fog: false }))),
    halo = new Mesh(
      ball,
      own(new MeshBasicMaterial({ color: '#fff0a0', fog: false, transparent: true, opacity: 0.35, depthWrite: false })),
    ),
    moon = new Mesh(ball, own(new MeshBasicMaterial({ color: '#fff6da', fog: false }))),
    twinkle = own(new MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0, depthWrite: false })),
    stars = own(new InstancedMesh(ball, twinkle, 60)),
    // Everything that is lit at night uses this one paint, and every window this other one.
    lit = own(new MeshBasicMaterial({ color: '#ffe9a0' })),
    view = own(new MeshBasicMaterial({ color: '#9fdcff' }));
  map.colorSpace = SRGBColorSpace;
  for (let i = 0; i < 60; i += 1) {
    const size = 0.25 + odd(i + 80) * 0.4;
    stars.setMatrixAt(i, new Matrix4().makeScale(size, size, size).setPosition((odd(i) - 0.5) * 230, 26 + odd(i + 40) * 74, 0));
  }
  stars.frustumCulled = false;
  scene.add(sun, halo, moon, stars);
  let painted = null;
  const heaven = {
    lit,
    view,
    dark: 0,
    at(t) {
      const min = ((t % 1440) + 1440) % 1440,
        h = min / 60;
      const place = (body, across, high) => {
        const a = clamp(across, -0.1, 1.1) * Math.PI;
        body.position.set(
          camera.position.x - Math.cos(a) * 74 * Math.min(1.1, camera.aspect),
          -14 + Math.sin(a) * high,
          camera.position.z - 175,
        );
      };
      place(sun, (h - 6) / 13, 82);
      halo.position.copy(sun.position);
      sun.scale.setScalar(7);
      halo.scale.setScalar(9.6);
      sun.visible = halo.visible = h > 5.4 && h < 19.6;
      place(moon, ((h + 5.2) % 24) / 11.6, 78);
      moon.scale.setScalar(6);
      moon.visible = !sun.visible || heaven.dark > 0.3;
      stars.position.set(camera.position.x, 0, camera.position.z - 185);
      if (painted !== null && Math.abs(painted - min) < 2) return;
      painted = min;
      let i = 0;
      while (i < HOURS.length - 2 && h > HOURS[i + 1][0]) i += 1;
      const [h0, a] = HOURS[i],
        [h1, b] = HOURS[i + 1],
        e = smooth(clamp((h - h0) / (h1 - h0), 0, 1)),
        paint = g.createLinearGradient(0, 0, 0, 256),
        fog = mix(a.fog, b.fog, e);
      paint.addColorStop(0, mix(a.top, b.top, e));
      paint.addColorStop(0.62, mix(a.low, b.low, e));
      paint.addColorStop(1, fog);
      g.fillStyle = paint;
      g.fillRect(0, 0, 4, 256);
      map.needsUpdate = true;
      scene.background = map;
      scene.fog.color.set(fog);
      stage.light3(
        [mix(a.air[0], b.air[0], e), mix(a.air[1], b.air[1], e), lerp(a.air[2], b.air[2], e)],
        [mix(a.sun[0], b.sun[0], e), lerp(a.sun[1], b.sun[1], e)],
      );
      heaven.dark = darkness(min);
      twinkle.opacity = heaven.dark;
      stars.visible = heaven.dark > 0.02;
      lit.color.set(mix('#c9c2ae', '#ffe58a', heaven.dark));
      view.color.set(mix(a.top, b.top, e)).lerp(c2.set('#ffffff'), 0.35 * (1 - heaven.dark));
    },
    // The lamps and windows of something that has just been built.
    light(group) {
      group.traverse((m) => {
        if (!m.isMesh || !m.userData.blink) return;
        if (m.userData.lamp) m.material = lit;
        else if (m.userData.sky) m.material = view;
        m.castShadow = false;
      });
      return group;
    },
  };
  return heaven;
}
