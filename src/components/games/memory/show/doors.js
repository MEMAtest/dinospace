import { V, row } from '../../carnival/acts/actTools.js';
import { cheer, makeRounds } from './showBits.js';
import { SHOW_SAY, thatIs, thereIs, whereIs } from './showWords.js';

const WIDE = 1.95,
  HIGH = 2.35,
  COLOURS = ['#ff5a5f', '#3d8bfd', '#22b573', '#ffb020', '#a56bff', '#ff7ab0', '#17b6c4', '#8a5a34'];
const columns = (many, tall) => (tall ? (many > 3 ? 2 : 3) : many === 4 ? 4 : many > 6 ? 4 : 3);

// A house with a friend behind every door. The doors close, and he remembers who lives where.
// `kept`: { n, asked }: how many he had found in this round when the screen was turned.
export function doorsTrick(ctx, plan, _house, kept = { n: 0, asked: 0 }) {
  const shape = (many) => {
      const cols = columns(many, ctx.tall);
      return { cols, rows: Math.ceil(many / cols) };
    },
    all = plan.rounds.map(({ who }) => shape(who.length)),
    cols = Math.max(...all.map((one) => one.cols)),
    rows = Math.max(...all.map((one) => one.rows));
  let round = null,
    phase = 'bell', // bell, close, ask, wait
    homes = [],
    asked = 0;
  const show = makeRounds(ctx, plan, {
    at: [0, 3],
    kept: kept.n,
    begin(one, first) {
      round = one;
      phase = 'bell';
      asked = first ? kept.asked : 0;
      const mine = shape(one.who.length),
        xs = row(mine.cols, WIDE);
      show.own(
        ctx.put((k, g) => {
          const w = mine.cols * WIDE + 0.3,
            h = mine.rows * HIGH;
          k.box(g, w, h + 0.2, 0.2, '#5a4632', 0, h / 2, -1.25, 0.04);
          for (let i = 0; i <= mine.cols; i += 1) k.box(g, 0.2, h, 1.5, '#fff1d6', (i - mine.cols / 2) * WIDE, h / 2, -0.5, 0.05);
          for (let j = 0; j <= mine.rows; j += 1) k.box(g, w, 0.2, 1.6, '#ffdf9e', 0, j * HIGH, -0.5, 0.05);
          k.box(g, w + 0.7, 0.34, 2, '#e2574c', 0, h + 0.26, -0.5, 0.1);
          k.box(g, w * 0.6, 0.34, 1.8, '#c8443b', 0, h + 0.58, -0.5, 0.1);
        }),
      );
      homes = one.who.map((id, i) => {
        const x = xs[i % mine.cols],
          y = (mine.rows - 1 - Math.floor(i / mine.cols)) * HIGH;
        return {
          id,
          x,
          y,
          g: show.own(ctx.friend(id, x, y + 0.1, -0.5, 1.02)),
          // It rolls up to the top. Its own colour and window help him to find it again.
          door: show.own(
            ctx.put(
              (k, box) => {
                k.box(box, WIDE - 0.24, HIGH - 0.24, 0.12, COLOURS[i], 0, -(HIGH - 0.24) / 2, 0, 0.05);
                k.ball(box, 0.1, '#ffe28a', 0.6, -1.2, 0.1);
                k.box(box, 0.9, 0.5, 0.04, '#ffffff', 0, -0.55, 0.06, 0.08);
              },
              x,
              y + HIGH - 0.12,
              0.2,
            ),
          ),
          shut: asked && !one.asks.slice(0, asked).includes(id) ? 1 : 0.06,
          wants: asked && !one.asks.slice(0, asked).includes(id) ? 1 : 0.06,
          found: one.asks.slice(0, asked).includes(id),
          at: V(x, y + HIGH / 2, 0.3),
        };
      });
    },
    rung() {
      phase = 'close';
      homes.forEach((one, i) => ctx.later(i * 0.09, () => (one.wants = 1)));
      ctx.sfx('whoosh');
      ctx.later(1.1 + homes.length * 0.09, () => {
        phase = 'ask';
        ctx.say(whereIs(round.asks[0]));
      });
    },
  });
  function choose(one) {
    if (phase !== 'ask' || one.found) return;
    phase = 'wait';
    one.wants = 0.06;
    ctx.sfx('pop');
    if (one.id !== round.asks[asked]) {
      ctx.later(0.35, () => ctx.missed(thatIs(one.id)));
      ctx.later(1.6, () => (one.wants = 1));
      ctx.later(1.9, () => {
        phase = 'ask';
        ctx.say(whereIs(round.asks[asked]));
      });
      return;
    }
    one.found = true;
    asked += 1;
    ctx.later(0.3, () => {
      ctx.sfx('success');
      ctx.say(thereIs(one.id));
      ctx.burst(V(one.x, one.y + 1.6, 0.6), 14, { speed: 3.4 });
      cheer(ctx, one.g, 2);
    });
    if (asked < round.asks.length) {
      ctx.later(1.9, () => {
        phase = 'ask';
        ctx.say(whereIs(round.asks[asked]));
      });
      return;
    }
    ctx.later(1.1, () => homes.forEach((other) => (other.wants = 0.06)));
    show.won(2.8);
  }
  show.put(true);
  if (asked) {
    show.rang();
    phase = 'ask';
  }
  const right = () => homes.find((one) => one.id === round.asks[Math.min(asked, round.asks.length - 1)]),
    edge = (cols * WIDE) / 2 + 0.55;
  return {
    look: { x0: -edge, x1: edge, y1: rows * HIGH + 0.9, z: 3.8, back: -0.4, lean: 0.2 },
    ask: () => [show.waits() ? (show.n() ? SHOW_SAY.more : SHOW_SAY.doors) : whereIs(right().id)],
    down(px, py) {
      if (show.waits()) return show.hello(px, py, homes);
      // The whole door counts, up to its corners.
      const p = ctx.reach(px, py, { z: 0.25 }),
        hit = p && homes.find((one) => Math.abs(p.x - one.x) < WIDE / 2 && p.y > one.y && p.y < one.y + HIGH);
      if (hit) choose(hit);
      return Boolean(hit);
    },
    step: () => (show.waits() ? show.ring() : phase === 'ask' && choose(right())),
    targets: () => (show.waits() ? [ctx.project(show.bellAt)] : phase === 'ask' ? [ctx.project(right().at)] : []),
    keep: () => ({ n: show.n(), asked: asked < round.asks.length ? asked : 0 }),
    state: () => ({
      phase,
      round: show.n() + (show.over() ? 1 : 0),
      over: show.over(),
      asked,
      asks: round.asks,
      who: phase === 'ask' ? right().id : null,
    }),
    tick(dt, clock) {
      show.tick(dt, clock);
      homes.forEach((one, i) => {
        one.shut += Math.sign(one.wants - one.shut) * Math.min(Math.abs(one.wants - one.shut), dt * (ctx.reduced ? 12 : 3.4));
        one.door.scale.y = one.shut;
        one.g.visible = one.shut < 0.99;
        ctx.swing(one.g, clock + i, 1, one.found);
      });
    },
  };
}
