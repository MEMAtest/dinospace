// The 3D board: one finger aims and drops, two fingers turn and zoom.
import * as THREE from 'three';
import { isLightDevice, shadowSize, sharpness } from '../../../shared/graphics.js';
import { PIECE, WORLD } from './blockCatalog.js';
import { createCrowd } from './blockCrowd.js';
import { groups, pick, tall } from './blockLogic.js';
import { drive, extent, fly, guided, hover, roadRadius, wanderer } from './blockLife.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DROP = 0.09; // seconds between blocks of a ready-made build

export function createBlockWorld(canvas, { size, reduced = false, onAim, onTap, onDrop, onLost }) {
  const half = size / 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const ratio = sharpness(2);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0x000000, 0);
  const shadows = !isLightDevice();
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
  const hemi = new THREE.HemisphereLight('#ffffff', '#7d8f6a', 2.1);
  const sun = new THREE.DirectionalLight('#fff4d8', 1.5);
  sun.position.set(6, 14, 9);
  sun.castShadow = shadows;
  sun.shadow.mapSize.setScalar(shadowSize(1024));
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 45 });
  sun.shadow.bias = -0.002;
  scene.add(hemi, sun);

  // The board, its studs and the road round it.
  const board = new THREE.Group();
  const owned = [];
  const keep = (thing) => { owned.push(thing); return thing; };
  const plateMat = keep(new THREE.MeshLambertMaterial());
  const studMat = keep(new THREE.MeshLambertMaterial());
  const rimMat = keep(new THREE.MeshLambertMaterial());
  const roadMat = keep(new THREE.MeshLambertMaterial());
  const plate = new THREE.Mesh(keep(new THREE.BoxGeometry(size, 0.3, size)), plateMat);
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  const rim = new THREE.Mesh(keep(new THREE.BoxGeometry(size + 0.4, 0.4, size + 0.4)), rimMat);
  rim.position.y = -0.33;
  const studs = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 10)), studMat, size * size);
  const spot = new THREE.Matrix4();
  for (let i = 0; i < size * size; i += 1) studs.setMatrixAt(i, spot.makeTranslation((i % size) + 0.5 - half, 0.03, Math.floor(i / size) + 0.5 - half));
  const road = new THREE.Mesh(keep(new THREE.RingGeometry(roadRadius(size) - 0.7, roadRadius(size) + 0.7, 64)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = -0.4;
  road.receiveShadow = true;
  road.visible = false;
  board.add(plate, rim, studs, road);
  scene.add(board);

  // Soft halos round lamps and windows at night.
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const paint = dot.getContext('2d');
  const fade = paint.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,230,130,.85)');
  fade.addColorStop(1, 'rgba(255,200,60,0)');
  paint.fillStyle = fade;
  paint.fillRect(0, 0, 64, 64);
  const haloGeo = keep(new THREE.BufferGeometry());
  haloGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120 * 3), 3));
  const haloMat = keep(new THREE.PointsMaterial({ map: keep(new THREE.CanvasTexture(dot)), size: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const halos = new THREE.Points(haloGeo, haloMat);
  halos.frustumCulled = false;
  scene.add(halos);

  const crowd = createCrowd(scene, { shadows });
  const ghost = createCrowd(scene, { ghost: true, capacity: 0.01 });
  const markGeo = keep(new THREE.BoxGeometry(1.14, 1.14, 1.14));
  const mark = new THREE.Mesh(markGeo, keep(new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.5, depthWrite: false })));
  mark.visible = false;
  scene.add(mark);
  // Shows where he has sent his car.
  const flag = new THREE.Mesh(keep(new THREE.TorusGeometry(0.42, 0.09, 8, 28)), keep(new THREE.MeshBasicMaterial({ color: '#fde047' })));
  flag.rotation.x = Math.PI / 2;
  flag.visible = false;
  scene.add(flag);

  let blocks = [], night = false, life = null, falling = new Map(), dirty = true, recolour = true, frame = 0, disposed = false;
  let width = 1, height = 1, yaw = 0.55, yawTo = 0.55, pitch = 0.74, zoom = 1, reach = 0, look = 0, lastTime = 0;
  const now = () => performance.now() / 1000;

  // The points which must stay on screen, and the camera that just fits them.
  const inView = () => {
    let top = blocks.reduce((high, b) => Math.max(high, b.y + tall(b.k)), 1);
    if (life?.groups.some((g) => ['fly', 'hover'].includes(g.act))) top += 3.2;
    const points = [];
    for (const x of [-half, half]) for (const z of [-half, half]) points.push(new THREE.Vector3(x, 0, z));
    for (const b of blocks) points.push(new THREE.Vector3(b.x + 0.5 - half, b.y + tall(b.k) + (top > 6 && life ? 3.2 : 0), b.z + 0.5 - half));
    if (road.visible) for (let i = 0; i < 8; i += 1) points.push(new THREE.Vector3(Math.cos(i * Math.PI / 4), 0, Math.sin(i * Math.PI / 4)).multiplyScalar(roadRadius(size) + 0.5));
    return { points, middle: top / 2 };
  };
  const fit = (points, middle, angle, up) => {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.93, tanH = tanV * camera.aspect;
    const toward = new THREE.Vector3(Math.sin(angle) * Math.cos(up), Math.sin(up), Math.cos(angle) * Math.cos(up));
    const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const high = new THREE.Vector3().crossVectors(toward, right);
    const q = new THREE.Vector3();
    return points.reduce((far, p) => {
      q.copy(p).y -= middle;
      return Math.max(far, q.dot(toward) + Math.abs(q.dot(right)) / tanH, q.dot(toward) + Math.abs(q.dot(high)) / tanV);
    }, 1);
  };
  const aimCamera = (distance, targetY, angle = yaw, up = pitch) => {
    camera.position.set(Math.sin(angle) * Math.cos(up) * distance, targetY + Math.sin(up) * distance, Math.cos(angle) * Math.cos(up) * distance);
    camera.lookAt(0, targetY, 0);
    camera.updateMatrixWorld();
  };
  const goalView = () => {
    const { points, middle } = inView();
    return { far: fit(points, middle, yawTo, pitch) * zoom, middle };
  };

  function motion(i, t) {
    const fall = falling.get(i);
    if (fall !== undefined) {
      const u = (t - fall) / 0.22;
      if (u < 0) return { hidden: true };
      if (u < 1) return { drop: (1 - u * u) * 3 };
    }
    if (!life) return null;
    const s = t - life.began;
    const actor = life.actors.get(i);
    const b = blocks[i];
    const out = actor ? { pose: actor.pose, box: actor.box, quarter: actor.quarter?.(b) } : {};
    if (b.k === 'door') out.door = clamp(s * 1.5, 0, 1) * 1.5;
    if (b.k === 'tree') out.sway = Math.sin(s * 2 + i) * 0.07;
    if (b.k === 'person') out.wave = Math.sin(s * 6 + i) * 0.5;
    if (actor?.act === 'drive' && b.k === 'wheel') out.roll = actor.guide ? (actor.rolled ?? 0) : -s * 7;
    if (b.k === 'prop') out.spin = s * (actor?.act === 'hover' ? 16 : 5);
    if (actor?.act === 'fly' && b.k === 'jet' && actor.pose.flame) out.flame = s + 0.01;
    return out;
  }

  function step(t) {
    if (!life) return;
    const s = t - life.began;
    const dt = Math.min(0.05, Math.max(0, t - (life.last ?? t)));
    life.last = t;
    for (const group of life.groups) {
      if (group.guide) {
        Object.assign(group.pose, group.guide.step(dt, s));
        group.rolled = (group.rolled ?? 0) - dt * 9 * group.pose.moving;
        if (group.pose.moving < 0.1) flag.visible = false;
      } else if (group.move) Object.assign(group.pose, group.move(s));
    }
  }

  function render(t) {
    step(t);
    crowd.fill(blocks, half, { motion: (i) => motion(i, t), night, recolour: recolour || Boolean(life) || falling.size > 0 });
    recolour = false;
    let lit = 0;
    if (night) {
      const at = haloGeo.attributes.position;
      blocks.forEach((b, i) => {
        if ((b.k !== 'lamp' && b.k !== 'window') || lit >= 120 || falling.has(i)) return;
        const actor = life?.actors.get(i);
        let x = b.x + 0.5, y = b.y + (b.k === 'lamp' ? 0.75 : 0.5), z = b.z + 0.5;
        if (actor) {
          const { box, pose } = actor, c = Math.cos(pose.turn), sn = Math.sin(pose.turn);
          [x, z] = [box.cx + (x - box.cx) * c + (z - box.cz) * sn + pose.dx, box.cz - (x - box.cx) * sn + (z - box.cz) * c + pose.dz];
          y += pose.dy;
        }
        at.setXYZ(lit, x - half, y, z - half);
        lit += 1;
      });
      at.needsUpdate = true;
    }
    halos.visible = lit > 0;
    haloGeo.setDrawRange(0, lit);
    renderer.render(scene, camera);
  }

  function loop() {
    frame = 0;
    if (disposed || document.hidden) return;
    const t = now();
    const dt = Math.min(0.05, t - lastTime);
    lastTime = t;
    const goal = goalView();
    const ease = reduced ? 1 : Math.min(1, dt * 9);
    if (!reach) { reach = goal.far; look = goal.middle; }
    reach += (goal.far - reach) * ease;
    look += (goal.middle - look) * ease;
    yaw += (yawTo - yaw) * ease;
    const moving = Math.abs(goal.far - reach) > 0.01 || Math.abs(yawTo - yaw) > 0.002;
    aimCamera(reach, look);
    render(t);
    let landed = false;
    for (const [i, at] of falling) if (t - at >= 0.22) { falling.delete(i); landed = true; onDrop?.(falling.size); }
    if (moving || life || falling.size || landed || dirty) { dirty = false; frame = requestAnimationFrame(loop); }
  }
  const need = () => {
    dirty = true;
    if (!frame && !disposed && !document.hidden) { lastTime = now(); frame = requestAnimationFrame(loop); }
  };

  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    reach = 0;
    need();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  // ---- fingers --------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const fingers = new Map();
  let gesture = null, aimer = null, pinch = null;
  const hitAt = (x, y) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    return pick(blocks, [o.x + half, o.y, o.z + half], [d.x, d.y, d.z], size);
  };
  // While things are alive, a finger tells the nearest car or plane where to go.
  const lead = (x, y, first) => {
    const movers = life?.groups.filter((g) => ['drive', 'fly', 'hover'].includes(g.act)) ?? [];
    if (!movers.length) return false;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, camera);
    const o = ray.ray.origin, d = ray.ray.direction, away = -o.y / (Math.min(d.y, -0.05));
    const gx = o.x + d.x * away + half, gz = o.z + d.z * away + half;
    const near = (g) => Math.hypot(g.box.cx + g.pose.dx - gx, g.box.cz + g.pose.dz - gz);
    if (first || !life.led) life.led = movers.reduce((best, g) => (near(g) < near(best) ? g : best));
    const { led } = life;
    if (!led.guide) {
      const mine = new Set([...life.actors].filter(([, g]) => g === led).map(([i]) => i));
      const wall = new Set(blocks.flatMap((b, i) => (mine.has(i) || PIECE[b.k].friend || life.actors.has(i) || b.y > 1 ? [] : [`${b.x},${b.z}`])));
      const wide = Math.min(led.box.wide, led.box.deep) / 2 - 0.2;
      const blocked = led.act === 'drive' ? (px, pz) => [[-wide, 0], [wide, 0], [0, -wide], [0, wide], [0, 0]].some(([dx, dz]) => wall.has(`${Math.floor(px + dx)},${Math.floor(pz + dz)}`)) : undefined;
      led.guide = guided(led.box, size, led.pose, { blocked, high: led.act === 'drive' ? 0 : 3, speed: led.act === 'drive' ? 3.8 : 4.6 });
    }
    led.guide.to(gx, gz);
    flag.position.set(clamp(gx - half, -roadRadius(size) - 0.9, roadRadius(size) + 0.9), 0.1, clamp(gz - half, -roadRadius(size) - 0.9, roadRadius(size) + 0.9));
    flag.visible = true;
    need();
    return true;
  };
  const show = (preview) => {
    ghost.fill(preview?.block ? [preview.block] : [], half);
    const target = blocks[preview?.mark];
    mark.visible = Boolean(target);
    if (target) {
      mark.scale.set(1, tall(target.k), 1);
      mark.position.set(target.x + 0.5 - half, target.y + tall(target.k) / 2, target.z + 0.5 - half);
    }
    need();
  };
  const pair = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  const down = (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) {
      gesture = 'aim';
      aimer = e.pointerId;
      if (lead(e.clientX, e.clientY, true)) { gesture = 'lead'; return; }
      show(onAim?.(hitAt(e.clientX, e.clientY)));
    } else {
      gesture = 'turn';
      show(null);
      pinch = pair();
    }
  };
  const move = (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    finger.x = e.clientX;
    finger.y = e.clientY;
    if (gesture === 'lead' && e.pointerId === aimer) lead(e.clientX, e.clientY, false);
    else if (gesture === 'aim' && e.pointerId === aimer) show(onAim?.(hitAt(e.clientX, e.clientY)));
    else if (gesture === 'turn' && fingers.size >= 2) {
      const next = pair();
      yaw = yawTo = yaw - (next.x - pinch.x) * 0.009;
      pitch = clamp(pitch + (next.y - pinch.y) * 0.005, 0.35, 1.25);
      zoom = clamp(zoom * (pinch.gap / next.gap), 0.7, 1.35);
      pinch = next;
      need();
    }
  };
  const lift = (e, cancelled) => {
    if (!fingers.delete(e.pointerId)) return;
    if (gesture === 'aim' && e.pointerId === aimer) {
      const hit = cancelled ? null : hitAt(e.clientX, e.clientY);
      show(null);
      gesture = 'done';
      if (hit) onTap?.(hit);
    }
    if (!fingers.size) gesture = null;
  };
  const up = (e) => lift(e, false);
  const cancel = (e) => lift(e, true);
  const hide = () => { if (!document.hidden) need(); };
  const lost = (e) => { e.preventDefault(); onLost?.(); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', hide);

  const stop = () => { life = null; flag.visible = false; road.visible = false; recolour = true; need(); };

  // Numbers for checking speed from outside.
  canvas.blockStats = () => ({ poses: life?.groups.map((g) => ({ act: g.act, led: Boolean(g.guide), ...g.pose })), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, blocks: blocks.length });

  return {
    // `build` drops the new blocks in one by one, in order.
    setBlocks(next, build = false) {
      if (next === blocks) return;
      stop();
      falling = new Map();
      if (build && !reduced) {
        const t = now(), gap = Math.min(DROP, 6 / Math.max(1, next.length));
        next.forEach((_, i) => falling.set(i, t + i * gap));
      }
      blocks = next;
      mark.visible = false;
      need();
    },
    setWorld(id) {
      const w = WORLD[id] ?? WORLD.meadow;
      plateMat.color.set(w.plate);
      studMat.color.set(w.stud);
      rimMat.color.set(w.rim);
      roadMat.color.set(w.road);
      need();
    },
    setNight(on) {
      night = on;
      hemi.intensity = on ? 1.3 : 2.1;
      hemi.color.set(on ? '#8ea2ff' : '#ffffff');
      sun.intensity = on ? 0.6 : 1.5;
      sun.color.set(on ? '#9fb4ff' : '#fff4d8');
      recolour = true;
      need();
    },
    // Bring it to life: cars drive, rockets fly, faces and friends wander.
    live(on) {
      if (!on) { stop(); return []; }
      falling = new Map();
      const found = groups(blocks);
      const solid = new Set(blocks.filter((b) => b.y === 0 && !['dino', 'person'].includes(b.k)).map((b) => `${b.x},${b.z}`));
      const actors = new Map(), list = [];
      const add = (indexes, act, make) => {
        const box = extent(blocks, indexes);
        const group = { act, box, pose: { dx: 0, dy: 0, dz: 0, turn: 0 }, move: make(box) };
        if (act === 'drive') {
          const axis = box.deep > box.wide ? 1 : 0;
          group.quarter = (b) => (b.k === 'wheel' ? axis : b.r);
        }
        indexes.forEach((i) => actors.set(i, group));
        list.push(group);
      };
      let cars = 0, rockets = 0, spinners = 0;
      for (const { list: indexes, act } of found) {
        if (act === 'drive') { const n = cars; cars += 1; add(indexes, act, (box) => (s) => drive(s, box, size, n)); }
        else if (act === 'fly') { const n = rockets; rockets += 1; add(indexes, act, () => (s) => fly(s, n)); }
        else if (act === 'hover') { const n = spinners; spinners += 1; add(indexes, act, (box) => (s) => hover(s, box, size, n)); }
        else if (act === 'walk') add(indexes, act, (box) => { const ground = new Set(solid); indexes.forEach((i) => ground.delete(`${blocks[i].x},${blocks[i].z}`)); return wanderer(box, ground, size); });
      }
      blocks.forEach((b, i) => {
        if (actors.has(i) || (b.k !== 'dino' && b.k !== 'person')) return;
        if (b.y === 0) add([i], 'walk', (box) => wanderer(box, solid, size));
        else add([i], 'hop', () => (s) => ({ dy: Math.abs(Math.sin(s * 4 + i)) * 0.3, turn: Math.sin(s * 1.3 + i) * 0.8 }));
      });
      life = { began: now(), groups: list, actors };
      road.visible = cars > 0;
      need();
      return [...new Set(list.map((g) => g.act))];
    },
    preview(block) { ghost.fill(block ? [block] : [], half); mark.visible = false; need(); },
    flag(index) { show({ mark: index }); },
    turn(by) { yawTo += by; need(); },
    // A small picture of some blocks, drawn with the same pieces as the board.
    picture(list, px = 160, angle = 0.55) {
      const wasNight = night, seen = [board.visible, mark.visible, halos.visible];
      if (wasNight) this.setNight(false);
      board.visible = mark.visible = halos.visible = false;
      ghost.fill([], half);
      const xs = list.map((b) => b.x), zs = list.map((b) => b.z);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2, low = Math.min(...list.map((b) => b.y));
      const shifted = list.map((b) => ({ ...b, x: b.x - mx + half - 0.5, z: b.z - mz + half - 0.5, y: b.y - low }));
      crowd.fill(shifted, half, {});
      const corners = [];
      for (const b of shifted) for (const dx of [0, 1]) for (const dy of [0, tall(b.k)]) for (const dz of [0, 1]) corners.push(new THREE.Vector3(b.x + dx - half, b.y + dy, b.z + dz - half));
      const middle = Math.max(...corners.map((p) => p.y)) / 2;
      renderer.setPixelRatio(1);
      renderer.setSize(px, px, false);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
      aimCamera(fit(corners, middle, angle, 0.5), middle, angle, 0.5);
      renderer.render(scene, camera);
      const url = canvas.toDataURL('image/png');
      [board.visible, mark.visible, halos.visible] = seen;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (wasNight) this.setNight(true);
      recolour = true;
      // Redraw at once so the board never blinks.
      if (!reach) { const goal = goalView(); reach = goal.far; look = goal.middle; }
      aimCamera(reach, look);
      render(now());
      need();
      return url;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      document.removeEventListener('visibilitychange', hide);
      for (const [type, fn] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', cancel], ['lostpointercapture', cancel], ['webglcontextlost', lost]]) canvas.removeEventListener(type, fn);
      crowd.dispose();
      ghost.dispose();
      studs.dispose();
      owned.forEach((thing) => thing.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
