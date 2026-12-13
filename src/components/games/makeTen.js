export const rounds = [
  [6, [2, 3, 4, 6]],
  [3, [7, 4, 6, 8]],
  [8, [8, 3, 1, 2]],
  [5, [6, 5, 7, 4]],
  [1, [8, 7, 9, 6]],
  [7, [3, 4, 2, 7]],
];
const key = (id) => 'make10_v1:' + encodeURIComponent(id);
export const initial = { round: 0, solved: false, best: 0 };
export function validProgress(p) {
  return (
    !!p &&
    Number.isInteger(p.round) &&
    p.round >= 0 &&
    p.round <= rounds.length &&
    typeof p.solved === 'boolean' &&
    Number.isInteger(p.best) &&
    p.best >= p.round + Number(p.solved) &&
    p.best <= rounds.length
  );
}
export function readProgress(id, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(key(id));
    if (raw == null) return initial;
    const p = JSON.parse(raw);
    return validProgress(p) ? p : null;
  } catch {
    return null;
  }
}
export function saveProgress(id, p, storage) {
  const old = readProgress(id, storage);
  if (!old || !validProgress(p) || old.best > p.best) return false;
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function checkNumber(p, n) {
  const question = rounds[p.round];
  if (p.solved || !question || !question[1].includes(n) || question[0] + n !== 10) return p;
  return { ...p, solved: true, best: Math.max(p.best, p.round + 1) };
}
export function advance(p) {
  if (p.round === rounds.length) return { ...initial, best: p.best };
  return p.solved ? { ...p, round: p.round + 1, solved: false } : p;
}
