import { Mesh, MeshBasicMaterial, PlaneGeometry, Shape, ShapeGeometry } from 'three';
import { V } from '../../carnival/acts/actTools.js';
import { SKY } from './campPlan.js';
import { cheer, makeSet } from '../../jobs/jobKit.js';
import { putAlien } from './campKit.js';
import { CAMP_SAY, aloudNumber, findNumber, itIs } from './campWords.js';

const FILL = { house: '#ff9d5c', boat: '#4aa8ff', fish: '#ff8a3d', crown: '#ffd02e', rocket: '#ff5d6c', tree: '#3ecb74', heart: '#ff6fae', star: '#ffd84a' }; // prettier-ignore
const Z = -0.6;

// Stars stand in the sky with numbers on them. Touched one after the other they are a picture.
export function dotsJob(ctx, plan, lend, kept = { n: 0, at: 0 }) {
  const { dots: pictures, little } = plan,
    half = ctx.tall ? 2.55 : 3.1,
    mid = ctx.tall ? 4.9 : 3.7,
    set = makeSet(),
    line = lend.own('thread', () => new PlaneGeometry(1, 0.13)),
    white = lend.own('threads', () => new MeshBasicMaterial({ color: '#ffe78a', fog: false }));
  const watcher = putAlien(
    ctx,
    { colour: little ? 'green' : 'purple', eyes: 3, legs: 2, horns: 2 },
    [ctx.tall ? -1.5 : -4.8, 0, ctx.tall ? 2.6 : 1.6],
    0.72,
  );
  let { n, at } = kept,
    stars = [],
    wait = false,
    over = false;
  const place = ([x, y]) => [x * half, mid + y * half, Z];
  function thread(a, b) {
    const m = new Mesh(line, white),
      [x, y] = [b[0] - a[0], b[1] - a[1]];
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Z - 0.05);
    m.scale.x = Math.hypot(x, y);
    m.rotation.z = Math.atan2(y, x);
    ctx.box.add(set.own(m));
  }
  const paint = (star, state) => star.sign.userData.show(star.number, state === 'done' ? '#1f9d55' : '#3565cf');
  function begin() {
    const { id, numbers } = pictures[n],
      size = ctx.tall ? 0.5 : 0.57;
    stars = SKY[id].map((spot, i) => {
      const p = place(spot),
        sign = set.own(ctx.sign(numbers[i], '#3565cf', ...p, size));
      return { number: numbers[i], p, sign, at: V(...p) };
    });
    stars.slice(0, at).forEach((star, i) => {
      paint(star, 'done');
      if (i) thread(stars[i - 1].p, star.p);
    });
    wait = false;
  }
  function touch(star) {
    const i = stars.indexOf(star);
    if (i < at) {
      ctx.sfx('tap');
      return;
    }
    if (i !== at) {
      ctx.sfx('boing');
      ctx.hop(star.sign, 0.2);
      ctx.missed(findNumber(stars[at].number));
      return;
    }
    paint(star, 'done');
    ctx.hop(star.sign, 0.25);
    ctx.sfx(`bell${Math.min(7, 1 + Math.round((at / (stars.length - 1)) * 6))}`);
    ctx.burst(V(star.p[0], star.p[1], 0), 8, { speed: 2.4 });
    if (at) thread(stars[at - 1].p, star.p);
    at += 1;
    if (at < stars.length) {
      if (little) ctx.tell(aloudNumber(star.number));
      return;
    }
    wait = true;
    ctx.later(0.5, finished);
  }
  function finished() {
    const { id } = pictures[n],
      shape = new Shape(SKY[id].map((spot) => ({ x: place(spot)[0], y: place(spot)[1] })));
    thread(stars.at(-1).p, stars[0].p);
    const m = new Mesh(
      lend.own(`sky${id}${ctx.tall}`, () => new ShapeGeometry(shape)),
      lend.own(`fill${id}`, () => new MeshBasicMaterial({ color: FILL[id], fog: false })),
    );
    m.position.z = Z - 0.12;
    ctx.box.add(set.own(m));
    stars.forEach(({ sign }) => (sign.visible = false));
    ctx.sfx('success');
    ctx.tell(itIs(id));
    for (const x of [-1.5, 0, 1.5]) ctx.burst(V(x, mid, 0.4), 16, { speed: 5 });
    cheer(ctx, watcher, 3);
    if (n + 1 < pictures.length) {
      ctx.later(2.8, () => {
        set.clear();
        n += 1;
        at = 0;
        begin();
        ctx.say(CAMP_SAY.dotsNext, findNumber(stars[0].number));
      });
      return;
    }
    over = true;
    ctx.closing = true;
    ctx.later(2.6, () => {
      set.clear(); // seen from the side it would only be a flat board
      ctx.finish(CAMP_SAY.dotsDone);
    });
  }
  begin();
  const open = () => !wait && !over;
  return {
    look: { x0: -half - 0.65, x1: half + 0.65, y1: mid + half + 0.6, z: 1.6, back: Z, lean: 0.06 },
    ask: () =>
      at || n ? [findNumber(stars[Math.min(at, stars.length - 1)].number)] : [CAMP_SAY.dots, findNumber(stars[0].number)],
    again: () => (open() ? [findNumber(stars[at].number)] : []),
    down(px, py) {
      const star = ctx.pick(px, py, open() ? stars : [], 0.12);
      if (star) touch(star);
      return Boolean(star);
    },
    step: () => open() && touch(stars[at]),
    targets: () => (open() ? [ctx.project(stars[at].at)] : []),
    keep: () => (wait ? { n: Math.min(n + 1, pictures.length - 1), at: 0 } : { n, at }),
    state: () => ({ n, at, many: stars.length, over, wait }),
    tick(dt, clock) {
      if (ctx.reduced) return;
      if (!ctx.moving(watcher)) watcher.rotation.y = 0.4 + Math.sin(clock * 1.7) * 0.15;
      stars.forEach(({ sign }, i) => (sign.rotation.z = Math.sin(clock * 2 + i) * 0.06));
    },
  };
}
