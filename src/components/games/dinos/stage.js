import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { calmSharpness, isLightDevice, learnSharp, sharpness } from '../../shared/graphics.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { glossy, brightRoom } from '../../shared/polish.js';

export const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, low, high) => Math.min(high, Math.max(low, v)),
  smooth = (t) => t * t * (3 - 2 * t),
  odd = (n) => {
    const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  };

// Morning, sunset and moonlight.
export const SKIES = Object.freeze({
  day: { top: '#4fb4f2', low: '#e6f7ee', fog: '#cfeee0', air: ['#ffffff', '#a8cf8d', 1.75], sun: ['#fff1cf', 2.5] },
  sunset: { top: '#6a6fd6', low: '#ffc89a', fog: '#f6c7a4', air: ['#ffe9d8', '#b98f7a', 1.6], sun: ['#ffb56b', 2.5] },
  night: { top: '#1d2f6f', low: '#5f83c4', fog: '#4e70ad', air: ['#c9dcff', '#3f6a6a', 1.75], sun: ['#cfe0ff', 1.7] },
});

// The camera, the light, the sparks and the clock that every dinosaur world shares.
// `tick(dt, clock)` is called before each picture; `camera` is moved there.
// `calm`: hardly anything moves, like on a board. Then it is sharp and glossy on every tablet, and may take a little longer.
export function createStage(canvas, { reduced = false, onLost, tick, reach = 20, calm = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    weak = isLightDevice(),
    light = weak && !calm,
    finest = calmSharpness(),
    lowest = calm ? 1 : 0.6,
    size = { width: 1, height: 1 },
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  let ratio = calm ? finest : sharpness(1.75),
    settledRatio = false, // it was too much once, so it does not try again
    alive = true,
    raf = 0,
    before = performance.now(),
    frames = 0,
    slow = 0,
    clock = 0;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = PCFShadowMap;
  const k = questKit(),
    low = questKit({ low: true }),
    solid = own(glossy({}, calm)),
    glow = own(new MeshBasicMaterial({ vertexColors: true })),
    scene = new Scene(),
    camera = new PerspectiveCamera(42, 1, 0.3, 460),
    air = new HemisphereLight('#ffffff', '#a8cf8d', 1.75),
    sun = new DirectionalLight('#fff1cf', 2.5);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 100 });
  scene.fog = new Fog('#cfeee0', 70, 230);
  scene.add(air, sun, sun.target);
  own(brightRoom(renderer, scene, air));

  // The light of a place: the air above and below, and the sun.
  function light3([above, below, much], [colour, strong]) {
    air.color.set(above);
    air.groundColor.set(below);
    air.intensity = much;
    sun.color.set(colour);
    sun.intensity = strong;
  }
  const skies = new Map();
  // A world may bring a sky of its own.
  function sky(name, one = SKIES[name]) {
    if (!skies.has(name)) {
      const c = document.createElement('canvas');
      c.width = 8;
      c.height = 512;
      const g = c.getContext('2d'),
        paint = g.createLinearGradient(0, 0, 0, 512);
      paint.addColorStop(0, one.top);
      paint.addColorStop(0.62, one.low);
      paint.addColorStop(1, one.fog);
      g.fillStyle = paint;
      g.fillRect(0, 0, 8, 512);
      const map = own(new CanvasTexture(c));
      map.colorSpace = SRGBColorSpace;
      skies.set(name, map);
    }
    scene.background = skies.get(name);
    scene.fog.color.set(one.fog);
    light3(one.air, one.sun);
  }
  sky('day');

  // ---- sparks, dust, splashes and hearts ----------------------------------------------------
  const N = 220,
    bits = new InstancedMesh(own(new SphereGeometry(0.13, 10, 8)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 })),
    tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  let nextSpark = 0;
  bits.frustumCulled = false;
  scene.add(bits);
  const PARTY = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'];
  function burst(p, n, { speed = 5, colours = PARTY, life = 0.9, size: big = 1, fall = 9, up = 1.3 } = {}) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = big * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random());
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, still, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    size.width = Math.max(1, Math.round(box?.width ?? 1));
    size.height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
  };
  const frame = (at) => {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const gone = (at - before) / 1000,
      dt = Math.min(0.05, Math.max(0, gone));
    before = at;
    clock += dt;
    // A slow tablet gets a softer picture, never a jerky one.
    if (gone > 0.0001 && gone < 0.4) {
      frames += 1;
      slow += gone;
      if (frames === 60) {
        const each = slow / 60;
        if (each > (calm ? 1 / 24 : 1 / 36) && ratio > lowest) {
          ratio = Math.max(lowest, ratio * 0.82);
          settledRatio = true;
          if (ratio < 0.85) renderer.shadowMap.enabled = sun.castShadow = false;
          renderer.setPixelRatio(ratio);
          resize();
          learnSharp(calm ? 1 : ratio);
        } else if (weak && !calm && !settledRatio && each < 1 / 50 && ratio < finest) {
          // A small tablet that keeps up easily gets a sharper picture.
          ratio = Math.min(finest, ratio + 0.25);
          renderer.setPixelRatio(ratio);
          resize();
          learnSharp(ratio);
        }
        frames = 0;
        slow = 0;
      }
    }
    tick(dt, clock);
    sparks(dt);
    renderer.render(scene, camera);
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  raf = requestAnimationFrame(frame);

  // The camera glides to a new place when `key` changes, and follows closely when it does not.
  const view = { p: new Vector3(), l: new Vector3(), p0: new Vector3(), l0: new Vector3(), t: 1, key: '' };
  function look(key, wantP, wantL, dt, { seconds = 1.4, lift = 2 } = {}) {
    if (key !== view.key) {
      view.p0.copy(view.p);
      view.l0.copy(view.l);
      view.t = view.key ? 0 : 1;
      view.key = key;
    }
    view.t = Math.min(1, view.t + dt / (reduced ? 0.01 : seconds));
    const e = smooth(view.t);
    view.p.lerpVectors(view.p0, wantP, e);
    view.l.lerpVectors(view.l0, wantL, e);
    if (e < 1) view.p.y += Math.sin(e * Math.PI) * lift;
    camera.position.copy(view.p);
    camera.lookAt(view.l);
    camera.updateMatrixWorld();
  }
  return {
    renderer,
    scene,
    camera,
    k,
    low,
    solid,
    glow,
    own,
    light,
    reduced,
    size,
    burst,
    sky,
    light3,
    look,
    settled: () => view.t >= 1,
    ratio: () => ratio,
    clock: () => clock,
    // Where the light and its shadows are looking.
    shine(mid) {
      sun.target.position.copy(mid);
      sun.position.set(mid.x - 14, 30, mid.z + 16);
      sun.target.updateMatrixWorld();
    },
    project(p) {
      const q = p.clone().project(camera);
      return { x: ((q.x + 1) / 2) * size.width, y: ((1 - q.y) / 2) * size.height, ok: q.z < 1 };
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
        node.skeleton?.dispose();
      });
      owned.forEach((one) => one.dispose());
      bits.dispose();
      sun.shadow.map?.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
      // The browser may only keep a few pictures at a time. This one is given back at once.
      renderer.forceContextLoss();
    },
  };
}

