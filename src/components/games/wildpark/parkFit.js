import { PerspectiveCamera, Vector3 } from 'three';

// Works out where the camera should stand. `plots` and `wide` are the homes of the park.
export const tilt = (aspect) => (aspect < 0.9 ? [0.42, 0.91] : [0.72, 0.7]);
export function makeParkFit(plots, wide, camera) {
  const v3 = new Vector3();
  // The nearest the map can be with every home still on the screen.
  const tilt = (aspect) => (aspect < 0.9 ? [0.42, 0.91] : [0.72, 0.7]),
    scout = new PerspectiveCamera(),
    fit = { key: '', far: 100, slide: 0 };
  function fitted(aspect, facing) {
    const key = `${facing}-${aspect.toFixed(3)}`;
    if (fit.key === key) return fit;
    fit.key = key;
    scout.fov = camera.fov;
    scout.aspect = aspect;
    scout.updateProjectionMatrix();
    const sin = Math.sin(facing),
      cos = Math.cos(facing);
    for (let far = 50; far < 260; far += 4) {
      let slide = 0,
        low,
        high,
        side;
      for (let go = 0; go < 8; go += 1) {
        low = 9;
        high = -9;
        side = 0;
        const [flat, rise] = tilt(aspect);
        scout.position.set(sin * (far * flat + slide), far * rise, cos * (far * flat + slide));
        scout.lookAt(sin * slide, 0, cos * slide);
        scout.updateMatrixWorld();
        plots.forEach((plot) =>
          [-5, 5].forEach((x) =>
            [-4, 4].forEach((z) => {
              v3.copy(wide(plot, x, 0.5, z)).project(scout);
              low = Math.min(low, v3.y);
              high = Math.max(high, v3.y);
              side = Math.max(side, Math.abs(v3.x));
            }),
          ),
        );
        slide -= ((low + high + 0.12) / 2) * far * 0.5;
      }
      fit.far = far;
      fit.slide = slide;
      if (side < 0.97 && high - low < 1.76) break;
    }
    return fit;
  }
  // The nearest a home can be with its fence, its animals and nothing under the buttons.
  const close = { key: '', far: 14, up: 1, lean: 0.3 };
  // `points`: what a job wants to be seen, instead of the whole home.
  function fittedHome(aspect, { id, under, points: wanted, name = '' }) {
    const tall = id === 'giraffe' ? 5.3 : id === 'camel' ? 3.6 : 2.9,
      key = `${name}${tall}-${aspect.toFixed(3)}-${under.toFixed(3)}`;
    if (close.key === key) return close;
    close.key = key;
    close.lean = aspect < 0.9 ? 0.72 : 0.54;
    scout.fov = camera.fov;
    scout.aspect = aspect;
    scout.updateProjectionMatrix();
    const low0 = -1 + under * 2 + 0.03,
      high0 = 0.93,
      points = wanted ?? [
        [-6.3, 0, 4.9],
        [6.3, 0, 4.9],
        [-6.3, 1.4, 4.9],
        [6.3, 1.4, 4.9],
        [-6.2, 1.3, -4],
        [6.2, 1.3, -4],
        [-2, tall, 0],
        [2, tall, 0],
      ],
      flat = Math.cos(close.lean),
      rise = Math.sin(close.lean);
    for (let far = 9; far < 90; far += 0.5) {
      let up = 1,
        low,
        high,
        side;
      for (let go = 0; go < 9; go += 1) {
        low = 9;
        high = -9;
        side = 0;
        scout.position.set(0, up + rise * far, 0.4 + flat * far);
        scout.lookAt(0, up, 0.4);
        scout.updateMatrixWorld();
        points.forEach(([x, y, z]) => {
          v3.set(x, y, z).project(scout);
          low = Math.min(low, v3.y);
          high = Math.max(high, v3.y);
          side = Math.max(side, Math.abs(v3.x));
        });
        up += ((low + high) / 2 - (low0 + high0) / 2) * far * 0.36;
      }
      close.far = far;
      close.up = up;
      if (side < 0.975 && high - low <= high0 - low0) break;
    }
    return close;
  }
  return { fitted, fittedHome };
}
