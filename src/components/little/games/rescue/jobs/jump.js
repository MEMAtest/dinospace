import { Vector3 } from 'three';
import { JOB_WORDS } from '../streetWords.js';
import { HOUSE_X } from '../streetModels.js';
import { clamp, near, smooth } from './jobKit.js';

const SILL = 3.62,
  WALL = -3.05,
  LAND = -0.7,
  LOW = -1.8, // how far the sheet can go
  HIGH = 4.6;
const WAIT = [
  [-3.4, -2.4],
  [4.4, -2.2],
  [5.4, -1.2],
];
const sheet = (wide) => (k, g) => {
  k.drum(g, wide, wide, 0.1, '#3f8cff', 0, 0.62, 0, 36);
  k.drum(g, wide * 0.55, wide * 0.55, 0.12, '#ffffff', 0, 0.63, 0, 30);
  k.drum(g, wide * 0.26, wide * 0.26, 0.14, '#ff5d73', 0, 0.64, 0, 24);
  k.hoop(g, wide, 0.13, '#ffcf2e', 0, 0.62, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    k.limb(
      g,
      '#dfe6f5',
      [Math.cos(a) * wide, 0.6, Math.sin(a) * wide],
      [Math.cos(a) * wide * 0.92, 0, Math.sin(a) * wide * 0.92],
      0.07,
    );
  }
};
const brolly = (colour) => (k, g) => {
  k.limb(g, '#dfe6f5', [0, 0, 0], [0, 1.1, 0], 0.04);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2,
      m = k.egg(g, i % 2 ? '#ffffff' : colour, [Math.cos(a) * 0.45, 1.12, Math.sin(a) * 0.45], [0.95, 0.5, 0.62]);
    m.rotation.y = -a;
  }
  k.ball(g, 0.1, colour, 0, 1.42, 0);
};
const hole = (k, g) => k.pane(g, 1.35, 1.4, 0.05, '#4a3b6b', 0, 0, 0);

