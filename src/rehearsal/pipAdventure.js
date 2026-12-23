// Squares are numbered in reading order. Directions are absolute until Master Coder.
export const MODES = [
  ['Little Explorer', 'Tap where Pip should go'],
  ['Code Cadet', 'Move with four arrows'],
  ['Master Coder', 'Turn, move and repeat'],
];
// Read on arrival, one per mode.
export const LESSONS = ['Tap where you want Pip to go.', 'Use the arrows to move.', 'Turn Pip, then move ahead.'];
export const ARROWS = ['↑', '→', '↓', '←'];
export const NAMES = ['Up', 'Right', 'Down', 'Left'];
export const WORLDS = [
  { title: 'Space adventure', wall: '🪨', item: '🌙', prize: '🚀', name: 'Moon rocket' },
  { title: 'Dinosaur expedition', wall: '🌳', item: '🥚', prize: '🦖', name: 'Dino costume' },
  { title: 'Underwater discovery', wall: '🪸', item: '💎', prize: '🐠', name: 'Reef sticker' },
  { title: 'Rainbow world', wall: '☁️', item: '🎨', prize: '🌈', name: 'Rainbow sticker' },
];

const map = (start, goal, walls, prompt, extra = {}) => ({ start, goal, walls, prompt, ...extra });
export const ROUTES = [
  map(10, 13, [], 'Help Pip reach the star!'),
  map(10, 14, [12], 'Go around the rock to the star.'),
  map(20, 4, [10, 11, 12, 8], 'Find a gap between the rocks.'),
  map(20, 0, [5, 6, 13, 14, 17], 'Weave through the trees to the star.'),
  map(20, 4, [7, 11, 13], 'Pick up the egg, then reach the star.', { item: 12 }),
  map(0, 24, [2, 6, 11, 17, 18], 'Find the egg behind the trees.', { item: 9 }),
  map(20, 4, [10, 11, 8, 18], 'Plan a path past the coral.', { plan: true }),
  map(24, 0, [5, 7, 9, 16, 17], 'Plan a route through the gem.', { item: 13, plan: true }),
  map(20, 8, [11, 12, 17], 'Find three straight steps to repeat.', { repeat: true }),
  map(15, 3, [10, 11, 12, 14], 'Collect the paint to open the rainbow gate.', {
    item: 18,
    gate: 13,
    repeat: true,
  }),
  map(24, 0, [19, 17, 12, 7, 9, 5], 'Find your own way through the clouds.', { item: 16, gate: 6 }),
  map(20, 4, [10, 11, 13, 14, 6, 8, 16, 18], 'Light the rainbow and reach the last star!', {
    item: 24,
    gate: 12,
    plan: true,
  }),
];

export function adjacent(square, dir) {
  const result = square + [-5, 1, 5, -1][dir];
  if (result < 0 || result >= 25 || Math.abs((square % 5) - (result % 5)) > 1) return -1;
  return result;
}

export function move(state, op, map) {
  const { pos, facing, got } = state;
  if (op === 'left' || op === 'right') return { ...state, facing: (facing + (op === 'left' ? 3 : 1)) % 4 };
  const direction = op === 'go' ? facing : op;
  if (!Number.isInteger(direction) || direction < 0 || direction > 3) return null;
  const next = adjacent(pos, direction);
  if (next < 0 || map.walls.includes(next) || (map.gate === next && !got)) return null;
  return { pos: next, facing: direction, got: got || next === map.item };
}

export function trace(map, code) {
  let state = { pos: map.start, facing: 1, got: map.item == null };
  const trail = [state.pos];
  for (const op of code) {
    const next = move(state, op, map);
    if (!next) return null;
    if (next.pos !== state.pos) trail.push(next.pos);
    state = next;
  }
  return { ...state, trail, won: state.pos === map.goal && state.got };
}

// Search from the actual position, including the unlocked state of the gate.
export function hintDirection(map, state) {
  const queue = [{ ...state }];
  const seen = new Set();
  for (const current of queue) {
    const id = current.pos + ':' + current.got;
    if (seen.has(id)) continue;
    seen.add(id);
    if (current.pos === map.goal && current.got) return current.first;
    for (let direction = 0; direction < 4; direction++) {
      const next = move(current, direction, map);
      if (next) queue.push({ ...next, first: current.first ?? direction });
    }
  }
}

// Only the youngest explorers get automatic routing. They still choose the
// destination and must find the pickup before the star will open.
export function walkTo(map, start, cell) {
  if (!Number.isInteger(cell) || cell<0 || cell>=25 || (!start.got && cell===map.goal)) return null;
  const queue=[{...start,path:[]}], seen=new Set();
  for (const node of queue) {
    if(node.pos===cell)return node.path;
    const key=node.pos+':'+node.got;
    if(seen.has(key)) continue;
    seen.add(key);
    for (let direction=0;direction<4;direction++){
      const next=move(node,direction,map);
      if (!next || (next.pos===map.goal && next.got)) {
        if (next?.pos===cell && next.got) return [...node.path,direction];
        continue;
      }
      queue.push({...next,path:[...node.path,direction]});
    }
  }
  return null;
}

export function groupCode(code) {
  const runs = [];
  for (const op of code) {
    if (runs.at(-1)?.op === op) runs.at(-1).count++;
    else runs.push({ op, count: 1 });
  }
  return runs;
}

// Keep new routes separate from the original interpreter, saved programs and badges.
// An unreadable record must never be replaced with a new one-star record.
function progressKey(player, mode) {
  return 'pip_adventure_v1:' + encodeURIComponent(player) + ':' + mode;
}
export function readStars(player, mode, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(progressKey(player, mode));
    if (raw == null) return 0;
    const stars = JSON.parse(raw)?.stars;
    return Number.isInteger(stars) && stars >= 0 && stars <= ROUTES.length ? stars : null;
  } catch {
    return null;
  }
}
export function saveMission(player, mode, index, code, storage) {
  if (!Number.isInteger(index) || !ROUTES[index] || !MODES[mode] || !Array.isArray(code) || code.length > 72)
    return 'failed';
  if (!trace(ROUTES[index], code)?.won) return 'failed';
  const stars = readStars(player, mode, storage);
  if (stars == null || stars < index) return 'failed';
  if (stars > index) return 'replay';
  try {
    (storage ?? globalThis.localStorage).setItem(progressKey(player, mode), JSON.stringify({ stars: index + 1 }));
    return readStars(player, mode, storage) === index + 1 ? 'earned' : 'failed';
  } catch {
    return 'failed';
  }
}
