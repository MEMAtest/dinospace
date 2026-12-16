// Positions are in the same CSS pixel space as the pointer and the orthographic camera.
export function towerLayout(width, height, floors) {
  const wide = width > height;
  const bottom = height * (wide ? .84 : .79);
  const top = Math.min(height * .18, Math.max(66, height * .105));
  const h = bottom - top;
  const w = Math.min(width * (wide ? .47 : .53), h * .94);
  const roof = Math.min(w * .255, h * .15);
  const step = (h - roof) / floors;
  const x = width * .71;
  const size = Math.min(step * .82, w * .51);
  const truck = Math.min(width * .49, height * .72);
  const truckX = width * .255;
  const truckY = height * .962;
  const nozzle = { x: truckX - truck * .095, y: truckY - truck * .495 };
  const windows = Array.from({length: floors}, (_, index) => ({
    x: x + w * .07, y: bottom - step * (index + .5),
  }));
  return { width, height, w, h, roof, x, bottom, step, size, windows,
    truck, truckX, truckY, nozzle, ladder: true };
}

export function floorAt(layout, point) {
  if (!point || Math.abs(point.x - layout.x) > layout.w * .5) return 0;
  const floor = Math.floor((layout.bottom - point.y) / layout.step) + 1;
  return floor > 0 && floor <= layout.windows.length ? floor : 0;
}

export function ladderTip(layout, floor, progress) {
  const {nozzle, windows} = layout;
  const window = windows[floor - 1];
  return {
    x: nozzle.x + (window.x - nozzle.x) * progress,
    y: nozzle.y + (window.y - nozzle.y) * progress,
  };
}

// A can carries the ship one more marker up the route. These are game distances.
export function climb(fuel, elapsed) {
  const t = Math.max(0, Math.min(1, elapsed / 2250));
  const progress = t * t * (3 - 2 * t);
  return { progress, distance: fuel * progress, destination: fuel <= 3 ? 'Clouds' : fuel <= 6 ? 'Sky' : 'Space' };
}

// The canvas includes empty sky around the ship. Use the same framing as the
// perspective camera and allow a little room for fingers around the nose and fins.
export const rocketLift = .32;
export function hitsRocket(point, rect) {
  if (!rect) return false;
  const scale = Math.min(rect.width / 4.9, rect.height / 6.6);
  const x = Math.abs(point.x - rect.left - rect.width/2);
  const y = point.y - rect.top - rect.height/2 + rocketLift * scale;
  const pad = Math.min(16, scale * .32);
  const halfWidth = y < -scale ? .75 : y < scale * .28 ? 1 : 1.67;
  return y >= -2.32*scale-pad && y <= 1.95*scale+pad && x <= halfWidth*scale+pad;
}
