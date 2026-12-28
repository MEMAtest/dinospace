import { PerspectiveCamera, Vector3 } from 'three';
import { BASE, LIFT, PAD, WIDE } from './townModels.js';

// Works out where the camera should stand.
export function makeFit() {
  const scout = new PerspectiveCamera(),
    fit = { key: '', far: 30, up: 2, side: 0 },
    v3 = new Vector3();
  // The nearest the camera can be with every one of `points` on the screen and clear of the buttons.
  return function fitted(key, points, lean, from, { lens, aspect, under, over, aside }) {
    const full = `${key}|${lens}|${aspect.toFixed(3)}|${under.toFixed(3)}|${over.toFixed(3)}|${aside.toFixed(3)}`;
    if (fit.key === full) return fit;
    fit.key = full;
    scout.fov = lens;
    scout.aspect = aspect;
    scout.updateProjectionMatrix();
    const low0 = -1 + under * 2 + 0.03,
      high0 = 1 - over * 2 - 0.03,
      flat = Math.cos(lean),
      rise = Math.sin(lean),
      mid = (Math.min(...points.map(([x]) => x)) + Math.max(...points.map(([x]) => x))) / 2;
    let up = from,
      x0 = mid;
    const near = Math.max(...points.map(([, , z]) => z));
    for (let far = Math.max(8, near / flat + 12); far < 320; far *= 1.03) {
      let low1, high1, left, right;
      for (let go = 0; go < 9; go += 1) {
        low1 = left = 9;
        high1 = right = -9;
        scout.position.set(x0, up + rise * far, flat * far);
        scout.lookAt(x0, up, 0);
        scout.updateMatrixWorld();
        for (const [x, y, z] of points) {
          v3.set(x, y, z).project(scout);
          low1 = Math.min(low1, v3.y);
          high1 = Math.max(high1, v3.y);
          left = Math.min(left, v3.x);
          right = Math.max(right, v3.x);
        }
        up += ((low1 + high1) / 2 - (low0 + high0) / 2) * far * Math.tan((lens / 360) * Math.PI) * 0.93;
        x0 += ((left + right) / 2 + aside) * far * Math.tan((lens / 360) * Math.PI) * 0.93 * aspect;
      }
      Object.assign(fit, { far, up, side: x0, lean });
      if (right - left < 1.93 - aside * 2 && high1 - low1 <= high0 - low0) break;
    }
    return fit;
  };
}

const flat = (x0, x1, y0, y1, z, z1 = z) => [
  [x0, y0, z],
  [x1, y0, z],
  [x0, y1, z1],
  [x1, y1, z1],
];
// What has to be on the screen, and from how high it is seen.
export function framePoints(frame, { top, z, tower, rows, job }) {
  const left = -WIDE / 2 - 0.9;
  if (frame === 'visit') return { lean: 0.13, points: [...flat(-3.4, 4.6, 0, 0, 2.6), [0, top, 0], [-3, top, 0]] };
  if (frame === 'job' && job) return { lean: 0.1, points: flat(job.x0, job.x1, 0, job.y1, job.z, 0) };
  if (frame === 'windows') return { lean: 0.05, points: flat(left, WIDE / 2 + 0.5, BASE - 0.5, rows + 0.35, z) };
  if (frame === 'lift') return { lean: 0.08, points: [...flat(left, LIFT + 1, 0, tower + 0.6, z), [LIFT + 1, tower + 1.4, 0]] };
  return { lean: 0.13, points: flat(PAD - WIDE / 2 - 0.4, WIDE / 2 + 0.6, 0, top + 1.6, 2.6, 0) };
}
