import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  Group,
  HemisphereLight,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { calmSharpness } from '../../shared/graphics.js';
import { brightRoom, glossy } from '../../shared/polish.js';
import { questKit } from '../worldquest/questKit.js';
import { MARKS, faceCorners, facePoints } from './faceMap.js';
import { PAPER, paintOf } from './facePaint.js';
import { REST, newReader, sameOrder } from './faceMood.js';
import { buildFood, buildMask, headShade } from './masks.js';

const MANY = 90, // sparks
  FOV = 63, // the camera that the tracker has in mind
  mixName = (mix) => Object.values(mix).join('-');

const FRAME = `
  varying vec2 vFrame;
  void main() { vFrame = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`;
const PLAIN = `
  uniform sampler2D frame; uniform vec2 from; uniform vec2 part;
  varying vec2 vFrame;
  void main() { gl_FragColor = vec4(texture2D(frame, from + vFrame * part).rgb, 1.0);
    #include <colorspace_fragment>
  }`;
const ON_SKIN = `
  attribute vec2 paper; attribute vec2 place;
  varying vec2 vPaper; varying vec2 vPlace;
  void main() { vPaper = paper; vPlace = place; gl_Position = vec4(position, 1.0); }`;
// The light and shade of his own skin stay in the paint, so it looks like paint and not like a sticker.
const PAINT = `
  uniform sampler2D frame; uniform sampler2D paint; uniform float skin; uniform float much;
  varying vec2 vPaper; varying vec2 vPlace;
  void main() {
    vec3 own = texture2D(frame, vPlace).rgb;
    vec4 p = texture2D(paint, vPaper);
    float light = clamp(dot(own, vec3(0.2126, 0.7152, 0.0722)) / max(skin, 0.015), 0.0, 2.2);
    vec3 made = p.rgb * (0.3 + 0.62 * light);
    gl_FragColor = vec4(mix(own, made, p.a * much), 1.0);
    #include <colorspace_fragment>
  }`;

