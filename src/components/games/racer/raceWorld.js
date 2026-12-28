import {
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { stagePad } from '../../shared/stagePad.js';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { TAU, questKit } from '../worldquest/questKit.js';
import { snapThing } from '../worldquest/questModels.js';
import { LANE } from './racePlan.js';
import { RIDERS, buildKart, signFace } from './raceModels.js';
import { CHUNK, FINISH, clamp, lerp, makeRoad, smooth } from './raceRoad.js';
import { buildGood } from './runModels.js';
import { createRunRoad, holdBack } from './runRoad.js';
import { glossy, brightRoom } from '../../shared/polish.js';

const WAIT = 13; // how far before a gate an untouched car stops
export const ASK = 66; // how far before a gate its question is asked
export { FINISH };

// `make` builds a kart and `face` draws a gate's picture, so another game can race its own cars and ask its own questions.
export function createRaceWorld(canvas, { reduced = false, on = () => {}, onLost, make = buildKart, face = signFace } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false }),
    light = isLightDevice();
  let ratio = sharpness(1.75),
    width = 1,
    height = 1,
    alive = true,
    raf = 0,
    before = performance.now(),
    slow = 0,
    frames = 0,
    mode = null,
    clock = 0;
  renderer.setPixelRatio(ratio);
  const k = questKit(),
    low = questKit({ low: true }),
    owned = [],
    own = (thing) => {
      owned.push(thing);
      return thing;
    };
  const solid = own(glossy()),
    glow = own(new MeshBasicMaterial({ vertexColors: true }));
  const scene = new Scene(),
    camera = new PerspectiveCamera(58, 1, 0.1, 420),
    air = new HemisphereLight('#ffffff', '#c9d8a8', 1.9),
    sun = new DirectionalLight('#fff4d8', 2.2);
  scene.add(air, sun, sun.target);
  own(brightRoom(renderer, scene, air));
  // ---- sparks, dust and confetti -------------------------------------------
  const N = 170,
    bits = new InstancedMesh(own(new SphereGeometry(0.13, 6, 5)), own(new MeshBasicMaterial()), N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 }));
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  const tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    big3 = new Vector3();
  function burst(
    p,
    n,
    {
      speed = 5,
      colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'],
      life = 0.9,
      size = 1,
      fall = 9,
      up = 1.3,
      carry = null,
    } = {},
  ) {
    if (reduced) return;
    for (let i = 0; i < n; i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = size * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.4 + Math.random() * 0.6), Math.sin(a) * speed * Math.random());
      if (carry) b.v.addScaledVector(carry.way, carry.speed);
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, still, big3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
  }

  const R = makeRoad({ scene, air, sun, k, low, own, solid, glow, light }),
    { sky, at, spot, way, build, addThing } = R;

  // ---- karts -------------------------------------------------------------------------
  const shade = own(new MeshBasicMaterial({ color: '#101a3a', transparent: true, opacity: 0.26, depthWrite: false })),
    blob = own(new CircleGeometry(1.5, 28));
  function newKart(id, driver, s, side) {
    const body = bake(make(k, id, driver), solid, glow),
      group = new Group(),
      under = new Mesh(blob, shade);
    under.rotation.x = -Math.PI / 2;
    under.scale.set(0.62, 1, 1);
    under.position.y = 0.06;
    body.rotation.y = Math.PI / 2;
    const sway = new Group();
    sway.add(body);
    group.add(sway, under);
    group.rotation.order = 'YXZ';
    scene.add(group);
    return { id, group, sway, body, under, s, side, up: 0, vy: 0, speed: 0, spin: 0, hop: 0, lean: 0, flash: 0 };
  }
  const dropKart = (one) => {
    if (!one) return;
    unbake(one.body);
    one.group.removeFromParent();
  };
  function setKart(one, dt) {
    const f = at(one.s);
    spot(one.s, one.side, one.up, one.group.position);
    one.group.rotation.set(one.up > 0.3 ? f.tilt * 0.4 + clamp(one.vy * 0.03, -0.25, 0.3) : f.tilt, -f.turn, 0);
    one.under.position.y = 0.06 - one.up;
    one.under.scale.set(0.62 / (1 + one.up * 0.3), 1 / (1 + one.up * 0.3), 1);
    one.sway.rotation.set(0, -one.lean * 0.42 + (one.spin > 0 ? smooth(1 - one.spin) * TAU : 0), -one.lean * 0.13);
    one.sway.position.y =
      (one.hop > 0 ? Math.abs(Math.sin(one.hop * 7)) * 0.7 : 0) +
      (reduced ? 0 : Math.sin(clock * 26 + one.s) * 0.012 * Math.min(1, one.speed / 10));
    one.spin = Math.max(0, one.spin - dt / 0.85);
    one.hop = Math.max(0, one.hop - dt);
    one.body.userData.wheels.forEach((part) => {
      if (part.userData.roll) part.rotation.z -= (one.speed * dt) / part.userData.roll;
    });
  }

  let me = null,
    rivals = [],
    run = null,
    stage = null,
    extra = null, // the other drives: what they put on the road
    view = 0;
  const camAt = new Vector3(),
    camLook = new Vector3(),
    wantAt = new Vector3(),
    wantLook = new Vector3();
  let fresh = true;

  function drive(dt) {
    const { cruise } = run,
      gate = R.road.gates.find((one) => !one.done),
      ahead = gate ? gate.s - me.s : 999;
    let want = run.stopping ? Math.max(0, (FINISH + 34 - me.s) * 0.75) : run.going ? cruise : 0;
    // A little slower while he is choosing, so there is always time.
    if (gate?.q && ahead < ASK && run.turbo <= 0 && !run.stopping) want *= run.calm;
    if (run.turbo > 0) {
      run.turbo -= dt;
      want += 11;
    }
    if (me.spin > 0) want *= 0.5;
    if (run.bump > 0) {
      run.bump -= dt;
      want *= 0.7;
    }
    me.speed = lerp(me.speed, want, Math.min(1, dt * (run.turbo > 0 ? 3.4 : 2.2)));
    // The car never picks a gate by itself: nobody has touched the game since the last one, so it stops and waits.
    if (gate?.q && !run.touched && ahead < WAIT + 14) {
      me.speed = Math.min(me.speed, Math.max(0, (ahead - WAIT) * 1.6));
      if (me.speed < 0.6 && gate.waiting !== true) {
        gate.waiting = true;
        on('wait', R.road.gates.indexOf(gate));
      }
    }
    const held = extra?.drive(dt, me, run);
    if (held) me.speed = holdBack(me.speed, held);
    const was = me.s;
    me.s += me.speed * dt;
    const to = (run.lane - 1) * LANE,
      dx = to - me.side,
      move = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(1.2, Math.abs(dx) * 5.2) * dt * (me.speed > 2 ? 1 : 0.4));
    me.side += move;
    me.lean = lerp(me.lean, clamp(move / Math.max(dt, 0.001) / 9, -1, 1), Math.min(1, dt * 9));
    // Up the ramp, and through the air.
    const ramp = R.road.things.find((one) => one.kind === 'ramp' && me.s > one.s - 2.8 && me.s < one.s + 2.8);
    if (ramp) {
      me.up = ((me.s - ramp.s + 2.8) / 5.6) * 1.45;
      me.vy = 0;
      run.onRamp = true;
    } else {
      if (run.onRamp) {
        run.onRamp = false;
        me.vy = 8.4;
        on('jump');
      }
      if (held?.up) {
        me.vy = 9.6;
        on('hop');
      }
      if (me.up > 0 || me.vy > 0) {
        me.vy -= 15 * dt;
        me.up += me.vy * dt;
        if (me.up <= 0) {
          me.up = 0;
          me.vy = 0;
          if (!reduced) burst(me.group.position, 12, { colours: ['#ffffff', '#e8e0d0'], size: 1.4, speed: 3, fall: 2 });
          on('land');
        }
      }
    }
    for (const one of R.road.things) {
      if (one.gone || one.kind === 'ramp' || one.s < was - 1.6 || one.s > me.s + 1.7) continue;
      const near = Math.abs((one.lane - 1) * LANE - me.side);
      if (one.kind === 'star') {
        if (near < 1.75 && (one.up > 0 ? me.up > 0.4 : me.up < 1.4)) {
          one.gone = true;
          one.g.visible = false;
          burst(one.g.position.clone().setY(one.g.position.y + 1.1), 9, {
            colours: ['#ffd21f', '#fff3b0'],
            speed: 4,
            carry: { way: way(me.s), speed: me.speed * 0.8 },
          });
          on('star');
        }
      } else if (near < 1.5 && me.up < 0.8) {
        one.gone = true;
        if (one.kind === 'boost') {
          run.turbo = Math.max(run.turbo, 0.9);
          on('boost');
        } else if (one.kind === 'puddle') {
          me.spin = 1;
          burst(me.group.position, 22, {
            colours: R.road.id === 'candy' ? ['#7a4a2c', '#a8703f'] : ['#58b9ff', '#d4f2ff'],
            speed: 6,
          });
          on('puddle');
        } else {
          one.v = new Vector3()
            .copy(way(me.s))
            .multiplyScalar(me.speed * 1.5)
            .setY(9);
          run.bump = 0.5;
          on('cone');
        }
      }
    }
    if (gate) {
      if (ahead < ASK && !gate.asked) {
        gate.asked = true;
        on('ask', R.road.gates.indexOf(gate));
      }
      if (me.s >= gate.s) {
        gate.done = true;
        run.touched = false;
        const lane = clamp(Math.round(me.side / LANE) + 1, 0, 2);
        on('gate', { i: R.road.gates.indexOf(gate), lane });
      }
    }
    if (!run.stopping && me.s >= FINISH) {
      run.stopping = true;
      run.over = 1.7;
      for (const x of [-4, 0, 4]) burst(spot(FINISH, x, 5), 24, { speed: 7, life: 1.6, size: 1.4, fall: 5 });
      on('finish');
    }
    if (run.stopping && run.over > 0) {
      run.over -= dt;
      if (run.over <= 0) {
        mode = 'won';
        view = 0;
        me.hop = 2.4;
        on('won');
      }
    }
    if (!reduced && run.turbo > 0 && me.speed > 4)
      for (const x of [-0.42, 0.42])
        burst(spot(me.s - 1.6, me.side + x, 0.5 + me.up), 1, {
          colours: ['#ffb02e', '#ff5d2e', '#fff3b0'],
          size: 1.4,
          speed: 2.2,
          fall: -1,
          life: 0.26,
          carry: { way: way(me.s), speed: me.speed * 0.72 },
        });
  }
  function others(dt) {
    rivals.forEach((one, i) => {
      if (mode === 'won') {
        one.gap = -2.6 - i * 0.9;
        one.lane = [0, 2, 1][i];
        if (i === 2) one.gap = -5.4;
      } else if (Math.abs(one.off) < 6.5 && Math.abs((one.lane - 1) * LANE - me.side) < 2)
        one.lane = one.lane === 1 ? (me.side > 0 ? 0 : 2) : 1;
      else if (Math.random() < dt * 0.16) one.lane = Math.floor(Math.random() * 3);
      // Never two of them in the same place.
      for (const two of rivals)
        if (two !== one && Math.abs(two.off - one.off) < 4 && two.lane === one.lane && i > rivals.indexOf(two))
          one.lane = (one.lane + 1) % 3;
      const want = one.gap + (reduced || mode === 'won' ? 0 : Math.sin(clock * 0.7 + i * 2) * 0.9),
        was = one.off;
      one.off = lerp(one.off, want, Math.min(1, dt * (one.passing > 0 ? 1.5 : 0.9)));
      one.passing = Math.max(0, (one.passing ?? 0) - dt);
      one.s = me.s + one.off;
      one.speed = me.speed + (one.off - was) / Math.max(dt, 0.001);
      const to = (one.lane - 1) * LANE,
        dx = to - one.side,
        move = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0.8, Math.abs(dx) * 3) * dt);
      one.side += move;
      one.lean = lerp(one.lean, clamp(move / Math.max(dt, 0.001) / 9, -1, 1), dt * 6);
      const ramp = R.road.things.find((r) => r.kind === 'ramp' && one.s > r.s - 2.8 && one.s < r.s + 2.8);
      if (ramp) {
        one.up = ((one.s - ramp.s + 2.8) / 5.6) * 1.45;
        one.fly = true;
      } else {
        if (one.fly) {
          one.fly = false;
          one.vy = 8;
        }
        one.vy -= 15 * dt;
        one.up = Math.max(0, one.up + one.vy * dt);
        if (!one.up) one.vy = 0;
      }
      setKart(one, dt);
      one.group.visible = one.off > -14;
    });
  }
  function look(dt) {
    const aspect = width / height,
      wide = (Math.atan(Math.tan(0.56) / aspect) * 360) / Math.PI;
    let fov = clamp(Math.max(54, wide), 54, 86);
    if (mode === 'garage') {
      fov = aspect < 0.8 ? 58 : 42;
      const low = aspect < 0.8 ? clamp(aspect * 7 - 1.9, 1, 3.4) : 0; // higher in the picture, above the button
      wantAt.set(0, 502.6 - low * 0.4, 9.4 + low * 1.3);
      wantLook.set(0, stage.lift - low, 0);
    } else if (mode === 'won') {
      view += dt;
      const a = 0.55 + Math.sin(view * 0.35) * 0.35;
      spot(me.s + Math.cos(a) * (aspect < 0.8 ? 10.5 : 7.6), Math.min(5, me.side + Math.sin(a) * 7), 3, wantAt);
      spot(me.s - 1.2, me.side * 0.6, aspect < 0.8 ? 0.4 : 1.5, wantLook);
    } else {
      if (run?.turbo > 0 && !reduced) fov += 7;
      spot(me.s - (extra ? 12 : 8.6), me.side * 0.62, (extra ? 6.2 : 4.7) + me.up * 0.35, wantAt);
      spot(me.s + 13, me.side * 0.36, 1.5 + me.up * 0.2, wantLook);
    }
    if (fresh) {
      camAt.copy(wantAt);
      camLook.copy(wantLook);
      camera.fov = fov;
      fresh = false;
    } else if (mode === 'race') {
      camAt.copy(wantAt);
      camLook.lerp(wantLook, Math.min(1, dt * 12));
      camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 4));
    } else {
      const e = Math.min(1, dt * 2.6);
      camAt.lerp(wantAt, e);
      camLook.lerp(wantLook, e);
      camera.fov = lerp(camera.fov, fov, e);
    }
    camera.position.copy(camAt);
    camera.lookAt(camLook);
    camera.updateProjectionMatrix();
    if (R.road && me) {
      sun.position.copy(camAt).add(big3.set(-14, 30, 16));
      sun.target.position.copy(camLook);
      sun.target.updateMatrixWorld();
    }
  }
  function show(dt) {
    R.road.chunks.forEach(({ from, all }) => {
      all.visible = from + CHUNK > me.s - 34 && from < me.s + (light ? 165 : 215);
    });
    R.road.gates.forEach((gate) => {
      gate.group.visible = Boolean(gate.q) && gate.s > me.s - 14;
      if (!gate.group.visible) return;
      gate.joy = Math.max(0, gate.joy - dt);
      gate.lanes.forEach(({ lane, paint, board }, i) => {
        const win = gate.glow === i;
        if (win) {
          const p = 0.5 + Math.sin(clock * 9) * 0.5;
          paint.color.set('#2fe06a');
          paint.emissive.set('#19a34a').multiplyScalar(0.4 + p * 0.6);
          board.scale.setScalar(1.08 + p * 0.14);
        }
        if (gate.joy > 0 && gate.won === i) board.rotation.y = gate.joy * 9;
        if (gate.lost !== undefined && gate.lost === i) lane.rotation.z = Math.sin(clock * 26) * 0.06;
      });
    });
    for (const one of R.road.things) {
      const near = one.s > me.s - 12 && one.s < me.s + (light ? 100 : 135);
      if (one.v) {
        one.v.y -= 20 * dt;
        one.g.position.addScaledVector(one.v, dt);
        one.g.rotation.x += dt * 9;
        one.g.visible = near && one.g.position.y > at(one.s).y - 3;
        continue;
      }
      if (one.gone && one.kind === 'star') continue;
      one.g.visible = near;
      if (near && one.kind === 'star' && !reduced) one.body.rotation.y = Math.sin(clock * 3 + one.s) * 0.75;
    }
  }
  const tick = (now) => {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const gone = (now - before) / 1000,
      dt = Math.min(0.05, gone);
    before = now;
    clock += dt;
    if (!mode) return;
    if (gone > 0.0001 && gone < 0.4) {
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
    if (mode === 'garage') {
      if (!reduced) stage.kart.group.rotation.y += dt * 0.7;
      stage.kart.hop = Math.max(0, stage.kart.hop - dt);
      stage.kart.sway.position.y = stage.kart.hop > 0 ? Math.abs(Math.sin(stage.kart.hop * 7)) * 0.8 : 0;
    } else {
      drive(dt);
      setKart(me, dt);
      others(dt);
      show(dt);
      extra?.tick(dt, me, mode === 'won' ? camera : null);
      if (mode === 'won' && !reduced && Math.random() < dt * 5)
        burst(spot(me.s + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 11, 6), 7, {
          speed: 2.4,
          life: 2,
          size: 1.2,
          fall: 3,
          up: 0.6,
        });
    }
    look(dt);
    sparks(dt);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(1, Math.round(box?.width ?? 1));
    height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  function drop() {
    extra?.clear();
    extra = null;
    R.clear();
    dropKart(me);
    me = null;
    rivals.forEach(dropKart);
    rivals = [];
    run = null;
    if (stage) {
      dropKart(stage.kart);
      stage.set.removeFromParent();
      stage = null;
    }
    spark.forEach((b) => {
      b.t = 9;
    });
  }
  resize();
  raf = requestAnimationFrame(tick);

  return {
    // The kart on its stand, turning round.
    garage(id, driver, track) {
      const was = stage?.kart.group.rotation.y ?? -0.7;
      drop();
      mode = 'garage';
      fresh = true;
      scene.fog = null;
      scene.background = sky(track);
      air.color.set('#ffffff');
      air.groundColor.set('#c9b8f0');
      air.intensity = 1.9;
      sun.color.set('#fff4d8');
      sun.intensity = 2.3;
      sun.position.set(-5, 512, 9);
      sun.target.position.set(0, 500, 0);
      sun.target.updateMatrixWorld();
      const set = new Group();
      set.position.y = 500;
      stagePad(k, set, 2.5, 0.05);
      scene.add(set);
      const kart = newKart(id, driver, 0, 0);
      kart.group.position.set(0, 500.06, 0);
      kart.group.rotation.y = was;
      kart.hop = 0.45;
      stage = { set, kart, lift: 500 };
    },
    lift: (n) => {
      if (stage) stage.lift = 500 + n;
    },
    // `job` is one of the other drives: no gates and nobody to race, but things to fetch or a way to find.
    race({ track, kart, driver, things, big, calm, job = null }) {
      drop(); // whatever the last drive has left
      build(track);
      me = newKart(kart, driver, 0, 0);
      rivals = (job ? [] : RIDERS).map(([who, own], i) =>
        Object.assign(newKart(own === kart ? 'fire' : own, who, 0, 0), {
          off: [4.2, 7.4, 10.6][i] - 6,
          gap: [9, 15, 21][i],
          lane: [0, 2, 1][i],
          side: ([0, 2, 1][i] - 1) * LANE,
        }),
      );
      [0.4, 1.2, 3.8].forEach((off, i) => rivals[i] && (rivals[i].off = off));
      if (job) extra = createRunRoad({ R, k, solid, glow, scene, burst, on, reduced, job });
      things.forEach((one) => {
        addThing(one);
        if (one.kind === 'ramp')
          for (let i = 0; i < 5; i += 1)
            addThing({ kind: 'star', s: one.s + 7 + i * 2.6, lane: 1 }, 1.7 + Math.sin((i / 4) * Math.PI) * 1.1);
      });
      run = {
        lane: 1,
        going: false,
        turbo: 0,
        bump: 0,
        cruise: big ? 17 : 14.5,
        calm,
        stopping: false,
        over: 0,
        onRamp: false,
        touched: false,
      };
      rivals.forEach((one) => {
        one.wait = one.gap;
        one.gap = one.off;
      });
      mode = 'race';
      fresh = true;
    },
    go() {
      if (!run) return;
      run.going = true;
      rivals.forEach((one) => {
        one.gap = one.wait;
      });
      on('go');
    },
    lane: (n) => {
      if (!run || mode !== 'race' || run.stopping) return;
      run.lane = clamp(n, 0, 2);
      run.touched = run.going;
      extra?.touched();
    },
    // The other drives.
    row: (i, cells) => extra?.put(i, cells),
    // A push against the block he stands before. False when there is none.
    knock: () => Boolean(run?.going && !run.stopping && extra?.touched()),
    hop() {
      if (run?.going && !run.stopping) extra?.hop();
    },
    sprint() {
      if (!extra) return;
      extra.sprint(me);
      run.cruise += 5;
      run.turbo = 2.2;
    },
    ahead: () => extra?.ahead() ?? null,
    laneNow: () => run?.lane ?? 1,
    ask(i, q) {
      const gate = R.road?.gates[i];
      if (!gate) return;
      gate.q = q;
      gate.lanes.forEach((one, j) => {
        one.map?.dispose();
        one.map = new CanvasTexture(face(q.show, q.lanes[j]));
        one.map.colorSpace = SRGBColorSpace;
        one.map.anisotropy = 4;
        one.board.material.map = one.map;
        one.board.material.needsUpdate = true;
      });
    },
    glow: (i, lane) => {
      const gate = R.road?.gates[i];
      if (gate) gate.glow = lane;
    },
    won(i, lane) {
      const gate = R.road?.gates[i];
      if (!gate) return;
      gate.joy = 0.7;
      gate.won = lane;
      run.turbo = 1.7;
      burst(spot(gate.s + 3, (lane - 1) * LANE, 3.4), 34, { speed: 7, carry: { way: way(me.s), speed: me.speed } });
    },
    lost: (i, lane) => {
      const gate = R.road?.gates[i];
      if (gate) gate.lost = lane;
    },
    pass() {
      const next = rivals.filter((one) => one.gap > 0).sort((a, b) => a.gap - b.gap)[0];
      if (!next) return false;
      next.gap = -10 - rivals.indexOf(next) * 5;
      next.passing = 2.4;
      return true;
    },
    cheer: () => {
      if (stage) stage.kart.hop = 0.9;
    },
    snap: (id, driver) => picture(`kart-${id}`, () => make(k, id, driver)),
    snapGood: (id) => picture(id, () => buildGood(k, id)),
    place: () => rivals.filter((one) => one.gap > 0).length + 1,
    state: () => ({
      mode,
      s: me?.s,
      speed: me?.speed,
      side: me?.side,
      lane: run?.lane,
      up: me?.up,
      gates: R.road?.gates.map(({ s, done, asked, q }) => ({ s, done, asked, right: q?.right })),
      off: rivals.map((one) => Math.round(one.off)),
      run: extra?.state(),
      things: scene.children.length, // nothing may stay behind from the drive before
      ratio,
      info: { ...renderer.info.render },
    }),
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      drop();
      owned.forEach((thing) => thing.dispose());
      bits.dispose();
      k.dispose();
      low.dispose();
      renderer.dispose();
    },
  };
  function picture(name, build) {
    const was = mode,
      size = `${width}x${height}`;
    mode = null;
    const url = snapThing(renderer, k, name, { ratio, px: 220, build });
    mode = was;
    if (size !== `${width}x${height}`) resize();
    return url;
  }
}
