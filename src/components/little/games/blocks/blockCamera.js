// Where the board is seen from: all of it, closer in with two fingers, or from a driver's seat.
import * as THREE from 'three';
import { tall } from './blockLogic.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// How many squares he always sees across, and how many beside what is there: on his own board, closer with a
// picture to follow, and all of it once things go about.
const OWN = [7, 2],
  GUIDED = [5, 1],
  WHOLE = [99, 99];

// `nearest`: how close he can come.
export function createView(camera, size, reduced, nearest = 0.4) {
  const half = size / 2;
  let yaw = 0.42,
    yawTo = 0.42,
    pitch = 0.7,
    zoom = 1,
    reach = 0,
    seated = null,
    tipped = false;
  const focus = { x: 0, z: 0 },
    look = new THREE.Vector3(),
    goal = new THREE.Vector3();
  let points = [],
    middle = 0.5;

  // How much of the board to show along one side.
  function span(list, [room, beside]) {
    let lo = Math.min(half - room / 2, ...list.map((v) => v - beside)),
      hi = Math.max(half + room / 2, ...list.map((v) => v + 1 + beside));
    lo = Math.max(0, lo);
    hi = Math.min(size, hi);
    return [lo, hi];
  }

  // How far back the camera must be for all these points to show, and how far to
  // slide it (along the screen) so that they sit in the middle.
  function fit(list, mid, angle, up) {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.94,
      tanH = tanV * camera.aspect;
    const toward = new THREE.Vector3(Math.sin(angle) * Math.cos(up), Math.sin(up), Math.cos(angle) * Math.cos(up));
    const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const high = new THREE.Vector3().crossVectors(toward, right);
    const q = new THREE.Vector3();
    const flat = list.map((p) => {
      q.copy(p).y -= mid;
      return [q.dot(toward), q.dot(right), q.dot(high)];
    });
    let far = 1,
      across = 0,
      above = 0;
    for (let turn = 0; turn < 4; turn += 1) {
      far = flat.reduce((most, [d, x, y]) => Math.max(most, d + Math.abs(x - across) / tanH, d + Math.abs(y - above) / tanV), 1);
      const spread = (axis, slide) => {
        const at = flat.map((p) => (p[axis] - slide) / Math.max(0.1, far - p[0]));
        return ((Math.max(...at) + Math.min(...at)) / 2) * far;
      };
      across += spread(1, across) * 0.8;
      above += spread(2, above) * 0.8;
    }
    far = flat.reduce((most, [d, x, y]) => Math.max(most, d + Math.abs(x - across) / tanH, d + Math.abs(y - above) / tanV), 1);
    return { far, slide: right.multiplyScalar(across).add(high.multiplyScalar(above)) };
  }
  const lens = (fov, near) => {
    if (camera.fov === fov && camera.near === near) return;
    camera.fov = fov;
    camera.near = near;
    camera.updateProjectionMatrix();
  };
  function aim(distance, { x, y, z }, angle, up) {
    lens(36, 0.5);
    camera.position.set(
      x + Math.sin(angle) * Math.cos(up) * distance,
      y + Math.sin(up) * distance,
      z + Math.cos(angle) * Math.cos(up) * distance,
    );
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld();
  }

  return {
    // What must stay on screen: the board, everything on it, and room to fly.
    watch(blocks, { flying = false, whole = false, guided = false } = {}) {
      const how = whole ? WHOLE : guided ? GUIDED : OWN;
      const top = blocks.reduce((high, b) => Math.max(high, b.y + tall(b.k)), 1) + (flying ? 3.2 : 0);
      points = [];
      // Close to what he builds, with room to go on, and never more than the board.
      const [x0, x1] = span(
          blocks.map((b) => b.x),
          how,
        ),
        [z0, z1] = span(
          blocks.map((b) => b.z),
          how,
        );
      for (const x of [x0, x1]) for (const z of [z0, z1]) points.push(new THREE.Vector3(x - half, 0, z - half));
      for (const b of blocks)
        points.push(new THREE.Vector3(b.x + 0.5 - half, b.y + tall(b.k) + (flying ? 3.2 : guided ? 0 : 1), b.z + 0.5 - half));
      middle = top / 2;
    },
    // One step toward where it should be. Says whether it is still moving.
    step(dt) {
      lens(36, 0.5);
      const { far, slide } = fit(points, middle, yawTo, pitch);
      // Close in, it looks at what he chose, not at the air above the board.
      const wide = clamp((zoom - nearest) / (1 - nearest), 0, 1);
      goal.set(focus.x + slide.x * wide, middle * Math.max(0.25, wide) + slide.y * wide, focus.z + slide.z * wide);
      const ease = reduced ? 1 : Math.min(1, dt * 9);
      if (!reach) {
        reach = far * zoom;
        look.copy(goal);
      }
      reach += (far * zoom - reach) * ease;
      look.lerp(goal, ease);
      yaw += (yawTo - yaw) * ease;
      aim(reach, look, yaw, pitch);
      return Math.abs(far * zoom - reach) > 0.01 || Math.abs(yawTo - yaw) > 0.002 || look.distanceTo(goal) > 0.01;
    },
    // On a tall screen it looks down more steeply, so the board fills it. Once he has
    // tipped the board himself, it stays as he left it.
    shape(aspect) {
      if (!tipped) pitch = aspect < 1 ? 1 : 0.7;
    },
    turn(by) {
      yawTo += by;
    },
    angle: () => yawTo,
    // How it stands at first.
    start(angle, up) {
      yaw = yawTo = angle;
      pitch = up;
      tipped = true;
    },
    // Along the ground, as far as there is something to see.
    slide(dx, dz) {
      const room = half * clamp(1.3 - zoom, 0.3, 0.95);
      focus.x = clamp(focus.x + dx, -room, room);
      focus.z = clamp(focus.z + dz, -room, room);
    },
    nearer(grow, ground) {
      if (ground && grow > 1) Object.assign(focus, ground);
      zoom = clamp(zoom / grow, nearest, 1);
      if (zoom === 1) focus.x = focus.z = 0;
    },
    middle: () => [focus.x + half, focus.z + half],
    // Two fingers: round, up and down, and closer to whatever is between them.
    pinch(dx, dy, grow, ground) {
      yaw = yawTo = yaw - dx * 0.009;
      tipped = true;
      pitch = clamp(pitch + dy * 0.005, 0.35, 1.25);
      const next = clamp(zoom / grow, nearest, 1.35);
      if (ground && next < zoom) {
        const k = 1 - next / zoom;
        focus.x += (ground.x - focus.x) * k;
        focus.z += (ground.z - focus.z) * k;
      }
      zoom = next;
      const room = half * clamp(1.05 - zoom, 0, 0.7) * 1.4;
      focus.x = clamp(focus.x, -room, room);
      focus.z = clamp(focus.z, -room, room);
    },
    isClose: () => zoom < 0.88,
    seeAll() {
      zoom = 1;
      focus.x = focus.z = 0;
    },
    forget() {
      reach = 0;
    },
    // From the driver's seat, turning smoothly.
    ride(seat, dt) {
      if (!seat) {
        seated = null;
        return;
      }
      lens(64, 0.06);
      if (!seated) seated = { ...seat };
      const k = Math.min(1, dt * 5);
      seated.angle += Math.atan2(Math.sin(seat.angle - seated.angle), Math.cos(seat.angle - seated.angle)) * k;
      seated.y += (seat.y - seated.y) * Math.min(1, dt * 9);
      seated.x += (seat.x - seated.x) * Math.min(1, dt * 16);
      seated.z += (seat.z - seated.z) * Math.min(1, dt * 16);
      const [x, y, z] = [seated.x - half, seated.y, seated.z - half];
      camera.position.set(x, y, z);
      camera.lookAt(x + Math.cos(seated.angle) * 4, y - 1, z + Math.sin(seated.angle) * 4);
      camera.updateMatrixWorld();
    },
    // Close round a few points, for a small picture.
    portrait(list, angle) {
      lens(36, 0.5);
      const mid = Math.max(...list.map((p) => p.y)) / 2,
        { far, slide } = fit(list, mid, angle, 0.5);
      slide.y += mid;
      aim(far, slide, angle, 0.5);
    },
  };
}
