import { Vector3 } from 'three';
import { JOB_SAY, NUMBER, sumSaid } from '../parkWords.js';
import { V, row } from '../../carnival/acts/actTools.js';
import { makeChoose } from '../../jobs/jobKit.js';
import { onTop, spotsOn } from '../parkSpots.js';

const TINT = { star: '#e0457b', circle: '#2f7df6', square: '#17976a' },
  PLASTER = '#f0bf8f';

// Somebody has sore spots. Every spot shows which plaster it needs: a shape, or a sum.
export function vetJob(ctx, plan, { y, herd, animal, sway, seed }, kept = []) {
  const big = ctx.tall ? 6.2 : 6.6,
    high = ctx.tall ? 5 : 4,
    front = ctx.tall ? 4 : 3.7,
    badge = ctx.tall ? 0.62 : 0.52,
    tint = (one) => TINT[one.is] ?? '#3565cf';
  const patient = animal(ctx, herd[0], [0, y, -0.9], big, high, -0.25);
  let skin = null;
  patient.traverse((m) => {
    if (m.isSkinnedMesh) skin = m;
  });
  patient.updateWorldMatrix(true, true);
  const scale = patient.userData.fit,
    { picks } = spotsOn(skin, plan.spots.length, seed, { gap: (badge * 2.5) / scale }),
    v = new Vector3();
  const spots = plan.spots.slice(0, picks.length).map((one, i) => {
    const full = kept.includes(i),
      strip = ctx.loose(
        (k, g) => {
          k.box(g, 2.6, 1.15, 0.12, PLASTER, 0, 0, 0, 0.05);
          for (const x of [-1, 1]) for (const dy of [-0.25, 0.25]) k.ball(g, 0.07, '#d39c68', x, dy, 0.07);
        },
        0,
        0,
        0,
        0,
        badge,
      );
    strip.rotation.z = i % 2 ? 0.35 : -0.3;
    strip.visible = full;
    onTop(strip, 5);
    const sign = ctx.sign(one.sum ? one.sum.join('') : one.is, one.sum ? '#e2413b' : tint(one), 0, 0, 0, badge);
    onTop(sign, 6);
    return { ...one, id: i, full, strip, sign, vertex: picks[i].i, at: V(0, 0, 0) };
  });
  const follow = () =>
    spots.forEach((one) => {
      skin.getVertexPosition(one.vertex, v);
      skin.localToWorld(v);
      ctx.box.worldToLocal(v);
      one.at.set(v.x, v.y, v.z + 0.5);
      one.sign.position.copy(one.at);
      one.strip.position.set(v.x, v.y, v.z + 0.4);
    });
  follow();
  // The plasters lie ready from small to big, or in the order of the shapes.
  const order = [...spots].sort((a, b) => (a.is > b.is ? 1 : -1)),
    xs = row(order.length, ctx.tall ? 1.95 : 2.2),
    tray = order.map((one, i) => {
      const g = ctx.put((k, group) => {
          k.box(group, 1.75, 0.95, 0.14, PLASTER, 0, 0, 0, 0.06);
          for (const x of [-0.72, 0.72]) k.ball(group, 0.06, '#d39c68', x, 0, 0.08);
        }),
        label = ctx.sign(one.is, tint(one), 0, 0, 0.12, 0.43),
        home = [xs[i], y + 0.75, front];
      g.add(label);
      g.position.set(...home);
      g.visible = !one.full;
      return { id: one.id, is: one.is, g, home, at: V(xs[i], y + 0.75, front), used: one.full };
    });
  let over = false;
  const open = () => spots.filter((one) => !one.full);
  const choose = makeChoose(ctx, {
    things: () => (over ? [] : tray.filter((one) => !one.used && !ctx.moving(one.g))),
    spots: () => (over ? [] : open()),
    lift: (one) => one.g,
    low: 0.1,
    chosen(one) {
      ctx.sfx('pop');
      if (NUMBER[one.is]) ctx.say(NUMBER[one.is]);
    },
    give(one, spot) {
      if (spot.is !== one.is) {
        ctx.sfx('boing');
        ctx.missed(spot.sum ? sumSaid(spot.sum) : JOB_SAY.vetNo);
        return false;
      }
      spot.full = one.used = true;
      ctx.go(one.g, spot.at.toArray(), 0.25, {
        then() {
          one.g.visible = false;
          spot.strip.visible = true;
        },
      });
      spot.sign.userData.show(String(one.is), tint(one));
      onTop(spot.sign, 6);
      ctx.sfx('success');
      ctx.burst(spot.at, 12, { speed: 2.6, fall: -1, colours: ['#ff5d8f', '#ff9fc0', '#ffffff'] });
      if (!open().length) {
        over = true;
        ctx.closing = true;
        for (let i = 0; i < 2; i += 1) ctx.later(0.6 + i * 0.5, () => ctx.hop(patient, 0.5));
        ctx.later(1.9, () => ctx.finish(JOB_SAY.vetDone));
      }
      return true;
    },
    back: (one) => ctx.go(one.g, one.home, 0.35, { arc: 0.4 }),
  });
  const next = () => {
    if (over) return null;
    const held = choose.held();
    return held ? open().find((one) => one.is === held.is) : tray.find((one) => !one.used);
  };
  return {
    look: { x0: ctx.tall ? -3.9 : -5, x1: ctx.tall ? 3.9 : 5, y1: y + high + 0.1, z: front + 0.4, back: -0.9 },
    ask: () => [plan.spots[0].sum ? JOB_SAY.vetSums : JOB_SAY.vet],
    ...choose,
    down(px, py) {
      const nothing = !choose.held();
      if (choose.down(px, py)) return true;
      // Touching a sore spot first: he hears the sum.
      const spot = nothing && !over && ctx.pick(px, py, open(), 0.11);
      if (spot?.sum) ctx.say(sumSaid(spot.sum));
      return Boolean(spot);
    },
    step() {
      const one = next();
      if (!one) return;
      const p = ctx.project(one.at);
      choose.down(p.x, p.y);
      choose.up();
    },
    targets: () => (next() ? [ctx.project(next().at)] : []),
    keep: () => spots.filter((one) => one.full).map((one) => one.id),
    state: () => ({ open: open().length, held: choose.held()?.is ?? null, over }),
    tick(dt, clock) {
      sway(patient, clock, over);
      follow();
      tray.forEach((one) => {
        if (ctx.moving(one.g)) return;
        const mine = choose.held()?.id === one.id && !one.used;
        one.g.scale.setScalar(mine && !ctx.reduced ? 1.18 + Math.sin(clock * 7) * 0.05 : 1);
      });
    },
  };
}
