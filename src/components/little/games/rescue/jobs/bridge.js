import { Vector3 } from 'three';
import { JOB_WORDS, gapWord } from '../streetWords.js';
import { canFill, clamp, near } from './jobKit.js';

const START = -1.8,
  WIDE = 6.2,
  ROAD_Z = 1.75,
  DEEP = 5.2,
  TOP = 0.1;
const COLOURS = ['#ff8a2a', '#19b58c', '#8a63e0', '#ff5d73', '#3f8cff'];
const banks = (k, g) => {
  k.pane(g, WIDE, 0.05, 11, '#38a8e8', WIDE / 2, 0.045, 1.4);
  for (let i = 0; i < 9; i += 1) k.pane(g, 0.7, 0.02, 0.08, '#c6efff', 0.8 + ((i * 1.7) % (WIDE - 1.6)), 0.08, -3.4 + i * 1.2);
  for (const s of [0, WIDE]) k.box(g, 0.24, 0.3, 8.4, '#a88763', s, 0.05, 0.3, 0.08);
  // A bench on the near side, where the pieces lie.
  k.box(g, WIDE + 3.2, 0.24, 4, '#f1d3a2', WIDE / 2, 0.06, 6.6, 0.1);
};
const board = (n, unit, colour) => (k, g) => {
  k.box(g, n * unit - 0.06, 0.24, 1.5, colour, 0, 0, 0, 0.1);
  for (let i = 0; i < n; i += 1) k.drum(g, unit * 0.27, unit * 0.27, 0.1, '#ffffff', (i + 0.5 - n / 2) * unit, 0.15, 0, 20);
};
const deck = (k, g) => {
  for (let i = 0; i < 6; i += 1)
    k.box(g, WIDE / 6 - 0.05, 0.2, DEEP, i % 2 ? '#c98f52' : '#b97f45', (i + 0.5) * (WIDE / 6), TOP, 0, 0.05);
  for (const s of [-1, 1]) k.box(g, WIDE, 0.34, 0.24, '#8a5a30', WIDE / 2, TOP + 0.16, (s * DEEP) / 2, 0.06);
};
// One flat shape, as a hole or as the lid that fits it.
const shape = (id, colour, size, high) => (k, g) => {
  if (id === 'round') k.drum(g, size, size, high, colour, 0, 0, 0, 34);
  else if (id === 'square') k.box(g, size * 1.75, high, size * 1.75, colour, 0, 0, 0, 0.03);
  else if (id === 'three') k.drum(g, size * 1.25, size * 1.25, high, colour, 0, 0, 0, 3);
  else
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2,
        one = k.drum(
          g,
          size * 0.62,
          size * 0.62,
          high + i * 0.002,
          colour,
          Math.sin(a) * size * 0.52,
          0,
          Math.cos(a) * size * 0.52,
          3,
        );
      one.rotation.y = a;
      if (i === 0) k.drum(g, size * 0.62, size * 0.62, high, colour, 0, 0, 0, 20);
    }
};

