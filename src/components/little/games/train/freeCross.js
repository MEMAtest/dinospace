// The level crossing: its barriers, and whoever is waiting to get across the
// road. Nothing here draws.
import { centre } from './freeTrack.js';
import { body } from './freeSim.js';

export const NEAR = 3.3; // how close a train is when the barriers come down
export const EDGE = 0.95; // either end of the road, from the middle of the rails
export const SAFE = 0.76; // no train reaches this far to the side
const STROLL = 0.45, HURRY = 1.7, REST = 1.6, DROP = 2.6;

export const trainNear = (board, sim, cell) => {
  const c = centre(cell);
  return sim.trains.some((train) => body(board, train).some((p) => p.y < 1 && Math.hypot(p.x - c.x, p.z - c.z) < NEAR));
};

// `arm` is 0 with the barrier up and 1 with it down; `p` is how far along the
// road the crosser is, and `way` which way they are going.
export const newCrossing = () => ({ shut: false, arm: 0, p: -EDGE, way: 1, rest: REST });
export function stepCrossing(state, shut, dt) {
  state.shut = shut;
  state.arm = Math.max(0, Math.min(1, state.arm + (shut ? dt : -dt) * DROP));
  const inside = Math.abs(state.p) < SAFE;
  if (shut) {
    // Never caught on the rails: whoever is on them hurries off.
    if (inside) state.p += state.way * HURRY * dt;
  } else if (state.rest > 0) state.rest -= dt;
  else {
    state.p += state.way * STROLL * dt;
    if (state.p * state.way >= EDGE) { state.p = EDGE * state.way; state.way = -state.way; state.rest = REST; }
  }
  return state;
}
