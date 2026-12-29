import { dice } from '../../../../data/dice.js';
// The save of these jobs grows in the same way as in the Big Railway.
import { finishJob, jobSave } from '../../railway/jobs/jobPlan.js';

// The nine things to do in Car Town: what happens in each. Pure.
// engine: put the parts back, and it runs. energy: petrol, diesel or a plug, and how much. wash: water, soap, brush, and dry again.
// tyres: nuts off, the wheel that fits, nuts on. signs: which sign belongs here? digger: load the lorry with the right amount.
// bus: who gets on and off, and how many are there now? ramp: how steep, so that the car rolls to the flag? parking: make room for his car.
export { finishJob, jobSave };
export const JOB_KINDS = Object.freeze(['engine', 'energy', 'wash', 'tyres', 'signs', 'digger', 'bus', 'ramp', 'parking']);
export const ROUNDS = 3;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

// ---- engine ----------------------------------------------------------------------------------------------------------
export const PARTS = Object.freeze(['battery', 'oil', 'plug', 'fan', 'belt', 'filter']);
const engine = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const many = little ? 2 + Math.min(1, r) + (level > 1) : 3 + Math.min(2, r + (level > 0)),
      need = roll.mix([...PARTS]).slice(0, many),
      rest = PARTS.filter((id) => !need.includes(id));
    // The big one finds things on the bench that he does not need.
    return { need, bench: roll.mix([...need, ...roll.mix(rest).slice(0, little ? 0 : 1)]), show: little || (!level && !r) };
  });

// ---- energy ----------------------------------------------------------------------------------------------------------
export const PUMPS = Object.freeze(['petrol', 'diesel', 'plug']);
const DRINKS = { petrol: ['mini', 'sports', 'icecream'], diesel: ['jeep', 'tractor'], plug: ['electric'] };
const energy = ({ little, level, roll }) => {
  const order = roll.mix([...PUMPS]);
  return times(ROUNDS, (r) => {
    const wants = order[r],
      full = little ? 3 + level : 6 + level * 2 + r,
      had = little ? 0 : 1 + roll.below(full - 3),
      pumps = little && !level && !r ? PUMPS.filter((id) => id === wants || id === order[(r + 1) % 3]) : [...PUMPS];
    return { wants, car: roll.one(DRINKS[wants]), full, had, pumps };
  });
};

// ---- wash ------------------------------------------------------------------------------------------------------------
export const WASH_ORDER = Object.freeze(['water', 'soap', 'brush', 'dry']);
const wash = ({ little, level, roll }) =>
  times(ROUNDS, (r) => ({
    car: roll.mix(['mini', 'jeep', 'sports', 'tractor', 'icecream'])[r],
    spots: little ? 3 + Math.min(2, level + (r > 1)) : 5 + level,
    tools: little && !r ? [...WASH_ORDER] : roll.mix([...WASH_ORDER]),
    show: little,
  }));

// ---- tyres -----------------------------------------------------------------------------------------------------------
export const SIZES = Object.freeze([0.8, 1.05, 1.3, 1.55]);
const tyres = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const nuts = little ? 3 + Math.min(2, level + (r > 1)) : 5 + (level > 0),
      size = roll.below(little ? 3 : 4),
      sizes = little ? [0, 1, 2] : [0, 1, 2, 3],
      step = little ? 1 : [1, 2, 2, 5, 10][Math.min(4, level + r)],
      first = little ? 1 : step === 1 ? 1 + roll.below(6) : step;
    // Each nut has a number. They come off in order: one, two, three, or in steps of two, five or ten.
    return { nuts: roll.mix(times(nuts, (i) => first + i * step)), size, sizes: roll.mix(sizes) };
  });

// ---- signs -----------------------------------------------------------------------------------------------------------
export const SIGNS = Object.freeze(['cow', 'children', 'round', 'works', 'ice', 'stop', 'hill', 'bridge']);
const signs = ({ little, level, roll }) => {
  const all = roll.mix(little ? SIGNS.slice(0, level ? 6 : 5) : [...SIGNS]);
  return times(ROUNDS, (r) => {
    const right = all[r],
      many = little ? 2 + Math.min(1, level + (r > 0)) : 3 + (level > 0);
    return { right, cards: roll.mix([right, ...roll.mix(all.filter((id) => id !== right)).slice(0, many - 1)]) };
  });
};

// ---- digger ----------------------------------------------------------------------------------------------------------
const digger = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    if (little) return { want: 3 + r + level, scoops: [1], had: 0 };
    // Buckets of different sizes: together they must make the number, not more.
    const scoops = [[1, 2, 5], [1, 3, 5], [2, 3, 5]][level], // prettier-ignore
      low = [8, 11, 14][r] + level * 2;
    let want = low + roll.below(4);
    if (!level) want = Math.max(6, want - 1);
    return { want, scoops, had: 0 };
  });
// Can the lorry still be filled exactly?
export const canFill = (rest, scoops) => rest === 0 || scoops.some((n) => n <= rest && canFill(rest - n, scoops));

