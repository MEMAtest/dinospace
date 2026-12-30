// World Quest for the youngest explorer: drive there, help, take a sticker.
// Two or three steps, nothing to read, and no answer that can be wrong.
// The steps work as they do in questPlan.js, with one more:
// tap     tap each animal once, and count them out loud
import { FAR_LITTLE } from './farPlan.js';

const list = [
  { id: 'turtle', place: 'ocean', who: 'turtle', pin: [-8, 72], steps: [
    { do: 'find', who: 'turtle', at: [[7, -6], [-13, -5.4], [9, -7]] },
    { do: 'rub', who: 'turtle', kind: 'net', n: 5 },
    { do: 'lead', who: 'turtle', to: [[1, -1.1], [-6, -1.1], [2, -1.1]] }] },
  { id: 'whale', place: 'ocean', who: 'whale', pin: [-58, -28], steps: [
    { do: 'find', who: 'whale', at: [[-14, -5.6], [7, -8], [4, -9]] },
    { do: 'pick', who: 'whale', right: 'milk' },
    { do: 'lead', who: 'whale', to: [[2, -7], [-8, -5], [-9, -5]], family: 'whale' }] },
  { id: 'fish', place: 'ocean', who: 'clownfish', pin: [-17, 150], steps: [
    { do: 'gather', what: ['bottle', 'can', 'bag'], near: 9 },
    { do: 'find', who: 'clownfish', at: [[4, -8], [5, -9], [2, -7]] },
    { do: 'lead', who: 'clownfish', to: [[-11, -8.2], [-10, -8.2], [-12, -8.2]], family: 'anemone' }] },
  { id: 'elephant', place: 'savanna', who: 'calf', pin: [-2.5, 37], steps: [
    { do: 'find', who: 'calf', at: [[-1, -4], [0, 6], [2, -5]] },
    { do: 'rub', who: 'calf', kind: 'mud', n: 8 },
    { do: 'lead', who: 'calf', to: [[13, 1], [14, -3], [13, 3]], family: 'elephant' }] },
  { id: 'giraffe', place: 'savanna', who: 'giraffe', pin: [-3, 35], steps: [
    { do: 'gather', what: ['leaves', 'leaves', 'leaves'], near: 9 },
    { do: 'find', who: 'giraffe', at: [[5, 3], [4, -5], [6, 5]] },
    { do: 'pick', who: 'giraffe', right: 'leaves' }] },
  { id: 'lion', place: 'savanna', who: 'cub', pin: [-1.5, 35.5], steps: [
    { do: 'find', who: 'cub', at: [[0, 6], [2, -4], [1, 5]] },
    { do: 'rub', who: 'cub', kind: 'thorn', n: 4 },
    { do: 'lead', who: 'cub', to: [[13, -4], [13, 3], [14, -3]], family: 'lioness' }] },
  { id: 'camel', place: 'egypt', who: 'camel', pin: [27.5, 30], steps: [
    { do: 'find', who: 'camel', at: [[-1, -4], [1, 5], [0, 6]] },
    { do: 'rub', who: 'camel', kind: 'sand', n: 9, light: true },
    { do: 'lead', who: 'camel', to: [[17, -2], [17, -2], [17, -2]], family: 'camel' }] },
  { id: 'fennec', place: 'egypt', who: 'fennec', pin: [25, 26], steps: [
    { do: 'find', who: 'fennec', at: [[2, 4], [3, -4], [4, 5]] },
    { do: 'pick', who: 'fennec', right: 'beetle' },
    { do: 'tap', who: 'fennec', near: 'fennec' }] },
  { id: 'toy', place: 'egypt', who: 'toyhorse', pin: [29.5, 31], steps: [
    { do: 'find', who: 'mound', at: [[3, -4], [2, 6], [4, -5]] },
    { do: 'rub', who: 'toyhorse', kind: 'sand', n: 9 }] },
  { id: 'chick', place: 'antarctica', who: 'chick', pin: [-75, -27], steps: [
    { do: 'find', who: 'chick', at: [[0, -4], [2, 5], [1, 6]] },
    { do: 'rub', who: 'chick', kind: 'snow', n: 9 },
    { do: 'lead', who: 'chick', to: [[13, 1], [13, -4], [13, 3]], family: 'emperor' }] },
  { id: 'seal', place: 'antarctica', who: 'seal', pin: [-74, 60], steps: [
    { do: 'gather', what: ['bluefish', 'bluefish', 'bluefish'], near: 9 },
    { do: 'find', who: 'seal', at: [[5, 3], [4, -5], [6, 4]] },
    { do: 'pick', who: 'seal', right: 'bluefish' }] },
  { id: 'penguins', place: 'antarctica', who: 'emperor', pin: [-70, 12], steps: [
    { do: 'find', who: 'icehole', at: [[6, -2], [6, -2], [6, -2]] },
    { do: 'rub', who: 'icehole', kind: 'lid', n: 8 },
    { do: 'tap', who: 'emperor', near: 'icehole' }] },
  { id: 'sloth', place: 'rainforest', who: 'sloth', pin: [-3, -60], steps: [
    { do: 'find', who: 'sloth', at: [[0, -4], [1, 5], [0, 6]] },
    { do: 'pick', who: 'sloth', right: 'leaves' },
    { do: 'lead', who: 'sloth', to: [[12, 1], [13, -3], [12, 3]], family: 'slothtree' }] },
  { id: 'frog', place: 'rainforest', who: 'treefrog', pin: [-4, -74], steps: [
    { do: 'find', who: 'treefrog', at: [[0, 5], [1, -4], [2, 5]] },
    { do: 'lead', who: 'treefrog', to: [[12, -2], [12, 3], [13, -3]], family: 'bromeliad' },
    { do: 'pump', who: 'family', kind: 'rain', n: 3 }] },
  { id: 'parrot', place: 'rainforest', who: 'macaw', pin: [-11, -70], steps: [
    { do: 'find', who: 'macaw', at: [[0, -4], [1, 6], [2, 5]] },
    { do: 'rub', who: 'macaw', kind: 'vine', n: 6 },
    { do: 'lead', who: 'macaw', to: [[13, 3], [13, -3], [12, -4]], family: 'macaw' }] },
  { id: 'hedgehog', place: 'uk', who: 'hedgehog', pin: [52.5, -1.5], steps: [
    { do: 'find', who: 'hedgehog', at: [[0, -4], [2, 5], [1, 6]] },
    { do: 'rub', who: 'hedgehog', kind: 'leaf', n: 8 },
    { do: 'lead', who: 'hedgehog', to: [[12, 2], [12, -3], [12, 3]], family: 'logpile' }] },
  { id: 'squirrel', place: 'uk', who: 'squirrel', pin: [57, -4], steps: [
    { do: 'find', who: 'squirrel', at: [[1, 5], [0, -4], [2, 6]] },
    { do: 'pick', who: 'squirrel', right: 'nuts' },
    { do: 'lead', who: 'squirrel', to: [[12, 1], [12, -2], [13, 3]], family: 'oak' }] },
  { id: 'sheep', place: 'uk', who: 'sheep', pin: [54.5, -3], steps: [
    { do: 'find', who: 'sheep', at: [[5, -1], [6, 1], [5, 0]] },
    { do: 'rub', who: 'sheep', kind: 'wool', n: 9, becomes: 'shorn' },
    { do: 'tap', who: 'lamb', near: 'sheep' }] },
  { id: 'monkey', place: 'japan', who: 'monkey', pin: [36.7, 138.5], steps: [
    { do: 'find', who: 'monkey', at: [[-1, -4], [0, 5], [-1, 6]] },
    { do: 'rub', who: 'monkey', kind: 'snow', n: 9 },
    { do: 'lead', who: 'monkey', to: [[11, -2], [11, -2], [11, -2]], family: 'hotspring', becomes: 'bathone' }] },
  { id: 'dog', place: 'japan', who: 'shiba', pin: [35, 135.7], steps: [
    { do: 'find', who: 'shiba', at: [[0, -4], [1, 5], [0, 6]] },
    { do: 'pick', who: 'shiba', right: 'dogbowl' },
    { do: 'lead', who: 'shiba', to: [[12, 1], [12, -2], [12, 3]], family: 'teahouse' }] },
  { id: 'train', place: 'japan', who: 'bullettrain', pin: [35.5, 138], steps: [
    { do: 'find', who: 'bullettrain', at: [[6, -2], [5, 3], [7, 0]] },
    { do: 'rub', who: 'bullettrain', kind: 'petal', n: 8 },
    { do: 'pump', who: 'bullettrain', kind: 'power', n: 3 }] },
  ...FAR_LITTLE,
];
export const LITTLE = Object.freeze(Object.fromEntries(list.map((one) => [one.id, Object.freeze(one)])));
export const littleIn = (place) => list.filter((one) => one.place === place);
// The picture on each sticker, and who dances at the end.
export const STICKER = Object.freeze(Object.fromEntries(list.map(({ id, who, sticker = who }) => [id, sticker])));

// Exactly what happens on this visit. Never dark, and never more than three.
export function littlePlan(id, visit = 0) {
  const mission = LITTLE[id], pick = (spots) => spots[visit % spots.length];
  const steps = mission.steps.map((step) => {
    if (step.do === 'find') { const [x, y] = pick(step.at); return { ...step, at: [x, y], others: [] }; }
    if (step.do === 'lead') return { ...step, to: pick(step.to) };
    if (step.do === 'gather') return { ...step, leave: [] };
    if (step.do === 'pick') return { ...step, options: [step.right] };
    if (step.do === 'tap') return { ...step, n: visit % 2 ? 2 : 3 };
    return { ...step };
  });
  return { id, place: mission.place, who: mission.who, visit, level: 0, seed: visit * 31 + id.length * 7 + id.charCodeAt(0), time: mission.place !== 'ocean' && visit % 3 === 2 ? 'sunset' : 'day', steps };
}
