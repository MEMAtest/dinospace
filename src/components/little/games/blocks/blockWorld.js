// The 3D board: draws the blocks, listens to his fingers, and runs "Go!".
import * as THREE from 'three';
import { sharpness } from '../../../shared/graphics.js';
import { createView } from './blockCamera.js';
import { PIECE } from './blockCatalog.js';
import { createCrowd } from './blockCrowd.js';
import { watchFingers } from './blockFingers.js';
import { createGlow, createHalos, createShade } from './blockGlow.js';
import { createLife, RIDEABLE } from './blockLive.js';
import { pick, tall } from './blockLogic.js';
import { drawnOf, shadeUnder } from './blockLook.js';
import { carriedBy } from './blockMachine.js';
import { createMarks } from './blockMarks.js';
import { createScene } from './blockScene.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const DROP = 0.09; // seconds between blocks of a ready-made build
const FALL = 0.22;
const HOP = 1.1; // how far one block falls when he puts it down
const SWING = 14; // how far a finger goes on the sky before the board turns with it
const LIFT = 54; // a piece he carries hangs a little above his finger, so he can see it
const now = () => performance.now() / 1000;
const AWAY = 0.45; // seconds it takes to sweep the board clean
const STEERED = new Set(['drive', 'sail', 'fly', 'hover']);

