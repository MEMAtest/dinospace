import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { V, row } from '../../../../games/carnival/acts/actTools.js';
import { JOB_SAY } from './jobWords.js';

const PAINT = { red: '#ff5257', blue: '#2f8dff', yellow: '#ffcb1f', green: '#36b866', purple: '#a366f2' },
  PLAIN = '#d6a56d',
  STEPS = ['paper', 'bow', 'shape'];

const loops = (k, g, paint, y) => {
  for (const s of [-1, 1]) {
    const one = k.hoop(g, 0.26, 0.09, paint, s * 0.27, y + 0.17, 0);
    one.scale.set(1.15, 0.72, 1.4);
    one.rotation.z = s * 0.35;
    const tail = k.box(g, 0.13, 0.4, 0.06, paint, s * 0.17, y - 0.02, 0.24, 0.02);
    tail.rotation.set(-0.9, 0, s * 0.5);
  }
  k.ball(g, 0.14, paint, 0, y + 0.13, 0.06);
};
const W = 1.7,
  H = 1.35;
// A present. Each part can be put on by itself.
function present(ctx, at, big) {
  const g = new Group(),
    box = ctx.loose((k, p) => k.box(p, W, H, W * 0.86, PLAIN, 0, H / 2, 0, 0.07)),
    bow = ctx.loose((k, p) => {
      k.box(p, 0.24, H + 0.03, W * 0.86 + 0.03, '#ffffff', 0, H / 2, 0, 0.03);
      k.box(p, W + 0.03, H + 0.02, 0.24, '#ffffff', 0, H / 2, 0, 0.03);
      loops(k, p, '#ffffff', H);
    }),
    seal = ctx.sign('star', '#24305c', 0.0, H * 0.46, W * 0.43 + 0.05, 0.43);
  g.add(box, bow, seal);
  g.position.set(...at);
  g.scale.setScalar(big);
  ctx.box.add(g);
  bow.visible = seal.visible = false;
  return {
    g,
    put(step, id) {
      if (step === 'paper') ctx.colour(box.children[0], PAINT[id]);
      if (step === 'bow') {
        bow.visible = true;
        bow.children.forEach((m) => ctx.colour(m, PAINT[id]));
      }
      if (step === 'shape') {
        seal.visible = true;
        seal.userData.show(id, '#24305c');
      }
    },
  };
}
const roll = (id) => (k, g) => {
  k.drum(g, 0.34, 0.34, 1.15, PAINT[id], 0, 0.36, 0, 26).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) k.drum(g, 0.13, 0.13, 1.19, '#fff4dc', 0, 0.36, 0, 14).rotation.z = (s * Math.PI) / 2;
  k.box(g, 1.1, 0.04, 0.55, PAINT[id], 0, 0.03, 0.42, 0.01);
};
const ribbon = (id) => (k, g) => loops(k, g, PAINT[id], 0.24);

