// Where the words go when he stops, so that they hide neither him nor the thing that stopped him.
// `robot` and `thing` are boxes on the screen { x0, y0, x1, y1 }, `room` is { w, h } and `size` is { w, h } of the words.
const SPACE = 16,
  EDGE = 6;
const apart = (a, b) => a.x1 <= b.x0 || a.x0 >= b.x1 || a.y1 <= b.y0 || a.y0 >= b.y1;
const held = (v, low, high) => Math.max(low, Math.min(high, v));

export function bubbleSpot({ robot, thing, room, size }) {
  const mid = (thing.x0 + thing.x1) / 2,
    x = held(mid, size.w / 2 + EDGE, room.w - size.w / 2 - EDGE),
    y = held((thing.y0 + thing.y1) / 2, size.h / 2 + EDGE, room.h - size.h / 2 - EDGE),
    left = Math.min(robot.x0, thing.x0) - SPACE - size.w / 2,
    right = Math.max(robot.x1, thing.x1) + SPACE + size.w / 2,
    sides = [right, left].map((at) => ({ at: 'side', x: at, y, top: y - size.h / 2 })),
    places = [
      { at: 'above', x, y: thing.y0, top: thing.y0 - SPACE - size.h },
      { at: 'below', x, y: thing.y1 + SPACE, top: thing.y1 + SPACE },
      ...(mid > room.w / 2 ? sides.reverse() : sides),
    ];
  const good = places.find((one) => {
    const box = { x0: one.x - size.w / 2, x1: one.x + size.w / 2, y0: one.top, y1: one.top + size.h };
    return (
      box.x0 >= EDGE - 1 &&
      box.x1 <= room.w - EDGE + 1 &&
      box.y0 >= EDGE &&
      box.y1 <= room.h - EDGE &&
      apart(box, robot) &&
      apart(box, thing)
    );
  });
  // Nowhere is free: in the corner that is furthest from him.
  const spot = good ?? {
    at: 'side',
    x,
    y: robot.y0 + robot.y1 > room.h ? size.h / 2 + EDGE : room.h - size.h / 2 - EDGE,
  };
  return { at: spot.at, x: spot.x, y: spot.y, tail: held(mid - spot.x, -80, 80) };
}