// onFinger(phase, hit)  a finger while building; returns what to show: { ghosts, marks }
// onPress(what)         he pressed a button, door, lamp or light while it is alive
// onRide(riding)        he got into something, or out again
// onHorn(act)           he tapped the screen from the driver's seat
// `turntable`: nothing is built here; any finger turns the whole board.
// `open`: the big land of My World. A finger on a thing (`onGrab` says what is one) moves it; elsewhere it moves the land.
// onBeat(life)          a few times a second while it is alive
// onRing()              a bell rings by itself
// onFolk(what)          what his friends get up to, and what he tells them: picked, sent, cannot...
export function createBlockWorld(
  canvas,
  {
    size,
    reduced = false,
    turntable = false,
    open = false,
    onGrab,
    onFinger,
    onDrop,
    onPress,
    onRide,
    onHorn,
    onStation,
    onCouple,
    onFolk,
    onRing,
    onClose,
    onBeat,
    onLost,
  },
) {
  const half = size / 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const ratio = sharpness(2);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0x000000, 0);
  const set = createScene(size, { open }),
    { scene, keep } = set;
  renderer.shadowMap.enabled = set.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
  const view = createView(camera, size, reduced, open ? 0.22 : undefined);

  const still = createCrowd(scene, { shadows: set.shadows, plain: open });
  const moving = createCrowd(scene, { shadows: set.shadows, plain: open });
  const ghost = createCrowd(scene, { ghost: true });
  const picked = createGlow(scene, half, '#ffe600', 0.5),
    marked = createGlow(scene, half, '#ff3b30', 0.5),
    flash = createGlow(scene, half, '#ffffff', 0.65),
    refused = createGlow(scene, half, '#ff3b30', 0.7),
    bulb = createGlow(scene, half, '#ffe600', 0.55, true);
  const shade = createShade(scene, keep),
    halos = createHalos(scene, keep),
    marks = createMarks(scene, half);
  // Shows where he has sent his car.
  const flag = new THREE.Mesh(
    keep(new THREE.TorusGeometry(0.42, 0.09, 8, 28)),
    keep(new THREE.MeshBasicMaterial({ color: '#fde047' })),
  );
  flag.rotation.x = Math.PI / 2;
  flag.visible = false;
  scene.add(flag);
  // Round the friend he has picked.
  const ring = new THREE.Mesh(flag.geometry, keep(new THREE.MeshBasicMaterial({ color: '#ff4fa3' })));
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  let blocks = [],
    drawn = [],
    movers = new Set(),
    night = false,
    life = null,
    riding = null,
    led = null,
    chosen = null,
    sweeping = null,
    flashing = 0,
    refusing = 0,
    falling = new Map(),
    one = false; // only the block he has just put down is falling
  let refill = true,
    dirty = true,
    frame = 0,
    disposed = false,
    lastTime = 0,
    beat = 0,
    goal = null,
    width = 1,
    height = 1;

  // ---- drawing --------------------------------------------------------------
  const fallOf = (i, t) => {
    const began = falling.get(i);
    if (began === undefined) return null;
    const u = (t - began) / FALL;
    if (u < 0) return { hidden: true };
    return u < 1 ? { drop: (1 - u * u) * (one ? HOP : 3) } : null;
  };
  const motion = (i) => {
    const m = life.motion(i);
    // His own smoke would hide the view.
    if (m?.puff && riding && life.actors.get(i) === riding) m.puff = 0;
    return m;
  };
  // Where a block is now, on screen terms: carried along if something carries it.
  function middleOf(i) {
    const b = drawn[i],
      actor = life?.actors.get(i),
      friend = life?.folk.get(i)?.at;
    if (friend) return [friend.x - half, friend.y + friend.size * 0.5, friend.z - half];
    const [sx, sy, sz] = life?.shiftOf(i) ?? [0, 0, 0];
    let x = b.x + 0.5 + (b.ox ?? 0) + sx,
      y = b.y - (b.sink ?? 0) + tall(b.k) / 2 + sy,
      z = b.z + 0.5 + (b.oz ?? 0) + sz;
    for (const arm of life?.armsOn(i) ?? []) [x, y, z] = carriedBy(arm, [x, y, z]);
    if (actor) {
      const { box, pose } = actor,
        c = Math.cos(pose.turn),
        s = Math.sin(pose.turn);
      [x, z] = [box.cx + (x - box.cx) * c + (z - box.cz) * s + pose.dx, box.cz - (x - box.cx) * s + (z - box.cz) * c + pose.dz];
      y += pose.dy;
    }
    return [x - half, y, z - half];
  }
  function lights() {
    const spots = [];
    blocks.forEach((b, i) => {
      const lamp = PIECE[b.k].works === 'lamp';
      if ((!lamp && b.k !== 'window') || falling.has(i)) return;
      const lit = lamp && life ? life.motion(i)?.lit : undefined;
      if (lit !== true && (!night || lit === false)) return;
      const [x, y, z] = middleOf(i);
      spots.push([x, y + (tall(b.k) - 1) * 0.35, z]);
    });
    halos.fill(spots);
  }
  // A soft dark patch under everything that touches the ground, so it stands there and does not float.
  const ground = () => {
    const spots = [],
      under = new Set();
    drawn.forEach((b, i) => {
      if (b.y === 0 && PIECE[blocks[i]?.k]?.flat && !falling.has(i)) under.add(b.x + b.z * size);
      const wide = shadeUnder(b);
      if (!wide || falling.has(i)) return;
      const [x, y, z] = middleOf(i);
      spots.push([x, z, wide * Math.max(0.2, 1 - Math.max(0, y - tall(b.k) / 2) * 0.3)]);
    });
    shade.fill(sweeping ? [] : spots);
    set.layPits(under);
  };
  function render(t) {
    if (shown?.lit) bulb.glow(0.1 + 0.3 * (0.5 + 0.5 * Math.sin(t * 5)));
    if (sweeping) {
      const u = clamp((t - sweeping.began) / AWAY, 0, 1);
      still.fill(sweeping.drawn, half, { night, motion: () => ({ size: 1 - u, drop: u * u * 3 }) });
      moving.fill([], half);
      if (u === 1) sweeping = null;
    } else if (life) {
      if (refill) still.fill(drawn, half, { night, only: (i) => !movers.has(i) });
      moving.fill(drawn, half, { motion, night, only: (i) => movers.has(i) });
    } else if (refill || falling.size) {
      still.fill(drawn, half, { motion: falling.size ? (i) => fallOf(i, t) : undefined, night });
      moving.fill([], half);
    }
    if (refill || life || falling.size) {
      lights();
      ground();
    }
    refill = false;
    marks.show(life?.folk.marks);
    const who = chosen === null ? null : life?.folk.get(chosen)?.at;
    ring.visible = Boolean(who);
    if (who) ring.position.set(who.x - half, 0.1, who.z - half);
    flash.show(flashing > t);
    refused.show(refusing > t);
    renderer.render(scene, camera);
  }
  function loop() {
    frame = 0;
    if (disposed || document.hidden) return;
    const t = now(),
      dt = clamp(t - lastTime, 0, 0.05);
    lastTime = t;
    if (life) {
      life.step(dt);
      if (led?.guide && led.pose.moving < 0.1) flag.visible = false;
      beat -= dt;
      if (beat < 0) {
        beat = 0.25;
        onBeat?.(life);
      }
    }
    let turning = false;
    if (riding) view.ride(life.seat(riding), dt);
    else turning = view.step(dt);
    render(t);
    let landed = false;
    for (const [i, at] of falling) {
      if (t - at < FALL) continue;
      falling.delete(i);
      landed = refill = true;
      if (!one) onDrop?.(falling.size);
    }
    if (turning || life || shown?.lit || sweeping || falling.size || landed || dirty || flashing > t || refusing > t) {
      dirty = false;
      frame = requestAnimationFrame(loop);
    }
  }
  const need = () => {
    dirty = true;
    if (!frame && !disposed && !document.hidden) {
      lastTime = now();
      frame = requestAnimationFrame(loop);
    }
  };
  const lookAgain = () => {
    if (open) {
      // The corners may go off the screen: he looks at the middle.
      const deep = width > height ? 0.17 : 0.04,
        edge = [0.05, 0.95].flatMap((x) =>
          [deep, 1 - deep].map((z) => ({ k: 'block', x: x * size - 0.5, y: 0, z: z * size - 0.5 })),
        );
      // Whatever is tall stays in the picture up to its top.
      view.watch([...edge, ...blocks.filter((b) => b.y > 0), ...(life?.reach() ?? [])]);
      need();
      return;
    }
    view.watch([...blocks, ...(shown?.lit ?? []), ...(goal ?? []), ...(life?.reach() ?? [])], {
      flying: Boolean(life?.groups.some((g) => g.act === 'fly' || g.act === 'hover')),
      whole: Boolean(life?.groups.some((g) => g.act !== 'stay')) || Boolean(life?.folk.folk.length),
      guided: Boolean(goal),
    });
    need();
  };
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (open) view.start(0.16, width > height ? 0.78 : 0.98);
    else view.shape(width / height);
    view.forget();
    need();
  };

  // ---- fingers --------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const spot = new THREE.Vector3();
  const lineAt = (x, y) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, camera);
    const o = ray.ray.origin,
      d = ray.ray.direction;
    return { origin: [o.x + half, o.y, o.z + half], dir: [d.x, d.y, d.z] };
  };
  const groundAt = (x, y) => {
    const { origin, dir } = lineAt(x, y);
    const away = -origin[1] / Math.min(dir[1], -0.05);
    return [origin[0] + dir[0] * away, origin[2] + dir[2] * away];
  };
  let shown = null;
  const show = (preview) => {
    shown = preview;
    ghost.fill(drawnOf(preview?.ghosts ?? []), half);
    marked.fill((preview?.marks ?? []).map((i) => blocks[i]).filter(Boolean));
    bulb.fill(preview?.lit ?? []);
    if (preview?.lit) lookAgain(); // it may be up in the air, out of sight
    need();
  };
  const build = (phase, x, y) => {
    const line = lineAt(x, y);
    const hit = pick(blocks, line.origin, line.dir, size);
    show(onFinger?.(phase, hit, line));
  };

  // What he is pointing at while things are alive: easy to hit, even when it moves.
  function targetAt(x, y) {
    const r = canvas.getBoundingClientRect(),
      { folk } = life;
    const useful = (i) => folk.things.some((o) => o.i === i) || folk.taxis.some((o) => o.has(i));
    let best = null,
      near = Infinity;
    blocks.forEach((b, i) => {
      const actor = life.actors.get(i);
      const canRide = !riding && actor && RIDEABLE.has(actor.act) && life.goes(actor);
      const friend = !riding && folk.canPick(i);
      const press = life.handle(i) !== undefined;
      const wanted = chosen === null ? press || canRide || friend : i === chosen || folk.canMeet(i) || useful(i);
      if (!wanted) return;
      spot.set(...middleOf(i));
      const away = spot.distanceTo(camera.position);
      spot.project(camera);
      if (spot.z > 1) return;
      const reach = clamp(
        (r.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * away)) * 0.75,
        chosen === null ? 30 : 20,
        90,
      );
      const gap = Math.hypot(r.left + ((spot.x + 1) / 2) * r.width - x, r.top + ((1 - spot.y) / 2) * r.height - y) / reach;
      if (gap < 1 && gap < near) {
        near = gap;
        best = { i, friend, press, actor };
      }
    });
    return best;
  }
  // A finger on the ground tells the nearest car or plane he built where to go.
  function lead(x, y, first) {
    if (chosen !== null) return false;
    const movers = life.groups.filter((g) => STEERED.has(g.act) && (!riding || g === riding));
    if (!movers.length) return false;
    const [gx, gz] = groundAt(x, y);
    const near = (g) => Math.hypot(g.box.cx + g.pose.dx - gx, g.box.cz + g.pose.dz - gz);
    if (first || !led) led = movers.reduce((best, g) => (near(g) < near(best) ? g : best));
    const [fx, fz] = life.lead(led, gx, gz);
    flag.position.set(clamp(fx - half, -life.far, life.far), 0.1, clamp(fz - half, -life.far, life.far));
    flag.visible = true;
    return true;
  }
  let pointing = null;
  const choose = (i) => {
    if (chosen !== null) life?.folk.drop(chosen);
    chosen = i;
    if (i === null) return;
    life.folk.pick(i);
    onFolk?.('picked');
  };
  // One tap picks a friend, the next one says where to go. Told to go nowhere, he stays picked.
  function tell(target, x, y) {
    if (chosen === null) {
      if (!target?.friend) return false;
      choose(target.i);
      return true;
    }
    if (target?.i === chosen) {
      choose(null);
      return true;
    }
    const [gx, gz] = groundAt(x, y).map(Math.floor);
    const can = life.folk.send(chosen, target ? { block: target.i } : { cell: [gx, gz] });
    if (can) chosen = null;
    onFolk?.(can ? 'sent' : 'cannot');
    return true;
  }
  function play(phase, x, y) {
    if (phase === 'down') {
      pointing = targetAt(x, y);
      if (pointing) Object.assign(pointing, { x, y });
      else if (chosen !== null) return;
      else if (!lead(x, y, true) && riding) onHorn?.(riding.act === 'ride' ? riding.car.train.kind : riding.act);
    } else if (phase === 'move') {
      if (pointing && Math.hypot(x - pointing.x, y - pointing.y) < 26) return;
      if (pointing && !lead(x, y, true)) return;
      if (!pointing) lead(x, y, false);
      pointing = null;
    } else {
      const target = pointing;
      pointing = null;
      if (phase === 'cancel') return;
      if (!riding && tell(target, x, y)) {
        need();
        return;
      }
      if (!target) return;
      if (target.press) {
        const done = life.press(target.i);
        flash.fill(done.list.filter((i) => !life.actors.has(i)).map((i) => blocks[i]));
        flashing = now() + 0.35;
        onPress?.(done);
      } else api.ride(target.actor);
    }
    need();
  }
  let close = false;
  const closeUp = () => {
    if (view.isClose() === close) return;
    close = !close;
    onClose?.(close);
  };
  // One finger on the sky turns the whole board, as long as it does not only tap.
  let sky = null;
  const swing = (phase, x, y) => {
    if (phase === 'down') {
      const { origin, dir } = lineAt(x, y);
      const hit = life ? targetAt(x, y) : !turntable && pick(blocks, origin, dir, size);
      sky = hit && (life || !open || onGrab?.(hit)) ? null : { x, y, turning: false };
      return Boolean(sky);
    }
    if (!sky) return false;
    if (phase === 'move') {
      if (!sky.turning && Math.hypot(x - sky.x, y - sky.y) < SWING) return true;
      if (sky.turning && open) {
        const [ax, az] = groundAt(sky.x, sky.y),
          [bx, bz] = groundAt(x, y);
        view.slide(clamp(ax - bx, -3, 3), clamp(az - bz, -3, 3));
      } else if (sky.turning) view.pinch(x - sky.x, y - sky.y, 1);
      sky = { x, y, turning: true };
      need();
      return true;
    }
    const tapped = phase === 'up' && !sky.turning;
    sky = null;
    if (turntable) return true;
    if (tapped) (life ? play : build)('down', x, y);
    return !tapped;
  };
  const stopWatching = watchFingers(canvas, {
    one(phase, x, y) {
      if (life && (!open || riding)) play(phase, x, y);
      else if (!swing(phase, x, y)) (life ? play : build)(phase, x, y);
    },
    two(next, last) {
      if (riding) return;
      const [gx, gz] = groundAt(next.x, next.y);
      view.pinch(next.x - last.x, next.y - last.y, next.gap / last.gap, {
        x: clamp(gx - half, -half, half),
        z: clamp(gz - half, -half, half),
      });
      closeUp();
      need();
    },
  });

  const wake = () => {
    if (!document.hidden) need();
  };
  const lost = (e) => {
    e.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', wake);

  const getOut = () => {
    if (!riding) return;
    riding = null;
    life?.take(null);
    set.setRiding(false);
    view.ride(null);
    view.forget();
    onRide?.(false);
  };
  const stop = () => {
    getOut();
    if (life) drawn = drawnOf(blocks);
    life = null;
    led = null;
    chosen = null;
    flag.visible = false;
    refill = true;
    lookAgain();
  };

  const watcher = new ResizeObserver(resize);

  // Small pictures of lists of blocks, drawn with the same pieces as the board. `angles`: which side of each one he sees.
  function pictures(lists, px = 160, angles = []) {
    marks.show();
    const hidden = [set.board, halos.points, shade.mesh, flag, ring].map((thing) => [thing, thing.visible]);
    hidden.forEach(([thing]) => {
      thing.visible = false;
    });
    picked.show(false);
    set.setNight(false);
    ghost.fill([], half);
    moving.fill([], half);
    marked.fill([]);
    bulb.fill([]);
    renderer.setPixelRatio(1);
    renderer.setSize(px, px, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
    const urls = lists.map((list, n) => {
      const xs = list.map((b) => b.x),
        zs = list.map((b) => b.z);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2,
        mz = (Math.min(...zs) + Math.max(...zs)) / 2,
        low = Math.min(...list.map((b) => b.y));
      const shifted = drawnOf(list).map((b) => ({ ...b, x: b.x - mx + half - 0.5, z: b.z - mz + half - 0.5, y: b.y - low }));
      still.fill(shifted, half, {});
      const corners = [];
      for (const b of shifted) {
        // Wings reach over the squares beside them, and a piece by itself sticks out a little.
        const { flaps, limb } = PIECE[b.k.split('.')[0]] ?? {}, // what is drawn can have a shape of its own: `gear.1`
          side = flaps ? 0.9 : 0,
          more = list.length === 1 && limb ? 0.16 : 0;
        for (const dx of [0, 1])
          for (const dy of [0, tall(b.k) + more])
            for (const dz of [-side, 1 + side]) corners.push(new THREE.Vector3(b.x + dx - half, b.y + dy, b.z + dz - half));
      }
      view.portrait(corners, angles[n] ?? 0.55);
      renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    });
    // Put the board back at once, so it never blinks.
    hidden.forEach(([thing, was]) => {
      thing.visible = was;
    });
    picked.show(true);
    set.setNight(night);
    show(shown);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    refill = true;
    if (riding) view.ride(life.seat(riding), 1);
    else view.step(0);
    render(now());
    need();
    return urls;
  }

  const api = {
    // `build` drops the new blocks in one by one, in order. `from`: only the ones from there on are new.
    setBlocks(next, build = false, from = 0) {
      if (next === blocks) return;
      falling = new Map();
      const before = blocks;
      one = !build && !reduced && next.length === before.length + 1 && before.every((b, i) => b === next[i]);
      if (one) falling.set(before.length, now());
      // All gone: the old ones fly up and away.
      sweeping = !next.length && blocks.length && !build && !reduced ? { drawn, began: now() } : null;
      if (build && !reduced) {
        one = false;
        const t = now(),
          gap = Math.min(DROP, 6 / Math.max(1, next.length));
        next.forEach((_, i) => i >= from && falling.set(i, t + (i - from) * gap));
      }
      blocks = next;
      drawn = drawnOf(blocks);
      marked.fill([]);
      stop();
    },
    setPicks(list) {
      picked.fill(list.map((i) => blocks[i]).filter(Boolean));
      need();
    },
    // A mat under what he has picked in My World.
    setMat(cells) {
      picked.fill(cells.map(([x, z]) => ({ k: 'water', x, y: 0, z })));
      need();
    },
    setWorld(id) {
      set.setWorld(id);
      need();
    },
    // Without the board under it, for a photo.
    setBare(on) {
      set.board.visible = !on;
      shade.mesh.visible = !on;
      need();
    },
    setNight(on) {
      night = on;
      set.setNight(on);
      refill = true;
      need();
    },
    // Bring it to life. Returns what there is: rides, cars, rockets, friends...
    // `eager`: see blockFolk.js.
    live(on, eager) {
      if (!on) {
        if (life) stop();
        return { acts: [], rides: 0, buttons: 0 };
      }
      falling = new Map();
      show(null);
      drawn = drawnOf(blocks, true);
      life = createLife(blocks, size, {
        onStation: () => riding?.act === 'ride' && onStation?.(),
        onCouple,
        onFolk,
        onRing,
        eager,
      });
      movers = new Set(blocks.map((_, i) => i).filter((i) => life.motion(i)));
      refill = true;
      lookAgain();
      return {
        acts: life.acts,
        rides: life.vehicles().length,
        buttons: blocks.filter((b) => b.k === 'switch').length,
        folk: life.folk.folk.length,
        fun: life.folk.things.length + life.folk.taxis.length,
      };
    },
    // Gets into something that moves, or the next one along. Null gets out.
    ride(group = undefined) {
      if (group === null || !life) {
        getOut();
        lookAgain();
        return;
      }
      const all = life.vehicles();
      const next = group ?? all[(all.indexOf(riding) + 1) % all.length];
      if (!next) return;
      riding = next;
      choose(null);
      life.take(next);
      led = null;
      flag.visible = false;
      set.setRiding(true);
      view.ride(null);
      onRide?.(true);
      need();
    },
    // `bright`: the bulb shows it, so it has to stand out from everything round it.
    preview(block, bright) {
      show({ ghosts: block ? [block] : [], lit: block && bright ? [block] : undefined });
    },
    flag(index) {
      show({ marks: [index] });
    },
    // A piece on its way from the tray. It shows where it will land, and lands when he lets go.
    carry(phase, x, y) {
      if (life) return;
      const r = canvas.getBoundingClientRect(),
        high = y - LIFT;
      if (phase === 'cancel' || x < r.left || x > r.right || high < r.top || high > r.bottom) {
        show(onFinger?.('cancel'));
        return;
      }
      build('down', x, high);
      if (phase === 'up') build('up', x, high);
    },
    // Where this block is on the screen, for the hand that points at it.
    spot(b) {
      const p = new THREE.Vector3(b.x + 0.5 - half, b.y + tall(b.k) * 0.6, b.z + 0.5 - half).project(camera);
      return [(p.x + 1) / 2, (1 - p.y) / 2];
    },
    turn(by) {
      view.turn(by);
      need();
    },
    // All of what he is going to build fits in the picture from the start.
    frame(list) {
      goal = list;
      lookAgain();
    },
    seeAll() {
      view.seeAll();
      closeUp();
      need();
    },
    // Closer, to this square if he has picked something there, or further away again.
    nearer(grow, spot) {
      view.nearer(grow, spot && { x: spot[0] - half, z: spot[1] - half });
      closeUp();
      need();
    },
    middle: view.middle,
    // No room: they blink red.
    refuse(list) {
      refused.fill(list.map((i) => blocks[i]).filter(Boolean));
      refusing = now() + 0.6;
      need();
    },
    pictures,
    angle: view.angle,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      stopWatching();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', lost);
      [still, moving, ghost, picked, marked, bulb, flash, refused, marks, set].forEach((thing) => thing.dispose());
      renderer.dispose();
      renderer.forceContextLoss(); // a tablet has room for only a few of these at a time
    },
  };

  // Numbers for checking from outside.
  canvas.blockStats = () => ({
    poses: life?.groups.map((g) => ({ act: g.act, led: Boolean(g.guide), kind: blocks[g.list[0]].k, ...g.pose })),
    folk: life?.folk.folk.map((f) => ({
      i: f.i,
      k: blocks[f.i].k,
      state: f.state,
      on: f.plan?.thing?.b.k ?? f.plan?.taxi?.id,
      ...f.at,
    })),
    chosen,
    riding: riding && { act: riding.act, ...life.seat(riding) },
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    blocks: blocks.length,
    where: (x, y, z) => {
      const r = canvas.getBoundingClientRect(),
        p = new THREE.Vector3(x + 0.5 - half, y, z + 0.5 - half).project(camera);
      return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
    },
    middle: (i) => {
      const r = canvas.getBoundingClientRect(),
        p = new THREE.Vector3(...middleOf(i)).project(camera);
      return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
    },
    motion: (i) => life?.motion(i),
  });
  watcher.observe(canvas);
  lookAgain();
  resize();
  return api;
}
