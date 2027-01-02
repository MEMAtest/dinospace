import { DirectionalLight, Fog, Group, HemisphereLight, PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { unbake } from '../../little/games/train/trainModels.js';
import { brightRoom } from '../../shared/polish.js';
import { isLightDevice, sharpness } from '../../shared/graphics.js';
import { makeCamp } from './camp/alienCamp.js';
import { CAMP } from './camp/campPlan.js';
import { makeCamera } from './spaceCamera.js';
import { makeFlight, makeShip } from './spaceFlight.js';
import { makeGround, tall0 } from './spaceGround.js';
import { FIELD } from './spacePlan.js';
import { makeMap } from './spaceMap.js';
import { snapPart } from './rocketPictures.js';
import { LOOK } from './spaceModels.js';
import { makeSky } from './spaceSky.js';
import { makeYard } from './spaceYard.js';
import { lerp, makeTools } from './spaceTools.js';
import { REACH, makeWalker } from './spaceWalker.js';
import { newSeed } from '../../../data/luck.js';
import { makeSurprises } from '../surprises/makeSurprises.js';
import { OUT_THERE, layOut, pickKinds } from '../surprises/surpriseList.js';

export { GEMS, LONG } from './spaceFlight.js';

// The parts of a trip that are not on the ground of a planet.
const AWAY = new Set(['map', 'fly', 'yard', 'launch']);

// Joins the parts of Space Explorer: tools, sky, map, flight, ground, astronaut and camera.
// Everything that changes and is shared lives in S, so each part can be read by itself.
export function createSpaceWorld(canvas, { reduced = false, who = 'amari', on = () => {}, onLost } = {}) {
  const S = {
    mode: 'map',
    place: null,
    plan: null,
    things: [],
    machine: null,
    lamps: 0,
    skyThing: null,
    carried: null,
    target: null,
    gaze: 0,
    drop: 0,
    shake: 0,
    clock: 0,
    lens: 42,
    lit: null,
    parked: null,
    under: { bottom: 0, right: 0 },
    laid: '',
    width: 1,
    height: 1,
    ratio: sharpness(1.75),
    alive: true,
  };
  const go = { s: 0, speed: 0, x: 0, y: 0, tx: 0, ty: 0, held: false, got: 0 },
    walk = { x: 0, z: 0, yaw: 0, cam: 0, goal: null, moving: 0, hop: 0, stuck: 0, joy: 0 };
  let raf = 0,
    before = performance.now(),
    frames = 0,
    slow = 0;

  // ---- the picture and its lights
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }),
    light = isLightDevice();
  renderer.setPixelRatio(S.ratio);
  renderer.setClearColor('#000000', 1);
  renderer.shadowMap.enabled = !light;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(),
    camera = new PerspectiveCamera(42, 1, 0.2, 520),
    air = new HemisphereLight('#ffffff', '#8f98c8', 1.4),
    sun = new DirectionalLight('#ffffff', 2.6);
  scene.fog = new Fog('#000000', 400, 900);
  sun.castShadow = !light;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 });
  scene.add(air, sun, sun.target);

  // ---- the parts
  const tools = makeTools(scene, reduced);
  tools.own(brightRoom(renderer, scene, air));
  const hand = new Group(),
    shared = { S, scene, camera, reduced, light, who, on, go, walk, hand, tools };
  shared.sky = makeSky(shared);
  shared.ship = makeShip(shared);
  shared.map = makeMap(shared);
  shared.yard = makeYard(shared);
  shared.walker = makeWalker(shared);
  const { sky, ship, map, yard, walker } = shared,
    { rocket, burn } = ship,
    { v4, burst } = tools,
    trip = makeFlight(shared),
    ground = makeGround(shared),
    camp = makeCamp(shared),
    eye = makeCamera(shared);
  // Toys that somebody has left here: other ones on every trip, and never near what he has come for.
  const TOY = 0.6,
    surprises = makeSurprises({ ...tools, scene, reduced, light }, { big: TOY, floor: tall0, on: (sound) => on('sound', sound) });
  S.toys = () => surprises.solid().map(({ x, z, r }) => ({ x, z, r: r + 0.45 }));
  let last = [];
  function surprise(camped) {
    const seed = newSeed(),
      free = (x, z, room) =>
        Math.hypot(x, z) > 5.4 + room &&
        Math.hypot(x, z) < FIELD - room * 0.6 &&
        !(camped && Math.hypot(CAMP[0] - x, CAMP[1] - z) < 10 + room) &&
        S.things.every((one) => Math.hypot(one.x - x, one.z - z) > 2.7 + room * 0.8);
    last = pickKinds(seed, 5, last, OUT_THERE);
    surprises.lay(
      layOut(last, { seed, edge: [-FIELD, FIELD, -FIELD, FIELD], free, apart: 6.5, big: TOY }).map((one) => ({
        ...one,
        y: tall0(one.x, one.z),
      })),
    );
  }

  S.campView = camp.view;

  // Shows only the part of the world he is in.
  const show = () => {
    const landed = !AWAY.has(S.mode),
      home = S.mode === 'yard' || S.mode === 'launch';
    yard.yard.visible = home;
    if (S.mode === 'map' || S.mode === 'fly') ship.smoke.clear();
    map.chart.visible = S.mode === 'map';
    trip.lane.visible = S.mode === 'fly';
    ground.land.visible = landed;
    if (!landed) surprises.clear();
    // Behind the rocket yard there is a painting with stars of its own.
    sky.setSky(landed ? S.place : null, !home);
    renderer.shadowMap.enabled = !light && (landed || home) && S.ratio > 0.8;
  };
  const tick = (now) => {
    if (!S.alive) return;
    raf = requestAnimationFrame(tick);
    const past = (now - before) / 1000,
      dt = Math.min(0.05, past);
    before = now;
    S.clock += dt;
    if (past > 0.0001 && past < 0.4) {
      frames += 1;
      slow += past;
      if (frames === 60) {
        if (slow / 60 > 1 / 36 && S.ratio > 0.6) {
          S.ratio = Math.max(0.6, S.ratio * 0.82);
          if (S.ratio < 0.85) sun.castShadow = false;
          renderer.setPixelRatio(S.ratio);
          resize();
        }
        frames = 0;
        slow = 0;
      }
    }
    const c = S.place && LOOK[S.place],
      landed = !AWAY.has(S.mode),
      dim = landed && S.place === 'uranus' ? 0.49 + S.lamps * 0.17 : 1;
    sun.intensity = lerp(sun.intensity, 2.5 * dim, Math.min(1, dt * 3));
    air.intensity = lerp(air.intensity, (landed && c.stars ? 1.15 : 1.5) * dim, Math.min(1, dt * 3));
    sun.color.set(landed ? c.light : '#fff6e0');
    if (S.mode === 'yard' || S.mode === 'launch') {
      sun.target.position.set(0, 2, 0);
      sun.position.set(-12, 20, 22);
    } else if (landed) {
      sun.target.position.set(walk.x, 0, walk.z);
      sun.position.set(walk.x + 14, 26, walk.z + 17);
    } else {
      sun.target.position.set(0, 0, 0);
      sun.position.set(-26, 12, 34);
    }
    sun.target.updateMatrixWorld();
    if (S.mode === 'map') map.tick(dt);
    else if (S.mode === 'yard' || S.mode === 'launch') yard.tick(dt);
    else if (S.mode === 'fly') trip.flight(dt);
    else {
      rocket.scale.setScalar(1);
      if (S.mode === 'land' || S.mode === 'leave') trip.landing(dt);
      else {
        rocket.position.set(0, 0, 0);
        rocket.rotation.set(0, 0.4, 0);
        burn(0, dt);
      }
      if (['walk', 'drill'].includes(S.mode)) walker.step(dt);
      if (S.mode === 'camp') walker.stand(dt);
      camp.tick(dt, S.clock);
      if (S.plan) ground.props(dt);
      ground.drill(dt);
      surprises.tick(
        dt,
        S.clock,
        { x: walk.x, z: walk.z, turn: -walk.yaw, fast: walk.moving * 5.4 },
        S.mode === 'walk' || S.mode === 'drill' || S.mode === 'land' || S.mode === 'leave',
      );
    }
    walker.shown(['walk', 'drill', 'camp'].includes(S.mode));
    eye.lookAt(dt);
    tools.sparks(dt);
    ship.smoke.tick(dt);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const box = canvas.parentElement?.getBoundingClientRect();
    S.width = Math.max(1, Math.round(box?.width ?? 1));
    S.height = Math.max(1, Math.round(box?.height ?? 1));
    renderer.setSize(S.width, S.height, false);
    camera.aspect = S.width / S.height;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);
  const lost = (event) => {
    event.preventDefault();
    onLost?.();
  };
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  show();
  raf = requestAnimationFrame(tick);

  // Where the pointing hand goes: on the thing, or at the edge nearest to it when it is out of view.
  let still = { x: 0, y: 0 }; // where his finger is
  const handAt = (one) => {
    const p = eye.thingSpot(one);
    if (p.back) return { x: S.width / 2, y: Math.min(S.height - 92, S.height * 0.86), away: true };
    const x = Math.min(S.width - 60, Math.max(28, p.x)),
      y = Math.min(S.height - 92, Math.max(20, p.y));
    return { x, y, away: x !== p.x || y !== p.y };
  };

  // ---- what the screen may ask for
  return {
    // The map.
    map(done, at) {
      S.mode = 'map';
      go.held = false;
      ground.clear();
      camp.clear();
      S.place = S.plan = null;
      eye.cut();
      map.open(done, at);
      ground.empty();
      show();
    },
    light(id) {
      S.lit = id;
    },
    pick: (x, y) => map.pick(x, y, eye.project),
    spot: (id) => eye.project(map.at(id)),
    // The rocket yard, and taking off from it.
    yard(design, gift) {
      S.mode = 'yard';
      go.held = false;
      ground.clear();
      camp.clear();
      S.place = S.plan = null;
      eye.cut();
      yard.enter(design, gift);
      show();
    },
    wear: ship.wear,
    fitPart: yard.fit,
    openGift: yard.open,
    unpacked() {
      S.present = false;
    },
    spin: yard.spin,
    giftAt() {
      const p = yard.giftAt();
      return p && eye.project(p);
    },
    room(under) {
      S.under = under;
    },
    launch(design) {
      S.mode = 'launch';
      yard.enter(design, false);
      yard.ready();
      eye.cut();
      show();
    },
    lift: yard.lift,
    pictureOf: (kind, id, design) => snapPart(renderer, tools.k, S.ratio, kind, id, design),
    // The flight.
    fly(id) {
      S.mode = 'fly';
      trip.start(id);
      show();
    },
    hold: (v, x = S.width / 2, y = S.height / 2) => trip.hold(v, x, y),
    // Landing, and stepping out.
    ground(p) {
      ground.dress(p);
      camp.dress(Boolean(p.camp));
      surprise(Boolean(p.camp));
      S.mode = 'land';
      S.drop = 17;
      go.held = false;
      Object.assign(walk, { x: 2.4, z: 3.8, yaw: 0.6, cam: 0.6, goal: null, moving: 0, hop: 0, joy: 0 });
      if (p.camp) walk.x = 1.4;
      // He looks at what he has come for, and never has it behind him.
      const first = walker.wanted();
      if (first) walk.yaw = walk.cam = Math.atan2(first.z - walk.z, first.x - walk.x);
      S.gaze = 0;
      S.facing = false;
      show();
    },
    out() {
      S.mode = 'walk';
      walk.joy = 1.4;
      burst(v4.set(walk.x, 1, walk.z), 10, { speed: 2 });
    },
    leave() {
      S.mode = 'leave';
      S.drop = 0.01;
      walk.goal = null;
      ground.empty();
    },
    // Walking. A tap walks to a spot or a thing. A finger held down keeps him walking that way.
    walkTo(x, y) {
      if (S.mode !== 'walk') return null;
      S.gaze = 0;
      still = { x, y };
      const near = S.things
        .filter((t) => t.on)
        .map((t) => ({ t, ...eye.thingSpot(t) }))
        .filter((p) => !p.back)
        .map((p) => ({ ...p, far: Math.hypot(p.x - x, p.y - y) }))
        .sort((a, b) => a.far - b.far)[0];
      // Anywhere on the rocket counts, and so does the edge of the screen where the hand points to something out of view.
      const next = walker.wanted(),
        at = next && handAt(next),
        ship = S.things.find((t) => t.type === 'rocket' && t.on),
        thing =
          near && near.far < Math.max(54, S.width / 16)
            ? near.t
            : ship && eye.onRocket(x, y)
              ? ship
              : at?.away && Math.hypot(at.x - x, at.y - y) < 70
                ? next
                : null;
      if (thing) {
        walk.goal = { thing };
        thing.near = false;
        return thing.type;
      }
      walk.goal = eye.heading(eye.groundAt(x, y));
      return 'ground';
    },
    // While his finger lies still he goes on to where it pointed at first: the picture turns with him, and the same
    // place on the screen would soon be another place on the ground.
    keep(x, y) {
      if (S.mode !== 'walk' || (Math.hypot(x - still.x, y - still.y) < 16 && walk.goal)) return;
      still = { x, y };
      walk.goal = eye.heading(eye.groundAt(x, y));
    },
    // On his way to a thing he goes on when the finger is lifted.
    stop() {
      if (!walk.goal?.thing) walk.goal = null;
    },
    // The job.
    take: ground.take,
    carry: ground.carry,
    fit: ground.fit,
    turnOn: ground.turnOn,
    found: ground.found,
    run() {
      if (S.machine) S.machine.run = 0.01;
    },
    drill() {
      S.mode = 'drill';
      walk.goal = null;
      go.held = false;
      const one = S.things.find((t) => t.bit);
      walk.yaw = Math.atan2(one.z - walk.z, one.x - walk.x);
      // Seen from the side, so the drill shows: the side that is further from the rocket.
      const off = (a) => Math.hypot(walk.x - Math.cos(a) * 9, walk.z - Math.sin(a) * 9),
        sides = [walk.yaw + 1.1, walk.yaw - 1.1];
      walk.cam = off(sides[0]) > off(sides[1]) ? sides[0] : sides[1];
    },
    // The aliens. He stands at the side and watches what he does there.
    meet(plan) {
      S.mode = 'camp';
      go.held = false;
      ground.take(0);
      ground.aside(true);
      Object.assign(walk, { x: CAMP[0] + 6, z: CAMP[1] - 4.4, goal: null, moving: 0, joy: 0, hop: 0, yaw: 1.9, cam: 1.9 });
      return camp.begin(plan);
    },
    camp: { down: camp.down, step: camp.step, ask: camp.ask, up: camp.up },
    gazeFor(t) {
      if (S.gaze > 0) S.gaze = t;
    },
    // Time to go home: he turns to look at the rocket, so it is always on the screen.
    home() {
      if (S.mode === 'camp') {
        S.mode = 'walk';
        ground.aside(false);
      }
      const one = S.things.find((t) => t.type === 'rocket');
      one.on = true;
      one.near = Math.hypot(walk.x, walk.z) < REACH.rocket;
      S.facing = true;
    },
    // He finished right beside the rocket, so he need not walk to it.
    beside() {
      const one = S.things.find((t) => t.type === 'rocket');
      if (one) one.near = false;
    },
    no: (id) => map.no(id),
    joy(t = 2) {
      walk.joy = t;
    },
    party() {
      for (let i = 0; i < 5; i += 1)
        burst(v4.set(walk.x + (Math.random() - 0.5) * 8, 4 + Math.random() * 3, walk.z + (Math.random() - 0.5) * 8), 24, {
          speed: 7,
          life: 1.6,
          size: 1,
          fall: 4,
        });
    },
    // For the pointing hand and the tests.
    next() {
      if (S.mode === 'camp') return camp.targets()[0] ?? null;
      const one = walker.wanted();
      return one ? { type: one.type, i: one.i, ...eye.thingSpot(one), hand: handAt(one) } : null;
    },
    me: () => eye.project(walker.astro.position),
    things: () => S.things.map((t) => ({ type: t.type, i: t.i, kind: t.kind, on: t.on, x: t.x, z: t.z, at: eye.thingSpot(t) })),
    gem: () => {
      const g = trip.nextGem();
      return g ? eye.project(v4.set(g.x, g.y, go.s - g.d)) : null;
    },
    state: () => ({
      mode: S.mode,
      surprises: surprises.spots(),
      place: S.place,
      s: go.s,
      speed: go.speed,
      held: go.held,
      got: go.got,
      drop: S.drop,
      walk: {
        x: walk.x,
        z: walk.z,
        moving: walk.moving,
        goal: walk.goal && (walk.goal.thing ? walk.goal.thing.type : [walk.goal.x, walk.goal.z]),
      },
      gaze: S.gaze,
      carried: Boolean(S.carried),
      fitted: S.machine?.parts.length ?? 0,
      deep: S.things.find((t) => t.bit)?.deep ?? 0,
      lit: S.lit,
      yard: yard.state(),
      camp: camp.state(),
      settled: eye.settled(),
      real: sky.loaded(),
      ratio: S.ratio,
      info: { ...renderer.info.render },
      memory: { ...renderer.info.memory },
    }),
    dispose() {
      S.alive = false;
      cancelAnimationFrame(raf);
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      ground.clear();
      sky.dispose();
      tools.baked.forEach(unbake);
      walker.dispose();
      scene.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      tools.owned.forEach((one) => one.dispose());
      tools.bits.dispose();
      map.dispose();
      trip.dispose();
      sun.shadow.map?.dispose();
      tools.k.dispose();
      tools.low.dispose();
      renderer.dispose();
    },
  };
}