// Amari chooses two boards that are together as long as the gap. Askia puts lids on the holes.
export function bridgeJob(ctx, home, safe) {
  const { x, put, sign } = ctx,
    big = Boolean(home.gap),
    unit = big ? WIDE / home.gap : 1;
  put(banks, START, 0, 0);
  if (!big || safe) put(deck, START, 0, ROAD_Z);
  const pet = safe ? null : ctx.pet(home.pet.id);
  if (pet) {
    put(null, 0, 0, 0).add(pet);
    pet.position.set(START + WIDE + 0.9, 0, -0.9);
    pet.rotation.y = -Math.PI / 2 - 0.6;
  }
  const plates =
      big && !safe
        ? Array.from({ length: home.gap }, (_, i) =>
            sign(i + 1, START + (i + 0.5) * unit, 0.42, -1.35, Math.min(0.3, unit * 0.42)),
          )
        : [],
    things = [],
    holes = [];
  if (!safe && big) {
    // They lie in two rows on the near side of the road, the long ones shared out first.
    const rows = [0, 0];
    home.boards
      .map((n, i) => ({ n, i }))
      .sort((a, b) => b.n - a.n || a.i - b.i)
      .forEach(({ n, i }) => {
        const r = rows[0] <= rows[1] ? 0 : 1,
          rest = new Vector3(START - 1.1 + rows[r] + (n * unit) / 2, 0.32, 5.6 + r * 1.7);
        rows[r] += n * unit + 0.45;
        things.push({
          i,
          n,
          g: put(board(n, unit, COLOURS[(n + 1) % COLOURS.length]), rest.x, rest.y, rest.z),
          rest,
          at: rest.clone(),
          in: false,
        });
      });
  } else if (!safe) {
    const count = home.shapes.length,
      order = home.shapes.map((_, i) => (i + home.order) % count);
    home.shapes.forEach((id, i) => {
      const hx = START + ((i + 0.5) * WIDE) / count;
      put(shape(id, '#1f5f9a', 0.8, 0.06), hx, TOP + 0.09, ROAD_Z);
      holes.push({ id, hx });
      const rest = new Vector3(START + ((order[i] + 0.5) * WIDE) / count, 0.34, 6.1);
      things.push({
        i,
        id,
        g: put(shape(id, COLOURS[i], 0.74, 0.26), rest.x, rest.y, rest.z),
        rest,
        at: rest.clone(),
        in: false,
      });
    });
  }
  let row = [],
    held = null,
    finger = null,
    over = safe;
  const length = () => row.reduce((n, one) => n + one.n, 0),
    back = (one) => {
      one.in = false;
      one.at.copy(one.rest);
    },
    line = () => {
      let along = START;
      row.forEach((one) => {
        one.at.set(along + (one.n * unit) / 2, TOP + 0.06, ROAD_Z);
        along += one.n * unit;
      });
    },
    put2 = (one) => {
      if (!big) {
        const hole = holes[one.i];
        one.in = true;
        one.at.set(hole.hx, TOP + 0.12, ROAD_Z);
        ctx.burst(new Vector3(x + hole.hx, 0.5, ROAD_Z), 12, { speed: 3 });
        if (things.every((t) => t.in)) {
          over = true;
          ctx.finish(JOB_WORDS.mended);
        } else ctx.tell(null, 'success');
        return;
      }
      if (length() + one.n > home.gap) {
        back(one);
        ctx.tell(JOB_WORDS.tooLong, 'boing');
        ctx.missed();
        return;
      }
      one.in = true;
      row.push(one);
      line();
      const left = home.gap - length();
      if (!left) {
        over = true;
        ctx.burst(new Vector3(x + START + WIDE / 2, 0.6, ROAD_Z), 24, { speed: 5 });
        ctx.finish(JOB_WORDS.mended);
      } else if (
        !canFill(
          left,
          things.filter((t) => !t.in).map(({ n }) => n),
        )
      ) {
        ctx.tell(JOB_WORDS.tooShort, 'boing');
        ctx.missed();
        row.forEach(back);
        row = [];
      } else ctx.tell(null, 'pop');
    };
  const near2 = (px, py) =>
    things
      .filter((one) => !one.in || big)
      .map((one) => {
        const p = ctx.project(new Vector3(x + one.at.x, one.at.y, one.at.z)),
          half = Math.max(0, big ? (one.n * unit) / 2 - 0.4 : 0),
          edge = Math.abs(ctx.project(new Vector3(x + one.at.x + half, one.at.y, one.at.z)).x - p.x);
        return { one, far: Math.hypot(Math.max(0, Math.abs(p.x - px) - edge), p.y - py) };
      })
      .sort((a, b) => a.far - b.far)[0];
  const answer = () =>
    (big ? things.filter(({ n }) => home.boards.some((m) => m !== n && m + n === home.gap)) : things).find((one) => !one.in);
  const target = (one) => new Vector3(x + (big ? START + (length() + one.n / 2) * unit : holes[one.i].hx), TOP, ROAD_Z);
  return {
    guest: pet,
    look: { mid: 6.3, wide: 17.5, tall: 13.6, high: 14.4, up: -0.7, over: 0.5 },
    ask: () => (big ? [gapWord(home.gap), JOB_WORDS.boards] : [JOB_WORDS.holes]),
    down(px, py) {
      const best = near2(px, py);
      if (!best || best.far > Math.max(46, ctx.size().height * 0.07)) return;
      held = best.one;
      if (held.in) {
        row = row.filter((one) => one !== held);
        held.in = false;
        line();
      }
      ctx.tell(null, 'tap');
    },
    move(px, py) {
      if (!held) return;
      finger = [px, py];
      const p = ctx.onGround(px, py, 0.35);
      if (p) held.at.set(clamp(p.x - x, -5, 8), 0.7, clamp(p.z, -1.5, 8));
    },
    up() {
      const one = held,
        at = finger;
      held = finger = null;
      if (!one) return;
      // Anywhere above the bench counts as over the gap.
      const spot = at && ctx.onGround(...at, 0.2),
        dx = spot ? spot.x - x : 99;
      if (!spot || spot.z > 4.4 || dx < START - 1.2 || dx > START + WIDE + 1.2) back(one);
      else if (big) put2(one);
      else {
        const hole = holes.map((h, i) => ({ i, far: Math.abs(h.hx - dx) })).sort((a, b) => a.far - b.far)[0];
        if (hole.i === one.i) put2(one);
        else {
          back(one);
          ctx.tell(null, 'boing');
          ctx.missed();
        }
      }
    },
    step() {
      const one = answer();
      if (one) put2(one);
    },
    targets() {
      const one = answer();
      if (!one || over) return [];
      return [{ id: one.i, ...ctx.project(new Vector3(x + one.at.x, one.at.y, one.at.z)), to: ctx.project(target(one)) }];
    },
    state: () => ({ in: things.map((one) => one.in), n: things.map(({ n, id }) => n ?? id) }),
    tick(dt, clock) {
      things.forEach((one) => {
        one.g.position.lerp(one.at, 1 - Math.exp(-dt * (one === held ? 30 : 11)));
        one.g.scale.z = near(one.g.scale.z, one.in && big ? DEEP / 1.5 : 1, 9, dt);
      });
      plates.forEach((plate, i) => {
        plate.visible = i >= length() && !over;
      });
      if (pet?.parent && pet.parent.parent === (things[0]?.g ?? pet).parent) ctx.swing(pet, 1.2, over || Math.sin(clock) > 0.3);
    },
  };
}
