import { matches } from './faceMood.js';
import { nextDrop } from './facesPlan.js';

// The two games. They are told what the faces are doing, many times a second, and say what happens. With nobody in the
// mirror, everything waits.
export function copyGame({ looks, tell }) {
  let i = 0,
    held = 0,
    rest = 1.1, // he can look at the picture first
    calm = false;
  return {
    tick(dt, people) {
      const here = people.filter(({ there }) => there);
      if (i >= looks.length || !here.length) return;
      if (rest > 0) {
        rest -= dt;
        return;
      }
      const now = Math.max(...here.map(({ mood }) => matches(looks[i], mood)));
      // The face from before does not count: he has to begin it.
      if (!calm) calm = now < 0.7 || rest < -1.2;
      if (!calm) {
        rest -= dt;
        return;
      }
      const before = held;
      held = Math.min(1, Math.max(0, held + (now >= 1 ? dt / 0.55 : now > 0.75 ? dt / 1.1 : -dt / 0.7)));
      if (held !== before) tell.held(held);
      if (held < 1) return;
      i += 1;
      held = 0;
      rest = 1.7;
      calm = false;
      tell.hit(i - 1, i >= looks.length);
    },
    look: () => looks[i] ?? null,
  };
}

const GAP = { little: 1.9, big: 1.45 },
  FALL = { little: 7, big: 5.6 };
export function snackGame({ plan, big = false, world, tell, random = Math.random }) {
  const pace = big ? 'big' : 'little',
    drops = new Set();
  let i = 0,
    wait = 0.7,
    since = 1,
    lane = 0.5,
    sick = 0,
    over = false;
  const right = (what) => (plan.kind === 'food' ? what === plan.food : what === plan.steps[i]?.good);
  const lose = (one) => {
    drops.delete(one);
    one.shape.gone();
  };
  const spawn = ({ width, height }) => {
    const { good, what } = nextDrop(plan.steps[i], since, random);
    since = good ? 0 : since + 1;
    // Never twice in the same place, and always where a face can get to.
    lane = (lane + 0.3 + random() * 0.4) % 1;
    const wide = width > height ? 0.27 : 0.2,
      size = Math.min(width, height) * (big ? 0.15 : 0.17);
    drops.add({
      what,
      shape: world.drop(what),
      x: width * (wide + lane * (1 - wide * 2)),
      y: height + size,
      size,
      spin: random() * 6,
      away: null,
    });
  };
  return {
    tick(dt, people, size) {
      if (over) return;
      const here = people.filter(({ there }) => there);
      if (!here.length) return;
      sick = Math.max(0, sick - dt);
      wait -= dt;
      if (wait <= 0 && drops.size < (big ? 4 : 3)) {
        wait = GAP[pace];
        spawn(size);
      }
      for (const one of [...drops]) {
        one.spin += dt * 1.5;
        if (one.away) {
          one.away.vy -= size.height * 2.2 * dt;
          one.x += one.away.vx * dt;
          one.y += one.away.vy * dt;
        } else {
          one.y -= (size.height / FALL[pace]) * dt;
          for (const { mood, mouth, wide } of here) {
            const dx = mouth[0] - one.x,
              dy = mouth[1] - one.y,
              far = Math.hypot(dx, dy),
              reach = Math.max(wide * 0.42, one.size * 0.55);
            if (mood.mouth < 0.28 || sick > 0) continue;
            // An open mouth pulls a little.
            if (far < reach * 2) {
              one.x += dx * Math.min(1, dt * 5);
              one.y += dy * Math.min(1, dt * 5);
            }
            if (far > reach) continue;
            if (right(one.what)) {
              lose(one);
              i += 1;
              since = Math.max(since, 1);
              // A new question: the old answers go.
              if (plan.kind === 'sum') for (const old of [...drops]) lose(old);
              wait = Math.min(wait, 0.5);
              over = i >= plan.need;
              tell.yum(i, mouth, over);
              if (over) for (const old of [...drops]) lose(old);
            } else {
              sick = 0.9;
              one.away = { vx: (dx > 0 ? -1 : 1) * size.width * 0.5, vy: size.height * 0.7 };
              tell.yuck(one.what, mouth);
            }
            break;
          }
          if (over) return;
        }
        if (one.y < -one.size || one.x < -one.size * 2 || one.x > size.width + one.size * 2) {
          if (drops.has(one)) lose(one);
        } else if (drops.has(one)) one.shape.at(one.x, one.y, one.size, one.spin);
      }
    },
    stop() {
      over = true;
      for (const one of [...drops]) lose(one);
    },
    left: () => [...drops].map(({ what, x, y }) => ({ what, x, y })),
  };
}
