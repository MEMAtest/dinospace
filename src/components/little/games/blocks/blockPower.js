// What is switched on while it is alive: buttons, sensors, circuits, and everything that they work.
import { PIECE } from './blockCatalog.js';
import { circuitOf, isGate } from './blockCircuit.js';
import { POP } from './blockPop.js';
import { wires } from './blockSwitch.js';

const STARTS_ON = new Set(['door', 'hinge', 'motor', 'pulley', 'belt']); // unless a button, a sensor or a circuit works it
const NEAR = 1.9, // how close somebody has to come to a sensor
  LOOKS = 0.15, // seconds between two looks of a sensor
  WAVED = 2.5; // seconds it stays on when he taps it

// `lead(i)`: the one hinge, motor or belt that works whatever moves with block i.
// `near(block, far)`: is somebody, or something that goes, that close to it?  `onRing(i)` hears every bell.
export function createPower(blocks, lead, { near, launch, onRing }) {
  const circuit = circuitOf(blocks),
    once = (list) => [...new Set(list.map(lead))],
    links = new Map([...wires(blocks, circuit)].map(([i, all]) => [i, once(all)])),
    fed = new Map(); // what a circuit works -> the parts of it that touch this
  for (const [i, parts] of circuit.things) fed.set(lead(i), [...(fed.get(lead(i)) ?? []), ...parts]);
  const linked = new Set([...links.values()].flat()),
    worked = (i) => linked.has(i) || fed.has(i),
    sensors = blocks.map((_, i) => i).filter((i) => blocks[i].k === 'sensor'),
    state = new Map();
  let live = new Set(),
    clock = 0,
    look = 0;
  blocks.forEach((b, i) => {
    if (isGate(b.k) || PIECE[b.k].works)
      state.set(i, { on: STARTS_ON.has(PIECE[b.k].works) && !worked(i), amount: 0, touched: worked(i) });
  });
  const begin = (i) => {
    const { works } = PIECE[blocks[i].k];
    if (works === 'jet') launch(i);
    if (works !== 'pop') return;
    state.get(i).since = clock;
    if (blocks[i].k === 'bell') onRing?.(i);
  };
  const set = (i, on) => {
    const one = state.get(i);
    if (one.on === on) return false;
    one.on = one.lamp = on;
    one.touched = true;
    if (on) begin(i);
    return true;
  };
  // The power finds its way again. Returns what has changed.
  const flow = () => {
    live = circuit.live((i) => state.get(i).on);
    return [...fed].filter(([i, parts]) => set(i, parts.some((j) => live.has(j)))).map(([i]) => i); // prettier-ignore
  };
  // A sensor goes on or off.
  const sense = (i, on) => {
    state.get(i).on = on;
    if (circuit.parts.has(i)) flow();
    else for (const j of links.get(i)) set(j, on);
  };
  // The button or sensor that has the say over block i in its circuit.
  const gateOf = (i) => fed.get(i) && circuit.parts.get(fed.get(i)[0]).gates.find((g) => blocks[g].k === 'switch');
  flow();

  return {
    state,
    links,
    wired: (i) => linked.has(i) || fed.has(i),
    gateOf,
    isLive: (i) => live.has(i),
    inCircuit: (i) => circuit.parts.has(i),
    // He pressed block i, a button or a sensor. Returns everything that it worked, or null when it is something else.
    press(i) {
      const { k } = blocks[i],
        one = state.get(i);
      if (k === 'sensor') {
        one.until = clock + WAVED;
        sense(i, true);
        return links.get(i) ?? [...fed.keys()].filter((j) => live.has(i) && state.get(j).on);
      }
      if (k !== 'switch') return null;
      one.pushed = 1;
      if (!circuit.parts.has(i)) return null;
      one.on = !one.on;
      return flow();
    },
    begin,
    step(dt) {
      clock += dt;
      look -= dt;
      if (look < 0) {
        look = LOOKS;
        for (const i of sensors) {
          const one = state.get(i),
            on = (one.until ?? 0) > clock || near(blocks[i], NEAR);
          if (on !== one.on) sense(i, on);
        }
      }
      for (const one of state.values()) {
        one.amount += (Number(one.on) - one.amount) * Math.min(1, dt * 7);
        if (one.pushed) one.pushed = Math.max(0, one.pushed - dt * 3);
      }
    },
    popOf(i) {
      const { since } = state.get(i);
      return since !== undefined && clock - since < POP ? clock - since : undefined;
    },
  };
}
