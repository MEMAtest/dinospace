// One woken-up picture: where it is, where it wants to go, and how it moves there.
import { Vector3 } from 'three';
import { clamp, lerp, odd } from '../dinos/stage.js';
import { GROUNDED } from './artLands.js';

const PACE = { walk: 1.5, hop: 1.35, drive: 3.1, swim: 1.7, fly: 2.4, flutter: 1.5, float: 0.7, sway: 0 };
const HIGH = { sea: [1.1, 5], sky: [0.7, 4.2], space: [1.2, 4.8], meadow: [1.6, 4.4], town: [2.4, 4.6] };
let count = 0;

// `spot`: { x, z } to begin with. `move`: how it goes in this land.
export function makeFriend({ stage, land, shade, puff, id, name, move, looks, size, main, spot, sound }) {
  count += 1;
  const { mesh, bend, tall, half } = puff,
    seed = count,
    ground = GROUNDED.includes(move),
    // Those that hang in the air or the water stay clear of the floor.
    lowest = Math.max(HIGH[land][0], (tall * size) / 2 - 0.15),
    highest = Math.max(Math.min(HIGH[land][1], 6 - (tall * size) / 2), lowest + 0.4),
    at = new Vector3(spot.x, ground ? 0 : lerp(lowest, highest, odd(seed)), spot.z),
    want = at.clone(),
    head = new Vector3(),
    shadow = shade();
  let yaw = 0,
    side = looks || 1,
    rest = 1.2 + odd(seed) * 2.5,
    walked = odd(seed + 3) * 6,
    trick = -1,
    born = 0,
    joy = 0,
    busy = null, // where a toy calls it: { x, z, y }
    asleep = 0;
  mesh.scale.setScalar(0.001);
  stage.scene.add(mesh);
  const friend = {
    id,
    name,
    main,
    mesh,
    tall: tall * size,
    half: half * size,
    at,
    head,
    move,
    call(place) {
      busy = place;
    },
    go(x, z, y) {
      if (move === 'sway') return;
      busy = null;
      rest = 4.5;
      want.set(x, ground ? 0 : clamp(y ?? at.y, lowest, highest), z);
    },
    trick() {
      if (trick >= 0) return false;
      trick = 0;
      return true;
    },
    please() {
      joy = 1;
    },
    // `room`: how far it may go to the sides. `mood`: { night, dance: beats per second or 0 }.
    tick(dt, clock, room, mood) {
      born = Math.min(1, born + dt / (stage.reduced ? 0.05 : 0.8));
      asleep = clamp(asleep + (mood.night ? dt : -dt) * 1.4, 0, 1);
      joy = Math.max(0, joy - dt * 0.7);
      const awake = 1 - asleep,
        wide = Math.max(0.3, room - half * size * 0.96);
      if (busy) want.set(busy.x, ground ? 0 : clamp(busy.y ?? at.y, lowest, highest), busy.z);
      else if (awake > 0.9 && !mood.dance) {
        rest -= dt;
        if (rest < 0) {
          rest = 3 + odd(seed + Math.floor(clock * 3)) * 4;
          const r = odd(seed * 7 + Math.floor(clock * 5));
          want.set(
            (r * 2 - 1) * wide,
            ground ? 0 : lerp(lowest, highest, odd(r * 90)),
            clamp(spot.z + (odd(r * 40) - 0.5) * 2.4, -4.2, 2.4),
          );
        }
      }
      want.x = clamp(want.x, -wide, wide);
      const dx = want.x - at.x,
        dz = want.z - at.z,
        dy = want.y - at.y,
        away = Math.hypot(dx, dz, dy),
        pace = PACE[move] * (busy ? 1.7 : 1) * awake * (mood.dance ? 0 : 1),
        going = away > 0.12 && pace > 0,
        go = going ? Math.min(away, pace * dt * Math.min(1, away * 1.4 + 0.25)) : 0;
      if (going) {
        at.x += (dx / away) * go;
        at.y += (dy / away) * go;
        at.z += (dz / away) * go;
        walked += go * (move === 'walk' ? 3.4 : move === 'hop' ? 2.7 : 2);
        if (Math.abs(dx) > 0.25) side = Math.sign(dx);
      }
      const speed = going ? Math.min(1, away) : 0,
        // It turns round to look where it goes; those that look at us only turn a little.
        turn = looks ? (side * looks > 0 ? 0.32 * looks : Math.PI + 0.32 * looks) : side * (going ? 0.42 : 0.16);
      yaw += (turn - yaw) * Math.min(1, dt * 4.5);
      let up = 0,
        tip = 0,
        fat = 1,
        spin = 0;
      const beat = mood.dance ? Math.abs(Math.sin(clock * Math.PI * mood.dance)) : 0;
      bend.uClock.value = clock + seed;
      bend.uWave.value = 0;
      bend.uFlap.value = 0;
      bend.uStep.value = 0;
      if (move === 'walk') {
        bend.uStep.value = Math.sin(walked) * 0.34 * speed;
        up = Math.abs(Math.cos(walked)) * 0.1 * speed;
        tip = Math.sin(walked) * 0.035 * speed;
      } else if (move === 'hop') {
        const jump = Math.abs(Math.sin(walked));
        up = jump * 0.75 * speed;
        fat = 1 + (0.5 - jump) * 0.16 * speed;
      } else if (move === 'drive') {
        up = Math.abs(Math.sin(clock * 11)) * 0.035 * (0.3 + speed);
        tip = -0.03 * speed;
      } else if (move === 'swim') {
        bend.uWave.value = 0.16 + 0.2 * speed;
        up = Math.sin(clock * 1.4 + seed) * 0.16;
        tip = clamp(dy, -1, 1) * 0.16 * side * speed;
      } else if (move === 'flutter') {
        bend.uFlap.value = 0.15 + Math.sin(clock * (awake * 9 + 1) + seed) * 0.75;
        up = Math.sin(clock * 2.2 + seed) * 0.24;
      } else if (move === 'sway') tip = Math.sin(clock * 1.3 + seed) * 0.06;
      else {
        up = Math.sin(clock * 1.25 + seed) * 0.24;
        tip = Math.sin(clock * 0.9 + seed) * 0.05 - (move === 'fly' ? speed * 0.07 * side : 0);
        if (move === 'float') bend.uWave.value = 0.05;
      }
      if (mood.dance && awake) {
        up += beat * 0.55;
        tip += Math.sin(clock * Math.PI * mood.dance) * 0.17;
        fat *= 1 + (0.5 - beat) * 0.14;
        spin =
          Math.floor(clock * mood.dance * 0.125 + seed * 0.5) % 2 ? smoothTurn((clock * mood.dance * 0.125 + seed * 0.5) % 1) : 0;
      }
      // Breathing, always: it is alive.
      fat *= 1 + Math.sin(clock * (asleep ? 1.5 : 2.3) + seed) * (0.012 + asleep * 0.025);
      if (trick >= 0) {
        trick += dt / 1.15;
        const t = Math.min(1, trick);
        up += Math.sin(t * Math.PI) * (ground ? 2.1 : 1.2);
        spin += smoothTurn(t);
        fat *= 1 - Math.sin(t * Math.PI * 2) * 0.12;
        if (trick >= 1) {
          trick = -1;
          sound?.('land', friend);
          if (ground)
            stage.burst(new Vector3(at.x, 0.2, at.z), 9, { speed: 3, colours: ['#ffffff', '#ffe9b0'], life: 0.5, up: 0.5 });
        }
      }
      const pop = born < 1 ? 1 + Math.sin(born * Math.PI * 1.5) * 0.18 * (1 - born) : 1,
        grown = Math.max(0.001, born * (2 - born) * pop) * size;
      mesh.scale.set(grown * Math.sqrt(1 / fat), grown * fat, grown * (stage.reduced ? 1 : 0.4 + 0.6 * born));
      mesh.rotation.set(0, yaw + spin * Math.PI * 2, tip + asleep * (ground ? 0.12 : 0.2) * -1, 'YXZ');
      mesh.position.set(at.x, at.y + up * (1 - asleep * 0.8) - (ground ? 0.04 : friend.tall / 2 - 0.4), at.z);
      head.set(at.x, mesh.position.y + friend.tall * 0.82, at.z + 0.5);
      shadow.position.set(at.x, 0.07, at.z + 0.1);
      const near = ground ? 1 - Math.min(0.55, up * 0.3) : Math.max(0, 0.72 - at.y * 0.09);
      shadow.visible = land !== 'sky' && near > 0.05;
      shadow.scale.set(friend.half * 0.82 * near * born, 0.62 * near * born * size, 1);
      return { asleep, going };
    },
    joy: () => joy,
    asleep: () => asleep,
    moving: () => trick >= 0,
  };
  return friend;
}
const smoothTurn = (t) => t * t * (3 - 2 * t);
