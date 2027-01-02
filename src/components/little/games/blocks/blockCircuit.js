// Real circuits. Power comes from a battery, runs along wires, and goes through a button or a sensor only while that
// one is on. Whatever a live wire touches works. Pure.
import { PIECE } from './blockCatalog.js';
import { key, occupied, SIX } from './blockLogic.js';

const GATES = new Set(['switch', 'sensor']);
const LEADS = new Set(['battery', 'wire']);
export const isGate = (k) => GATES.has(k);
const conducts = (b) => Boolean(b && (GATES.has(b.k) || LEADS.has(b.k)));

// On which of its six sides a wire goes on. The seventh: it needs a little foot to stand on.
export function wireForm(blocks, i, used = occupied(blocks)) {
  const b = blocks[i];
  let sides = 0;
  SIX.forEach(([dx, dy, dz], n) => {
    const o = blocks[used.get(key(b.x + dx, b.y + dy, b.z + dz))];
    if (conducts(o) || (o && PIECE[o.k].works)) sides += 2 ** n;
  });
  if (!sides) sides = 3; // by itself it is a short length of cable
  const under = b.y === 0 || used.has(key(b.x, b.y - 1, b.z));
  return sides + (under && !(Math.floor(sides / 8) % 2) ? 64 : 0);
}

// Wires without a battery are no circuit: a button beside them works by itself, as it always did.
export function circuitOf(blocks, used = occupied(blocks)) {
  const beside = (i) =>
    SIX.flatMap(([dx, dy, dz]) => {
      const b = blocks[i],
        j = used.get(key(b.x + dx, b.y + dy, b.z + dz));
      return j === undefined ? [] : [j];
    });
  const parts = new Map(); // wire, battery, button or sensor -> its circuit
  const nets = [];
  blocks.forEach((b, i) => {
    if (!LEADS.has(b.k) || parts.has(i)) return;
    const net = { list: [i], gates: [] };
    parts.set(i, net);
    for (const j of net.list) {
      if (GATES.has(blocks[j].k)) net.gates.push(j);
      for (const n of beside(j))
        if (conducts(blocks[n]) && !parts.has(n)) {
          parts.set(n, net);
          net.list.push(n);
        }
    }
    nets.push(net);
  });
  for (const net of nets.splice(0))
    if (net.list.some((i) => blocks[i].k === 'battery')) nets.push(net);
    else net.list.forEach((i) => parts.delete(i));
  // What the circuit works -> the parts of it that touch this.
  const things = new Map();
  for (const net of nets)
    for (const i of net.list)
      for (const j of beside(i)) if (PIECE[blocks[j].k].works) things.set(j, [...(things.get(j) ?? []), i]);
  return {
    parts,
    things,
    // Everything that has power in it now.
    live(isOn) {
      const all = new Set(blocks.map((_, i) => i).filter((i) => blocks[i].k === 'battery'));
      for (const i of all)
        for (const j of beside(i)) if (LEADS.has(blocks[j].k) || (GATES.has(blocks[j].k) && isOn(j))) all.add(j);
      return all;
    },
  };
}