// ---- bus -------------------------------------------------------------------------------------------------------------
const bus = ({ little, level, roll }) => {
  let on = little ? 0 : 1 + roll.below(3);
  return times(ROUNDS, (r) => {
    const top = little ? 5 : 10,
      off = r && on > 1 ? 1 + roll.below(Math.min(little ? 1 : 3, on - 1)) : 0,
      up = Math.max(1, Math.min(top - (on - off), (little ? 1 : 2) + roll.below(little ? 2 + (level > 0) : 3 + level))),
      had = on,
      now = on - off + up,
      near = roll.mix(times(top + 2, (i) => i).filter((n) => n !== now && Math.abs(n - now) < 4 && n > 0)).slice(0, little ? 1 + (level > 0) : 3); // prettier-ignore
    on = now;
    return { had, off, up, now, cards: [now, ...near].sort((a, b) => a - b) };
  });
};

// ---- ramp ------------------------------------------------------------------------------------------------------------
export const GROUNDS = Object.freeze({ road: 1, grass: 0.6, ice: 1.5 });
// How far a car rolls from a ramp that is so many blocks high.
export const rollOf = (high, floor) => (1.4 + high * 1.5) * GROUNDS[floor];
const ramp = ({ little, level, roll }) => {
  const floors = little ? ['road', 'road', level ? 'ice' : 'road'] : roll.mix(['road', 'grass', 'ice']);
  let last = 0;
  return times(ROUNDS, (r) => {
    const most = little ? 3 : 5,
      high = roll.one(times(most, (i) => i + 1).filter((n) => n !== last));
    last = high;
    return { floor: floors[r], high, most, start: roll.one(times(most, (i) => i + 1).filter((n) => n !== high)) };
  });
};

// ---- parking ---------------------------------------------------------------------------------------------------------
// A yard of `n` by `n` places. `cars`: [{ x, y, long, flat }]; the first one is his, and its way out is to the right.
// A touch lets a car roll as far as it can: forward first, and back when there is no room.
export function slide(n, cars, i) {
  const full = (x, y) => cars.some((one, j) => j !== i && Array.from({ length: one.long }, (_, q) => [one.x + (one.flat ? q : 0), one.y + (one.flat ? 0 : q)]).some(([a, b]) => a === x && b === y)), // prettier-ignore
    { x, y, long, flat } = cars[i],
    [dx, dy] = flat ? [1, 0] : [0, 1];
  let on = 0,
    back = 0;
  while (on < n) {
    const [a, b] = [x + dx * (long + on), y + dy * (long + on)];
    if (a >= n || b >= n || full(a, b)) break;
    on += 1;
  }
  while (!on && back < n) {
    const [a, b] = [x - dx * (back + 1), y - dy * (back + 1)];
    if (a < 0 || b < 0 || full(a, b)) break;
    back += 1;
  }
  const by = on || -back;
  return by ? cars.map((one, j) => (j === i ? { ...one, x: x + dx * by, y: y + dy * by } : one)) : null;
}
export const isOut = (n, [me]) => me.x + me.long === n;
// The shortest way out: which cars to touch, one after the other.
export function wayOut(n, cars, deep = 12) {
  const key = (list) => list.map(({ x, y }) => `${x}${y}`).join(),
    seen = new Set([key(cars)]);
  let open = [{ cars, touch: [] }];
  for (let go = 0; open.length && go <= deep; go += 1) {
    const next = [];
    for (const one of open) {
      if (isOut(n, one.cars)) return one.touch;
      one.cars.forEach((_, i) => {
        const made = slide(n, one.cars, i);
        if (!made || seen.has(key(made))) return;
        seen.add(key(made));
        next.push({ cars: made, touch: [...one.touch, i] });
      });
    }
    open = next;
  }
  return null;
}
const parking = ({ little, level, roll }) =>
  times(ROUNDS, (r) => {
    const n = little ? 4 : 5,
      want = little ? 2 + Math.min(1, level + (r > 1 ? 1 : 0)) : Math.min(5, 3 + level + (r > 0)),
      many = little ? 2 + Math.min(2, r + level) : 5 + Math.min(1, level);
    let best = null;
    // The hardest one of some tries: he does not wait for a perfect one.
    for (let go = 0; !best || (best.touch < want && go < 24); go += 1) {
      const cars = [{ x: 0, y: 1 + roll.below(n - 2), long: 2, flat: true }],
        used = new Set([0, 1].map((x) => `${x},${cars[0].y}`));
      for (let put = 0; put < 60 && cars.length < many + 1; put += 1) {
        const flat = roll.next() < 0.35,
          long = !little && roll.next() < 0.3 ? 3 : 2,
          x = roll.below(flat ? n - long + 1 : n),
          y = roll.below(flat ? n : n - long + 1),
          cells = times(long, (q) => `${x + (flat ? q : 0)},${y + (flat ? 0 : q)}`);
        if ((flat && y === cars[0].y) || cells.some((id) => used.has(id))) continue;
        cells.forEach((id) => used.add(id));
        cars.push({ x, y, long, flat });
      }
      const touch = wayOut(n, cars, want);
      if (touch && touch.length >= (little ? 2 : 3) && touch.length > (best?.touch ?? 0)) best = { n, cars, touch: touch.length };
    }
    return { n, cars: best.cars };
  });

const MAKE = { engine, energy, wash, tyres, signs, digger, bus, ramp, parking };
export function planJob(kind, { little, level, seed }) {
  return { kind, little, level, rounds: MAKE[kind]({ little, level, roll: dice(seed) }) };
}
