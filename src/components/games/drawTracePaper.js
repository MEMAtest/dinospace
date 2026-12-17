import { interpolateGuidePoint, isTraceDotStroke } from '../../data/letterTraceLearning.js';

export function drawTracePaper(ctx, strokes, state, size, guide, keyboard, demo) {
  const index = state.completed;
  const weight = Math.max(20, Math.min(64, size * 0.081));
  const radius = Math.max(21, weight * 0.7);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function path(points, colour, thickness, dash = []) {
    ctx.beginPath();
    points.forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.setLineDash(dash);
    ctx.strokeStyle = colour;
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function disc(p, r, colour) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  // Draw future branches first so they never obscure the current task.
  for (const points of strokes) path(points, '#d8e5f5', weight);
  for (const points of strokes.slice(0, index)) path(points, '#12aa8a', weight);
  const active = strokes[index];
  if (!active) return;
  path(active, guide ? '#ffcf54' : '#86ceff', weight);
  path(active, guide ? '#854706' : '#206bc8', weight * 0.19, [0.1, weight * 0.53]);
  const start = active[0],
    finish = active.at(-1);
  // Place chevrons by distance so even two-point strokes have direction.
  let length = 0;
  const segments = active.slice(1).map((p, i) => {
    const dx = p.x - active[i].x,
      dy = p.y - active[i].y;
    const from = length;
    length += Math.hypot(dx, dy);
    return { angle: Math.atan2(dy, dx), point: active[i], from, end: length };
  });
  if (!isTraceDotStroke(active)) {
    const count = Math.min(7, Math.max(1, Math.floor(length / (weight * 3.1))));
    for (let i = 1; i <= count; i++) {
      const d = (length * i) / (count + 1);
      const seg = segments.find((s) => s.end >= d);
      if (!seg || d < radius + 7) continue;
      ctx.save();
      ctx.translate(seg.point.x, seg.point.y);
      ctx.rotate(seg.angle);
      ctx.translate(d - seg.from, 0);
      const r = Math.min(16, weight * 0.29);
      path(
        [
          { x: -r * 0.6, y: -r },
          { x: r * 0.55, y: 0 },
          { x: -r * 0.6, y: r },
        ],
        '#11499b',
        r * 0.55,
      );
      ctx.restore();
    }
    if (Math.hypot(finish.x - start.x, finish.y - start.y) > radius * 1.7) {
      disc(finish, weight * 0.48, 'white');
      disc(finish, weight * 0.37, '#ff9f08');
    }
  }
  const ink = state.paths[index];
  if (ink?.length > 1) path(ink, '#673fc4', weight * 0.54);
  disc(start, radius + 3, 'white');
  disc(start, radius, '#00865b');
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 ' + Math.round(radius * 1.24) + 'px system-ui';
  ctx.fillText(String(index + 1), start.x, start.y);
  const cursor = keyboard?.active ? keyboard.cursor : demo ? demo.cursor * (active.length - 1) : null;
  if (cursor != null) {
    const p = interpolateGuidePoint(active, cursor);
    disc(p, weight * 0.5, 'white');
    disc(p, weight * 0.4, '#fc7016');
  }
}
