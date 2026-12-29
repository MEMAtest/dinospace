// A pop-up book that stands on the table: pages turn, places fold up, and everything can be tapped.
import {
  CanvasTexture,
  CircleGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { clamp, createStage, fitView, odd } from '../dinos/stage.js';
import { snapThing } from '../worldquest/questModels.js';
import { buildPop } from './popModels.js';
import { D, SKY, W } from './popPaint.js';
import { SETS } from './popSets.js';
import { createBook } from './popBook.js';
import { createStar, createThing } from './popThings.js';
import { moodOf, mouseOf, nextOf } from './popPlan.js';

const ROOM = {
  day: { top: '#8fcbff', low: '#d9efff', fog: '#ffeccc', air: ['#ffffff', '#ffe9c4', 1.75], sun: ['#fff1cf', 2.3] },
  sunset: { top: '#8a78e0', low: '#ffc2a1', fog: '#ffd9a8', air: ['#ffeede', '#e8b48a', 1.6], sun: ['#ffc07a', 2.4] },
  night: { top: '#141a4e', low: '#37397f', fog: '#6a4f8a', air: ['#cfd6ff', '#7a6fb8', 1.55], sun: ['#ffe2b0', 1.25] },
  rain: { top: '#6b7ea6', low: '#b7c6dc', fog: '#d5dce6', air: ['#e6eefb', '#b4bccd', 1.5], sun: ['#e8f0ff', 1.3] },
};
ROOM.snow = ROOM.day;
const PLAY = ['jump', 'spin', 'dance', 'cheer'],
  TURN = 1.15, // how long a page takes to turn
  LEAVES = ['#7ddb6a', '#4db35a', '#ffe04a'];

export function createPopWorld(canvas, { reduced = false, onLost, paint, who, sfx = () => {} } = {}) {
  let world = null;
  const stage = createStage(canvas, { reduced, onLost, reach: 11, tick: (dt, clock) => world?.tick(dt, clock) }),
    { scene, camera, own, size } = stage,
    book = createBook(stage, { paint }),
    v = new Vector3();

  // ---- soft shadows, and the light behind whatever can be tapped --------------------------------
  const SPOTS = 44,
    shade = new InstancedMesh(
      own(new CircleGeometry(1, 28).rotateX(-Math.PI / 2)),
      own(new MeshBasicMaterial({ color: '#1a2348', transparent: true, opacity: 0.2, depthWrite: false })),
      SPOTS,
    ),
    m4 = new Matrix4(),
    flat = new Quaternion();
  shade.frustumCulled = false;
  shade.renderOrder = 1;
  scene.add(shade);
  const shine = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const p = c.getContext('2d'),
      g = p.createRadialGradient(64, 64, 6, 64, 64, 63);
    g.addColorStop(0, '#fff8c4');
    g.addColorStop(0.55, '#ffe24ae0');
    g.addColorStop(0.72, '#ffffffd0');
    g.addColorStop(0.8, '#ffd21f90');
    g.addColorStop(1, '#ffd21f00');
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
    const map = own(new CanvasTexture(c));
    map.colorSpace = SRGBColorSpace;
    return Array.from({ length: 6 }, () => {
      const one = new Sprite(own(new SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })));
      one.visible = false;
      scene.add(one);
      return one;
    });
  })();

  // ---- rain and snow, only over the book --------------------------------------------------------
  const DROPS = reduced ? 0 : 90,
    flakes = new InstancedMesh(
      own(new CircleGeometry(1, 8)),
      own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })),
      Math.max(1, DROPS),
    );
  flakes.frustumCulled = false;
  scene.add(flakes);

  // ---- who and what is on the page -------------------------------------------------------------
  const stars = new Map(), // everybody in this story, kept from page to page
    props = new Map(); // the scenery of each place
  let things = new Map(),
    leaving = [],
    here = null, // the page he is on
    jobs = [],
    wait = 0, // until the page has turned
    rise = 0,
    turning = 0,
    targets = [],
    shakes = 0,
    party = 0,
    mouse = null,
    prepared = [];
  const later = (seconds, run) => jobs.push({ at: stage.clock() + seconds, run }),
    placeOf = (page) => ({ at: page.at, mood: moodOf(page) }),
    star = (key) => {
      if (!stars.has(key)) {
        const one = createStar(stage, key, key === '@mouse' ? ['mouse'] : who[key]);
        one.hidden = true;
        stars.set(key, one);
        scene.add(one.group);
      }
      return stars.get(key);
    },
    scenery = (at) => {
      if (!props.has(at))
        props.set(
          at,
          SETS[at].props.map(([id, x, z, high, turn = 0, y = 0], i) => {
            const one = createThing(stage, `prop${i}`, [id, x, z, high, { turn, y }], { low: true, seed: i });
            one.kind = 'prop';
            one.hidden = true;
            scene.add(one.group);
            return one;
          }),
        );
      return props.get(at);
    };
  const onPage = () => [...things.values()],
    find = (key) => things.get(key);
  const mid = (one) => {
    if (one.kind === 'star') {
      const p = one.spot();
      return new Vector3(p.x, p.y + one.tall() / 2, p.z);
    }
    return new Vector3(one.x, one.y - (one.sink ?? 0) + one.tall() / 2, one.z);
  };
  const head = (one) => mid(one).setY(mid(one).y + one.tall() * 0.35);

  function gather(id, page) {
    const list = new Map();
    scenery(page.at).forEach((one, i) => {
      one.reset();
      one.delay = 0.05 + i * 0.07;
      list.set(one.key, one);
    });
    let n = 0;
    for (const [key, spec] of Object.entries(page.things ?? {})) {
      const [model, x, z, high, more = {}] = spec,
        one = createThing(stage, key, [model, x, z, high, more]);
      one.delay = 0.3 + n * 0.08;
      n += 1;
      scene.add(one.group);
      list.set(key, one);
    }
    for (const [key, spec] of Object.entries(page.cast ?? {})) {
      const one = star(key);
      one.reset(spec);
      one.delay = 0.35 + n * 0.1;
      n += 1;
      list.set(key, one);
    }
    return list;
  }
  function hideMouse(page, found) {
    const at = mouseOf(page);
    mouse = null;
    if (at === null) return;
    const by = scenery(page.at)[at],
      dot = star('@mouse');
    // She looks out from the side that is nearer the middle.
    mouse = { by, dot, side: by.x > 0 ? -1 : 1, out: Boolean(found), t: 0 };
    dot.reset([by.x, by.z - 0.15, { look: 0 }]);
    dot.delay = 1.2;
    things.set('@mouse', dot);
    if (found) sitOut();
  }
  const sitOut = () => {
    const { by, dot, side } = mouse;
    dot.go(by.x + side * (by.wide / 2 + 0.35), Math.min(2.6, by.z + 0.9), 5);
  };
  function moveMouse(dt) {
    if (!mouse || mouse.out) return;
    const { by, dot, side } = mouse;
    mouse.t += dt;
    // Hidden for a while, then a long look round the corner.
    const c = (mouse.t % 5.2) / 5.2,
      peep = clamp(Math.min((c - 0.42) * 9, (0.96 - c) * 9), 0, 1);
    dot.x = dot.actor.x = by.x + side * (by.wide * 0.2 + peep * Math.min(1.2, by.wide * 0.3 + 0.28));
    dot.actor.goal = [dot.x, 0, dot.z];
  }

  // ---- what can happen --------------------------------------------------------------------------
  const DO = {
    do: (one, kind) => one?.actor?.do(kind),
    feel: (one, feel) => {
      if (!one?.actor) return;
      one.actor.feel = feel;
      if (feel !== 'asleep') one.actor.do('nod');
    },
    go: (one, [x, z]) => one?.go(x, z, 4.2),
    size: (one, much) => one?.size(much),
    fly: (one, [x, y, z]) => {
      if (one) one.flight = { t: 0, long: 1.8, from: [one.x, one.y, one.z], to: [x, y, z], arc: 0.6 };
    },
    up: (one) => {
      if (!one) return;
      one.climb = 0.6;
      stage.burst(new Vector3(one.x, 0.3, one.z), 26, { colours: ['#ffb347', '#ffe04a', '#ffffff'], speed: 4 });
    },
    gone: (one) => {
      if (!one) return;
      one.gone = true;
      stage.burst(mid(one), 14, { speed: 3 });
    },
    come: (one) => {
      if (!one) return;
      one.hidden = false;
      one.up = 0;
      one.delay = 0;
      stage.burst(new Vector3(one.x, one.y + 1, one.z), 24, {});
    },
    shrink: (one, much) => {
      if (one) one.goal = much;
    },
    burst: (one) => one && stage.burst(mid(one), 30, { speed: 6 }),
    splash: (one) =>
      one &&
      stage.burst(new Vector3(one.x, 0.3, one.z + 0.6), 40, { colours: ['#ffffff', '#8fe0ff', '#45c3ec'], speed: 5, up: 1.7 }),
    spout: (one) => one && spout(one, 60),
    sound: (_, name) => sfx(name),
    shake: () => {
      shakes = 0.5;
      onPage().forEach((one) => one.kind === 'prop' && (one.wob = 0.8));
    },
    party: (_, seconds) => {
      party = Math.max(party, seconds);
    },
    sky: (_, mood) => {
      const place = { at: here.page.at, mood };
      book.dress(place);
      here.mood = mood;
      room(mood);
    },
  };
  const spout = (one, n) => {
    const p = head(one);
    p.y += 0.2;
    stage.burst(p, n, { colours: ['#ffffff', '#8fe0ff', '#5fc8ff'], speed: 2.6, up: 4, fall: 9, life: 1.2 });
  };
  const BARE = new Set(['sound', 'shake', 'party', 'sky']);
  // A list of things to do, one after another. ['wait', seconds] waits.
  function run(list = []) {
    let at = 0;
    for (const [what, key, more] of list) {
      if (what === 'wait') at += key;
      else later(at, () => (BARE.has(what) ? DO[what](null, key) : DO[what](find(key), more)));
    }
    return at;
  }
  const room = (mood) => stage.sky(`room-${mood}`, ROOM[mood] ?? ROOM.day);

  // ---- turning to a page -------------------------------------------------------------------------
  function open(id, page, { back = false, found = false } = {}) {
    const place = placeOf(page),
      first = !here;
    leaving = onPage();
    leaving.forEach((one) => (one.folding = true));
    jobs = [];
    targets = [];
    party = 0;
    here = { id, page, mood: place.mood, found };
    prepared = [];
    if (first) {
      book.show(place);
      arrive();
      return;
    }
    sfx('flip');
    turning = 0;
    wait = reduced ? 0.02 : TURN;
    book.turn(place, back);
    rise = 0.0001;
  }
  function clear() {
    leaving.forEach((one) => {
      if (one.kind === 'thing') one.dispose();
      else one.hidden = true;
      one.group.visible = false;
    });
    leaving = [];
  }
  function arrive() {
    const { id, page, found } = here;
    clear();
    things = gather(id, page);
    hideMouse(page, found);
    room(here.mood);
    rise = 0.0001;
    later(1.1, () => run(page.enter));
    sfx('rise');
    // The next page is made ready while he listens to this one.
    prepared = nextOf(page);
  }
  let after = null; // gives the page with a name
  function prepare() {
    const next = after?.(prepared[0]);
    if (!next) {
      prepared.shift();
      return;
    }
    const step = [
      () => book.ready(placeOf(next)),
      () => scenery(next.at),
      ...Object.keys(next.cast ?? {}).map((key) => () => star(key)),
    ];
    here.step = (here.step ?? 0) + 1;
    if (here.step > step.length) {
      here.step = 0;
      prepared.shift();
    } else step[here.step - 1]();
  }

  // ---- his finger --------------------------------------------------------------------------------
  const corner = new Vector3();
  function rectOf(one) {
    const m = mid(one),
      h = one.tall() / 2,
      w = (one.wide * (one.tall() / one.high)) / 2;
    let l = 1e9,
      r = -1e9,
      t = 1e9,
      b = -1e9;
    for (const [x, y] of [
      [-w, -h],
      [w, -h],
      [-w, h],
      [w, h],
    ]) {
      const p = stage.project(corner.set(m.x + x, m.y + y, m.z));
      l = Math.min(l, p.x);
      r = Math.max(r, p.x);
      t = Math.min(t, p.y);
      b = Math.max(b, p.y);
    }
    return { x: (l + r) / 2, y: (t + b) / 2, w: r - l, h: b - t };
  }
  const there = (one) => one && !one.hidden && !one.gone && !one.folding && one.group.visible;
  // What he touched. The job comes first, then whoever is nearest.
  function pick(x, y) {
    if (wait > 0) return null;
    let best = null;
    onPage().forEach((one) => {
      if (!there(one)) return;
      const r = rectOf(one),
        job = targets.includes(one.key),
        pad = job ? 26 : 10,
        dx = Math.max(0, Math.abs(x - r.x) - r.w / 2),
        dy = Math.max(0, Math.abs(y - r.y) - r.h / 2);
      if (dx > pad || dy > pad) return;
      const near = Math.hypot((x - r.x) / Math.max(30, r.w), (y - r.y) / Math.max(30, r.h)),
        score = near + (dx + dy) / 40 - (job ? 1.2 : 0) + (one.kind === 'prop' ? 0.5 : 0);
      if (!best || score < best.score) best = { key: one.key, score };
    });
    return best?.key ?? null;
  }
  // Something for every tap, so that nothing in the book is dead.
  let played = 0;
  function poke(key) {
    const one = find(key);
    if (!one) return null;
    if (mouse && !mouse.out && (one === mouse.dot || one === mouse.by)) {
      mouse.out = true;
      sitOut();
      mouse.dot.actor.do('cheer');
      stage.burst(head(mouse.dot), 26, {});
      return 'mouse';
    }
    if (one.kind === 'star') {
      one.actor.do(one === mouse?.dot ? 'spin' : PLAY[played % PLAY.length]);
      played += 1;
      sfx('boing');
      return 'star';
    }
    one.wob = 1;
    sfx(one.kind === 'prop' ? 'swish' : 'tock');
    stage.burst(head(one), 8, { colours: SETS[here.page.at].snowy ? ['#ffffff'] : LEAVES, speed: 3 });
    return one.kind;
  }

  // ---- the job. `n` is how many times it has been done, `of` how many are needed --------------------
  const give = (one, to) => {
    const goal = mid(to);
    one.flight = {
      t: 0,
      long: 0.75,
      from: [one.x, one.y, one.z],
      to: [goal.x, Math.max(0, goal.y - one.tall() / 2), goal.z + 0.2],
      arc: 1.6,
      then: () => {
        one.gone = true;
        stage.burst(goal, 16, { speed: 4 });
        if (to.actor) to.actor.do('eat');
        else to.wob = 1;
      },
    };
  };
  const HIT = {
    squeak(one) {
      one.actor.do('jump');
      stage.burst(head(one).add(v.set(0, 0, 0.6)), 10, { colours: ['#ffffff', '#d7e6ff'], speed: 2, fall: -1, size: 1.3 });
      sfx('boing');
    },
    tickle(one, job, n) {
      one.actor.do('nod');
      one.size(1.35 + n * 0.05);
      stage.burst(head(one), 8, { colours: ['#ffffff', '#ffe04a'], speed: 3 });
      sfx('whee');
    },
    grow(one, job, n, of) {
      if (one.actor) {
        one.size(1 + ((job.to - 1) * n) / of);
        one.actor.do('nod');
      } else {
        one.goal = 1 + ((job.to / one.asked - 1) * n) / of;
        one.wob = 0.7;
      }
      stage.burst(head(one), 10, { speed: 3 });
      sfx('plop');
    },
    shake(one) {
      one.wob = 1.1;
      stage.burst(head(one), 8, { colours: ['#ffffff', '#c9f0ff'], speed: 3 });
      sfx('clack');
    },
    spout(one) {
      one.actor.do('nod');
      spout(one, 30);
      sfx('splash');
    },
    pop(one) {
      one.gone = true;
      stage.burst(mid(one), 26, { colours: ['#ffffff', '#dfe8ff'], speed: 4, fall: 2 });
      sfx('pop');
    },
    blow(one) {
      one.more.sail = one.x < 0 ? -3 : 3;
      one.climb = 1.4;
      stage.burst(mid(one), 14, { colours: ['#ffffff', '#cfe9ff'], speed: 5 });
      sfx('whoosh');
    },
    sing(one, job, n) {
      one.actor.do('sing');
      stage.burst(head(one), 12, { speed: 3, fall: -1.5, life: 1.4 });
      sfx(['chime', 'sparkle', 'chime'][n % 3]);
    },
    shine(one, job, n) {
      if (one.actor) one.actor.do('spin');
      else {
        one.spin = 9;
        one.goal = 1.35;
      }
      stage.burst(mid(one), 18, { colours: ['#ffe04a', '#ffffff', '#fff3b0'], speed: 4, fall: 2 });
      sfx(n % 2 ? 'sparkle' : 'chime');
    },
    give(one, job) {
      if (one.actor) one.actor.goal = [one.x, one.y, one.z];
      give(one, find(job.to));
      sfx('whoosh');
    },
    dash(one, job, n, of) {
      const start = here.page.cast,
        step = (key, [x, z]) => {
          const [x0, z0] = start[key];
          find(key).go(x0 + ((x - x0) * n) / of, z0 + ((z - z0) * n) / of, 6);
        };
      step(job.on, job.to);
      Object.entries(job.with ?? {}).forEach(([key, to]) => step(key, to));
      stage.burst(new Vector3(one.actor.x, 0.2, one.z), 12, { colours: ['#ffffff'], speed: 3 });
      sfx('swish');
    },
    // Rubbing.
    mix(one) {
      one.spin = 7;
      stage.burst(head(one), 5, { colours: ['#ffe2a0', '#ffffff', '#ffc27a'], speed: 3 });
      sfx('swirl');
    },
    dig(one, job, n, of, part) {
      one.goal = 1 - part * 0.55;
      one.wob = 0.3;
      stage.burst(head(one), 9, { colours: ['#f1cd84', '#ffe2a2'], speed: 4 });
      sfx('swish');
    },
  };
  function hit(job, key, { n = 1, part = 0 } = {}) {
    const one = find(key);
    if (!one) return;
    if (!job.among) {
      HIT[job.does]?.(one, job, n, job.many ?? 1, part);
      return;
    }
    // Something looks out from under it: the thing he wants, or somebody silly.
    const right = key === job.find,
      id = right ? job.shows : job.others[job.among.filter((k) => k !== job.find).indexOf(key)],
      peep = createThing(stage, `under-${key}`, [id, one.x, one.z + 0.5, right ? (id === 'snowman' ? 2 : 1) : 0.95, {}]);
    one.goal = 0.72;
    one.wob = 1;
    scene.add(peep.group);
    things.set(peep.key, peep);
    peep.flight = { t: 0, long: 0.7, from: [one.x, 0.4, one.z], to: [one.x, right ? 1.4 : 0, one.z + 0.9], arc: 1 };
    stage.burst(head(one), right ? 34 : 12, {});
    sfx(right ? 'success' : 'boing');
  }

  // ---- the camera ---------------------------------------------------------------------------------
  let view = null,
    seen = '';
  const VIEW = 30;
  function frameUp() {
    const tag = `${size.width}x${size.height}`;
    if (tag === seen) return;
    seen = tag;
    const aspect = size.width / size.height,
      // A tall screen looks a little closer: the very edge of the pages may go.
      tall = aspect < 1.25,
      w = tall ? W - 1.5 : W + 0.2,
      far = tall ? W - 0.5 : w;
    camera.fov = VIEW;
    camera.updateProjectionMatrix();
    view = fitView({
      points: [
        new Vector3(-w, 0, D),
        new Vector3(w, 0, D),
        new Vector3(-far, 4.2, -D),
        new Vector3(far, 4.2, -D),
        new Vector3(0, 6.35, -D),
        new Vector3(0, -0.25, D),
      ],
      mid: new Vector3(0, 2.2, 0),
      way: 0,
      lean: tall ? 0.5 : 0.33,
      fov: VIEW,
      aspect,
      from: 12,
      to: 70,
    });
  }
  const eye = new Vector3(),
    aim = new Vector3();

  world = {
    tick(dt, clock) {
      frameUp();
      // Taken off the list first: a job may add new ones.
      const due = jobs.filter((job) => job.at <= clock);
      if (due.length) {
        jobs = jobs.filter((job) => job.at > clock);
        due.forEach((job) => job.run());
      }
      if (wait > 0) {
        turning += dt / TURN;
        wait -= dt;
        book.stand(clamp(1 - turning * 4, 0, 1));
        book.leafTo(clamp((turning - 0.16) / 0.84, 0, 1));
        if (wait <= 0) {
          book.leafTo(1);
          arrive();
        }
      } else if (rise) {
        rise = Math.min(1, rise + dt / 0.75);
        book.stand(rise);
        if (rise >= 1) {
          rise = 0;
          // Only now is there time to spare.
        }
      } else if (prepared.length && !stage.busy) prepare();
      moveMouse(dt);
      let n = 0;
      const mark = (one) => {
        one.move(dt, clock);
        if (!one.group.visible || n >= SPOTS || one === mouse?.dot) return;
        const p = one.kind === 'star' ? one.spot() : one,
          low = clamp(1 - (one.kind === 'star' ? p.y : one.y) / 3.4, 0, 1),
          r = Math.max(0.001, Math.min(1.7, one.wide * 0.46 * (one.tall() / one.high)) * low * (1 - one.off));
        shade.setMatrixAt(n, m4.compose(v.set(p.x, 0.012 + n * 0.0006, p.z + 0.08), flat, corner.set(r, 1, r * 0.55)));
        n += 1;
      };
      things.forEach(mark);
      leaving.forEach((one) => !things.has(one.key) && mark(one));
      shade.count = n;
      shade.instanceMatrix.needsUpdate = true;
      shine.forEach((one, i) => {
        const goal = find(targets[i]);
        one.visible = Boolean(goal) && there(goal) && !goal.flight && wait <= 0;
        if (!one.visible) return;
        const beat = reduced ? 1 : 1 + Math.sin(clock * 4 + i) * 0.07;
        one.position.copy(mid(goal));
        one.position.z -= goal.wide * 0.35 + 0.1;
        const wide = Math.max(goal.wide * (goal.tall() / goal.high), goal.tall());
        one.scale.setScalar(Math.min(wide * 1.5, wide + 0.9) * beat);
      });
      if (party > 0 && !reduced) {
        party -= dt;
        if (Math.random() < dt * 9)
          stage.burst(v.set((Math.random() - 0.5) * 11, 5.4, (Math.random() - 0.3) * 4), 9, { speed: 3, fall: 4, life: 1.6 });
      }
      const mood = here?.mood,
        falls = DROPS && (mood === 'rain' || mood === 'snow' || (mood === 'night' && SETS[here.page.at].snowy)) && wait <= 0;
      flakes.visible = Boolean(falls);
      if (falls) {
        const wet = mood === 'rain';
        for (let i = 0; i < DROPS; i += 1) {
          const y = 6 - ((clock * (wet ? 7 : 0.9) * (0.8 + odd(i) * 0.4) + odd(i + 7) * 6) % 6),
            x = (odd(i + 13) - 0.5) * 13 + (wet ? 0 : Math.sin(clock * 0.8 + i) * 0.3);
          flakes.setMatrixAt(
            i,
            m4.compose(
              v.set(x, y, (odd(i + 29) - 0.5) * 7.4),
              camera.quaternion,
              corner.set(wet ? 0.018 : 0.055, wet ? 0.2 : 0.055, 1),
            ),
          );
        }
        flakes.instanceMatrix.needsUpdate = true;
      }
      shakes = Math.max(0, shakes - dt);
      // The book turns a tiny bit from side to side, so that you see how deep it is.
      const sway = reduced ? 0 : Math.sin(clock * 0.35) * 0.55,
        jolt = reduced ? 0 : Math.sin(clock * 60) * shakes * 0.16;
      eye.copy(view.p).add(v.set(sway, 0, 0));
      aim.copy(view.l).add(v.set(0, jolt, 0));
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      stage.shine(v.set(0, 0, 0));
    },
  };
  room('day');
  star('@mouse');
  return {
    open,
    run,
    pick,
    poke,
    hit,
    aim: (keys) => {
      targets = keys;
    },
    // Tells the world how to look up a page, so that it can get the next one ready.
    pages: (get) => {
      after = get;
    },
    settled: () => wait <= 0 && !rise,
    // Where something is on the screen, for the hand that helps.
    where: (key) => {
      const one = find(key);
      return there(one) ? rectOf(one) : null;
    },
    mouse: () => mouse && (mouse.out ? 'out' : mouse.by.key),
    picture: (id) => snapThing(stage.renderer, stage.k, id, { ratio: stage.ratio(), build: buildPop }),
    stats: () => ({
      targets,
      calls: stage.renderer.info.render.calls,
      corners: stage.renderer.info.render.triangles,
      ratio: stage.ratio(),
    }),
    dispose() {
      things.forEach((one) => one.kind === 'thing' && one.dispose());
      leaving.forEach((one) => one.kind === 'thing' && one.dispose());
      stars.forEach((one) => one.dispose());
      props.forEach((list) => list.forEach((one) => one.dispose()));
      stage.dispose();
    },
  };
}
