// Boxes on the screen that must not cover each other: where two do, each gives way by half.
// They share the shorter way across.
export function apart(list) {
  const out = list.map((one) => ({ ...one }));
  out.forEach((a, i) =>
    out.slice(i + 1).forEach((b) => {
      const wide = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
        high = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (wide <= 0 || high <= 0) return;
      if (high <= wide) {
        const [up, down] = a.y + a.h / 2 <= b.y + b.h / 2 ? [a, b] : [b, a];
        up.h -= high / 2;
        down.y += high / 2;
        down.h -= high / 2;
      } else {
        const [left, right] = a.x + a.w / 2 <= b.x + b.w / 2 ? [a, b] : [b, a];
        left.w -= wide / 2;
        right.x += wide / 2;
        right.w -= wide / 2;
      }
    }),
  );
  return out;
}
