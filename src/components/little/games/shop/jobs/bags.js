import { V, row } from '../../../../games/carnival/acts/actTools.js';
import { makeChoose } from '../../../../games/jobs/jobKit.js';
import { JOB_SAY, NUMBERS } from './jobWords.js';

// Party bags: every friend gets the same. One for you, one for you … And how many is that for each?
const MATS = ['#ffb3c1', '#a9dcff', '#c9f0b4', '#dccbff'];
export function bagsJob(ctx, plan, { good, bag, pet, pets }, kept = { out: 0 }) {
  const { n, each, ask } = plan,
    many = n * each,
    // So many lie side by side in front of one bag. The groups must stay well apart.
    across = ctx.tall || n > 3 || each < 3 ? 2 : 3,
    gap = ctx.tall ? Math.min(2.3, 5.8 / n) : across === 3 ? 3 : 2.3,
    xs = row(n, gap),
    rear = -0.9,
    small = ctx.tall && n > 3 ? 0.56 : 0.72,
    step = Math.min(0.78, (gap - 0.5) / across);
  const mat = 0.8 + (Math.ceil(each / across) - 1) * 0.72;
  const homes = xs.map((x, i) => {
    pet(ctx, pets[i], [x, 1.25, rear - 0.9], 1.7);
    bag(ctx, [x, 0, rear], 1.25, plan.good);
    ctx.put((k, g) => (k.box(g, gap - 0.22, 0.05, mat, MATS[i], 0, 0.02, 0, 0.02).castShadow = false), x, 0, 0.02 + mat / 2);
    return { id: i, x, at: V(x, 0.6, rear), have: 0 };
  });
  // The friend behind the bag counts too: he gives it to the puppy.
  const touched = [...homes, ...homes.map(({ id, x }) => ({ id, at: V(x, 1.6, rear - 0.6) }))],
    homeAt = (px, py) => homes[ctx.pick(px, py, touched, 0.13)?.id] ?? null;
  // What they have got lies in front of their bag, so that he can count it.
  const place = (home, j) => [
    home.x + ((j % across) - (Math.min(across, each) - 1) / 2) * step,
    0,
    0.4 + Math.floor(j / across) * 0.72,
  ];
  const deep = 0.4 + (Math.ceil(each / across) - 1) * 0.72,
    line = Math.min(many, ctx.tall ? 6 : 8),
    heapAt = (i) => {
      const full = Math.ceil(many / line),
        r = Math.floor(i / line),
        here = r === full - 1 ? many - r * line : line;
      return [((i % line) - (here - 1) / 2) * (ctx.tall ? 0.86 : 1), 0, deep + 1.8 + r * 0.9];
    };
  const last = heapAt(many - 1)[2],
    half = Math.max(xs.at(-1) + gap / 2, -heapAt(0)[0] + 0.55);
  const all = Array.from({ length: many }, (_, i) => ({
    id: i,
    g: good(ctx, plan.good, heapAt(i), small),
    home: heapAt(i),
    at: V(heapAt(i)[0], 0.3, heapAt(i)[2]),
    to: null,
  }));
  // The numbers stand in front of everything, and the right one is not always at the same place.
  const place3 = plan.place ?? 1,
    ask3 = Math.max(last, deep + 2.7);
  let phase = 'deal',
    signs = [];
  const heap = () => all.filter((one) => one.to === null),
    fewest = () => Math.min(...homes.map(({ have }) => have));
  // The last ones out of the heap go first, so that the others can stay where they lie.
  function put(one, home, quick = false) {
    one.to = home.id;
    const to = place(home, home.have);
    home.have += 1;
    if (quick) one.g.position.set(...to);
    else ctx.go(one.g, to, 0.4, { arc: 1 });
  }
  for (let i = 0; i < kept.out; i += 1) put(all[many - 1 - i], homes[kept.to[i]], true);
  const dealt = () => all.filter((one) => one.to !== null).sort((a, b) => b.id - a.id);
  function deal(one, home) {
    if (home.have > fewest()) {
      ctx.sfx('boing');
      ctx.missed(JOB_SAY.bagsNo);
      return false;
    }
    put(one, home);
    ctx.sfx('pop');
    if (!heap().length) {
      phase = 'wait';
      ctx.later(0.7, () => (ask ? count() : done()));
    }
    return true;
  }
  function done() {
    phase = 'over';
    ctx.closing = true;
    ctx.sfx('success');
    homes.forEach((home, i) => ctx.later(0.15 + i * 0.2, () => ctx.burst(V(home.x, 1.5, rear + 1), 14, { speed: 3 })));
    all.forEach((one) =>
      ctx.later(0.7 + (one.id % each) * 0.12, () =>
        ctx.go(one.g, [homes[one.to].x, 1, rear], 0.45, { arc: 0.8, big: 0.35, then: () => (one.g.visible = false) }),
      ),
    );
    ctx.later(2, () => ctx.finish(JOB_SAY.bagsDone));
  }
  function count() {
    phase = 'count';
    // Near by, and never nothing. In order, so that nobody can tell from the place.
    const low = Math.max(1, each - place3),
      list = [low, low + 1, low + 2],
      x = row(3, 1.5);
    signs = list.map((v, i) => {
      const g = ctx.sign(v, '#3565cf', x[i], 0.62, ask3, 0.56);
      ctx.hop(g, 0.3);
      return { v, g, at: V(x[i], 0.62, ask3) };
    });
    ctx.say(JOB_SAY.bagsAsk);
  }
  if (!heap().length) {
    if (ask) count();
    else done();
  }
  function answer(one) {
    if (one.v !== each) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      ctx.missed(JOB_SAY.bagsCount);
      return;
    }
    ctx.say(NUMBERS[each]);
    signs.forEach(({ g, v }) => (g.visible = v === each));
    done();
  }
  const choose = makeChoose(ctx, {
    things: () => (phase === 'deal' ? heap().filter((one) => !ctx.moving(one.g)) : []),
    spots: () => (phase === 'deal' ? homes : []),
    hit: (px, py) => (phase === 'deal' ? homeAt(px, py) : null),
    lift: (one) => one.g,
    wall: 1.2,
    low: 0.3,
    chosen: (one) => (ctx.sfx('tap'), ctx.hop(one.g, 0.25)),
    give: (one, home) => deal(one, home),
    back: (one) => ctx.go(one.g, one.home, 0.35, { arc: 0.4 }),
  });
  const next = () =>
    phase === 'deal' ? homes.find(({ have }) => have === fewest()) : phase === 'count' ? signs.find(({ v }) => v === each) : null;
  return {
    look: { x0: -half, x1: half, y1: 2, z: Math.max(last, ask ? ask3 : 0) + 0.55, back: rear - 0.8 },
    ask: () => [phase === 'count' ? JOB_SAY.bagsAsk : JOB_SAY.bags],
    ...choose,
    down(px, py) {
      if (phase === 'count') {
        const one = ctx.pick(px, py, signs, 0.13);
        if (one) answer(one);
        return Boolean(one);
      }
      if (choose.held()) return choose.down(px, py);
      // Touching a bag is enough: the next one flies in.
      const home = phase === 'deal' ? homeAt(px, py) : null,
        near = ctx.pick(px, py, phase === 'deal' ? heap() : [], 0.09);
      if (home && !near) {
        const one = heap().at(-1);
        if (!ctx.moving(one.g)) deal(one, home);
        return true;
      }
      return choose.down(px, py);
    },
    step() {
      const one = next();
      if (!one) return;
      if (phase === 'count') answer(one);
      else (deal(choose.held() ?? heap().at(-1), one), choose.drop());
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => ({ out: many - heap().length, to: dealt().map((one) => one.to) }),
    state: () => ({ phase, left: heap().length, have: homes.map(({ have }) => have), over: phase === 'over' }),
    tick(dt, clock) {
      all.forEach((one) => {
        if (one.to !== null || ctx.moving(one.g)) return;
        const mine = choose.held()?.id === one.id;
        one.g.scale.setScalar(mine && !ctx.reduced ? 1.2 + Math.sin(clock * 7) * 0.08 : 1);
      });
    },
  };
}
