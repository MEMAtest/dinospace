import {
  BoxGeometry, CircleGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { buildThing, snapThing } from '../worldquest/questModels.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { LOOKS, PLOTS, WINDOWS } from './townPlan.js';
import { BASE, CAR, DEEP, FOLK_MODEL, HIGH, LIT, LOOK, PIECE, WIDE, buildArm, buildBase, buildCar, buildFloor, buildHook, buildLift, buildPad, buildPiece, buildRoof, buildShop, buildTrolley, buildWhole, plateMap, skyMap, windowX } from './townModels.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, low, high) => Math.min(high, Math.max(low, v)), smooth = (t) => t * t * (3 - 2 * t), odd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const RING = { a: 21, b: 20 }, PAD = -6.5, MAST = [-3.3, -3], LIFT = WIDE / 2 + 1.05, PAD_TOP = 0.36, ROOM = 3.4;
export const floorY = (n) => BASE + n * HIGH;

export function createTownWorld(canvas, { reduced = false, driver = 'amari', on = () => {}, onLost } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }), light = isLightDevice();
  let ratio = sharpness(1.75), width = 1, height = 1, alive = true, raf = 0, before = performance.now(), frames = 0, slow = 0, clock = 0, mode = 'map', dark = 0, wantDark = 0;
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = !light; renderer.shadowMap.type = PCFShadowMap;
  const k = questKit(), low = questKit({ low: true }), owned = [], own = (thing) => { owned.push(thing); return thing; };
  const solid = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 })), glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(), camera = new PerspectiveCamera(40, 1, 0.3, 460), air = new HemisphereLight('#ffffff', '#c3d8a4', 1.8), sun = new DirectionalLight('#fff1cf', 2.4); scene.fog = new Fog('#d8f1f4', 90, 280);
  sun.castShadow = !light; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); scene.add(air, sun, sun.target);
  const baked = [], make = (build) => { const one = bake(build(new Group()) ?? new Group(), solid, glow); baked.push(one); return one; };

  // ---- dust and sparkles ----------------------------------------------------------------
  const N = 220, bits = new InstancedMesh(own(new SphereGeometry(0.13, 7, 5)), own(new MeshBasicMaterial()), N), spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 })); bits.frustumCulled = false; scene.add(bits);
  let nextSpark = 0; const tint = new Color(), m4 = new Matrix4(), still = new Quaternion(), v3 = new Vector3(), PARTY = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e', '#ffffff'], DUST = ['#f3e6cc', '#e6d5b2', '#ffffff'];
  function burst(p, n, { speed = 5, colours = PARTY, life = 0.9, size = 1, fall = 9, up = 1.3 } = {}) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) { const b = spark[nextSpark], a = Math.random() * TAU; b.t = 0; b.life = life * (0.7 + Math.random() * 0.5); b.p.copy(p); b.fall = fall; b.size = size * (0.6 + Math.random() * 0.8); b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random()); bits.setColorAt(nextSpark, tint.set(colours[i % colours.length])); nextSpark = (nextSpark + 1) % N; }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) { spark.forEach((b, i) => { b.t += dt; const left = 1 - b.t / b.life; if (left > 0) { b.v.y -= b.fall * dt; b.p.addScaledVector(b.v, dt); } m4.compose(b.p, still, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001)); bits.setMatrixAt(i, m4); }); bits.instanceMatrix.needsUpdate = true; }

  // ---- the land: it changes with every new town ----------------------------------------------
  const plots = Array.from({ length: PLOTS }, (_, i) => { const a = (90 + [16, -16, 48, -48, 80, -80, 112, -112][i]) / 180 * Math.PI, group = new Group(); group.position.set(Math.cos(a) * RING.a, 0, -Math.sin(a) * RING.b); group.rotation.y = Math.atan2(-group.position.x, 26 - group.position.z); scene.add(group); group.updateMatrixWorld(true); return { i, a, group, home: group.position.clone(), face: group.quaternion.clone(), about: null, whole: null, folk: null, high: 0 }; });
  // While he builds, the rest of the town stands in a street behind the site.
  const STREET = [11, -15, 18, -22, 25, -29, 32, -36], street = (plot) => { const n = plots.filter((one) => one.about && one !== site.plot).indexOf(plot); return v4.set(STREET[Math.max(0, n)], 0, -10).applyQuaternion(rig.quaternion).add(rig.position); }, v4 = new Vector3();
  const wide = (plot, x, y, z) => plot.group.localToWorld(new Vector3(x, y, z));
  let land = null, look = null; const inner = new Group(), cars = []; scene.add(inner);
  function dress(id) {
    if (look === id) return; look = id; const c = LOOK[id]; if (land) { land.traverse((m) => { if (m.userData.own) { m.geometry.dispose(); m.material.dispose(); } }); unbake(land); land.removeFromParent(); inner.clear(); scene.background?.dispose?.(); }
    land = new Group(); scene.background = skyMap(c.sky); scene.fog.color.set(c.sky[1]); air.groundColor.set(c.ring);
    const flat = (shape, colour, y, more) => { const m = new Mesh(shape, new MeshStandardMaterial({ color: colour, roughness: 1, ...more })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; m.userData.own = true; land.add(m); return m; };
    flat(new CircleGeometry(300, 48), c.ground, -0.06); flat(new RingGeometry(9.4, 13, 64), c.road, 0.03); flat(new RingGeometry(9.1, 9.4, 64), '#ffffff', 0.035); flat(new RingGeometry(13, 13.3, 64), '#ffffff', 0.035); flat(new CircleGeometry(9.1, 48), c.ring, 0.02); flat(new CircleGeometry(4.6, 40), c.middle, 0.05, { roughness: 0.2 });
    for (let i = 0; i < 16; i += 1) { const m = flat(new PlaneGeometry(1.5, 0.2), '#ffffff', 0.045), a = i / 16 * TAU; m.position.set(Math.cos(a) * 11.2, 0.045, Math.sin(a) * 11.2); m.rotation.z = a + Math.PI / 2; }
    const wood = new Group(), made = new Map(), put = (id2, x, z, size, turn) => { if (!made.has(id2)) { const one = buildThing(low, id2); one.userData.wheels = undefined; made.set(id2, one); } const one = made.get(id2).clone(); one.position.set(x, 0, z); one.scale.setScalar(size); one.rotation.y = turn; wood.add(one); };
    for (let i = 0; i < (light ? 60 : 100); i += 1) { const a = i * 2.39996, r = 30 + odd(i) * 62, z = Math.sin(a) * r; if (z > 26) continue; put(c.trees[i % 3], Math.cos(a) * r, z, 1.1 + odd(i + 9) * 0.9, a); }
    for (let i = 0; i < 24; i += 1) { const a = i / 24 * TAU, hill = low.egg(wood, c.hill[i % 2], [Math.cos(a) * 182, -6, Math.sin(a) * 182], [70, 30 + odd(i) * 30, 70]); hill.castShadow = false; }
    for (let i = 0; i < 12; i += 1) for (let j = 0; j < 4; j += 1) { const a = i / 12 * TAU, white = low.paint('#ffffff', true), x = j * 4 - 6; low.ball(wood, 3.6, white, Math.cos(a) * 140 - Math.sin(a) * x, 44 + odd(i) * 22 + Math.sin(j * 2), Math.sin(a) * 140 + Math.cos(a) * x).scale.y = 0.6; }
    land.add(bake(wood, solid, glow)); scene.add(land);
    const garden = new Group(), spot = (id2, a, r, size) => { const one = buildThing(low, id2); one.userData.wheels = undefined; one.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); one.scale.setScalar(size); garden.add(one); }; for (let i = 0; i < 9; i += 1) spot(c.trees[i % 3], i / 9 * TAU, 6.9, 0.7);
    low.drum(garden, 1.1, 1.4, 0.5, '#ffffff', 0, 0.2, 0, 20); low.drum(garden, 0.3, 0.4, 1.6, '#ffffff', 0, 1, 0, 12); low.drum(garden, 0.8, 0.5, 0.24, '#ffffff', 0, 1.8, 0, 16); inner.add(bake(garden, solid, glow)); cars.forEach(({ g }) => inner.add(g));
  }
  CAR.forEach((colour, i) => { const g = make((one) => buildCar(low, one, colour)); cars.push({ g, a: i * 1.05, r: i % 2 ? 10.3 : 12.1, way: i % 2 ? 1 : -1, speed: 0.26 + odd(i) * 0.12 }); inner.add(g); });
  const grass = own(new CircleGeometry(3.9, 28)), soil = own(new MeshStandardMaterial({ color: '#c79a63', roughness: 1 })), bare = plots.map((plot) => { const m = new Mesh(grass, soil); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.receiveShadow = true; plot.group.add(m); return m; });

  // ---- the people of the town ----------------------------------------------------------------------
  const swing = (one, fast) => one.g.userData.wheels?.forEach((part) => { const { swing: s, leg, arm, knee, roll: turns, spin } = part.userData; if (turns || spin || !s || reduced) return; const [axis, by, rate, when] = s; if (knee) { part.rotation.z = -Math.max(0, Math.cos(clock * rate * 1.5 + when)) * by * Math.min(1, fast); return; } part.rotation[axis] = Math.sin(clock * rate * (leg ? 1.5 : 1) + when) * by * (leg ? Math.min(1, fast) : one.joy > 0 && arm ? 1.6 : 1); });
  const creature = (who) => { const [model, size] = FOLK_MODEL[who], g = bake(buildThing(k, model), solid, glow), body = new Group(); g.traverse((m) => { if (m.isSkinnedMesh) m.frustumCulled = false; }); body.add(g); body.scale.setScalar(size); body.rotation.y = -Math.PI / 2 + 0.4; return { g, body, size, joy: 0, shown: 1, seed: size * 7 }; };
  const gone = (one) => { if (!one) return; unbake(one.g); one.body.removeFromParent(); };
  function stand(plot, about) { if (plot.about === about) return; if (plot.whole) { unbake(plot.whole); plot.whole.removeFromParent(); plot.whole = null; } gone(plot.folk); plot.folk = null; plot.about = about; plot.high = about ? floorY(about.n) + 2.8 : 0; bare[plot.i].visible = !about; if (!about) return; plot.whole = bake(buildWhole(low, about), solid, glow); plot.group.add(plot.whole); if (!about.w) return; plot.folk = creature(about.w); plot.folk.body.position.set(3.3, 0, 2.6); plot.group.add(plot.folk.body); }

  // ---- the building site -------------------------------------------------------------------------------
  const rig = new Group(), tower = new Group(), pad = make((g) => buildPad(k, g)), piece = make((g) => buildPiece(k, g)), arm = make((g) => buildArm(k, g, driver)), trolley = make((g) => buildTrolley(k, g)), hook = make((g) => buildHook(k, g)), cabin = make((g) => buildLift(k, g)), mast = Array.from({ length: 22 }, () => { const one = piece.clone(); one.position.set(MAST[0], 0, MAST[1]); rig.add(one); return one; });
  const rope = new Mesh(own(new BoxGeometry(0.07, 1, 0.07)), own(new MeshBasicMaterial({ color: '#39425f' }))), rails = [-0.8, 0.8].map((x) => { const m = new Mesh(own(new BoxGeometry(0.1, 1, 0.1)), own(new MeshStandardMaterial({ color: '#8a94ad' }))); m.position.set(LIFT + x, 0, -0.5); rig.add(m); return m; }); pad.position.x = PAD; rig.add(tower, pad, arm, trolley, hook, cabin, rope); rig.visible = false; scene.add(rig);
  const store = new Map(), part = (id, build) => { if (!store.has(id)) store.set(id, make(build)); return store.get(id).clone(); }, plates = new Map(), disc = own(new CircleGeometry(0.52, 28)), plate = (n) => { if (!plates.has(n)) plates.set(n, own(new MeshBasicMaterial({ map: own(plateMap(n)), transparent: true, toneMapped: false }))); return new Mesh(disc, plates.get(n)); };
  const ghostSkin = own(new MeshBasicMaterial({ color: '#ffdf3d', transparent: true, opacity: 0.32, depthWrite: false })), ghostShape = own(new BoxGeometry(WIDE + 0.06, HIGH - 0.08, DEEP + 0.06)), ghosts = Array.from({ length: 8 }, () => { const m = new Mesh(ghostShape, ghostSkin); m.visible = false; rig.add(m); return m; });
  const paneSkin = own(new MeshBasicMaterial({ transparent: true, toneMapped: false })), panes = new InstancedMesh(own(new PlaneGeometry(0.52, 0.72)), paneSkin, 4 * WINDOWS); panes.visible = false; panes.frustumCulled = false; rig.add(panes);
  const site = { plot: null, kind: null, floors: [], pile: [], bounce: 0, top: 6, base: null, roof: null, lit: new Set(), counted: new Set(), rows: 0, mast: 7, job: null, rider: null, ride: null, cabinY: 0 }, at = { x: PAD, y: 9, sway: 0, swayV: 0, vx: 0 }; let load = null, finger = null;
  const topY = () => floorY(site.floors.length), pileY = (n = site.pile.length) => PAD_TOP + n * HIGH, carry = () => Math.max(topY(), pileY()) + 1.3;
  const addFloor = (n) => { const one = part(`${site.kind}${n % 2}`, (g) => buildFloor(k, g, site.kind, n)); one.userData.n = n; return one; };
  function settle() {
    site.floors.forEach((one, i) => { one.position.set(0, floorY(i), 0); one.rotation.set(0, 0, 0); if (one.parent !== tower) tower.add(one); if (!one.userData.plate) { const p = plate(i + 1); p.position.set(-WIDE / 2 - 0.12, 0.68, DEEP / 2 + 0.16); one.add(p); one.userData.plate = p; } one.userData.plate.scale.setScalar(site.floors.length > 7 ? 1.2 : 1); });
    site.pile.forEach((one, i) => { one.position.set(PAD, one.userData.roof ? PAD_TOP : pileY(i), 0); one.rotation.set(0, 0, 0); if (one.parent !== rig) rig.add(one); if (one.userData.plate) { one.userData.plate.removeFromParent(); one.userData.plate = null; } });
  }
  function clearSite() { [...site.floors, ...site.pile, site.base, site.roof, load?.g].forEach((one) => one?.removeFromParent()); gone(site.rider); Object.assign(site, { floors: [], pile: [], base: null, roof: null, rider: null, ride: null, job: null, rows: 0 }); site.lit.clear(); site.counted.clear(); load = null; finger = null; ghosts.forEach((m) => { m.visible = false; }); panes.visible = cabin.visible = false; rails.forEach((m) => { m.visible = false; }); }
  const ghost = (n) => { ghostSkin.depthTest = true; ghostSkin.opacity = 0.32; ghosts.forEach((m, i) => { const f = site.floors.length + i; m.visible = f < n; m.position.y = floorY(f) + HIGH / 2; }); };

  // One load at a time: go to it, carry it wherever his finger goes, then lower it down.
  function grab(tap) {
    if (load || !site.job) return false; const { from } = site.job, list = from === 'pad' ? site.pile : site.floors; if (!list.length || !site.job.left) return false; const g = list.at(-1); load = { g, from, phase: 'reach', auto: tap, y: g.position.y, tall: g.userData.roof ? ROOM - 0.4 : HIGH }; return true;
  }
  function let_() { if (!load) return; if (load.phase === 'reach') { load.auto = true; return; } if (load.phase !== 'held') return; const mid = (PAD + 0) / 2, near = load.from === 'pad' ? at.x < mid - 0.9 : at.x > mid + 0.9; load.phase = near ? 'back' : 'place'; }
  function landed() {
    const { g, from, phase } = load, home = phase === 'back', toTower = (from === 'pad') !== home; load = null; finger = null; rig.attach(g); if (home) { (from === 'pad' ? site.pile : site.floors).push(g); settle(); on('back'); return; }
    if (g.userData.roof) { site.roof = g; tower.add(g); g.position.set(0, topY(), 0); g.rotation.set(0, 0, 0); } else { (toTower ? site.floors : site.pile).push(g); settle(); } site.bounce = toTower ? 1 : 0; site.job.left -= 1; const p = rig.localToWorld(new Vector3(toTower ? 0 : PAD, toTower ? topY() - (g.userData.roof ? 0 : HIGH) : pileY(site.pile.length - 1), DEEP / 2)); burst(p, 16, { colours: DUST, speed: 4.5, fall: 3, up: 0.4, size: 1.7, life: 0.7 }); if (site.job.ghost) ghost(site.job.ghost); on(g.userData.roof ? 'roof' : toTower ? 'on' : 'off', { left: site.job.left, floors: site.floors.length });
  }
  function crane(dt) {
    let tx = site.job?.from === 'tower' ? 0 : PAD, ty = carry() + 0.8, quick = 1;
    if (load) {
      const src = load.from === 'pad' ? PAD : 0, dst = src === 0 ? PAD : 0, high = carry() + (load.g.userData.roof ? 0.6 : 0);
      if (load.phase === 'reach') { tx = src; ty = Math.abs(at.x - src) < 0.5 ? load.y : high; quick = 1.25; if (Math.abs(at.x - src) < 0.12 && Math.abs(at.y - load.y) < 0.08) { (load.from === 'pad' ? site.pile : site.floors).pop(); hook.attach(load.g); load.g.position.set(0, -load.tall, 0); load.g.rotation.set(0, 0, 0); load.phase = load.auto ? 'place' : 'held'; if (site.job.ghost) ghost(site.job.ghost); on('pick'); } } else if (load.phase === 'held') { ty = high; tx = at.y > high - 1.1 ? clamp(finger ?? at.x, PAD - 1.4, 2.2) : src; } else {
        const to = load.phase === 'back' ? src : dst, end = to === 0 ? topY() : load.g.userData.roof ? PAD_TOP : pileY(), over = Math.abs(at.x - to) < 0.22; tx = at.y > high - 0.9 || over ? to : at.x; ty = over ? end : high; if (over && Math.abs(at.y - end) < 0.07) { at.x = to; at.y = end; landed(); return; }
      }
    }
    const vx = clamp((tx - at.x) * 9, -17, 17) * quick, vy = clamp((ty - at.y) * 9, -13, 15) * quick; at.x += Math.sign(vx) * Math.min(Math.abs(vx) * dt, Math.abs(tx - at.x)); at.y += Math.sign(vy) * Math.min(Math.abs(vy) * dt, Math.abs(ty - at.y));
    at.swayV += (-(vx - at.vx) * 0.32 - at.sway * 46 - at.swayV * 5) * dt; at.vx = vx; at.sway = reduced ? 0 : clamp(at.sway + at.swayV * dt, -0.3, 0.3);
  }
  function placeCrane(dt) {
    const want = Math.max(site.top, carry() + 1) + 2.6; site.mast = lerp(site.mast, want, Math.min(1, dt * 2)); mast.forEach((one, i) => { const y = site.mast - (i + 1) * PIECE; one.visible = y > -PIECE; one.position.y = y; });
    const dx = at.x - MAST[0], dz = -MAST[1], reach = Math.hypot(dx, dz), turn = Math.atan2(-dz, dx); arm.position.set(MAST[0], site.mast, MAST[1]); arm.rotation.y = turn; trolley.position.set(at.x, site.mast, 0); trolley.rotation.y = turn; trolley.visible = reach > 1; const tall = load && load.phase !== 'reach' ? load.tall : load ? load.tall : HIGH;
    hook.position.set(at.x, at.y + tall, 0); hook.rotation.z = at.sway; const a = site.mast + 1.3, b = at.y + tall + 1.45; rope.position.set(at.x, (a + b) / 2, 0); rope.scale.y = Math.max(0.1, a - b);
    site.bounce = Math.max(0, site.bounce - dt * 2.6); const s = reduced ? 0 : Math.sin(site.bounce * 14) * site.bounce * 0.035; tower.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6);
  }
  function drawPanes() {
    panes.visible = site.rows > 0 && dark > 0.02; if (!panes.visible) return; paneSkin.opacity = Math.min(1, dark * 1.5);
    for (let i = 0; i < 4 * WINDOWS; i += 1) { const f = Math.floor(i / WINDOWS), shown = f < site.rows; m4.compose(v3.set(windowX(i % WINDOWS), floorY(f) + 0.7, DEEP / 2 + 0.1), still, new Vector3().setScalar(shown ? 1 : 0.0001)); panes.setMatrixAt(i, m4); panes.setColorAt(i, tint.set(site.lit.has(i) ? LIT : site.counted.has(i) ? '#7fd8ff' : '#26305c')); } panes.instanceMatrix.needsUpdate = true; panes.instanceColor.needsUpdate = true;
  }
  const paneAt = (i) => rig.localToWorld(new Vector3(windowX(i % WINDOWS), floorY(Math.floor(i / WINDOWS)) + 0.7, DEEP / 2 + 0.12));
  const cabinAt = (f) => (f ? floorY(f - 1) + 0.04 : 0.1);
  function lift(dt) {
    if (!cabin.visible) return; const want = cabinAt(site.ride.f), d = want - site.cabinY, step = Math.sign(d) * Math.min(Math.abs(d), dt * 3.6); site.cabinY += step; cabin.position.set(LIFT, site.cabinY, 0.5); if (Math.abs(d) < 0.02 && site.ride.moving) { site.ride.moving = false; on('lift', site.ride.f); }
    const one = site.rider; if (!one) return; if (one.in !== undefined) { one.in = Math.min(1, one.in + dt * 0.9); one.body.position.set(LIFT - one.in * 1.7, site.cabinY + 0.14, 0.7 - one.in * 0.7); one.body.scale.setScalar(one.size * 0.66 * (1 - smooth(Math.max(0, one.in * 2 - 1)))); return; } one.body.position.set(LIFT, site.cabinY + 0.14 + (one.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.16 : 0), 0.5); one.body.scale.setScalar(one.size * 0.66);
  }

  // ---- night ---------------------------------------------------------------------------------------------
  const M = 90, stars = new InstancedMesh(own(new SphereGeometry(0.5, 5, 4)), own(new MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true })), M); stars.frustumCulled = false; scene.add(stars); for (let i = 0; i < M; i += 1) { const a = i * 2.39996, h = 26 + odd(i) * 105; stars.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * 190, h, Math.sin(a) * 190), still, new Vector3().setScalar(0.7 + odd(i + 4) * 1.2))); }
  const dusk = new Color('#1b2350'), day = new Color();
  function night(dt) { dark = Math.abs(wantDark - dark) < 0.002 ? wantDark : lerp(dark, wantDark, Math.min(1, dt * 2.4)); sun.intensity = lerp(2.4, 0.35, dark); air.intensity = lerp(1.8, 0.62, dark); scene.backgroundIntensity = lerp(1, 0.13, dark); scene.fog.color.copy(day.set(LOOK[look].sky[1])).lerp(dusk, dark); stars.visible = dark > 0.05; stars.material.opacity = dark; }

  // ---- looking ---------------------------------------------------------------------------------------------
  const view = { p: new Vector3(), l: new Vector3(), p0: new Vector3(), l0: new Vector3(), f0: 24, t: 1, key: '' }, wantP = new Vector3(), wantL = new Vector3(), scout = new PerspectiveCamera(), fit = { key: '', far: 30, up: 2, side: 0 }; let under0 = 0.2, over0 = 0.04, aside0 = 0, frame = 'site', turn = 0, seen = null;
  // The nearest the camera can be with every one of `points` on the screen and clear of the buttons.
  function fitted(key, points, lean, from) {
    const full = `${key}|${lens()}|${camera.aspect.toFixed(3)}|${under0.toFixed(3)}|${over0.toFixed(3)}|${aside0.toFixed(3)}`; if (fit.key === full) return fit; fit.key = full; scout.fov = lens(); scout.aspect = camera.aspect; scout.updateProjectionMatrix(); const low0 = -1 + under0 * 2 + 0.03, high0 = 1 - over0 * 2 - 0.03, flat = Math.cos(lean), rise = Math.sin(lean), mid = (Math.min(...points.map(([x]) => x)) + Math.max(...points.map(([x]) => x))) / 2;
    let up = from, x0 = mid; const near = Math.max(...points.map(([, , z]) => z)); for (let far = Math.max(8, near / flat + 12); far < 320; far *= 1.03) { let low1, high1, left, right; for (let go = 0; go < 9; go += 1) { low1 = left = 9; high1 = right = -9; scout.position.set(x0, up + rise * far, flat * far); scout.lookAt(x0, up, 0); scout.updateMatrixWorld(); for (const [x, y, z] of points) { v3.set(x, y, z).project(scout); low1 = Math.min(low1, v3.y); high1 = Math.max(high1, v3.y); left = Math.min(left, v3.x); right = Math.max(right, v3.x); } up += ((low1 + high1) / 2 - (low0 + high0) / 2) * far * Math.tan(lens() / 360 * Math.PI) * 0.93; x0 += ((left + right) / 2 + aside0) * far * Math.tan(lens() / 360 * Math.PI) * 0.93 * camera.aspect; } Object.assign(fit, { far, up, side: x0, lean }); if (right - left < 1.93 - aside0 * 2 && high1 - low1 <= high0 - low0) break; }
    return fit;
  }
  function aim() {
    const tall = camera.aspect < 0.9;
    if (mode === 'map') { turn += reduced ? 0 : 0.0011; const points = plots.flatMap((plot) => { const { x, z } = plot.home, high = Math.max(4, plot.high * grown()), half = 3.6 * grown(); return [[x - half, 0, z + 2], [x + half, 0, z + 2], [x - half * 0.7, high, z], [x + half * 0.7, high, z]]; }), f = fitted(`map${plots.map(({ high }) => high.toFixed(1))}`, points, tall ? 0.82 : 0.5, 0), a = Math.sin(turn) * 0.05; wantP.set(f.side + Math.sin(a) * f.far, f.up + Math.sin(f.lean) * f.far, Math.cos(a) * Math.cos(f.lean) * f.far); wantL.set(f.side, f.up, 0); return 'map'; }
    const plot = mode === 'visit' ? seen : site.plot, top = mode === 'visit' ? plot.high : site.top, z = DEEP / 2 + 0.5; let points, lean = 0.13;
    if (mode === 'visit') points = [[-3.4, 0, 2.6], [4.6, 0, 2.6], [0, top, 0], [-3, top, 0]]; else if (frame === 'windows') { lean = 0.05; points = [[-WIDE / 2 - 0.9, BASE - 0.5, z], [WIDE / 2 + 0.5, BASE - 0.5, z], [-WIDE / 2, floorY(site.rows) + 0.35, z], [WIDE / 2, floorY(site.rows) + 0.35, z]]; } else if (frame === 'lift') { lean = 0.08; points = [[-WIDE / 2 - 0.9, 0, z], [LIFT + 1, 0, z], [-WIDE / 2 - 0.9, topY() + 0.6, z], [LIFT + 1, topY() + 1.4, 0]]; } else points = [[PAD - WIDE / 2 - 0.4, 0, 2.6], [WIDE / 2 + 0.6, 0, 2.6], [PAD, top + 1.6, 0], [WIDE / 2, top + 1.6, 0]];
    const f = fitted(`${mode}${plot.i}${frame}${top.toFixed(1)}${frame === 'lift' ? topY() : ''}${site.rows}`, points, lean, 2), sway = mode === 'visit' && !reduced ? Math.sin(clock * 0.3) * 1.6 : 0; wantP.copy(wide(plot, f.side + sway, f.up + Math.sin(lean) * f.far, Math.cos(lean) * f.far)); wantL.copy(wide(plot, f.side, f.up, 0)); return `${mode}${plot.i}${frame}`;
  }
  const lens = () => (mode === 'map' ? 24 : 40), grown = () => (camera.aspect < 0.9 ? 1.45 : 1.25);
  function lookAt(dt) {
    const key = aim(); if (key !== view.key) { view.p0.copy(view.p); view.l0.copy(view.l); view.f0 = view.key ? camera.fov : lens(); view.t = view.key ? 0 : 1; view.key = key; } view.t = Math.min(1, view.t + dt / (reduced ? 0.01 : 1.3)); const e = smooth(view.t), soft = view.t < 1 ? 1 : Math.min(1, dt * 5); if (view.t < 1) { view.p.lerpVectors(view.p0, wantP, e); view.l.lerpVectors(view.l0, wantL, e); } else { view.p.lerp(wantP, soft); view.l.lerp(wantL, soft); }
    const see = lerp(view.f0, lens(), e); if (Math.abs(see - camera.fov) > 0.01) { camera.fov = see; camera.updateProjectionMatrix(); } const haze = Math.max(60, view.p.length()); scene.fog.near = haze * 1.3; scene.fog.far = haze * 1.3 + 210; camera.position.copy(view.p); camera.lookAt(view.l); camera.updateMatrixWorld(); const mid = mode === 'map' ? v3.set(0, 0, 0) : (mode === 'visit' ? seen : site.plot).group.position; sun.target.position.copy(mid); if (mode === 'map') sun.position.set(-16, 38, 24); else sun.position.set(-11, 30, 27).applyQuaternion((mode === 'visit' ? seen : site.plot).face).add(mid); sun.target.updateMatrixWorld();
  }
  const tick = (now) => {
    if (!alive) return; raf = requestAnimationFrame(tick); const past = (now - before) / 1000, dt = Math.min(0.05, past); before = now; clock += dt;
    if (past > 0.0001 && past < 0.4) { frames += 1; slow += past; if (frames === 60) { if (slow / 60 > 1 / 36 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.82); if (ratio < 0.85) renderer.shadowMap.enabled = sun.castShadow = false; renderer.setPixelRatio(ratio); resize(); } frames = 0; slow = 0; } }
    const size = mode === 'map' ? grown() : 1; plots.forEach((plot) => { if (plot.about && !reduced && rig.visible) { plot.group.position.lerp(street(plot), Math.min(1, dt * 3)); plot.group.quaternion.slerp(rig.quaternion, Math.min(1, dt * 3)); } else if (rig.visible && plot.about) { plot.group.position.copy(street(plot)); plot.group.quaternion.copy(rig.quaternion); } else { plot.group.position.lerp(plot.home, reduced ? 1 : Math.min(1, dt * 4)); plot.group.quaternion.slerp(plot.face, reduced ? 1 : Math.min(1, dt * 4)); } const s = lerp(plot.group.scale.x, plot === site.plot && rig.visible ? 1 : size, Math.min(1, dt * 3)); plot.group.scale.setScalar(s); const one = plot.folk; if (!one) return; one.joy = Math.max(0, one.joy - dt); one.body.position.y = one.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 7 + plot.i)) * 0.5 : 0; one.body.visible = mode === 'map' || plot === seen || plot === site.plot; swing(one, 0); });
    inner.visible = mode === 'map' || mode === 'visit' && false; if (inner.visible) cars.forEach((car, i) => { car.g.visible = i <= plots.filter(({ about }) => about).length; if (!reduced) car.a += car.way * car.speed * dt; car.g.position.set(Math.cos(car.a) * car.r, 0.03, Math.sin(car.a) * car.r); car.g.rotation.y = -car.a - car.way * Math.PI / 2; car.g.scale.setScalar(1.2); });
    if (rig.visible) { crane(dt); placeCrane(dt); lift(dt); if (site.rider) { site.rider.joy = Math.max(0, site.rider.joy - dt); swing(site.rider, 0); } drawPanes(); } night(dt); lookAt(dt); sparks(dt); renderer.render(scene, camera);
  };
  const resize = () => { const box = canvas.parentElement?.getBoundingClientRect(); width = Math.max(1, Math.round(box?.width ?? 1)); height = Math.max(1, Math.round(box?.height ?? 1)); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
  const watcher = new ResizeObserver(resize); watcher.observe(canvas.parentElement); const lost = (event) => { event.preventDefault(); onLost?.(); }; canvas.addEventListener('webglcontextlost', lost); resize();
  const project = (p) => { const q = p.clone().project(camera); return { x: (q.x + 1) / 2 * width, y: (1 - q.y) / 2 * height }; }, here = (x, y, z) => project(rig.localToWorld(new Vector3(x, y, z))), ray = new Raycaster(), face = new Plane(), fingerX = (x, y) => { ray.setFromCamera(new Vector2(x / width * 2 - 1, 1 - y / height * 2), camera); face.setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1).applyQuaternion(rig.quaternion), rig.position); const p = ray.ray.intersectPlane(face, new Vector3()); return p ? rig.worldToLocal(p).x : at.x; };
  dress(LOOKS[0]); raf = requestAnimationFrame(tick);

  return {
    // `half` is the building he has started: it stands there without a roof.
    town(index, list, half = null) { dress(LOOKS[index % LOOKS.length]); plots.forEach((plot, i) => stand(plot, list[i] ?? (half && i === list.length ? half : null))); }, map() { mode = 'map'; rig.visible = false; site.plot = null; clearSite(); wantDark = 0; },
    // Move the crane to an empty plot, with whatever he has built there so far.
    open(i, kind, floors, most) { clearSite(); const plot = plots[i]; stand(plot, null); plot.group.position.copy(plot.home); plot.group.quaternion.copy(plot.face); site.plot = plot; site.kind = kind; plot.group.scale.setScalar(1); rig.position.copy(plot.group.position); rig.quaternion.copy(plot.group.quaternion); rig.updateMatrixWorld(true); rig.visible = true; mode = 'site'; frame = 'site'; wantDark = 0; at.x = PAD; if (kind) { site.base = part(`base${kind}`, (g) => buildBase(k, g, kind)); tower.add(site.base); for (let f = 0; f < floors; f += 1) site.floors.push(addFloor(f)); settle(); } site.top = floorY(most) + (kind ? 0.8 : 0); at.y = carry() + 0.8; site.mast = Math.max(site.top, carry() + 1) + 2.6; bare[i].visible = !kind; },
    begin(kind, floors, most) { site.kind = kind; site.base = part(`base${kind}`, (g) => buildBase(k, g, kind)); tower.add(site.base); for (let f = 0; f < floors; f += 1) site.floors.push(addFloor(f)); settle(); site.top = floorY(most) + 0.8; site.bounce = 1; bare[site.plot.i].visible = false; burst(rig.localToWorld(new Vector3(0, 1, 2)), 40, { colours: DUST, speed: 8, fall: 3, size: 2.4 }); },
    // `n` floors wait on the pad; `ghosts` shows the gaps they will fill.
    deliver(n, ghosts2) { site.pile.forEach((one) => one.removeFromParent()); site.pile = Array.from({ length: n }, (_, i) => addFloor(site.floors.length + n - 1 - i)); settle(); site.job = { from: 'pad', left: n, ghost: ghosts2 ? site.floors.length + n : 0 }; ghost(site.job.ghost); burst(rig.localToWorld(new Vector3(PAD, 1, 2)), 24, { colours: DUST, speed: 6, fall: 3, size: 2 }); },
    lower(n) { site.job = { from: 'tower', left: n, ghost: 0 }; }, sweep() { site.pile.forEach((one) => one.removeFromParent()); if (site.pile.length) burst(rig.localToWorld(new Vector3(PAD, 2, 1)), 24, { colours: DUST, speed: 6, fall: 2, size: 2 }); site.pile = []; site.job = null; },
    bringRoof(id) { site.pile.forEach((one) => one.removeFromParent()); const one = part(`roof${id}${site.kind}`, (g) => buildRoof(k, g, id, site.kind)); one.userData.roof = true; site.pile = [one]; site.top = floorY(site.floors.length) + ROOM; settle(); site.job = { from: 'pad', left: 1, ghost: 0 }; burst(rig.localToWorld(new Vector3(PAD, 2, 1)), 24, { speed: 6 }); },
    touch(x, y) { finger = fingerX(x, y); return grab(false); }, move(x, y) { finger = fingerX(x, y); }, release(tap) { if (tap && load && load.phase !== 'reach' && load.phase !== 'place' && load.phase !== 'back') { load.phase = 'place'; return; } let_(); }, busy: () => Boolean(load), look(name) { frame = name; site.floors.forEach((one) => { if (one.userData.plate) one.userData.plate.visible = true; }); },
    night(v) { wantDark = v ? 1 : 0; }, 
    // Only the floors with windows to light keep their numbers, so the sum never sits on top of one.
    windows(rows, list) { site.rows = rows; site.lit = new Set(list); site.floors.forEach((one, i) => { if (one.userData.plate) one.userData.plate.visible = i < rows; }); }, 
    // Counting together: each floor lights up, right through the walls.
    mark(i, f) { ghostSkin.depthTest = false; ghostSkin.opacity = 0.55; const m = ghosts[i % ghosts.length]; m.visible = true; m.position.y = floorY(f - 1) + HIGH / 2; }, unmark() { ghosts.forEach((m) => { m.visible = false; }); site.counted.clear(); }, count(i) { site.counted.add(i); burst(paneAt(i), 12, { colours: ['#ffffff', '#ffe27a'], speed: 3, fall: 1.5, size: 1 }); }, light(i) { site.lit.add(i); burst(paneAt(i), 9, { colours: ['#ffe27a', '#fff6cf'], speed: 2.4, fall: 1.5, size: 0.8 }); },
    // The dark window he touched, or the nearest one. A lit window does nothing, so a double tap lights only one.
    windowAt(x, y) {
      const all = Array.from({ length: site.rows * WINDOWS }, (_, i) => ({ i, ...project(paneAt(i)) })).map((one) => ({ ...one, far: Math.hypot(one.x - x, one.y - y) })).sort((a, b) => a.far - b.far), wide1 = Math.abs(project(paneAt(1)).x - project(paneAt(0)).x);
      if (!all.length || (site.lit.has(all[0].i) && all[0].far < wide1 * 0.62)) return null;
      const best = all.find(({ i }) => !site.lit.has(i)); return best && best.far < Math.max(64, width / 12) ? best.i : null;
    }, dark: () => Array.from({ length: site.rows * WINDOWS }, (_, i) => i).filter((i) => !site.lit.has(i)),
    lift(who, f) { site.rider = creature(who); rig.add(site.rider.body); site.rider.body.rotation.y = -Math.PI / 2 + 0.5; site.ride = { f, moving: false }; site.cabinY = cabinAt(f); cabin.visible = true; rails.forEach((m) => { m.visible = true; const h = topY() + 1; m.scale.y = h; m.position.y = h / 2; }); }, ride(f) { site.ride.f = f; site.ride.moving = true; }, floor: () => site.ride?.f ?? 0, joy(t = 2) { if (site.rider) site.rider.joy = t; },
    goIn() { if (!site.rider) return; site.rider.in = 0; burst(rig.localToWorld(new Vector3(LIFT - 1, site.cabinY + 0.8, 1.4)), 26, { speed: 4 }); }, noLift() { gone(site.rider); site.rider = null; cabin.visible = false; rails.forEach((m) => { m.visible = false; }); },
    party(n = 5) { const p = rig.visible ? rig.position : new Vector3(); for (let i = 0; i < n; i += 1) burst(new Vector3(p.x + (Math.random() - 0.5) * (rig.visible ? 14 : 40), topY() + 2 + Math.random() * 4, p.z + (rig.visible ? 0 : (Math.random() - 0.5) * 30)), 26, { speed: 9, life: 1.9, size: rig.visible ? 2 : 4, fall: 6 }); }, bounce() { site.bounce = 1; },
    visit(i) { seen = plots[i]; mode = 'visit'; seen.folk.joy = 2.4; }, cheer(i, t = 2) { if (plots[i].folk) plots[i].folk.joy = t; },
    // The parts of the screen the buttons need: along the bottom, the top and the right.
    under(v, top = 0.04, side = 0) { under0 = clamp(v, 0.02, 0.5); aside0 = clamp(side, 0, 0.4); over0 = clamp(top, 0.02, 0.3); },
    // Where things are on the screen, for fingers and for the hand that points.
    plots: () => plots.map((plot) => ({ i: plot.i, built: Boolean(plot.about?.w), ...project(wide(plot, 0, Math.max(1.5, plot.high * 0.4), 0)), top: project(wide(plot, 0, plot.high + 1, 0)) })), spots: () => ({ pad: here(PAD, Math.max(1, pileY() - 0.6), 1.7), tower: here(0, topY() + 0.4, 1.7), top: here(0, topY() - 0.6, 1.7), dark: (() => { const [i] = Array.from({ length: site.rows * WINDOWS }, (_, n) => n).filter((n) => !site.lit.has(n)); return i === undefined ? null : project(paneAt(i)); })() }),
    snap(id) { const [type, a, b] = id.split(':'), build = type === 'kind' ? (kit) => buildShop(kit, a) : type === 'roof' ? (kit) => buildRoof(kit, new Group(), a, b) : undefined, url = snapThing(renderer, k, type === 'folk' ? FOLK_MODEL[a][0] : a, { ratio, px: 240, ...(build ? { build } : {}) }); renderer.setClearColor('#000000', 1); return url; },
    state: () => ({ mode, frame, look, floors: site.floors.length, pile: site.pile.length, job: site.job && { ...site.job }, load: load?.phase ?? null, hook: { x: at.x, y: at.y }, lift: site.ride && { ...site.ride }, lit: site.lit.size, rows: site.rows, dark, settled: view.t >= 1, cam: view.p.toArray(), ratio, info: { ...renderer.info.render }, memory: { ...renderer.info.memory } }),
    dispose() { alive = false; cancelAnimationFrame(raf); watcher.disconnect(); canvas.removeEventListener('webglcontextlost', lost); clearSite(); plots.forEach((plot) => stand(plot, null)); land.traverse((m) => { if (m.userData.own) { m.geometry.dispose(); m.material.dispose(); } }); baked.forEach(unbake); scene.background?.dispose?.(); scene.traverse((node) => { if (node.userData.baked) node.geometry.dispose(); }); owned.forEach((one) => one.dispose()); bits.dispose(); panes.dispose(); stars.dispose(); sun.shadow.map?.dispose(); k.dispose(); low.dispose(); renderer.dispose(); },
  };
}
