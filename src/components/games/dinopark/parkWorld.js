import { Box3, CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, Plane } from 'three';
import { PlaneGeometry, Raycaster, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildKid } from '../worldquest/crewModels.js';
import { snapThing } from '../../shared/snap.js';
import { createDino, DINO_SIZE } from '../dinos/dinoActor.js';
import { landOf, plant } from '../dinos/jungle.js';
import { makeWeather } from '../dinos/weather.js';
import { weatherOf } from '../dinos/weatherPlan.js';
import { clamp, createStage, fitView, odd } from '../dinos/stage.js';
import { WIDE, makeCamp } from '../dinorescue/rescueCamp.js';
import { createJobStage } from '../jobs/jobStage.js';
import { DINO_JOBS } from './jobs/dinoJobs.js';
import { makeBabies } from './parkBabies.js';
import { buildBone } from './parkBones.js';
import { makeDig } from './parkDig.js';
import { buildFood } from './parkFood.js';
import { makeFeast } from './parkFeast.js';
import { makeGuide } from './parkGuide.js';
import { babyPal, makeLife } from './parkLife.js';
import { dinoPicture, makeTrail } from './parkTrail.js';
import { makePrizes, prizePicture } from './campPrizes.js';
import { LAND_PLANTS } from './landPlants.js';
import { makeAir, makeGround, makeSteps } from './parkGround.js';
import { EDGE as LAND_EDGE, landAt } from './parkLands.js';
import { makeTreasures } from './parkTreasures.js';
import { TOP } from './treasureModels.js';
import { TREASURES, canDo, openTo, whoCan } from './treasureList.js';
import { WONDERS, nextWonder, roundWonder } from './wonderList.js';
import { makeWonders } from './parkWonders.js';
import { newSeed } from '../../../data/luck.js';
import { makeSurprises } from '../surprises/makeSurprises.js';
import { layOut, pickKinds } from '../surprises/surpriseList.js';

// Where he sits on each of them: how far forward, and how high.
const SEAT = Object.freeze({
  trex: [-0.1, 1.72],
  babyrex: [-0.1, 1.68],
  spino: [0.62, 1.98],
  raptor: [-0.05, 1.28],
  pachy: [-0.05, 1.38],
  para: [-0.15, 1.66],
  trike: [-0.05, 1.58],
  stego: [0.56, 1.58],
  ankylo: [-0.05, 1.3],
  brachio: [0, 1.93],
  ptero: [-0.05, 1.2],
});
const START = [22, 3],
  FIRST = [22, -14],
  HUNGRY = [34, 15],
  PATCHES = [
    [16, 13],
    [34, -1],
    [52, 13],
  ],
  SITE = [60, -1],
  GLADE = [58, -36], // eggs, the bridge and the line
  EDGE = LAND_EDGE,
  // Behind the prizes in his camp nobody would see him.
  YARD = { id: 'yard', at: [0, -10.5], near: 5.2, hides: [17, 14] },
  LOST = 24, // so far from the job the arrow brings him back
  PACE = 9.5,
  // Where a finger goes for the things in his camp that are tall or far up.
  HIGH = { rainbow: 9, balloon: 4.5, kite: 6.5, treehouse: 4.5, windmill: 3.6, lamps: 3.4, slide: 2.6, statue: 2.6 };