// The nearest the camera can stand with every point still in the free part of the screen.
// `free` is how much of the bottom, top and right the buttons take (0 to 1).
const scout = new PerspectiveCamera(),
  spare = new Vector3();
export function fitView({ points, mid, way, lean, fov = 42, aspect, free = {}, from = 8, to = 120 }) {
  const { bottom = 0.03, top = 0.04, right = 0.02, left = 0.015 } = free,
    low0 = -1 + bottom * 2,
    high0 = 1 - top * 2,
    left0 = -1 + left * 2,
    right0 = 1 - right * 2,
    p = new Vector3(),
    look = new Vector3().copy(mid),
    ahead = new Vector3(Math.sin(way) * Math.cos(lean), Math.sin(lean), Math.cos(way) * Math.cos(lean)),
    side = new Vector3(Math.cos(way), 0, -Math.sin(way)),
    up = new Vector3(-Math.sin(way) * Math.sin(lean), Math.cos(lean), -Math.cos(way) * Math.sin(lean));
  scout.fov = fov;
  scout.aspect = aspect;
  scout.updateProjectionMatrix();
  let far = from;
  for (; far < to; far += 0.5) {
    look.copy(mid);
    let behind = false; // somebody is at the camera's back: it must stand further away
    let box = null;
    for (let go = 0; go < 10; go += 1) {
      p.copy(look).addScaledVector(ahead, far);
      scout.position.copy(p);
      scout.lookAt(look);
      scout.updateMatrixWorld();
      box = [9, -9, 9, -9];
      behind = false;
      points.forEach((one) => {
        spare.copy(one).project(scout);
        if (spare.z > 1) behind = true;
        box = [Math.min(box[0], spare.x), Math.max(box[1], spare.x), Math.min(box[2], spare.y), Math.max(box[3], spare.y)];
      });
      const half = Math.tan((fov * Math.PI) / 360) * far;
      look.addScaledVector(side, ((box[0] + box[1]) / 2 - (left0 + right0) / 2) * half * aspect * 0.8);
      look.addScaledVector(up, ((box[2] + box[3]) / 2 - (low0 + high0) / 2) * half * 0.8);
    }
    // Everything must be on the screen, not only small enough for it.
    const slack = 0.03;
    if (!behind && box[0] >= left0 - slack && box[1] <= right0 + slack && box[2] >= low0 - slack && box[3] <= high0 + slack)
      break;
  }
  return { p: p.copy(look).addScaledVector(ahead, far), l: look };
}
