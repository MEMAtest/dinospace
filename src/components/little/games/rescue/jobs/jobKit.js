// Small helpers for the rescues on Rescue Street. No screen and no 3D here.
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const near = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));

// One stroke of a finger: down for a pump, to the left for a rope.
// It has to come back before the next one counts. A short tap on the thing itself makes one whole stroke.
export function makePull({ way, far, onPull, on = () => true }) {
  let from = null,
    armed = true,
    counted = false,
    moved = 0,
    began = 0,
    want = 0,
    auto = 0,
    value = 0;
  const pull = () => {
    armed = false;
    counted = true;
    onPull();
  };
  return {
    down(x, y, now) {
      from = [x, y];
      armed = true;
      counted = false;
      moved = want = 0;
      began = now;
    },
    move(x, y) {
      if (!from) return;
      moved = Math.max(moved, Math.hypot(x - from[0], y - from[1]));
      want = clamp((way === 'down' ? y - from[1] : from[0] - x) / far());
      if (armed && want >= 1) pull();
      else if (!armed && want < 0.45) armed = true;
    },
    up(now) {
      if (!from) return;
      const hit = on(...from);
      from = null;
      want = 0;
      if (hit && !counted && moved < 16 && now - began < 500 && auto <= 0) auto = 0.5;
    },
    step() {
      if (auto <= 0) auto = 0.5;
    },
    tick(dt) {
      if (auto > 0) {
        const was = auto;
        auto = Math.max(0, auto - dt);
        want = Math.sin((1 - auto / 0.5) * Math.PI);
        if (was > 0.25 && auto <= 0.25) onPull();
        if (auto === 0) want = 0;
      }
      value = near(value, want, 18, dt);
      return value;
    },
  };
}

// To and fro, for a saw: every change of direction after a good long stroke counts.
export function makeSaw({ far, onPull, on: touches = () => true }) {
  let on = false,
    low = 0,
    high = 0,
    way = 0,
    moved = 0,
    counted = false,
    auto = 0,
    value = 0,
    want = 0,
    start = 0,
    hit = false;
  return {
    down(x, y) {
      on = true;
      hit = touches(x, y);
      low = high = start = x;
      way = moved = 0;
      counted = false;
    },
    move(x) {
      if (!on) return;
      moved = Math.max(moved, Math.abs(x - start));
      want = clamp((x - start) / far(), -1, 1);
      if (way >= 0 && x - low >= far()) {
        way = -1;
        high = x;
        counted = true;
        onPull();
      } else if (way <= 0 && high - x >= far()) {
        way = 1;
        low = x;
        counted = true;
        onPull();
      }
      low = Math.min(low, x);
      high = Math.max(high, x);
    },
    up() {
      if (on && hit && !counted && moved < 16 && auto <= 0) auto = 0.45;
      on = false;
      want = 0;
    },
    step() {
      if (auto <= 0) auto = 0.45;
    },
    tick(dt) {
      if (auto > 0) {
        const was = auto;
        auto = Math.max(0, auto - dt);
        want = Math.sin((1 - auto / 0.45) * TAU);
        if (was > 0.2 && auto <= 0.2) onPull();
        if (auto === 0) want = 0;
      }
      value = near(value, want, 20, dt);
      return value;
    },
  };
}
const TAU = Math.PI * 2;

// Can these boards still fill what is left of the gap?
export const canFill = (left, boards) =>
  left === 0 || boards.some((one, i) => one <= left && canFill(left - one, boards.slice(i + 1)));

// How far a point is from the line between two others, all on the screen.
export function fromLine(px, py, a, b) {
  const x = b.x - a.x,
    y = b.y - a.y,
    t = clamp(((px - a.x) * x + (py - a.y) * y) / (x * x + y * y || 1));
  return Math.hypot(px - a.x - x * t, py - a.y - y * t);
}
