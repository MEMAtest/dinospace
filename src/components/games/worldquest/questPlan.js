// World Quest: where the crew can go, who needs help and what happens there.
// Everything here is plain data and rules; the drawing lives elsewhere.

export const PLACES = Object.freeze({
  ocean: { id: 'ocean', ride: 'sub', name: 'Ocean', half: [27, 30], start: [-4, -3.4] },
  savanna: { id: 'savanna', ride: 'truck', name: 'Savanna', half: [27, 13], start: [-17, 5] },
  egypt: { id: 'egypt', ride: 'buggy', name: 'Egypt', half: [27, 13], start: [-17, 5] },
});
export const PLACE_IDS = Object.freeze(Object.keys(PLACES));

// The sea bed: a bright shelf on the left, falling away into the dark.
export const seaFloor = (x) => { const t = Math.min(1, Math.max(0, (x + 9) / 21)); return -9.5 - 17.5 * (t * t * (3 - 2 * t)); };

// A step is one thing to do. `at` lists a few spots, so another visit differs.
// find    drive to somebody (or a buried thing)
// gather  drive over each one         photo   drive close to each one
// rub     slide a finger over it      pump    tap to fill the waterhole
// pick    drag the right thing over   order   oldest first
// lead    somebody follows you home   ask     one question about what he saw
const list = [
  // ---- the ocean -------------------------------------------------------------
  { id: 'turtle', place: 'ocean', who: 'turtle', pin: [-8, 72], sea: 'indian', steps: [
    { do: 'find', who: 'turtle', at: [[9, -6], [-14, -5.4], [15, -8]] },
    { do: 'rub', who: 'turtle', kind: 'net', n: [5, 7, 9] },
    { do: 'lead', who: 'turtle', to: [[1, -1.1], [-6, -1.1], [6, -1.1]] },
    { do: 'pick', who: 'turtle', right: 'seagrass', wrong: ['cupcake', 'can'] },
    { do: 'ask', q: 'air' }] },
  { id: 'whale', place: 'ocean', who: 'whale', pin: [-58, -28], sea: 'southern', steps: [
    { do: 'find', who: 'whale', at: [[-15, -5.6], [12, -12], [3, -11]] },
    { do: 'pick', who: 'whale', right: 'milk', wrong: ['grass', 'cupcake'] },
    { do: 'lead', who: 'whale', to: [[13, -9], [-12, -5], [-13, -5]], family: 'whale' },
    { do: 'ask', q: 'mammal' }] },
  { id: 'crab', place: 'ocean', who: 'crab', pin: [32, -38], sea: 'atlantic', steps: [
    { do: 'find', who: 'crab', at: [[-15, 'floor'], [-19, 'floor'], [-10, 'floor']] },
    { do: 'gather', what: ['shellS', 'shellL', 'shellM'], n: [3, 3, 3], near: 12 },
    { do: 'pick', who: 'crab', right: 'shellM', wrong: ['shellS', 'shellL'], together: true },
    { do: 'ask', q: 'shell' }] },
  { id: 'deep', place: 'ocean', who: 'angler', pin: [11, 142], sea: 'pacific', steps: [
    { do: 'find', who: 'sealamp', at: [[15, 'floor'], [20, 'floor'], [17, 'floor']] },
    { do: 'pump', who: 'sealamp', kind: 'lamp', n: [4, 5, 6] },
    { do: 'photo', who: ['jelly', 'angler', 'squid'], at: [[[4, -15], [20, -17], [11, -20.5]], [[22, -15], [7, -18.4], [15, -20]], [[13, -14], [22, -21], [6, -17]]] },
    { do: 'ask', q: 'dark' }] },
  { id: 'reef', place: 'ocean', who: 'clownfish', pin: [-17, 150], sea: 'pacific', steps: [
    { do: 'gather', what: ['bottle', 'can', 'bag', 'bottle', 'bag', 'can', 'bottle'], n: [4, 5, 7], near: 15, leave: ['jelly', 'bluefish'] },
    { do: 'find', who: 'clownfish', at: [[4, -9], [7, -12], [2, -8]] },
    { do: 'lead', who: 'clownfish', to: [[-14, -8.2], [-18, -8.2], [-11, -8.2]], family: 'anemone' },
    { do: 'ask', q: 'coral' }] },
  // ---- the savanna -----------------------------------------------------------
  { id: 'elephant', place: 'savanna', who: 'calf', pin: [-2.5, 37], steps: [
    { do: 'find', who: 'calf', tracks: 'elephant', at: [[9, -7], [10, 7], [2, -9]], others: [['zebra', [8, 6], [9, -7], [12, 5]], ['ostrich', [-3, -9], [-2, -9], [4, 9]]] },
    { do: 'rub', who: 'calf', kind: 'mud', n: [6, 8, 10] },
    { do: 'lead', who: 'calf', to: [[20, 1], [21, -3], [18, 3]], family: 'elephant' },
    { do: 'ask', q: 'trunk' }] },
  { id: 'giraffe', place: 'savanna', who: 'giraffe', pin: [-3, 35], steps: [
    { do: 'gather', what: ['leaves', 'leaves', 'leaves', 'leaves', 'leaves'], n: [3, 4, 5], near: 13 },
    { do: 'find', who: 'giraffe', tracks: 'giraffe', at: [[12, 5], [11, -7], [5, 8]], others: [['elephant', [10, -7], [4, 8], [13, -5]], ['lion', [-1, -9], [-2, -9], [2, -9]]] },
    { do: 'pick', who: 'giraffe', right: 'leaves', wrong: ['meat', 'cupcake'] },
    { do: 'ask', q: 'tall' }] },
  { id: 'lion', place: 'savanna', who: 'cub', pin: [-1.5, 35.5], steps: [
    { do: 'find', who: 'cub', tracks: 'lion', at: [[5, 8], [12, -6], [11, 6]], others: [['giraffe', [11, -5], [2, 8], [5, -9]], ['zebra', [-2, -8], [-3, -9], [-3, 9]]] },
    { do: 'rub', who: 'cub', kind: 'thorn', n: [3, 4, 5] },
    { do: 'pick', who: 'cub', right: 'meat', wrong: ['grass', 'leaves'] },
    { do: 'lead', who: 'cub', to: [[20, -5], [20, 4], [21, -4]], family: 'lioness' },
    { do: 'ask', q: 'meat' }] },
  { id: 'zebra', place: 'savanna', who: 'zebra', pin: [-4, 36.5], steps: [
    { do: 'find', who: 'waterhole', at: [[13, -2], [13, -2], [13, -2]] },
    { do: 'rub', who: 'waterhole', kind: 'dig', n: [8, 10, 12] },
    { do: 'pump', who: 'pump', kind: 'water', n: [5, 6, 8] },
    { do: 'count', who: 'zebra', n: [[3, 4], [4, 5, 3], [6, 5, 7]] },
    { do: 'ask', q: 'water' }] },
  { id: 'ostrich', place: 'savanna', who: 'ostrich', pin: [-2, 38], steps: [
    { do: 'find', who: 'ostrich', tracks: 'ostrich', at: [[9, -6], [11, 6], [6, -9]], others: [['elephant', [11, 6], [8, -8], [12, 4]], ['lion', [-2, -9], [0, 9], [-3, 9]]] },
    { do: 'gather', what: ['egg', 'egg', 'egg', 'egg', 'egg', 'egg'], n: [3, 4, 6], near: 14 },
    { do: 'lead', who: null, to: [[9, -6], [11, 6], [6, -9]], family: 'nest' },
    { do: 'ask', q: 'bird' }] },
  // ---- Egypt, long ago ---------------------------------------------------------
  { id: 'lamp', place: 'egypt', who: 'oillamp', pin: [26, 32], steps: [
    { do: 'find', who: 'mound', at: [[8, -5], [10, 6], [2, -8]] },
    { do: 'rub', who: 'oillamp', kind: 'sand', n: [12, 15, 18] },
    { do: 'pick', who: 'pip', right: 'uselight', wrong: ['useeat', 'usewear'] },
    { do: 'order', items: ['oillamp', 'candle', 'bulb'] },
    { do: 'ask', q: 'brush' }] },
  { id: 'camel', place: 'egypt', who: 'camel', pin: [27.5, 30], steps: [
    { do: 'find', who: 'camel', tracks: 'camel', at: [[6, -7], [9, 6], [3, 8]], others: [['fennec', [8, 6], [5, -8], [10, -4]]] },
    { do: 'rub', who: 'camel', kind: 'sand', n: [10, 13, 16], light: true },
    { do: 'lead', who: 'camel', to: [[19, -2], [19, -2], [19, -2]], family: 'camel' },
    { do: 'ask', q: 'desert' }] },
  { id: 'pot', place: 'egypt', who: 'pot', pin: [24.5, 32.5], steps: [
    { do: 'find', who: 'mound', at: [[11, 5], [3, -8], [12, -6]] },
    { do: 'rub', who: 'brokenpot', kind: 'sand', n: [12, 15, 18] },
    { do: 'fit', who: 'brokenpot', whole: 'pot', shapes: ['round', 'square', 'three', 'moon'], n: [2, 3, 4] },
    { do: 'pick', who: 'pip', right: 'usewater', wrong: ['usekick', 'usewear'] },
    { do: 'ask', q: 'clay' }] },
  { id: 'scroll', place: 'egypt', who: 'scroll', pin: [25.7, 32.6], steps: [
    { do: 'find', who: 'mound', at: [[4, 8], [12, -5], [9, 6]] },
    { do: 'rub', who: 'scroll', kind: 'sand', n: [12, 15, 18] },
    { do: 'pick', who: 'pip', right: 'reeds', wrong: ['stone', 'cupcake'] },
    { do: 'order', items: ['scroll', 'book', 'tablet'] },
    { do: 'ask', q: 'writing' }] },
  { id: 'toy', place: 'egypt', who: 'toyhorse', pin: [29.5, 31], steps: [
    { do: 'find', who: 'mound', at: [[12, -4], [5, 8], [10, -7]] },
    { do: 'rub', who: 'toyhorse', kind: 'sand', n: [12, 15, 18] },
    { do: 'order', items: ['toyhorse', 'teddy', 'robot'] },
    { do: 'ask', q: 'past' }] },
];
export const MISSIONS = Object.freeze(Object.fromEntries(list.map((one) => [one.id, Object.freeze(one)])));
export const missionsIn = (place) => list.filter((one) => one.place === place);

