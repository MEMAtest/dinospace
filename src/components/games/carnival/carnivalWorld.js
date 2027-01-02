import { Vector3 } from 'three';
import { unbake } from '../../little/games/train/trainModels.js';
import { clamp, createStage, fitView, lerp } from '../dinos/stage.js';
import { createKid } from '../time/dayKids.js';
import { ACT_MAKERS } from './acts/index.js';
import { actTools } from './acts/actTools.js';
import { STOPS } from './carnivalPlan.js';
import { makeWeather } from '../dinos/weather.js';
import { FAIR, LATE_SKY, RING, ROAD, SNOW_SKY, WEATHER, buildCarnivalStreet, middleOf } from './carnivalStreet.js';
import { buildFloat } from './floats.js';

export const STEPS = 8; // beats of the drum from one stop to the next
const FIRST = 5, // from the boys to the first wagon, and from wagon to wagon
  NEXT = 5.4,
  START = 6;

// The whole street. It knows where the parade is; the acts know what has to be done.
export function createCarnivalWorld(canvas, { reduced = false, onLost, on } = {}) {
  let street = null,
    plans = [],
    acts = [], // { act, ctx }
    wagons = [], // { g, i, back, t }
    kids = [],
    mode = 'march', // march, act, fair
    stop = 0,
    big = true,
    px = 0,
    goal = 0,
    beat = 0,
    turn = 0,
    joy = 0,
    room = {},
    views = new Map(),
    arrive = null;
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 19 }),
    { scene, size, camera } = stage,
    p = new Vector3(),
    q = new Vector3(),
    tools = actTools(stage, { on, size }),
    weather = makeWeather(stage, { bow: [FAIR / 2, -150] }),
    haze = [scene.fog.near, scene.fog.far]; // the same in every weather: the street is long
  camera.fov = 36;
  camera.updateProjectionMatrix();
  const tall = () => size.width < size.height;

  // ---- the road: straight on, and then round and round the big tent ---------------------------------------------
  const way = (d, out) => {
    if (d <= FAIR) return out.set(d, 0, ROAD);
    const a = (d - FAIR) / RING;
    return out.set(FAIR + Math.sin(a) * RING, 0, ROAD - RING + Math.cos(a) * RING);
  };
  const heading = (d) => (d <= FAIR ? 0 : (d - FAIR) / RING);
  const halt = (i) => (i >= STOPS ? FAIR + RING * 0.9 : middleOf(i) - (acts[i]?.act.look.wide ?? 14) / 2 - 1.5);
  const from = (i) => (i ? halt(i - 1) : START);

  function make(i) {
    if (i >= STOPS || acts[i]) return;
    const ctx = tools.forAct(scene, middleOf(i));
    acts[i] = { up: tall(), ctx, act: ACT_MAKERS[plans[i].kind](ctx, plans[i], big) };
  }
  function drop(i) {
    const one = acts[i];
    if (!one) return;
    one.ctx.calm();
    unbake(one.ctx.box);
    one.ctx.box.removeFromParent();
    one.gone = true;
  }
  // The screen was turned: the act is laid out again for its new shape.
  function turned() {
    const one = acts[stop];
    if (!one || one.gone || one.up === tall() || !one.ctx.turns || one.ctx.closing) return;
    drop(stop);
    acts[stop] = null;
    make(stop);
    views = new Map();
  }
  function join(i, own, fresh) {
    const g = buildFloat(tools, scene, plans[i], own);
    wagons.push({ g, i, back: FIRST, t: fresh ? 0 : 1, from: new Vector3(middleOf(i), 0, 1) });
  }
  function clear() {
    street?.leave();
    acts.forEach((one, i) => one && !one.gone && drop(i));
    [...wagons.map(({ g }) => g)].forEach((g) => {
      unbake(g);
      g.removeFromParent();
    });
    kids.forEach((kid) => kid.leave());
    acts = [];
    wagons = [];
    kids = [];
  }
  function open({ plan, place, stop: at, there, own, amari }) {
    clear();
    plans = plan;
    big = amari;
    stop = at;
    views = new Map();
    weather.set(WEATHER[place] ?? 'sunny');
    [scene.fog.near, scene.fog.far] = haze;
    if (!WEATHER[place]) stage.sky(place === 'snow' ? 'snowy' : place, { snow: SNOW_SKY, night: LATE_SKY }[place]);
    street = buildCarnivalStreet(stage, place, (id) => {
      const g = tools.friend(id);
      g.userData = {};
      return g;
    });
    const wear = place === 'snow' ? 'coat' : 'party';
    kids = ['amari', 'askia'].map((who) => {
      const kid = createKid(stage, who, [wear]);
      scene.add(kid.root);
      return kid;
    });
    for (let i = Math.max(0, stop - 1); i <= Math.min(stop, STOPS - 1); i += 1) make(i);
    for (let i = 0; i < stop; i += 1) join(i, own[i], false);
    px = goal = there ? halt(stop) : from(stop);
    beat = there ? STEPS : 0;
    mode = there ? (stop >= STOPS ? 'fair' : 'act') : 'march';
    arrive = null;
    wagons.forEach((one) => (one.back = slot(one)));
    kids.forEach((kid, i) => kid.put(...spotOf(i).toArray()));
  }
  const slot = (one) => FIRST + (wagons.length - 1 - wagons.indexOf(one)) * NEXT;
  // One beat of the drum: one step for everybody.
  function step() {
    if (mode === 'act') return false;
    joy = 0.5;
    if (mode === 'fair') {
      goal = Math.min(goal + 3, px + 9);
      return true;
    }
    if (beat >= STEPS) return false;
    beat += 1;
    goal = lerp(from(stop), halt(stop), beat / STEPS);
    if (beat === STEPS) arrive = true;
    return true;
  }
  // What he has made joins the parade.
  function finish(own) {
    join(stop, own, true);
    mode = 'march';
    stop += 1;
    beat = 0;
    goal = px;
    drop(stop - 2);
    make(stop);
    joy = 2.4;
    stage.burst(p.set(middleOf(stop - 1), 2.5, 2), 40, { speed: 7 });
  }
  function firework(x, y) {
    const at = skyAt(x, y);
    const hue = [
      ['#ffd23c', '#fff3b0'],
      ['#ff5fae', '#ffd0e6'],
      ['#6de0ff', '#ffffff'],
      ['#8dff9e', '#fdffb0'],
      ['#b79bff', '#ffffff'],
    ][Math.floor(Math.random() * 5)];
    stage.burst(at, 46, { speed: 8, up: 1, fall: 5, life: 1.5, size: 1.7, colours: hue });
  }
  function skyAt(x, y) {
    q.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, 0.5).unproject(camera);
    q.sub(camera.position).normalize();
    // Just under his finger: far away in the sky, or nearer when he taps the grass.
    const far = (-9 - camera.position.z) / q.z,
      low = q.y < 0 ? (0.8 - camera.position.y) / q.y : far;
    return camera.position.clone().addScaledVector(q, Math.min(far, low));
  }

  // ---- the camera ------------------------------------------------------------------------------------------------
  const box = (x0, x1, y1, z0, z1) => [x0, x1].flatMap((x) => [0, y1].flatMap((y) => [z0, z1].map((z) => new Vector3(x, y, z))));
  function wanted() {
    const up = tall(),
      key = `${mode}-${stop}-${size.width}x${size.height}-${JSON.stringify(room)}`;
    if (!views.has(key)) {
      const aspect = size.width / size.height,
        free = { top: room.top ?? 0.05, bottom: room.bottom ?? 0.05, left: 0.02, right: 0.02 };
      let points,
        mid,
        lean = up ? 0.36 : 0.24;
      if (mode === 'act') {
        const { wide, high, near, lean: steep } = acts[stop].act.look,
          x = middleOf(stop);
        points = [
          ...box(x - wide / 2 - (up ? 0 : 2.6), x + wide / 2, 0.4, near, near),
          ...box(x - wide / 2, x + wide / 2, high, -1.6, -1.6),
        ];
        mid = new Vector3(x, high / 2, 0);
        lean = steep ?? (up ? 0.5 : 0.33);
      } else if (mode === 'fair') {
        points = up ? box(FAIR - 7.5, FAIR + 7.5, 7.5, -3, 7) : box(FAIR - 11, FAIR + 11, 9, -6, 7);
        mid = new Vector3(FAIR, 3, 0);
        lean = 0.3;
      } else {
        // As if the boys stood at 0; it moves along with them.
        points = up ? box(-6.6, 1.6, 4.2, ROAD, ROAD) : box(-9.4, 5, 4.4, ROAD, ROAD);
        mid = new Vector3(-2, 2, ROAD);
      }
      views.set(key, fitView({ points, mid, way: 0, lean, fov: 36, aspect, free, from: 9 }));
    }
    return views.get(key);
  }
  const spotOf = (i) => {
    if (mode === 'act') return p.set(px + (i ? 0.6 : -0.6) - (tall() ? 3 : 0), 0, i ? 3.4 : 1.6);
    // Askia walks in front, so that each of them can be seen.
    way(px + (i ? 0.75 : -0.75), p);
    const a = heading(px),
      side = i ? 0.5 : -0.4;
    return p.set(p.x + Math.sin(a) * side, 0, p.z + Math.cos(a) * side);
  };
  function tick(dt, clock) {
    if (!street) return;
    turned();
    const left = goal - px;
    px += clamp(left, 0, dt * Math.max(2.4, left * 3.2));
    joy = Math.max(0, joy - dt);
    if (arrive && goal - px < 0.05) {
      arrive = null;
      mode = stop >= STOPS ? 'fair' : 'act';
      on('arrived', stop);
    }
    kids.forEach((kid, i) => {
      kid.to.copy(spotOf(i));
      kid.speed = 16;
      kid.face = mode === 'act' ? -0.45 : heading(px);
      if (mode === 'fair' || (mode === 'march' && !left)) kid.face -= Math.PI / 2 - 0.35;
      if (joy > 1) kid.joy = 0.2;
      kid.tick(dt, clock);
    });
    turn += dt * (left > 0.05 ? 9 : 0);
    wagons.forEach((one, i) => {
      one.t = Math.min(1, one.t + dt / (reduced ? 0.05 : 1.1));
      one.back = lerp(one.back, slot(one), Math.min(1, dt * 3));
      const d = px - one.back;
      way(d, p);
      one.g.position.lerpVectors(one.from, p, one.t);
      one.g.position.y = Math.sin(one.t * Math.PI) * 2.2 + Math.abs(Math.sin(turn * 0.5 + i)) * 0.1 * (left > 0.05 ? 1 : 0);
      one.g.rotation.y = heading(d);
      one.g.scale.setScalar(0.25 + 0.75 * one.t);
    });
    const calm = reduced ? 0 : 1;
    weather.tick(clock, { x: px, z: -2 });
    street.crowd.forEach(({ g, x, n }) => {
      const close = Math.abs(x - px) < 13 && (left > 0.05 || joy > 0);
      g.position.y = close ? Math.abs(Math.sin(clock * 6 + n)) * 0.45 * calm : 0;
    });
    street.wheel.rotation.z = clock * 0.16 * calm;
    street.tick(clock * calm);
    acts.forEach((one) => {
      if (!one || one.gone) return;
      one.ctx.tick(dt);
      one.act.tick(dt, clock);
    });
    const view = wanted(),
      move = mode === 'march' ? px : 0;
    stage.look(
      `${mode}-${mode === 'march' ? 0 : stop}`,
      p.copy(view.p).setX(view.p.x + move),
      q.copy(view.l).setX(view.l.x + move),
      dt,
      {
        seconds: 1.3,
        lift: 0.8,
      },
    );
    stage.shine(q.clone().setY(0));
  }
  const act = () => (mode === 'act' && stage.settled() ? acts[stop]?.act : null);
  return {
    open,
    step,
    finish,
    firework,
    ask: () => acts[stop]?.act.ask() ?? [],
    down: (x, y) => act()?.down?.(x, y),
    move: (x, y) => act()?.move?.(x, y),
    up: () => act()?.up?.(),
    next: () => act()?.step(),
    targets: () => act()?.targets() ?? [],
    under: (next) => {
      room = next;
      views = new Map();
    },
    settled: () => stage.settled(),
    state: () => ({ mode, stop, beat, px, goal, wagons: wagons.length, act: acts[stop]?.act.state() ?? null }),
    dispose() {
      clear();
      stage.dispose();
    },
  };
}