// A present just like the one in the picture: first the paper, then the bow, then the sticker.
// Amari's goes under a cover as soon as he starts. He may look again, as often as he likes.
export function giftJob(ctx, plan, { own, top }, kept = 0) {
  const { want, choices, hide } = plan,
    front = ctx.tall ? 3.2 : 2.5,
    side = ctx.tall ? 1.12 : 2.1;
  ctx.put((k, g) => k.drum(g, 1.25, 1.35, 0.3, top, 0, 0.15, 0, 34), -side, 0, -0.6);
  const model = present(ctx, [-side, 0.3, -0.6], ctx.tall ? 0.95 : 1),
    mine = present(ctx, [side, 0, ctx.tall ? 0.1 : -0.3], ctx.tall ? 1.05 : 1.2);
  STEPS.forEach((one) => model.put(one, want[one]));
  // The cover: it is big enough for the whole present.
  let cover = null;
  if (hide) {
    const skin = own('cover', () => new MeshStandardMaterial({ color: '#c9d3e6', roughness: 0.25, metalness: 0.35 })),
      dome = own('dome', () => new SphereGeometry(1.32, 34, 16, 0, Math.PI * 2, 0, Math.PI / 2));
    cover = new Group();
    const shell = new Mesh(dome, skin);
    shell.scale.y = 1.62;
    shell.castShadow = true;
    cover.add(
      shell,
      ctx.loose((k, g) => k.ball(g, 0.2, '#ffcf2e', 0, 2.24, 0)),
      ctx.sign('ask', '#2f6fd0', 0, 0.95, 1.3, 0.5),
    );
    ctx.box.add(cover);
  }
  let at = 0,
    over = false,
    wait = false,
    lid = kept > 0 ? 0 : 1, // 1: the cover is away
    open = kept > 0 ? 0 : Infinity; // so long it stays away
  const UP = 3.6;
  let cards = [];
  function offer() {
    const step = STEPS[at],
      list = choices[step],
      // On an upright screen four of them lie two by two, well apart.
      two = ctx.tall && list.length > 3,
      xs = two ? [-1.15, 1.15, -1.15, 1.15] : row(list.length, ctx.tall ? 1.55 : 1.9),
      zs = list.map((_, i) => front + (two && i > 1 ? 1.75 : 0));
    cards = list.map((id, i) => {
      const g =
        step === 'shape'
          ? ctx.sign(id, '#24305c', xs[i], 0.55, zs[i], 0.55)
          : ctx.put(step === 'paper' ? roll(id) : ribbon(id), xs[i], 0, zs[i], null, step === 'bow' ? 1.12 : 1);
      ctx.hop(g, 0.35);
      return { id, g, at: V(xs[i], 0.45, zs[i]) };
    });
  }
  const done = (n) => STEPS.slice(0, n).forEach((one) => mine.put(one, want[one]));
  at = kept;
  done(kept);
  offer();
  const right = () => cards.find((one) => one.id === want[STEPS[at]]);
  function peek(seconds) {
    if (!hide || over) return;
    if (open < seconds) ctx.sfx('whoosh');
    open = Math.max(open === Infinity ? 0 : open, seconds);
  }
  function choose(one) {
    if (over || wait) return;
    if (open === Infinity) open = 0; // he has started: the cover comes down
    if (one !== right()) {
      ctx.sfx('boing');
      ctx.hop(one.g, 0.25);
      peek(2.6);
      ctx.missed(hide ? JOB_SAY.giftLook : JOB_SAY.giftNo);
      return;
    }
    wait = true;
    ctx.sfx('pop');
    const { x, y, z } = mine.g.position;
    ctx.go(one.g, [x, y + 0.8, z + 0.6], 0.36, {
      arc: 0.7,
      big: 0.7,
      then() {
        mine.put(STEPS[at], one.id);
        cards.forEach(({ g }) => (g.visible = false));
        ctx.hop(mine.g, 0.3);
        ctx.sfx('sparkle');
        ctx.burst(V(x, 1.4, z + 1), 14, { speed: 3 });
        at += 1;
        wait = false;
        if (at < STEPS.length) {
          offer();
          ctx.say(JOB_SAY[STEPS[at]]);
          return;
        }
        over = true;
        ctx.closing = true;
        open = Infinity;
        ctx.later(0.9, () => ctx.sfx('success'));
        ctx.later(1.9, () => ctx.finish(JOB_SAY.giftDone));
      },
    });
  }
  const lidAt = [0.35, 1.3, 2.3].map((y) => ({ at: V(-side, y, -0.2) }));
  return {
    look: {
      x0: -side - 1.35,
      x1: side + 1.35,
      y1: 2.75,
      z: front + (ctx.tall && choices.paper.length > 3 ? 2.4 : 0.75),
      back: -0.7,
    },
    ask: () => [at ? JOB_SAY[STEPS[at]] : hide ? JOB_SAY.giftHide : JOB_SAY.gift],
    down(px, py) {
      const one = ctx.pick(px, py, over || wait ? [] : cards, 0.13);
      if (one) {
        choose(one);
        return true;
      }
      const look = ctx.pick(px, py, lidAt, 0.15);
      if (look && lid < 0.5) peek(2.6);
      return Boolean(look);
    },
    step: () => right() && choose(right()),
    targets: () => (over || wait || !right() ? [] : [ctx.project(right().at)]),
    keep: () => at,
    state: () => ({ at, over, hidden: hide && lid < 0.5 }),
    tick(dt, clock) {
      open = Math.max(0, open - dt);
      lid += ((open > 0 ? 1 : 0) - lid) * Math.min(1, dt * (ctx.reduced ? 60 : 7));
      if (cover) {
        cover.position.set(-side, 0.28 + lid * UP, -0.6);
        cover.visible = lid < 0.93;
      }
      if (over && !ctx.reduced) mine.g.rotation.y = Math.sin(clock * 3) * 0.25;
    },
  };
}
