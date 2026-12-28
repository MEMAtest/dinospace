import { JOB_SAY, count } from '../parkSay.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { makeChoose } from '../../jobs/jobKit.js';
import { WORDS } from './dinoPlan.js';

const COAT = {
  red: ['#ff5a4d', '#ffd9d4'],
  blue: ['#3d8bfd', '#d6e8ff'],
  yellow: ['#ffc928', '#fff6cf'],
  green: ['#35b765', '#d4f6df'],
};
const TAPS = 3; // so many knocks until it hatches
const nest = (coat) => (k, g) => {
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    k.limb(
      g,
      ['#a8743c', '#c08a4a', '#8f6130'][i % 3],
      [Math.cos(a) * 1.05, 0.22 + (i % 2) * 0.16, Math.sin(a) * 0.95],
      [Math.cos(a + 0.75) * 1.1, 0.3 + (i % 3) * 0.12, Math.sin(a + 0.75) * 0.98],
      0.13,
    );
  }
  k.egg(g, coat ? COAT[coat][0] : '#e3bd7c', [0, 0.18, 0], [2, 0.3, 1.8]);
};
// A board with dots in rows of five, so that he can see how many there are.
const board = (n, post) => (k, g) => {
  const rows = Math.ceil(n / 5);
  k.box(g, 2.1, 0.34 + rows * 0.4, 0.14, k.paint('#fffaf0', true), 0, 0.17 + rows * 0.2, 0, 0.06);
  if (post) k.box(g, 0.16, 0.7, 0.12, '#8a5a34', 0, -0.4, 0, 0.03);
  for (let i = 0; i < n; i += 1)
    k.ball(g, 0.16, '#24305c', ((i % 5) - 2) * 0.39, 0.37 + (rows - 1 - Math.floor(i / 5)) * 0.4, 0.09);
};
const flag = (coat, post) => (k, g) => {
  k.box(g, 1.1, 1.2, 0.14, k.paint('#fffaf0', true), 0, 0.6, 0, 0.06);
  if (post) k.box(g, 0.16, 0.7, 0.12, '#8a5a34', 0, -0.4, 0, 0.03);
  egg(coat)(k, g, 0.62, [0, 0.12, 0.12]);
};
const egg =
  (coat) =>
  (k, g, big = 1, [x, y, z] = [0, 0, 0]) => {
    const [dark, pale] = COAT[coat] ?? ['#c9b28a', '#ffe3ad'];
    k.egg(g, coat ? dark : pale, [x, y + 0.72 * big, z], [1.12 * big, 1.44 * big, 1.12 * big]);
    if (coat)
      for (const [a, b, c] of [
        [-0.28, 0.95, 0.36],
        [0.26, 0.72, 0.45],
        [-0.12, 0.45, 0.46],
        [0.12, 1.16, 0.36],
      ])
        k.ball(g, 0.12 * big, pale, x + a * big, y + b * big, z + c * big);
  };
const crack = (k, g) => {
  for (let i = 0; i < 6; i += 1) {
    const at = (n) => [Math.sin((n - 3) * 0.34) * 0.6, 0.78 + (n % 2 ? 0.13 : -0.09), Math.cos((n - 3) * 0.34) * 0.6];
    k.limb(g, '#4a3b2a', at(i), at(i + 1), 0.045);
  }
};

