import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { calmSharpness } from '../../shared/graphics.js';
import { glossy } from '../../shared/polish.js';
import { questKit } from '../worldquest/questKit.js';
import { cameraPicture, lumpsOf } from './cameraPicture.js';
import { faceCorners, facePoints } from './faceMap.js';
import { REST, newReader, sameOrder } from './faceMood.js';
import { WHO } from './facesPlan.js';
import { SKINS, newLight } from './furCoat.js';
import { headAddress, openHead } from './headFile.js';
import { buildHead } from './heads.js';
import { lampOf, lift, readRoom, tooDark } from './roomLight.js';
import { buildFood } from './snacks.js';

const MANY = 90, // sparks
  FOV = 63; // the camera that the tracker has in mind
const PLAIN = new Color(1, 1, 1);

// The mirror: the picture of the camera, and what he wears on his head. The canvas is turned round by the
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
    light = newLight(),
    full = Object.fromEntries(['sun', 'sky', 'ground', 'rim'].map((name) => [name, light[name].value.clone()]));

  // ---- the picture ----
  const back = new Scene(),
    flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    film = cameraPicture(keep),
    { wall } = film;
  back.add(wall);
  // His own face and neck, never drawn, but they hide what is behind them: the far side of a hat, or of a beard.
  const shadeShape = keep(new BufferGeometry()),
    shadePaint = keep(new MeshBasicMaterial({ colorWrite: false })),
    roundShape = keep(new SphereGeometry(1, 24, 18)),
    neckShape = keep(new CylinderGeometry(0.42, 0.52, 1.6, 20));
  shadeShape.setAttribute(
    'position',
    new BufferAttribute(
      facePoints().map((v) => v / 10),
      3,
    ),
  );
  shadeShape.setIndex(new BufferAttribute(faceCorners(), 1));

  // ---- in front of everything, in dots of the page ----
  const front = new Scene(),
    lens = new OrthographicCamera(0, 1, 1, 0, -500, 500);
  front.add(new AmbientLight('#ffffff', 1.5));
  const spot = new DirectionalLight('#fff4e0', 2.4);
  spot.position.set(-2, 5, 6);
  front.add(spot);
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
    film.uniforms.from.value.set(crop.x / crop.fw, 1 - (crop.y + crop.h) / crop.fh);
    film.uniforms.part.value.set(crop.w / crop.fw, crop.h / crop.fh);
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
  let toy = false,
    gone = false,
    drawn = null,
    // A tablet with little memory mostly has a small graphics chip too.
    skins = (navigator.deviceMemory ?? 8) <= 4 ? 11 : SKINS;
  const files = new Map(), // the last heads that came
    heads = new Map();
  const fileOf = (id) => {
    if (!files.has(id))
      files.set(
        id,
        openHead(headAddress(id)).catch((error) => {
          files.delete(id); // it may come the next time
          throw error;
        }),
      );
    if (files.size > 5) files.delete(files.keys().next().value);
    return files.get(id);
  };
  // Every person has heads of their own, so that two lions can look two ways. Only a few are kept ready.
  async function headFor(n, id) {
    const name = `${n}-${id}`,
      ready = () => {
        const one = heads.get(name);
        if (!one) return null;
        // The one that was asked for last is the last to go.
        heads.delete(name);
        heads.set(name, one);
        return one;
      };
    if (ready()) return heads.get(name);
    const file = await fileOf(id);
    if (gone) return null;
    if (ready()) return heads.get(name);
    if (heads.size > 7) {
      const old = [...heads].find(([, one]) => !one.group.parent);
      if (old) {
        old[1].dispose();
        heads.delete(old[0]);
      }
    }
    const made = buildHead(file, light, { skins });
    heads.set(name, made);
    return made;
  }
  const people = [0, 1].map((n) => {
    const head = new Group(),
      inner = new Group(),
      hides = [new Mesh(shadeShape, shadePaint), new Mesh(roundShape, shadePaint), new Mesh(neckShape, shadePaint)];
    inner.scale.setScalar(10);
    // A little further back than his skin: his chin must not come through a helmet.
    hides[0].scale.setScalar(0.97);
    hides[0].position.z = -0.1;
    hides[1].position.set(0, 0.24, -0.36);
    hides[1].scale.set(0.76, 0.92, 0.74);
    hides[2].position.set(0, -1.3, -0.34);
    for (const one of hides) {
      one.renderOrder = -2;
      one.frustumCulled = false;
      inner.add(one);
    }
    head.add(inner);
    scene.add(head);
    head.visible = false;
    return {
      n,
      head,
      inner,
      hides,
      who: null, // who he wants to be
      on: [], // the heads that he has on: one, or a hat and the doll under it
      shape: null, // the funny shape of his own face
      marks: null,
      turn: 0,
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
  // Resolves to true when he has it on, to false when he has chosen something else by then. Until then the old one stays.
  async function wear(n, who) {
    const one = people[n],
      kind = WHO[who]?.kind;
    if (!kind) return false;
    const name = `${who}-${toy}`;
    if (one.who === name) return true;
    one.who = name;
    one.turn += 1;
    const mine = one.turn,
      ids = kind === 'silly' ? (toy ? ['doll'] : []) : kind === 'face' && toy ? [who, 'doll'] : [who];
    const next = await Promise.all(ids.map((id) => headFor(n, id))).catch((error) => {
      if (mine === one.turn) one.who = null;
      throw error;
    });
    if (mine !== one.turn || gone) return false;
    one.on.forEach(({ group }) => group.removeFromParent());
    one.on = next;
    one.shape = kind === 'silly' ? who : null;
    next.forEach(({ group }) => one.inner.add(group));
    one.hides.forEach((mesh) => {
      mesh.visible = kind === 'face' && !toy;
    });
    // The helmet of a knight goes right round his chin.
    one.hides[0].position.set(0, who === 'knight' ? 0.1 : 0, who === 'knight' ? -0.26 : -0.1);
    one.pop = reduced ? 1 : 0;
    return true;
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
  let measured = -1e9,
    dark = false,
    wantLift = 1,
    lamp = null;
  const spotOf = ({ x, y }) => [x, y];
  function measure(picture, faces, at) {
    if (at - measured < 220) return;
    const first = measured < 0;
    measured = at;
    try {
      look.drawImage(picture, 0, 0, 40, 30);
      const room = readRoom(
        look.getImageData(0, 0, 40, 30).data,
        40,
        30,
        faces.filter(Boolean).map(({ marks }) => [spotOf(marks[50]), spotOf(marks[280])]),
      );
      wantLift = lift(room);
      dark = tooDark(room, dark);
      lamp = lampOf(room);
      if (first) film.uniforms.lift.value = wantLift;
    } catch {
      // Then the light stays as it is.
    }
  }
  // The mask takes the light of the room, slowly, so that nothing flickers.
  const aimed = new Color();
  function lightNow(dt) {
    const e = 1 - Math.exp(-dt * 3.5),
      { strong, side, colour } = (!toy && lamp) || { strong: 1, side: -0.35, colour: null };
    film.uniforms.lift.value += (wantLift - film.uniforms.lift.value) * e;
    if (colour) aimed.setRGB(...colour);
    else aimed.copy(PLAIN);
    for (const name of Object.keys(full)) {
      const now = light[name].value,
        to = full[name];
      now.r += (to.r * aimed.r * strong - now.r) * e;
      now.g += (to.g * aimed.g * strong - now.g) * e;
      now.b += (to.b * aimed.b * strong - now.b) * e;
    }
    const way = light.sunWay.value;
    way.x += (side * 0.8 - way.x) * e;
    way.y += (0.6 - way.y) * e;
    way.z += (0.72 - way.z) * e;
    way.normalize();
  }
  const shows = (n, there) => {
    const one = people[n];
    if (there && !one.there) one.read = newReader();
    one.there = there;
    one.head.visible = there;
    if (!there) one.marks = null;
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
      film.frame.dispose();
      fit();
    }
    film.show(picture, fw, fh);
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
      one.marks = face.marks;
      const dots = (i) => {
          const { x, y } = face.marks[i];
          return [((x * fw - crop.x) / crop.w) * size.width, (1 - (y * fh - crop.y) / crop.h) * size.height];
        },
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
    // Still the same mirror: he keeps on what he has on.
    if (toy === on) return;
    toy = on;
    wall.visible = !on;
    measured = -1e9;
    for (const one of people) {
      shows(one.n, false);
      one.turn += 1;
      one.on.forEach(({ group }) => group.removeFromParent());
      one.on = [];
      one.who = one.shape = null;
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
    lightNow(dt);
    const pulled = [];
    for (const one of people) {
      if (!one.there) continue;
      one.pop = Math.min(1, one.pop + dt * 3.2);
      // A new head jumps on with a little bounce.
      const t = one.pop,
        bounce = t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
      for (const head of one.on) {
        head.group.scale.setScalar(Math.max(0.05, bounce));
        head.move(one.mood, dt, reduced);
      }
      if (one.shape && one.marks) pulled.push(...lumpsOf(one.shape, one.marks, crop.fw / crop.fh, bounce, one.mood.mouth));
    }
    film.pull(pulled);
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
    if (!toy && film.frame.image) renderer.render(back, flat);
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(front, lens);
    drawn?.(canvas);
  }
  // A slow tablet gets a softer picture.
  function tired(seconds) {
    count += 1;
    slow += seconds;
    if (count < 50) return;
    // First a softer picture, then fur with fewer skins, in turns.
    if (slow / count > 0.026) {
      if (ratio > 1 || (skins <= 8 && ratio > 0.75)) {
        ratio = Math.max(0.75, ratio * 0.82);
        renderer.setPixelRatio(ratio);
        resize();
      } else if (skins > 7) {
        skins -= 3;
        heads.forEach((head) => head.setSkins(skins));
      }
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
    // Is given the canvas as soon as a picture is on it, for a film.
    onDrawn(fn) {
      drawn = fn;
    },
    // How dark it is: `lift` is how much the picture is lifted, `dark` asks for the lamp.
    room: () => ({ lift: film.uniforms.lift.value, dark: dark && !toy }),
    isToy: () => toy,
    // What he is doing now: [{ there, mood, mouth: [x, y], wide }], in dots from the bottom left of the camera's picture.
    people: () => people.map(({ there, mood, mouth, wide }) => ({ there, mood, mouth, wide })),
    dispose() {
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      gone = true;
      heads.forEach((head) => head.dispose());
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
