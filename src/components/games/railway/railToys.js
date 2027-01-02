import { dice } from '../../../data/dice.js';
import { newSeed } from '../../../data/luck.js';
import { makeSurprises } from '../surprises/makeSurprises.js';
import { BESIDE, pickKinds } from '../surprises/surpriseList.js';
import { GROUND, clearOf, heightAt, inTheWay } from './railLand.js';
import { LINE_IDS, MAP, STOPS, bridgeAt, inTunnel, spot, stopAt } from './railMap.js';

const STEP = 34, // so far apart they stand
  OUT = 5.2; // from the middle of the line
// Where toys can stand beside the lines: on flat grass, not at a stop, a bridge, a road or a house.
export function toySpots(seed, taken) {
  const { next, below } = dice(seed),
    out = [];
  for (const line of LINE_IDS.filter((id) => id !== 'sky'))
    for (let s = 10 + next() * 10; s < MAP[line].long - 8; s += STEP * (0.8 + next() * 0.4)) {
      if (bridgeAt(line, s, 8) || inTunnel(line, s, 8)) continue;
      if (STOPS.some((stop) => stop.line === line && Math.abs(stopAt(stop) - s) < 17)) continue;
      const side = below(2) ? 1 : -1;
      for (const way of [side, -side]) {
        const p = spot(line, s, way * OUT),
          y = heightAt(p.x, p.z),
          flat = [-2, 2].every((d) => Math.abs(heightAt(p.x + d, p.z) - y) < 0.5 && Math.abs(heightAt(p.x, p.z + d) - y) < 0.5);
        if (!flat || y < GROUND - 0.2 || clearOf(p.x, p.z) < 4.4 || inTheWay(p)) continue;
        if (taken.some(([a, b, r]) => Math.hypot(a - p.x, b - p.z) < r + 2.4)) continue;
        if (out.some((one) => Math.hypot(one.x - p.x, one.z - p.z) < 16)) continue;
        out.push({ line, s, x: p.x, y, z: p.z, turn: Math.atan2(-p.dz, p.dx), reach: 0.6, seed: 1 + below(9999) });
        break;
      }
    }
  return out;
}
// Toys beside the railway. They are somewhere else every time, and wake when the train comes by.
export function makeRailToys(stage, taken, on) {
  const surprises = makeSurprises(stage, { big: 0.85, floor: heightAt, on });
  let laid = false;
  return {
    tick(dt, clock, way, speed) {
      // When he sets off for the first time.
      if (!laid && speed > 0) {
        laid = true;
        const seed = newSeed(),
          spots = toySpots(seed, taken);
        let kinds = [];
        while (kinds.length < spots.length)
          kinds = [...kinds, ...pickKinds(seed + kinds.length, BESIDE.length, kinds.slice(-3), BESIDE)];
        surprises.lay(spots.map((one, i) => ({ ...one, id: kinds[i] })));
      }
      surprises.tick(dt, clock, { x: way.x, z: way.z, turn: 0, fast: speed }, true);
    },
    spots: surprises.spots,
  };
}