// The mirror: the picture of the camera, the paint on his skin, and the mask on his head. The canvas is turned round by the
// page (scaleX(-1)), so in here left is left as the camera sees it.
export function createMirror(canvas, { reduced = false, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  let ratio = calmSharpness();
  renderer.setPixelRatio(ratio);
  const k = questKit(),
    own = [],
    keep = (thing) => (own.push(thing), thing),
    solid = keep(glossy({ roughness: 0.62, clearcoat: 0.42, clearcoatRoughness: 0.35 }, true)),
    glow = keep(new MeshBasicMaterial({ vertexColors: true }));

  // ---- the head, in the space of the tracker: centimetres in front of the camera ----
  const scene = new Scene(),
    camera = new PerspectiveCamera(FOV, 1, 1, 1000),
    air = new HemisphereLight('#ffffff', '#d9c3b4', 1.7),
    sun = new DirectionalLight('#fff3df', 2.1),
    rim = new DirectionalLight('#cfe4ff', 0.9);
  sun.position.set(-3, 6, 7);
  rim.position.set(5, 3, -4);
  scene.add(air, sun, rim);
  keep(brightRoom(renderer, scene, air, 0.35));

  // ---- the picture and the paint ----
  const back = new Scene(),
    flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    frame = keep(new Texture());
  frame.colorSpace = SRGBColorSpace;
  frame.minFilter = frame.magFilter = LinearFilter;
  frame.generateMipmaps = false;
  const wall = new Mesh(
    keep(new PlaneGeometry(2, 2)),
    keep(
      new ShaderMaterial({
        vertexShader: FRAME,
        fragmentShader: PLAIN,
        depthWrite: false,
        depthTest: false,
        uniforms: { frame: { value: frame }, from: { value: new Vector2() }, part: { value: new Vector2(1, 1) } },
      }),
    ),
  );
  wall.frustumCulled = false;
  wall.renderOrder = -1;
  back.add(wall);
  const map = facePoints(),
    corners = faceCorners(),
    paper = new Float32Array(MARKS * 2);
  for (let i = 0; i < MARKS; i += 1) {
    paper[i * 2] = (map[i * 3] - PAPER.left) / PAPER.wide;
    paper[i * 2 + 1] = (map[i * 3 + 1] - PAPER.bottom) / PAPER.high;
  }
  const shadeShape = keep(new BufferGeometry());
  shadeShape.setAttribute(
    'position',
    new BufferAttribute(
      map.map((v) => v / 10),
      3,
    ),
  );
  shadeShape.setIndex(new BufferAttribute(corners, 1));
  const shadePaint = keep(new MeshBasicMaterial({ colorWrite: false }));

  // ---- in front of everything, in dots of the page ----
  const front = new Scene(),
    lens = new OrthographicCamera(0, 1, 1, 0, -500, 500);
  front.add(new AmbientLight('#ffffff', 1.5));
  const lamp = new DirectionalLight('#fff4e0', 2.4);
  lamp.position.set(-2, 5, 6);
  front.add(lamp);
  const bits = new InstancedMesh(keep(new SphereGeometry(1, 10, 8)), keep(new MeshBasicMaterial()), MANY),
    spark = Array.from({ length: MANY }, () => ({ t: 1, life: 1, x: 0, y: 0, vx: 0, vy: 0, r: 0, fall: 1 }));
  bits.frustumCulled = false;
  front.add(bits);

  const size = { width: 1, height: 1 },
    crop = { fw: 640, fh: 480, x: 0, y: 0, w: 640, h: 480 },
    aim = [0.5, 0.5];
  function fit() {
    // The picture fills the mirror; what sticks out is cut off, but never his face: that is kept above the buttons.
    const s = Math.max(size.width / crop.fw, size.height / crop.fh);
    crop.w = size.width / s;
    crop.h = size.height / s;
    crop.x = Math.min(crop.fw - crop.w, Math.max(0, aim[0] * crop.fw - crop.w / 2));
    crop.y = Math.min(crop.fh - crop.h, Math.max(0, aim[1] * crop.fh - crop.h * 0.46));
    camera.aspect = crop.fw / crop.fh;
    camera.setViewOffset(crop.fw, crop.fh, crop.x, crop.y, crop.w, crop.h);
    // A picture on the graphics chip is counted from the bottom.
    wall.material.uniforms.from.value.set(crop.x / crop.fw, 1 - (crop.y + crop.h) / crop.fh);
    wall.material.uniforms.part.value.set(crop.w / crop.fw, crop.h / crop.fh);
    lens.right = size.width;
    lens.top = size.height;
    lens.updateProjectionMatrix();
  }
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    size.width = Math.max(1, Math.round(box?.width ?? 1));
    size.height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(size.width, size.height, false);
    if (toy) Object.assign(crop, { fw: size.width, fh: size.height });
    fit();
  };

  // ---- two people at most ----
  const paints = new Map(),
    masks = new Map();
  const paintFor = (mix) => {
    const id = `${mix.paint}-${mix.colour}`;
    if (!paints.has(id)) paints.set(id, keep(paintOf(mix.paint, mix.colour)));
    return paints.get(id);
  };
  let toy = false;
  // Every person has masks of their own, so that two lions can look two ways.
  const maskFor = (n, mix) => {
    const id = `${n}-${toy}-${mixName(mix)}`;
    if (!masks.has(id)) {
      if (masks.size > 9) {
        const [old, mask] = [...masks].find(([, one]) => !one.group.parent) ?? [];
        if (old) {
          mask.dispose();
          masks.delete(old);
        }
      }
      masks.set(id, buildMask(k, mix, { solid, glow, toy }));
    }
    return masks.get(id);
  };
  const people = [0, 1].map((n) => {
    const head = new Group(),
      inner = new Group(),
      shape = keep(new BufferGeometry()),
      at = new BufferAttribute(new Float32Array(MARKS * 3), 3).setUsage(DynamicDrawUsage),
      place = new BufferAttribute(new Float32Array(MARKS * 2), 2).setUsage(DynamicDrawUsage),
      uniforms = { frame: { value: frame }, paint: { value: null }, skin: { value: 0.2 }, much: { value: 1 } };
    shape.setAttribute('position', at);
    shape.setAttribute('place', place);
    shape.setAttribute('paper', new BufferAttribute(paper, 2));
    shape.setIndex(new BufferAttribute(corners, 1));
    const skin = new Mesh(shape, keep(new ShaderMaterial({ vertexShader: ON_SKIN, fragmentShader: PAINT, uniforms })));
    skin.frustumCulled = false;
    back.add(skin);
    inner.scale.setScalar(10);
    const hide = new Mesh(shadeShape, shadePaint),
      round = headShade();
    hide.scale.setScalar(0.985);
    hide.renderOrder = round.renderOrder = -2;
    own.push(round.geometry, round.material);
    inner.add(hide, round);
    head.add(inner);
    scene.add(head);
    head.visible = skin.visible = false;
    return {
      n,
      head,
      inner,
      skin,
      at,
      place,
      uniforms,
      hides: [hide, round],
      mix: null,
      mask: null,
      seen: 0,
      there: false,
      pop: 1,
      mood: { ...REST },
      read: newReader(),
      spot: null,
      mouth: [0, 0],
      wide: 100,
    };
  });
  function wear(n, mix) {
    const one = people[n],
      name = mixName(mix);
    if (one.mix === name && one.toy === toy) return;
    one.mask?.group.removeFromParent();
    one.mix = name;
    one.worn = mix;
    one.toy = toy;
    one.mask = maskFor(n, mix);
    one.inner.add(one.mask.group);
    one.uniforms.paint.value = paintFor(mix);
    one.pop = reduced ? 1 : 0;
  }

  // ---- what the tracker has found ----
  const m4 = new Matrix4(),
    p = new Vector3(),
    q = new Quaternion(),
    s3 = new Vector3(),
    turn = new Euler();
  const glass = document.createElement('canvas');
  glass.width = 40;
  glass.height = 30;
  const look = glass.getContext('2d', { willReadFrequently: true });
  let measured = -1e9;
  function measure(picture, faces, at) {
    if (at - measured < 350) return;
    measured = at;
    try {
      look.drawImage(picture, 0, 0, 40, 30);
      const dots = look.getImageData(0, 0, 40, 30).data;
      let room = 0;
      for (let i = 0; i < dots.length; i += 16) room += (dots[i] * 0.2126 + dots[i + 1] * 0.7152 + dots[i + 2] * 0.0722) / 255;
      room /= dots.length / 16;
      faces.forEach((face, i) => {
        if (!face) return;
        let sum = 0;
        for (const mark of [50, 280, 151, 101, 330]) {
          const x = Math.min(39, Math.max(0, Math.floor(face.marks[mark].x * 40))),
            y = Math.min(29, Math.max(0, Math.floor(face.marks[mark].y * 30))),
            d = (y * 40 + x) * 4;
          sum += (dots[d] / 255) ** 2.2 * 0.2126 + (dots[d + 1] / 255) ** 2.2 * 0.7152 + (dots[d + 2] / 255) ** 2.2 * 0.0722;
        }
        people[i].uniforms.skin.value += (sum / 5 - people[i].uniforms.skin.value) * 0.5;
      });
      // In a dark room the mask is not brighter than he is.
      light = Math.min(1.08, Math.max(0.5, 0.45 + room * 1.1));
    } catch {
      // Then the light stays as it is.
    }
  }
  let light = 1;
  const shows = (n, there) => {
    const one = people[n];
    if (there && !one.there) one.read = newReader();
    one.there = there;
    one.head.visible = there && Boolean(one.mask);
    one.skin.visible = one.head.visible && !toy;
  };
  // Slowly goes with him when he sits low or to the side. A photo is put right at once.
  function follow(faces, now) {
    let moved = false;
    for (const [i, side] of [
      [0, 'x'],
      [1, 'y'],
    ]) {
      const to = faces.length ? faces.reduce((sum, { marks }) => sum + marks[1][side], 0) / faces.length : aim[i],
        off = to - aim[i];
      if (Math.abs(off) < (now ? 0.002 : 0.04)) continue;
      aim[i] += now ? off : off * 0.06;
      moved = true;
    }
    if (moved) fit();
  }
  // `picture` and `faces` belong together: the mask is drawn on the very picture in which it was measured.
  function see(picture, faces, at) {
    const fw = picture.videoWidth || picture.naturalWidth || picture.width,
      fh = picture.videoHeight || picture.naturalHeight || picture.height;
    if (fw !== crop.fw || fh !== crop.fh) {
      Object.assign(crop, { fw, fh });
      // three.js asks a film for its width on the page, and that is nothing.
      if (picture.videoWidth) Object.assign(picture, { width: fw, height: fh });
      // The old picture had another size on the graphics chip.
      frame.dispose();
      fit();
    }
    frame.image = picture;
    frame.needsUpdate = true;
    const order = sameOrder(
      people.map((one) => (at - one.seen < 1500 ? one.spot : null)),
      faces.map(({ marks }) => [marks[1].x, marks[1].y]),
    );
    const found = order.map((i) => (i === null ? null : faces[i]));
    measure(picture, found, at);
    follow(found.filter(Boolean), !picture.videoWidth);
    found.forEach((face, n) => {
      const one = people[n];
      if (!face) {
        // Lost for a blink: the mask waits a moment before it goes.
        if (one.there && at - one.seen > 350) shows(n, false);
        return;
      }
      const fresh = !one.there;
      one.seen = at;
      one.spot = [face.marks[1].x, face.marks[1].y];
      m4.fromArray(face.matrix).decompose(p, q, s3);
      // Quick when he moves, calm when he keeps still: nothing trembles.
      const moved = fresh ? 1 : Math.min(1, 0.35 + p.distanceTo(one.head.position) * 0.5 + one.head.quaternion.angleTo(q) * 6);
      one.head.position.lerp(p, moved);
      one.head.quaternion.slerp(q, moved);
      one.head.scale.lerp(s3, moved);
      turn.setFromQuaternion(q, 'YXZ');
      shows(n, true);
      one.mood = one.read(face.shapes, { yaw: -turn.y, pitch: turn.x, roll: -turn.z }, at);
      const { array } = one.at,
        places = one.place.array;
      for (let i = 0; i < MARKS; i += 1) {
        const { x, y, z } = face.marks[i];
        array[i * 3] = ((x * fw - crop.x) / crop.w) * 2 - 1;
        array[i * 3 + 1] = 1 - ((y * fh - crop.y) / crop.h) * 2;
        array[i * 3 + 2] = Math.max(-0.9, Math.min(0.9, z * 0.8));
        places[i * 2] = x;
        places[i * 2 + 1] = 1 - y;
      }
      one.at.needsUpdate = one.place.needsUpdate = true;
      const dots = (i) => [((array[i * 3] + 1) / 2) * size.width, ((array[i * 3 + 1] + 1) / 2) * size.height],
        [ax, ay] = dots(13),
        [bx, by] = dots(14),
        [lx, ly] = dots(234),
        [rx, ry] = dots(454);
      one.mouth = [(ax + bx) / 2, (ay + by) / 2];
      one.wide = Math.hypot(lx - rx, ly - ry);
    });
  }

  // ---- without a camera: a toy head that follows his finger ----
  const steer = { x: 0, y: 0, down: false, mood: null };
  function toyNow(dt, clock) {
    const one = people[0],
      far = 38 * Math.max(1, (size.height / size.width) * 0.86),
      high = Math.tan((FOV * Math.PI) / 360) * far,
      wide = (high * size.width) / size.height,
      e = 1 - Math.exp(-dt * 9);
    p.set(steer.x * Math.max(0, wide - 9), steer.y * Math.max(0, high - 15) - 1, -far);
    const before = one.head.position.x;
    one.head.position.lerp(p, one.there ? e : 1);
    one.head.scale.setScalar(1);
    const went = Math.max(-0.5, Math.min(0.5, (p.x - before) * 0.05)),
      asked = steer.mood ?? {},
      idle = reduced ? 0 : Math.sin(clock * 0.9) * 0.06;
    turn.set(-steer.y * 0.18, went + idle + -(asked.yaw ?? 0), went * -0.3 - (asked.roll ?? 0), 'YXZ');
    one.head.quaternion.slerp(q.setFromEuler(turn), e);
    shows(0, true);
    shows(1, false);
    const blink = !reduced && clock % 4.3 < 0.13 ? 1 : 0;
    one.mood = { ...REST, mouth: steer.down ? 0.9 : 0, shut: blink, smile: 0.4, yaw: went, ...asked };
    const spot = new Vector3(0, -4.4, 6.4).applyQuaternion(one.head.quaternion).add(one.head.position).project(camera);
    one.mouth = [((spot.x + 1) / 2) * size.width, ((spot.y + 1) / 2) * size.height];
    one.wide = ((16 / wide) * size.width) / 2;
  }
  function setToy(on) {
    toy = on;
    wall.visible = !on;
    for (const one of people) {
      one.hides.forEach((mesh) => {
        mesh.visible = !on;
      });
      shows(one.n, false);
      one.mask?.group.removeFromParent();
      one.mix = one.mask = null;
    }
    resize();
  }

  // ---- food and sparks ----
  const foods = new Set(),
    tint = new Color(),
    still = new Quaternion(),
    pool = new Map(),
    signs = new Map();
  const signOf = (text) => {
    if (!signs.has(text)) {
      const sheet = document.createElement('canvas');
      sheet.width = sheet.height = 160;
      const c = sheet.getContext('2d');
      // The page turns the mirror round, so the number is written backwards.
      c.translate(160, 0);
      c.scale(-1, 1);
      c.font = '900 92px "Baloo 2", "Trebuchet MS", system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#7a3d12';
      c.fillText(text, 80, 88);
      const map2 = keep(new CanvasTexture(sheet));
      map2.colorSpace = SRGBColorSpace;
      signs.set(text, keep(new MeshBasicMaterial({ map: map2, transparent: true })));
    }
    return signs.get(text);
  };
  const board = keep(new PlaneGeometry(1.02, 1.02));
  function drop(what) {
    const number = typeof what === 'number',
      id = number ? 'biscuit' : what,
      body = pool.get(id)?.pop() ?? buildFood(k, id, solid, glow),
      g = new Group();
    g.add(body);
    if (number) {
      const sign = new Mesh(board, signOf(String(what)));
      sign.position.z = 0.24;
      g.add(sign);
    }
    front.add(g);
    const one = { g, body, id };
    foods.add(one);
    return {
      // x and y in dots, y from the bottom; `big` is how many dots it is wide.
      at(x, y, big, spin = 0, lean = 0) {
        g.position.set(x, y, 0);
        g.rotation.set(lean, number ? Math.sin(spin) * 0.35 : spin, number ? 0 : Math.sin(spin * 0.7) * 0.2);
        g.scale.setScalar(Math.max(0.001, big / 1.25));
      },
      gone() {
        if (!foods.delete(one)) return;
        g.removeFromParent();
        body.removeFromParent();
        pool.set(id, [...(pool.get(id) ?? []), body]);
      },
    };
  }
  let nextBit = 0;
  function burst(
    [x, y],
    n = 24,
    { colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e', '#ffffff'], speed = 420, r = 7, life = 0.9, fall = 700 } = {},
  ) {
    for (let i = 0; i < (reduced ? Math.min(5, n) : n); i += 1) {
      const a = Math.random() * Math.PI * 2,
        v = speed * (0.35 + Math.random() * 0.65);
      Object.assign(spark[nextBit], {
        t: 0,
        life: life * (0.7 + Math.random() * 0.5),
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + speed * 0.3,
        r: r * (0.6 + Math.random() * 0.8),
        fall,
      });
      bits.setColorAt(nextBit, tint.set(colours[i % colours.length]));
      nextBit = (nextBit + 1) % MANY;
    }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }

  // ---- one picture ----
  let clock = 0,
    slow = 0,
    count = 0;
  function draw(dt) {
    clock += dt;
    if (toy) toyNow(dt, clock);
    for (const one of people) {
      if (!one.mask || !one.there) continue;
      one.pop = Math.min(1, one.pop + dt * 3.2);
      // A new mask jumps on with a little bounce.
      const t = one.pop,
        bounce = t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
      one.mask.group.scale.setScalar(Math.max(0.05, bounce));
      one.uniforms.much.value = Math.min(1, t * 1.6);
      one.mask.move(one.mood, dt, reduced);
    }
    sun.intensity = 2.1 * light;
    rim.intensity = 0.9 * light;
    air.intensity = 1.7 * light;
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.vy -= b.fall * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      m4.compose(p.set(b.x, b.y, 60), still, s3.setScalar(left > 0 ? b.r * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
    renderer.clear();
    if (!toy && frame.image) renderer.render(back, flat);
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(front, lens);
  }
  // A slow tablet gets a softer picture.
  function tired(seconds) {
    count += 1;
    slow += seconds;
    if (count < 50) return;
    if (slow / count > 0.024 && ratio > 0.8) {
      ratio = Math.max(0.8, ratio * 0.82);
      renderer.setPixelRatio(ratio);
      resize();
    }
    count = slow = 0;
  }
  // A photo as he sees it: turned round, at most `most` dots long. `behind` paints the room when there is no camera.
  function photo(most = 1100, behind = null) {
    draw(0);
    const s = Math.min(1, most / Math.max(canvas.width, canvas.height)),
      sheet = document.createElement('canvas');
    sheet.width = Math.round(canvas.width * s);
    sheet.height = Math.round(canvas.height * s);
    const c = sheet.getContext('2d');
    if (toy) behind?.(c, sheet.width, sheet.height);
    c.translate(sheet.width, 0);
    c.scale(-1, 1);
    c.drawImage(canvas, 0, 0, sheet.width, sheet.height);
    return sheet;
  }

  // A small picture of a creature of his own, as a toy.
  function portrait(mix, dots = 150) {
    const was = { toy, mood: steer.mood, x: steer.x, y: steer.y, worn: people.map(({ worn }) => worn) },
      wide = size.width / size.height;
    setToy(true);
    wear(0, mix);
    Object.assign(steer, { x: 0, y: -0.1, mood: { smile: 0.5 } });
    people[0].pop = 1;
    for (let i = 0; i < 24; i += 1) draw(0.05);
    const sheet = photo(700),
      side = Math.min(sheet.width, sheet.height) * (wide > 1 ? 0.7 : 1),
      small = document.createElement('canvas');
    small.width = small.height = dots;
    small
      .getContext('2d')
      .drawImage(sheet, (sheet.width - side) / 2, (sheet.height - side) / 2 - side * 0.03, side, side, 0, 0, dots, dots);
    Object.assign(steer, { x: was.x, y: was.y, mood: was.mood });
    setToy(was.toy);
    was.worn.forEach((worn, n) => worn && wear(n, worn));
    people.forEach((one) => {
      one.pop = 1;
    });
    return small.toDataURL('image/webp', 0.9);
  }

  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  return {
    wear,
    see,
    draw,
    tired,
    photo,
    drop,
    burst,
    steer,
    setToy,
    size,
    studio: { scene, camera, k, solid, glow, renderer }, // for scripts/face-pictures
    portrait,
    // What he is doing now: [{ there, mood, mouth: [x, y], wide }], in dots from the bottom left of the camera's picture.
    people: () => people.map(({ there, mood, mouth, wide }) => ({ there, mood, mouth, wide })),
    dispose() {
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      masks.forEach((mask) => mask.dispose());
      const bodies = [...foods].map(({ body }) => body).concat([...pool.values()].flat());
      bodies.forEach((body) => body.traverse((node) => node.userData.baked && node.geometry.dispose()));
      bits.dispose();
      own.forEach((thing) => thing.dispose());
      k.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