export function createParkWorld(canvas, { reduced = false, who = 'amari', on = () => {}, onLost } = {}) {
  const stage = createStage(canvas, { reduced, onLost, tick, reach: 24 }),
    { k, solid, glow, scene, burst, own, camera } = stage;

  // ---- the land ---------------------------------------------------------------------------------
  const land = makeGround(stage),
    steps = makeSteps(stage),
    air = makeAir(stage),
    weather = makeWeather(stage, { bow: [20, -150] });
  const smoke = landOf(stage, { volcano: [-30, -150] }),
    camp = makeCamp(stage, new Vector3(0, 0, 0), 0, { fence: false }),
    trail = makeTrail(stage, START, FIRST),
    feast = makeFeast(stage, PATCHES, HUNGRY),
    dig = makeDig(stage, SITE),
    babies = makeBabies(stage, HUNGRY),
    wonders = makeWonders(stage, {
      on(name, id) {
        looks = 4.5;
        on(name, id);
      },
    }),
    treasures = makeTreasures(stage, {
      on(name, id) {
        on(name, id);
      },
    }),
    prizes = makePrizes(stage, camp.group),
    life = makeLife(stage, EDGE),
    surprises = makeSurprises(stage, { big: 1.15, on: (sound) => on('sound', sound), pal: (seed) => babyPal(stage, seed) }),
    growing = [], // every plant: nothing else may lie on it
    glade = new Group();
  glade.position.set(GLADE[0], 0, GLADE[1]);
  scene.add(glade);
  const jobs = createJobStage(
    {
      ...stage,
      project: (p) => stage.project(p.clone().add(glade.position)),
      burst: (p, n, more) => burst(p.clone().add(glade.position), n, more),
      local: (line) => line.origin.sub(glade.position),
    },
    { rig: () => glade, size: stage.size, makers: DINO_JOBS, on: (name, what) => on('job', { name, what }) },
  );
  // What the glade lends to a job: a dinosaur of just this size, a word on a card, and a light.
  const raw = new Map(),
    cards = new Map(),
    paper = own(new PlaneGeometry(1, 0.46)),
    lend = {
      light: own(new MeshBasicMaterial({ color: '#ffe14d' })),
      dino(ctx, id, { high, wide, at: [x, y, z], face }) {
        if (!raw.has(id)) {
          const one = createDino(stage, id);
          raw.set(id, new Box3().setFromObject(one.body).getSize(new Vector3()));
          one.leave();
        }
        const { x: long, y: tall, z: deep } = raw.get(id),
          broad = Math.abs(Math.cos(face)) * long + Math.abs(Math.sin(face)) * deep,
          big = Math.min(high / tall, wide / broad),
          one = createDino(stage, id, { size: big / DINO_SIZE[id], seed: x * 3 + 7 });
        Object.assign(one, { x, y, z, face, turn: face, wait: 999, high: tall * big, wide: broad * big });
        ctx.box.add(one.body);
        return one;
      },
      label(text, [x, y, z], big) {
        if (!cards.has(text)) {
          const c = document.createElement('canvas');
          [c.width, c.height] = [256, 118];
          const p = c.getContext('2d');
          p.fillStyle = '#ffffff';
          p.beginPath();
          p.roundRect(3, 3, 250, 112, 34);
          p.fill();
          p.lineWidth = 7;
          p.strokeStyle = '#c2410c';
          p.stroke();
          p.fillStyle = '#24305c';
          p.font = `800 ${text.length > 5 ? 66 : 80}px system-ui, sans-serif`;
          p.textAlign = 'center';
          p.textBaseline = 'middle';
          p.fillText(text, 128, 60);
          const map = own(new CanvasTexture(c));
          map.colorSpace = SRGBColorSpace;
          cards.set(text, own(new MeshBasicMaterial({ map, transparent: true })));
        }
        const m = new Mesh(paper, cards.get(text));
        m.position.set(x, y, z);
        m.rotation.x = -0.25;
        m.scale.setScalar(big);
        return m;
      },
    };
  {
    // Where he can ride, nothing tall may stand in the way or hide him.
    const open = [
        [0, 0, 16],
        [START[0], START[1], 8],
        ...[-14, -27, -30, -40, -48, -56].flatMap((z) => [-6, 8, 22, 36, 50].map((x) => [x, z, 8])),
        ...PATCHES.map(([x, z]) => [x, z, 9]),
        [HUNGRY[0], HUNGRY[1], 12],
        [SITE[0], SITE[1], 13],
        [GLADE[0], GLADE[1], 14],
        [38, -4, 10],
        ...[...WONDERS, ...TREASURES].map(({ at, near }) => [...at, near + 1]),
      ],
      list = [],
      tall = (x, z) => !open.some(([a, b, r]) => Math.abs(a - x) < r + 3 && z > b - r - 2 && z < b + r + 17),
      low = (x, z) =>
        ![
          [0, 0, 15],
          ...PATCHES.map(([a, b]) => [a, b, 9]),
          [...HUNGRY, 5],
          [...SITE, 11],
          [...GLADE, 10],
          [...START, 4],
          ...[...WONDERS, ...TREASURES].map(({ at, near }) => [...at, near]),
          [0, -13, 17],
        ].some(([a, b, r]) => Math.hypot(a - x, b - z) < r) &&
        !(x > -20 && x < 64 && ((z < -10 && z > -44 && odd(x * 3 + z) > 0.35) || (z <= -44 && z > -60)));
    const many = stage.light ? 0.6 : 1;
    for (let i = 0; i < 760 * many; i += 1) {
      const x = -140 + odd(i + 7) * 316,
        z = -112 + odd(i + 300) * 178,
        { id, tall: tree } = landAt(x, z);
      // Big trees only where he cannot ride: a thin palm never hides him for long.
      const inside = x > EDGE[0] - 6 && x < EDGE[1] + 6 && z > EDGE[2] - 5 && z < EDGE[3] + 26;
      if (!tall(x, z) || (inside && i % 9) || z > 60) continue;
      const thin = ['palm', 'stump'].includes(tree) ? tree : id === 'snow' ? 'pine' : 'palm';
      list.push([inside ? thin : (i % 5) % 3 && tree === 'palm' ? 'giant' : tree, x, z, 0.85 + odd(i) * 0.5, i]);
    }
    for (let i = 0; i < 900 * many; i += 1) {
      const x = EDGE[0] - 6 + odd(i + 90) * (EDGE[1] - EDGE[0] + 12),
        z = EDGE[2] - 6 + odd(i + 500) * (EDGE[3] - EDGE[2] + 8),
        kinds = landAt(x, z).low;
      // No boulder where a baby may stand behind it.
      if (low(x, z) && !(i % 7 === 3 && Math.hypot(x - HUNGRY[0], z - HUNGRY[1]) < 19))
        list.push([kinds[i % kinds.length], x, z, 0.8 + odd(i + 4) * 0.5, i]);
    }
    plant(stage, list, 46, LAND_PLANTS);
    growing.push(...list);
  }

  // ---- the one he rides ---------------------------------------------------------------------------
  const rider = bake(buildKid(k, who, 'along'), solid, glow),
    under = new Mesh(
      own(new CircleGeometry(1, 26)),
      own(new MeshBasicMaterial({ color: '#1c2a18', transparent: true, opacity: 0.25, depthWrite: false })),
    );
  under.rotation.x = -Math.PI / 2;
  scene.add(under);
  let mount = null,
    finger = null, // where his finger is on the screen
    steer = null, // and on the ground
    mode = 'home', // home, ride, shadows, dig
    task = null, // find, feed or dig
    busy = false,
    looks = 0, // he has just found something: the arrow waits
    seek = null, // the wonder that the arrow shows him
    strayed = 0, // how long he has been away from the footprints
    pointer = null,
    lead = false, // the arrow shows a small child the nearest baby
    gone = null, // who is lost just now: nobody can ride that one
    got = [], // the treasures that he has
    act = null, // what the one he rides does at a treasure: { gift, t }
    quiet = 0; // so long a quick finger that tapped the ring does not send him away
  function saddle(id) {
    if (mount?.id === id) return;
    const was = mount;
    // The little one stays little, or it would not fit into a tunnel.
    mount = createDino(stage, id, { size: id === 'babyrex' ? 1.4 : Math.max(0.92, 1.25 / DINO_SIZE[id]), seed: 1 });
    const [x, y] = SEAT[id];
    rider.position.set(x, y - 0.02, 0);
    rider.scale.setScalar(1.25 / mount.big);
    mount.body.add(rider);
    scene.add(mount.body);
    [mount.x, mount.z, mount.turn] = was ? [was.x, was.z, was.turn] : [4, 9.5, -0.6];
    mount.face = null;
    was?.leave();
  }
  // Toys along the way, new ones on every ride, and never where a job is.
  let last = [],
    laid = false;
  const empty = (x, z, room) =>
    Math.hypot(x, z) > 19 + room &&
    !(x > -4 - room && x < 72 + room && z > -62 && z < 27 + room) &&
    [...WONDERS, ...TREASURES].every(({ at, near }) => Math.hypot(at[0] - x, at[1] - z) > near + room + 1) &&
    growing.every(([, a, b]) => Math.hypot(a - x, b - z) > room * 0.72);
  function surprise() {
    const seed = newSeed();
    last = pickKinds(seed, stage.light ? 8 : 11, last);
    surprises.lay(layOut(last, { seed, edge: EDGE, free: empty, start: [mount.x, mount.z] }));
    laid = true;
  }
  const guide = makeGuide(stage);
  // Where everybody else is just now.
  const company = () => [
    ...camp.herd().map((one) => (({ x, z }) => [x, z])(camp.wide(one.x, 0, one.z))),
    ...(task === 'babies' ? babies.places().map(({ x, z }) => [x, z]) : []),
    ...(task === 'feed' || task === 'babies' ? [HUNGRY] : []),
  ];
  const hit = new Raycaster(),
    ground = new Plane(new Vector3(0, 1, 0), 0),
    on2 = new Vector2(),
    where = new Vector3();
  const far = ([x, z]) => Math.hypot(x - mount.x, z - mount.z);
  function goal() {
    if (mode !== 'ride' || busy) return null;
    if (task === 'babies') {
      if (babies.all()) return HUNGRY;
      return pointer || lead ? babies.next(mount) : far(HUNGRY) > LOST ? HUNGRY : null;
    }
    if (task === 'roam') {
      const island = treasures.island(mount);
      if (island) return island;
      const at = treasures.here();
      if (looks > 0 || (at && whoCan(at.gift, { lost: gone }))) return null;
      const next = nextWonder(wonders.list(), mount.x, mount.z, openTo(got, gone));
      // It does not change its mind at every step.
      if (!seek || wonders.has(seek.id) || got.includes(seek.id) || (next && far(next.at) < far(seek.at) * 0.55)) seek = next;
      // When he has found everything, there is still something new.
      const toy = seek ? null : surprises.next(mount.x, mount.z);
      if (toy) return [toy.x, toy.z];
      return seek && far(seek.at) > seek.near + 3 ? seek.at : null;
    }
    if (task === 'find') {
      const at = trail.at();
      if (pointer && (far(at) < 9 || (far(at) < 21 && trail.astray(mount.x, mount.z) < 6.5))) return pointer;
      return trail.way(mount.x, mount.z);
    }
    if (pointer) return far(pointer) > 7 ? pointer : null;
    if (task === 'dig') return SITE;
    if (task === 'scene') return GLADE;
    if (feast.carried() >= feast.need()) return far(HUNGRY) > 7 ? HUNGRY : null;
    return far(HUNGRY) > LOST ? HUNGRY : null;
  }

  // The picture moves under a finger that is held still, so its place is worked out again each time.
  function follow() {
    on2.set((finger[0] / stage.size.width) * 2 - 1, 1 - (finger[1] / stage.size.height) * 2);
    hit.setFromCamera(on2, camera);
    if (hit.ray.intersectPlane(ground, where) && where.distanceTo(camera.position) < 90) steer = where.clone();
  }
  // The further away he touches, the faster he goes.
  const paceFor = (long) => Math.min(task === 'roam' ? PACE * 1.4 : PACE, 2.5 + long * 1.4);
  // In the water, up in the air, against the rock: what he does at a treasure.
  function gesture(dt) {
    const at = treasures.here(),
      deep = canDo('swim', mount.id) ? treasures.deep(mount.x, mount.z) : 0,
      high =
        at?.gift === 'fly' && canDo('fly', mount.id) ? treasures.share(at.id) * (TOP - 0.6) * (at.state === 'shut' ? 1 : 0) : 0;
    mount.y += (high - deep * 0.95 * mount.big - mount.y) * Math.min(1, dt * 4);
    if (deep > 0.5 && mount.fast > 1 && Math.random() < dt * 22)
      burst(new Vector3(mount.x, 0.2, mount.z), 1, { colours: ['#ffffff', '#bff0ff'], speed: 2.6, life: 0.6, size: 1.4 });
    if (!act) return;
    act.t += dt / act.long;
    const { gift, t, to } = act,
      much = reduced ? 0 : Math.sin(Math.min(1, t) * Math.PI),
      { body } = mount;
    if (gift === 'smash')
      body.position.add(
        spare
          .set(to[0] - mount.x, 0, to[1] - mount.z)
          .normalize()
          .multiplyScalar(much * 1.9),
      );
    if (gift === 'reach') body.rotation.z = much * 0.42;
    if (gift === 'small') {
      // In it goes, and out again.
      const inn = Math.min(1, much * 1.5);
      body.position.x += (to[0] - mount.x) * inn;
      body.position.z += (to[1] + 0.4 - mount.z) * inn;
      body.scale.multiplyScalar(Math.max(0.001, 1 - Math.max(0, inn - 0.45) * 1.8));
    }
    if (t >= 1) act = null;
  }
  const spare = new Vector3();
  function ride(dt, clock) {
    if (finger && mode === 'ride') follow();
    const p = mode === 'ride' && !busy && !act ? steer : null;
    if (p) {
      mount.face = null;
      const dx = p.x - mount.x,
        dz = p.z - mount.z,
        long = Math.hypot(dx, dz);
      if (long > 0.9) {
        mount.to = [clamp(p.x, EDGE[0], EDGE[1]), clamp(p.z, EDGE[2], EDGE[3])];
        mount.speed = paceFor(long);
        mount.onArrive = null;
      } else mount.to = null;
    }
    mount.tick(dt, clock);
    wonders.keepOut(mount, dt);
    treasures.keepOut(mount, dt);
    if (mode === 'ride') for (const { x, z, r } of surprises.solid()) roundWonder({ at: [x, z], near: r + 3.9 }, mount, dt);
    if (task === 'roam' && prizes.any()) roundWonder(YARD, mount, dt);
    if (task === 'roam') gesture(dt);
    // Nobody rides through the one that is hungry.
    if ((task === 'feed' || task === 'babies') && far(HUNGRY) < 4.4) {
      const away = Math.atan2(mount.x - HUNGRY[0], mount.z - HUNGRY[1]);
      [mount.x, mount.z] = [HUNGRY[0] + Math.sin(away) * 4.4, HUNGRY[1] + Math.cos(away) * 4.4];
    }
    if (mount.fast > 5 && !reduced && Math.random() < dt * 14)
      burst(new Vector3(mount.x, 0.25, mount.z), 1, {
        colours: ['#e8dcae', '#c9e7a6'],
        speed: 1.2,
        fall: -0.4,
        life: 0.7,
        size: 1.8,
      });
    under.visible = mount.y > -0.2;
    under.position.set(mount.x, 0.05, mount.z);
    under.scale.set(1.7 * mount.big, 1 * mount.big, 1);
    under.rotation.z = mount.turn;
    if (mode !== 'ride' || busy) return;
    if (task === 'find') {
      strayed = trail.astray(mount.x, mount.z) > 12 ? strayed + dt : 0;
      if (strayed > 3.5) {
        strayed = -14;
        on('astray');
      }
      const leg = trail.reached(mount.x, mount.z);
      if (leg && leg.right) {
        const next = trail.right(leg, clock);
        burst(new Vector3(leg.to[0], 1, leg.to[1]), 18, { speed: 5 });
        on('way', next);
      } else if (leg) {
        trail.wrong(leg, clock, mount.x);
        on('wrong', leg.kind);
      }
    }
    if (task === 'feed') {
      const n = feast.pick(mount, clock);
      if (n) on('pick', n);
      if (feast.carried() && far(HUNGRY) < 6.2 && feast.apart(clock)) {
        busy = true;
        // He stops at its side, where both of them can be seen.
        mount.to = [HUNGRY[0] + (mount.x < HUNGRY[0] ? -5.4 : 5.4), HUNGRY[1] + 1.6];
        mount.speed = 7;
        on('give', { food: feast.kind(), n: feast.carried() });
      }
    }
    if (task === 'babies') {
      const met = babies.meet(mount);
      if (met) on(met === 'yes' ? 'follow' : 'notyet', babies.count());
      if (babies.all() && far(HUNGRY) < 6.4) {
        busy = true;
        mount.to = [HUNGRY[0] + (mount.x < HUNGRY[0] ? -6 : 6), HUNGRY[1] + 1.6];
        mount.speed = 7;
        babies.arrive();
        on('home');
      }
    }
    if (task === 'scene' && far(GLADE) < 11.5) {
      mode = 'scene';
      finger = steer = null;
      // The one he rides goes out of the picture, so that nothing hides the job.
      mount.to = [GLADE[0] - 27, GLADE[1] - 4];
      mount.speed = 9;
      on('scene');
    }
    if (task === 'dig' && far(SITE) < 9.5) {
      mode = 'dig';
      finger = steer = null;
      mount.to = [SITE[0] - 8, SITE[1] - 6];
      mount.speed = 5;
      on('dig');
    }
  }

  // ---- looking ----------------------------------------------------------------------------------------
  const wantP = new Vector3(),
    wantL = new Vector3(),
    fits = new Map();
  let free = { bottom: 0.03, top: 0.03 };
  function fitted(key, make) {
    const aspect = stage.size.width / stage.size.height,
      id = `${key}|${aspect.toFixed(3)}|${free.bottom.toFixed(3)}|${free.top.toFixed(3)}`;
    if (fits.get(key)?.id !== id) fits.set(key, { id, view: fitView({ aspect, free, ...make(aspect) }) });
    return fits.get(key).view;
  }
  function aim() {
    const aspect = stage.size.width / stage.size.height;
    let view = null;
    if (mode === 'home')
      view = fitted('home', () => ({
        points: [camp.wide(-WIDE, 0, 6), camp.wide(WIDE, 0, 6), camp.wide(4, 0, 12), camp.wide(-9, 6, -6), camp.wide(9, 5.4, -6)],
        mid: camp.wide(0, 1.5, 0),
        way: 0,
        lean: aspect < 0.9 ? 0.5 : 0.36,
      }));
    if (mode === 'shadows') {
      const at = trail.at();
      view = fitted(`shadows${at}${trail.boxes().length}`, () => ({
        points: trail.corners(),
        mid: new Vector3(at[0], 2.2, at[1] - 9),
        way: 0,
        lean: 0.16,
      }));
    }
    if (mode === 'dig')
      view = fitted(dig.standing() ? 'dance' : 'dig', () => ({
        points: dig.corners(),
        mid: new Vector3(SITE[0], dig.standing() ? 3 : 0, SITE[1]),
        way: 0,
        lean: dig.standing() ? 0.22 : 1.02,
      }));
    if (mode === 'scene')
      view = fitted('scene', () => {
        const { x0, x1, y1, z, back = 0, lean = 0.42 } = jobs.look(),
          mid = (x0 + x1) / 2,
          at = (x, y, deep) => new Vector3(GLADE[0] + x, y, GLADE[1] + deep);
        return {
          points: [at(x0, 0, z), at(x1, 0, z), at(x0, y1, back), at(x1, y1, back)],
          mid: at(mid, y1 / 3, (z + back) / 2),
          way: 0,
          lean,
        };
      });
    if (view) {
      wantP.copy(view.p);
      wantL.copy(view.l);
      return mode === 'dig' ? `dig${dig.standing()}` : mode === 'scene' ? jobs.key() : mode;
    }
    const tall = aspect < 0.8 ? 1.32 : aspect > 1.9 ? 0.82 : 1,
      at = task === 'roam' && treasures.beside();
    // At a treasure the picture shows all of it: the one he rides, the place, and where the chest comes down.
    if (at) {
      const [ax, az] = at.at,
        high = at.gift === 'reach' || at.gift === 'fly',
        // He never comes near the edge of the screen, or he could not ride away.
        room = Math.min(7, 5.2 * aspect * tall),
        x = clamp(ax + (mount.x - ax) * 0.5, mount.x - room, mount.x + room),
        far = clamp(mount.z - az, -9, 9),
        // The cards cover the lower part: then everything moves up.
        z = az + (Math.min(far, at.gift === 'swim' ? 0 : -2.4) + Math.max(far, 4.6)) / 2 + (free.bottom - 0.03) * 13,
        wide = 1 + Math.max(0, Math.abs(far) - 6) * 0.04;
      wantL.set(x, high ? (aspect > 1.9 ? 3.2 : 2.6) : 1, z - 0.4);
      wantP.set(x, (high ? 12 : 13.5) * tall * wide, z + (high ? 18 : 15) * tall * wide);
      return `treasure${at.id}`;
    }
    wantL.set(mount.x, 1.4, mount.z - 3.2);
    wantP.set(mount.x, 14.5 * tall, mount.z + 16.5 * tall);
    return 'ride';
  }
  function tick(dt, clock) {
    if (!mount) return;
    looks = Math.max(0, looks - dt);
    ride(dt, clock);
    camp.tick(dt, clock, mode === 'home' || (mount.x < 34 && mount.z > -26));
    trail.tick(dt, clock);
    feast.tick(dt, clock, mount, SEAT[mount.id]);
    dig.tick(dt, clock);
    babies.tick(dt, clock, mount);
    jobs.tick(dt, clock);
    wonders.tick(dt, clock, mount, mode === 'ride' && !busy);
    treasures.tick(dt, clock, mount, mode === 'ride' && task === 'roam' && !busy);
    quiet = Math.max(0, quiet - dt);
    prizes.tick(
      dt,
      clock,
      mode === 'home' || (Math.abs(mount.x) < 52 && mount.z > -30 && mount.z < 46),
      mode === 'home' && stage.settled(),
      task === 'find',
    );
    life.tick(dt, clock, mount, mode === 'ride');
    if (mode === 'ride' && !laid) surprise();
    surprises.tick(dt, clock, mount, mode === 'ride');
    land.tick(clock);
    steps.tick(mount, mode === 'ride' && task === 'roam');
    if (mode === 'ride') air(dt, mount);
    guide.tick(dt, clock, goal(), mount, company());
    if (!reduced && Math.random() < dt * 3)
      burst(smoke, 1, { colours: ['#d9d3d0', '#b9b3b3'], speed: 2, fall: -3.2, life: 4, size: 26 });
    stage.look(aim(), wantP, wantL, dt, { seconds: 1.3 });
    weather.tick(clock, mode === 'home' ? camp.wide(0, 0, 0) : mode === 'scene' ? glade.position : mount);
    stage.shine(
      mode === 'home'
        ? camp.wide(0, 0, 0)
        : mode === 'dig'
          ? dig.mid()
          : mode === 'scene'
            ? glade.position
            : wantL.clone().setY(0),
    );
  }
  return {
    // At home with everybody. `look` changes the sky from day to day.
    home(friends, eggs, id, look = 0, luck = 0) {
      weather.set(weatherOf(look, luck));
      camp.fill(
        friends.filter((one) => one !== id),
        eggs,
      );
      saddle(id);
      trail.clear();
      feast.clear();
      dig.clear();
      babies.clear();
      jobs.clear();
      mode = 'home';
      task = null;
      busy = lead = false;
      strayed = 0;
      finger = steer = pointer = seek = act = null;
      mount.y = 0;
      steps.clear();
      surprises.clear();
      laid = false;
      [mount.x, mount.z, mount.turn, mount.to] = [4, 10.5, -0.7, null];
      mount.face = -0.7;
    },
    cheer: (t) => {
      camp.cheer(t);
      mount.joy = t;
    },
    welcome: (id) => camp.welcome(id),
    // He takes another one, wherever he is.
    saddle(id) {
      saddle(id);
      mount.joy = 1.2;
    },
    // Off to the next job.
    find({ forks, right, way = 0 }) {
      task = 'find';
      mode = 'ride';
      [mount.x, mount.z, mount.turn, mount.face] = [START[0], START[1], Math.PI / 2, null];
      trail.begin({ forks, right, way }, stage.clock());
      if (way) [mount.x, mount.z] = [trail.at()[0], trail.at()[1] + 3];
    },
    // Just riding about, to see what there is.
    roam() {
      task = 'roam';
      mode = 'ride';
      [mount.x, mount.z, mount.turn, mount.face] = [-13, 14, Math.PI, null];
    },
    wonders: (list) => wonders.found(list),
    // The chests he has opened, what was in them, and who is lost just now.
    treasures(list, things, lost) {
      got = [...list];
      gone = lost;
      treasures.got(list);
      prizes.set(things);
    },
    // One tap at a treasure.
    work(id) {
      const { gift, at } = TREASURES.find((one) => one.id === id),
        first = treasures.here()?.state === 'shut';
      if (act) return 'wait';
      quiet = 0.8;
      if (!first) {
        const did = treasures.work(id, mount);
        if (did === 'open') {
          got.push(id);
          looks = 4.5;
          mount.joy = 1.6;
        }
        return did;
      }
      mount.to = null;
      finger = steer = null;
      mount.face = Math.atan2(-(at[1] - mount.z), at[0] - mount.x);
      act = { gift, t: 0, to: at, long: gift === 'small' ? 1.5 : 0.55 };
      quiet += act.long;
      return treasures.work(id, mount);
    },
    treasureSpot(id) {
      const p = treasures.spot(id);
      if (!p || act?.gift === 'small') return null;
      const { x, y } = stage.project(p);
      return { x: clamp(x, 56, stage.size.width - 56), y: clamp(y, 60, stage.size.height - 60) };
    },
    feed(job, cap) {
      task = 'feed';
      mode = 'ride';
      [mount.x, mount.z, mount.turn, mount.face] = [HUNGRY[0] + 1, HUNGRY[1] + 8.5, Math.PI / 2, null];
      feast.begin(job, cap);
    },
    bones(job, placed) {
      task = 'dig';
      mode = 'ride';
      [mount.x, mount.z, mount.turn, mount.face] = [SITE[0] - 22, SITE[1] + 6, 0.2, null];
      dig.begin(job.dino, placed);
      for (const key of [...fits.keys()]) if (key.startsWith('d')) fits.delete(key);
    },
    babies(job, little, kept) {
      task = 'babies';
      mode = 'ride';
      lead = little;
      [mount.x, mount.z, mount.turn, mount.face] = [HUNGRY[0] + 1, HUNGRY[1] + 8.5, Math.PI / 2, null];
      babies.begin(job, mount, kept);
    },
    // Off to the glade. The job stands there already when he comes.
    scene(job, kept) {
      task = 'scene';
      mode = 'ride';
      [mount.x, mount.z, mount.turn, mount.face] = [GLADE[0] - 19, GLADE[1] + 8, 0.2, null];
      jobs.begin(job.do, job, lend, kept);
      fits.delete('scene');
    },
    job: jobs,
    // His finger on the picture, and off it again. The one he rides stops where he let go.
    touch(x, y) {
      if (quiet) return;
      finger = [x, y];
      if (mode !== 'ride' || busy) return;
      treasures.part();
      follow();
      // Even the quickest tap counts.
      if (!steer) return;
      mount.to = [clamp(steer.x, EDGE[0], EDGE[1]), clamp(steer.z, EDGE[2], EDGE[3])];
      mount.speed = paceFor(far([steer.x, steer.z]));
      mount.onArrive = null;
    },
    lift() {
      finger = steer = null;
    },
    key(dx, dz) {
      steer = dx || dz ? new Vector3(mount.x + dx * 6, 0, mount.z + dz * 6) : null;
      if (!steer) mount.to = null;
    },
    // Shows him where to go, when he has waited long or tried twice.
    point(what) {
      trail.help(what === 'way');
      pointer = !what ? null : what === 'baby' ? true : what === 'way' ? trail.rightEnd() : feast.placeOf(what);
    },
    shadows(list) {
      finger = steer = null;
      const spots = trail.shadows(list);
      mode = 'shadows';
      mount.to = [spots[0][0] - 6.5, spots[0][1] + 4];
      mount.speed = 6;
      for (const key of [...fits.keys()]) if (key.startsWith('shadows')) fits.delete(key);
    },
    reveal: (id, right) => trail.reveal(id, right),
    boxes() {
      if (mode !== 'shadows') return [];
      return trail.boxes().map(({ id, points }) => {
        const at = points.map(stage.project),
          x = Math.min(...at.map((p) => p.x)),
          y = Math.min(...at.map((p) => p.y));
        return { id, x, y, w: Math.max(...at.map((p) => p.x)) - x, h: Math.max(...at.map((p) => p.y)) - y };
      });
    },
    async serve(result, food) {
      await feast.serve(result, food, (n) => on('eat', n));
      busy = false;
    },
    nextBone: (bone) => dig.next(bone),
    place: (bone) => dig.place(bone),
    dance: () => dig.dance(),
    // Which dinosaur at home was touched.
    pet(x, y) {
      const near = camp
        .herd()
        .map((one) => {
          const p = stage.project(one.body.getWorldPosition(new Vector3()).add(new Vector3(0, one.big * 1.2, 0)));
          return { one, far: Math.hypot(p.x - x, p.y - y) };
        })
        .sort((a, b) => a.far - b.far)[0];
      const thing = prizes
        .places()
        .map(({ id, group }) => {
          const p = stage.project(group.getWorldPosition(new Vector3()).add(new Vector3(0, HIGH[id] ?? 1.6, 0)));
          return { id, far: Math.hypot(p.x - x, p.y - y) };
        })
        .sort((a, b) => a.far - b.far)[0];
      if (thing && thing.far < Math.max(56, stage.size.width / 14) && !(near && near.far < thing.far)) {
        prizes.play(thing.id);
        return `prize-${thing.id}`;
      }
      if (!near || near.far > Math.max(64, stage.size.width / 13)) return null;
      near.one.joy = 1.6;
      near.one.roar = 1.3;
      return near.one.key;
    },
    mountAt: () => stage.project(new Vector3(mount.x, 1.6 * (DINO_SIZE[mount.id] ?? 1), mount.z)),
    // A place on the screen that leads the right way, for the hand that shows him.
    ahead() {
      if (mode === 'scene') return jobs.targets()[0] ?? null;
      const to = goal() ?? (task === 'find' && mode === 'ride' ? trail.at() : null);
      if (!to || !mount) return null;
      const long = far(to) || 1,
        s = Math.min(1, 7 / long);
      const at = stage.project(new Vector3(mount.x + (to[0] - mount.x) * s, 0, mount.z + (to[1] - mount.z) * s));
      // The whole hand must be on the screen, and it hangs down from its finger.
      return { ...at, x: clamp(at.x, 40, stage.size.width - 70), y: clamp(at.y, 40, stage.size.height - 96) };
    },
    settled: stage.settled,
    under(bottom, top) {
      free = { bottom: clamp(bottom, 0.03, 0.56), top: clamp(top, 0.02, 0.3) };
    },
    party() {
      for (let i = 0; i < 6; i += 1)
        burst(new Vector3(wantL.x + (Math.random() - 0.5) * 16, 9, wantL.z + 2), 20, { speed: 9, life: 2.2, size: 2.2, fall: 6 });
    },
    snap(id) {
      const [kind, a, b] = id.split(':'),
        build = () => {
          const g = new Group();
          if (kind === 'dino') g.add(dinoPicture(k, a));
          else if (kind === 'prize') g.add(prizePicture(stage, a));
          else if (kind === 'food') g.add(buildFood(k, a));
          else g.add(buildBone(k, a, b));
          if (kind !== 'dino' && kind !== 'prize') bake(g, solid, glow);
          if (kind === 'bone') g.rotation.y = 0.62;
          return g;
        },
        url = snapThing(stage.renderer, k, id, { ratio: stage.ratio(), px: 300, build });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({
      mode,
      task,
      busy,
      x: mount?.x,
      z: mount?.z,
      goal: mount && goal(),
      at: trail.at(),
      carried: feast.carried(),
      patches: feast.places(),
      hungry: HUNGRY,
      site: SITE,
      glade: GLADE,
      babies: babies.places(),
      job: jobs.state(),
      wonders: wonders.spots(),
      treasures: treasures.spots(),
      prizes: prizes.list(),
      surprises: surprises.spots(),
      pals: surprises.pals(),
      ride: mount?.id,
      y: mount?.y,
      ratio: stage.ratio(),
      herd: camp.herd().map(({ key }) => key),
      info: { ...stage.renderer.info.render },
    }),
    spot: (x, z) => stage.project(new Vector3(x, 0, z)),
    dispose() {
      mount?.leave();
      trail.clear();
      feast.clear();
      wonders.dispose();
      life.dispose();
      surprises.clear();
      steps.dispose();
      stage.dispose();
    },
  };
}