// Friends stand at the windows. He touches one, it floats down, and he slides the big sheet under it.
export function jumpJob(ctx, home, safe) {
  const { x, put } = ctx,
    wide = ctx.gentle ? 1.75 : 1.35;
  const net = put(sheet(wide), 1.2, 0, LAND);
  home.jumpers.forEach(({ slot }) => put(hole, HOUSE_X[slot], 4.35, WALL + 0.06));
  const all = safe
    ? []
    : home.jumpers.map(({ id, slot }, i) => {
        const g = ctx.pet(id),
          top = put(brolly(['#ff5d73', '#19b58c', '#8a63e0'][i % 3]), 0, 0, 0);
        put(null, 0, 0, 0).add(g);
        top.visible = false;
        return {
          g,
          top,
          wx: HOUSE_X[slot],
          state: 'up',
          t: 0,
          land: HOUSE_X[slot],
          side: i % 2 ? 1 : -1,
          i,
          from: null,
          missed: 0,
        };
      });
  let want = 1.2,
    dragging = false;
  const spot = (one) => new Vector3(x + one.g.position.x, one.g.position.y + 0.7, one.g.position.z),
    leap = (one) => {
      if (one.state !== 'up' || all.some(({ state }) => state === 'down')) return;
      one.state = 'down';
      one.t = 0;
      // The wind takes it past the sheet, so that he always has to slide the sheet. After a miss it comes straight down.
      const here = net.position.x,
        off = wide + (ctx.gentle ? 0.7 : 1);
      one.land = one.wx;
      if (!one.missed && Math.abs(one.wx - here) < off) {
        const [a, b] = one.wx >= here ? [here + off, here - off] : [here - off, here + off];
        one.land = a >= LOW && a <= HIGH ? a : b;
      }
      ctx.tell(null, 'whoosh');
    },
    slide = (px, py) => {
      const p = ctx.onGround(px, py, 0.6);
      if (p) want = clamp(p.x - x, LOW, HIGH);
    };
  return {
    guest: all[0]?.g ?? null,
    look: { mid: 5.6, wide: 16.4, tall: 12.4, high: 10.6, up: 3.3 },
    busyWindows: home.jumpers.map(({ slot }) => slot),
    ask: () => [JOB_WORDS.jump],
    down(px, py) {
      const best = all
        .filter(({ state }) => state === 'up')
        .map((one) => {
          const p = ctx.project(spot(one));
          return { one, far: Math.hypot(p.x - px, p.y - py) };
        })
        .sort((a, b) => a.far - b.far)[0];
      if (best && best.far < Math.max(64, ctx.size().height * 0.1)) {
        leap(best.one);
        return;
      }
      dragging = true;
      slide(px, py);
    },
    move(px, py) {
      const p = ctx.project(new Vector3(x + net.position.x, 0.6, LAND));
      // The same finger that touched a friend may go on to the sheet.
      if (dragging || py > p.y - ctx.size().height * 0.2) slide(px, py);
    },
    up: () => {
      dragging = false;
    },
    step() {
      const falling = all.find(({ state }) => state === 'down');
      if (falling) want = falling.land;
      else {
        const one = all.find(({ state }) => state === 'up');
        if (one) leap(one);
      }
    },
    targets() {
      const falling = all.find(({ state }) => state === 'down');
      if (falling) {
        const p = ctx.project(new Vector3(x + net.position.x, 0.6, LAND));
        return [{ id: 'net', ...p, to: ctx.project(new Vector3(x + falling.land, 0.6, LAND)) }];
      }
      return all.filter(({ state }) => state === 'up').map((one) => ({ id: one.i, ...ctx.project(spot(one)) }));
    },
    state: () => ({ net: net.position.x, all: all.map(({ state, g }) => [state, g.position.x, g.position.y]) }),
    tick(dt, clock) {
      net.position.x = near(net.position.x, want, 14, dt);
      for (const one of all) {
        const { g, top } = one;
        if (!g.parent || g.parent.parent !== net.parent) continue;
        one.t += dt;
        top.visible = one.state === 'down';
        if (one.state === 'up') {
          g.position.set(one.wx, SILL + (ctx.reduced ? 0 : Math.abs(Math.sin(clock * 3 + one.i * 2)) * 0.12), WALL + 0.32);
          g.rotation.y = -Math.PI / 2;
          ctx.swing(g, 1.2, ctx.active());
        } else if (one.state === 'down') {
          const s = clamp(one.t / home.slow),
            out = smooth(clamp(one.t / 0.6));
          g.position.set(
            one.wx +
              (one.land - one.wx) * smooth(s) +
              Math.sin(s * Math.PI * 2) * (home.sway / (1 + one.missed)) * one.side * out,
            SILL * (1 - s) + 0.62 * s + Math.sin(out * Math.PI) * 0.5,
            WALL + 0.32 + (LAND - WALL - 0.32) * out,
          );
          g.rotation.y = -Math.PI / 2 + Math.sin(one.t * 2) * 0.3;
          top.position.copy(g.position).add(new Vector3(0, 0.85, 0));
          ctx.swing(g, 1, true);
          if (s >= 1) {
            const caught = Math.abs(g.position.x - net.position.x) < wide + 0.15;
            one.state = caught ? 'caught' : 'missed';
            one.t = 0;
            one.from = g.position.clone();
            if (caught) {
              ctx.burst(spot(one), 18, { speed: 4 });
              if (all.every(({ state }) => state === 'caught' || state === 'safe')) ctx.finish(JOB_WORDS.allDown, 'success');
              else ctx.tell(JOB_WORDS.caught, 'success');
            } else {
              // Each miss makes the next try calmer.
              one.missed += 1;
              ctx.tell(JOB_WORDS.oops, 'boing');
              ctx.missed();
            }
          }
        } else if (one.state === 'caught') {
          // Up from the sheet once, and then onto the grass.
          const s = clamp(one.t / 1),
            [tx, tz] = one.i === 0 ? [-1.9, -2.3] : WAIT[one.i];
          g.position.set(
            one.from.x + (tx - one.from.x) * s,
            0.62 * (1 - s) + Math.sin(s * Math.PI) * 2.6,
            one.from.z + (tz - one.from.z) * s,
          );
          ctx.swing(g, 1.4, true);
          if (s >= 1) one.state = 'safe';
        } else if (one.state === 'missed') {
          // It lands softly on the grass, and hops back up to its window.
          const s = smooth(clamp((one.t - 0.5) / 0.9));
          g.position.set(
            one.from.x + (one.wx - one.from.x) * s,
            (one.t < 0.5 ? 0.1 : 0.1 + (SILL - 0.1) * s) + Math.sin(s * Math.PI) * 1.4,
            one.from.z + (WALL + 0.32 - one.from.z) * s,
          );
          if (s >= 1) one.state = 'up';
        } else ctx.swing(g, 0.8, true);
      }
    },
  };
}
