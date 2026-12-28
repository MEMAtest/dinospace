// A small child often has a second finger or a thumb on the screen. Only one finger plays.
// A new finger takes over when the old one just rests there, and lifting any other finger changes nothing.
const RESTING = 12, // pixels
  LONG = 500; // milliseconds

export function createOneFinger() {
  const fingers = new Map(); // id: { x, y, t, moved }
  let main = null;
  return {
    // Every answer says whether this finger is the one that plays.
    down(event, now = performance.now()) {
      const { pointerId: id, clientX: x, clientY: y } = event,
        old = fingers.get(main);
      fingers.set(id, { x, y, t: now, moved: 0 });
      if (old && main !== id && (old.moved > RESTING || now - old.t < LONG)) return false;
      main = id;
      return true;
    },
    move({ pointerId: id, clientX: x, clientY: y }) {
      const one = fingers.get(id);
      if (!one) return false;
      one.moved = Math.max(one.moved, Math.hypot(x - one.x, y - one.y));
      return id === main;
    },
    up({ pointerId: id }) {
      fingers.delete(id);
      if (id !== main) return false;
      main = null;
      return true;
    },
    // Is anybody still touching the screen?
    any: () => fingers.size > 0,
    clear() {
      fingers.clear();
      main = null;
    },
  };
}