// Questions: the right picture first. They come back later in other places.
export const QUESTIONS = Object.freeze({
  air: ['turtle', 'clownfish', 'crab'], mammal: ['whale', 'bluefish', 'crab'], shell: ['shell', 'can', 'nest'], dark: ['sealamp', 'cupcake', 'hat'], coral: ['coral', 'bottle', 'stone'],
  trunk: ['elephant', 'zebra', 'ostrich'], tall: ['giraffe', 'zebra', 'lion'], meat: ['lion', 'giraffe', 'zebra'], water: ['water', 'ball', 'hat'], bird: ['ostrich', 'lion', 'elephant'],
  brush: ['brush', 'digger', 'hammer'], desert: ['camel', 'whale', 'turtle'], clay: ['pot', 'book', 'teddy'], writing: ['scroll', 'tablet', 'book'], past: ['toyhorse', 'robot', 'teddy'],
});
// Three pictures for the report, one for each thing he found out.
export const FINDS = Object.freeze({
  turtle: ['turtle', 'seagrass', 'net'], whale: ['whale', 'milk', 'whale'], crab: ['hermit', 'shellL', 'shellM'], deep: ['sealamp', 'jelly', 'angler'], reef: ['coral', 'clownfish', 'bottle'],
  elephant: ['elephant', 'calf', 'print-elephant'], giraffe: ['giraffe', 'acacia', 'leaves'], lion: ['meat', 'cub', 'lioness'], zebra: ['water', 'zebra', 'waterhole'], ostrich: ['ostrich', 'ostrich', 'egg'],
  lamp: ['oillamp', 'scroll', 'brush'], camel: ['camel', 'camel', 'camel'], pot: ['pot', 'water', 'pot'], scroll: ['scroll', 'reeds', 'scroll'], toy: ['toyhorse', 'robot', 'teddy'],
});
// What stands in his museum afterwards.
export const KEEP = Object.freeze({ turtle: 'turtle', whale: 'whale', crab: 'hermit', deep: 'angler', reef: 'coral', elephant: 'elephant', giraffe: 'giraffe', lion: 'lion', zebra: 'zebra', ostrich: 'ostrich', lamp: 'oillamp', camel: 'camel', pot: 'pot', scroll: 'scroll', toy: 'toyhorse' });
export const homeOf = (q) => list.find(({ steps }) => steps.some((step) => step.q === q)).id;