// The eggs have rolled out. Each goes back to its own nest, and then he knocks on them until they hatch.
export function eggsJob(ctx, plan, { dino, label }, kept = { safe: [], open: [] }) {
  const { nests, eggs } = plan,
    words = typeof nests[0] === 'number',
    tall = ctx.tall,
    // On an upright screen four of them stand two by two, which makes them much bigger.
    pairs = tall && nests.length === 4,
    xs = pairs ? [-1.75, 1.75, -1.75, 1.75] : row(nests.length, tall ? 2.35 : 3.1),
    second = (i) => pairs && i > 1,
    rearOf = (i) => (pairs ? (second(i) ? -1.9 : -6) : tall ? -2.2 : -1.5),
    frontOf = (i) => (pairs ? (second(i) ? 4.6 : 2.3) : tall ? 2.7 : 2.4);
  const homes = nests.map((id, i) => {
    const rear = rearOf(i),
      // Behind the nest on a post, or lying in front of it.
      sign = ctx.put((words ? board : flag)(id, !tall), xs[i], tall ? 0.1 : 1.9, tall ? rear + 2.3 : rear - 1.5);
    if (tall) sign.rotation.x = -0.85;
    if (pairs) sign.scale.setScalar(1.3);
    ctx.put(nest(words ? null : id), xs[i], 0, rear);
    return { id, x: xs[i], z: rear, at: V(xs[i], 0.6, rear), sign: V(xs[i], tall ? 0.5 : 2.5, tall ? rear + 1.9 : rear - 1.5) };
  });
  const place = (id) => [xs[nests.indexOf(id)], 0.3, rearOf(nests.indexOf(id)) + 0.05];
  // His finger may touch the nest, or the sign that belongs to it.
  const touched = [...homes, ...homes.map((one) => ({ ...one, at: one.sign }))];
  const all = eggs.map((id, i) => {
    const safe = kept.safe.includes(id),
      home = [xs[i], 0.05, frontOf(i)],
      g = ctx.put((k, box) => egg(words ? null : id)(k, box), ...(safe ? place(id) : home)),
      line = ctx.put(crack, 0, 0, 0);
    if (words) g.add(label(WORDS[id], [0, 0.68, 0.64], pairs ? 1.75 : 1.5));
    g.add(line);
    line.visible = false;
    return {
      id,
      g,
      line,
      home,
      at: V(xs[i], 0.8, frontOf(i)),
      safe,
      knocks: 0,
      open: kept.open.includes(id),
      baby: null,
      shake: 0,
    };
  });
  const babyOf = (one) => {
    one.g.visible = false;
    const [x, , z] = place(one.id);
    one.baby = dino(ctx, plan.dino, { high: 1.5, wide: 1.9, at: [x, 0.35, z], face: -1.2 });
  };
  all.filter((one) => one.open).forEach(babyOf);
  let phase = all.every((one) => one.safe) ? 'hatch' : 'nest';
  const over = () => phase === 'over';
  const choose = makeChoose(ctx, {
    things: () => (phase === 'nest' ? all.filter((one) => !one.safe && !ctx.moving(one.g)) : []),
    spots: () => (phase === 'nest' ? homes : []),
    hit: (px, py) => (phase === 'nest' ? ctx.pick(px, py, touched, 0.13) : null),
    lift: (one) => one.g,
    wall: 2.2,
    low: 0.8,
    chosen(one) {
      ctx.sfx('pop');
      ctx.hop(one.g, 0.4);
      if (words) ctx.tell(count(one.id));
    },
    give(one, to) {
      if (to.id !== one.id) {
        ctx.sfx('boing');
        ctx.missed(JOB_SAY.eggsNo);
        return false;
      }
      one.safe = true;
      ctx.go(one.g, place(one.id), 0.45, { arc: 0.9 });
      ctx.sfx(`bell${all.filter((other) => other.safe).length}`);
      ctx.burst(V(to.x, 1.4, to.z + 1), 12, { speed: 3 });
      if (all.every((other) => other.safe)) {
        phase = 'wait';
        ctx.later(1.1, () => {
          phase = 'hatch';
          ctx.say(JOB_SAY.eggsTap);
        });
      }
      return true;
    },
    back: (one) => ctx.go(one.g, one.home, 0.4, { arc: 0.5 }),
  });
  const shut = () => all.filter((one) => !one.open),
    shutAt = (one) => V(place(one.id)[0], 1.1, place(one.id)[2] + 0.35);
  function knock(one) {
    one.knocks += 1;
    one.shake = 1;
    one.line.visible = true;
    ctx.sfx(one.knocks < TAPS ? 'tock' : 'success');
    if (one.knocks < TAPS) return;
    one.open = true;
    ctx.burst(shutAt(one), 26, { speed: 5, colours: ['#fff4dc', '#ffffff', '#ffd23c'] });
    babyOf(one);
    one.baby.joy = 1.6;
    if (shut().length) return;
    phase = 'over';
    ctx.closing = true;
    all.forEach((other) => ctx.later(0.5, () => (other.baby.joy = 3)));
    ctx.later(1.4, () => ctx.finish(JOB_SAY.eggsDone));
  }
  const next = () => {
    if (phase === 'hatch') return { at: shutAt(shut()[0]) };
    if (phase !== 'nest') return null;
    const held = choose.held();
    return held ? homes.find((one) => one.id === held.id) : all.find((one) => !one.safe);
  };
  const edge = xs.at(-1) + 1.3,
    ask = () => (phase === 'hatch' ? [JOB_SAY.eggsTap] : [words ? JOB_SAY.eggsWords : JOB_SAY.eggs]);
  return {
    look: tall
      ? { x0: -edge, x1: edge, y1: 1.4, z: frontOf(3) + 0.8, back: rearOf(0) - 0.8, lean: 0.85 }
      : { x0: -edge, x1: edge, y1: 3.3, z: 3.3, back: -3 },
    ask,
    ...choose,
    down(px, py) {
      if (phase !== 'hatch') return choose.down(px, py);
      const one = ctx.pick(
        px,
        py,
        shut().map((each) => ({ each, at: shutAt(each) })),
        0.17,
      );
      if (one) knock(one.each);
      return Boolean(one);
    },
    step() {
      if (phase === 'hatch') return knock(shut()[0]);
      const one = next();
      if (!one) return undefined;
      const p = ctx.project(one.at);
      choose.down(p.x, p.y);
      return choose.up();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => ({
      safe: all.filter((one) => one.safe).map((one) => one.id),
      open: all.filter((one) => one.open).map((one) => one.id),
    }),
    state: () => ({
      phase,
      safe: all.filter((one) => one.safe).length,
      open: all.length - shut().length,
      held: choose.held()?.id ?? null,
      over: over(),
    }),
    leave: () => all.forEach((one) => one.baby?.leave()),
    tick(dt, clock) {
      all.forEach((one, i) => {
        one.shake = Math.max(0, one.shake - dt * 2);
        const wiggle = phase === 'hatch' ? 0.05 : 0;
        one.g.rotation.z = ctx.reduced ? 0 : Math.sin(clock * 24 + i) * (one.shake * 0.16 + wiggle);
        if (!ctx.moving(one.g))
          one.g.scale.setScalar(choose.held() === one && !ctx.reduced ? 1.12 + Math.sin(clock * 7) * 0.05 : 1);
        one.baby?.tick(dt, clock);
      });
    },
  };
}
