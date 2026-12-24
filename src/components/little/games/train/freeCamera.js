// Where to look from on "my own" railway: the whole board from above, or the
// driver's seat of one train. Turns are eased, and nothing ever rolls.
import { Vector3 } from 'three';
import { frameView } from './trainScenery.js';
import { centre, COLS, CELL, ROWS } from './freeTrack.js';

const W = COLS * CELL, D = ROWS * CELL;
const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [new Vector3(x * (W / 2 + 0.15), 0, z * (D / 2 + 0.15)), new Vector3(x * (W / 2 - 0.5), z < 0 ? 2.9 : 1.2, z * (D / 2 - 0.5))]));
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function makeView(camera, reduced) {
  const eye = new Vector3(0, 30, 16), look = new Vector3(), goalEye = new Vector3(), goalLook = new Vector3(), last = new Vector3();
  let view = 'board', jump = true, heading = 0, nod = 0, part = null;
  const lens = () => {
    const tall = camera.aspect < 0.95;
    camera.fov = view !== 'cab' ? 30 : reduced ? 42 : tall ? 70 : 56;
    camera.updateProjectionMatrix();
  };
  return {
    get view() { return view; },
    set(next) { if (next !== view) { view = next; jump = true; lens(); } },
    resized() { lens(); jump = true; },
    // Look closely at these squares only, or at the whole board with none.
    focus(cells) {
      const at = cells?.map(centre), span = (key) => [Math.min(...at.map((p) => p[key])) - 1.3, Math.max(...at.map((p) => p[key])) + 1.3];
      part = at?.length ? { x: span('x'), z: span('z') } : null;
      jump = true;
    },
    // Returns true when the driver's view had to cut to a new place.
    move(dt, engine, towards) {
      const tall = camera.aspect < 0.95;
      let cut = false;
      if (view !== 'cab' || !engine) {
        const points = part ? part.x.flatMap((x) => part.z.flatMap((z) => [new Vector3(x, 0, z), new Vector3(x, 2.5, z)])) : corners;
        const turned = tall && (!part || part.x[1] - part.x[0] > part.z[1] - part.z[0]);
        frameView(camera, points, turned ? Math.PI / 2 : 0, tall ? 1.12 : 0.98, goalEye, goalLook, part ? 0.96 : 0.99);
        const ease = jump || reduced ? 1 : 1 - Math.exp(-dt * 5);
        eye.lerp(goalEye, ease); look.lerp(goalLook, ease);
      } else {
        const p = engine.position, yaw = towards ?? engine.rotation.y;
        // A train turning round at a buffer is a cut, never a swing.
        cut = !jump && (p.distanceTo(last) > 1.2 || Math.abs(wrap(yaw - heading)) > 2.2);
        const snap = jump || cut;
        last.copy(p);
        if (reduced) {
          // A calm view from behind a fixed shoulder, which never turns.
          goalEye.set(p.x, p.y + 9, p.z + (tall ? 12 : 9)); goalLook.set(p.x, p.y + 0.4, p.z);
          const ease = snap ? 1 : 1 - Math.exp(-dt * 2.5);
          eye.lerp(goalEye, ease); look.lerp(goalLook, ease);
        } else {
          heading = snap ? yaw : heading + wrap(yaw - heading) * (1 - Math.exp(-dt * 3.2));
          nod = snap ? engine.rotation.z : nod + (engine.rotation.z - nod) * (1 - Math.exp(-dt * 3));
          const fx = Math.cos(heading), fz = -Math.sin(heading);
          // At the front window, low enough to pass under a bridge.
          eye.set(p.x + fx * 0.1, p.y + 1.3, p.z + fz * 0.1);
          look.set(p.x + fx * 4, p.y + 0.3 + Math.tan(nod) * 2.5, p.z + fz * 4);
        }
      }
      jump = false;
      camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
      return cut;
    },
  };
}