const pick = (options, visit) => options[visit % options.length];
const mix = (items, seed) => { const out = [...items]; let s = seed * 7919 + 13; for (let i = out.length - 1; i > 0; i -= 1) { s = (s * 1103515245 + 12345) % 2147483648; const j = Math.floor(s / 2147483648 * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
export const shuffled = mix;

export const askStep = (q, level, seed, again = false) => ({ do: 'ask', q, right: QUESTIONS[q][0], options: mix(QUESTIONS[q].slice(0, level ? 3 : 2), seed), again });

// Turns a mission into exactly what will happen on this visit.
export function plan(id, { level = 0, visit = 0, review = null } = {}) {
  const mission = MISSIONS[id], size = Math.min(2, Math.max(0, level)), seed = visit * 31 + id.length * 7 + id.charCodeAt(0);
  const spot = (at) => { const [x, y] = pick(at, visit); return [x, y === 'floor' ? seaFloor(x) + 0.05 : y]; };
  const steps = mission.steps.map((step, i) => {
    const s = seed + i * 5;
    if (step.do === 'find') return { ...step, at: spot(step.at), others: (step.others ?? []).slice(0, size ? 2 : 1).map(([who, ...spots]) => ({ who, at: pick(spots, visit) })) };
    if (step.do === 'gather') return { ...step, what: step.what.slice(0, step.n[size]), leave: step.leave ?? [] };
    if (step.do === 'rub' || step.do === 'pump') return { ...step, n: step.n[size] };
    if (step.do === 'pick') return { ...step, options: mix([step.right, ...(step.together || size ? step.wrong : step.wrong.slice(0, 1))], s) };
    if (step.do === 'fit') { const shapes = step.shapes.slice(0, step.n[size]); return { ...step, shapes: mix(shapes, s), options: mix(shapes.length < 3 ? step.shapes.slice(0, 3) : shapes, s + 1) }; }
    if (step.do === 'photo') return { ...step, spots: step.who.map((who, n) => ({ who, at: pick(step.at, visit)[n] })) };
    if (step.do === 'count') { const options = step.n[size]; return { ...step, n: options[visit % options.length], options: [...options].sort((a, b) => a - b) }; }
    if (step.do === 'order') return { ...step, options: mix(step.items, s).some((item, n) => item !== step.items[n]) ? mix(step.items, s) : [...step.items].reverse() };
    if (step.do === 'lead') return { ...step, to: spot(step.to) };
    return askStep(step.q, size, s);
  });
  if (review) steps.push(askStep(review, size, seed + 99, true));
  return { id, place: mission.place, who: mission.who, visit, level: size, seed, time: mission.place === 'ocean' ? 'day' : ['day', 'sunset', 'day', 'night'][visit % 4], steps };
}

// Where the lost things lie: spread out, near the start, and never in a heap.
export function scatter(place, n, near, seed, avoid = []) {
  const { half: [w], start: [sx, sy] } = PLACES[place], out = []; let s = seed * 9301 + 49297;
  const random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  for (let gap = 5; out.length < n; gap *= 0.94) for (let i = 0; i < 30 && out.length < n; i += 1) {
    const x = Math.max(3 - w, Math.min(w - 3, (place === 'ocean' ? -8 : sx + near * 0.75) + (random() * 2 - 1) * near)), top = place === 'ocean' ? Math.max(seaFloor(x) + 1.3, -14) : -8.5, y = place === 'ocean' ? top + random() * (-3 - top) : top + random() * 17;
    if ([...out, ...avoid, [sx, sy]].every(([a, b]) => Math.hypot(a - x, b - y) > gap)) out.push([x, y]);
  }
  return out;
}
