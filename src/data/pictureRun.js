// Persist identifiers only. Rebuild pictures and pieces from the local catalogue.
const count = n => Number.isSafeInteger(n) && n >= 0;
export function subset(ids, pool) {
  return Array.isArray(ids) && new Set(ids).size === ids.length && ids.every(id => pool.includes(id));
}
export function restoreOrder(order, scenes) {
  const ids = scenes.map(scene => scene.id);
  if (!subset(order, ids) || order.length !== ids.length) return null;
  return order.map(id => scenes.find(scene => scene.id === id));
}
export function restoreRun(data, scenes, grid) {
  if (!data || !count(data.index) || !count(data.seed) || !count(data.hints) || typeof data.missed !== 'boolean') return null;
  const queue = restoreOrder(data.order, scenes);
  const scene = queue?.[data.index];
  if (!scene) return null;
  const ids = grid ? Array.from({length:grid ** 2},(_,i)=>i) : scene.differences.map(d=>d.id);
  if (!subset(data.done, ids) || data.done.length >= ids.length) return null;
  if (grid && (!count(data.moves) || !subset(data.layout, ids) || data.layout.length !== ids.length)) return null;
  if (!grid && (!count(data.wrong) || !subset(data.hinted,ids))) return null;
  return {...data, queue};
}
export function restoreDino(data, config, scenes) {
  if (!data || !count(data.round) || !count(data.mistakes) || !config.grids[data.round]) return null;
  const order = restoreOrder(data.order, scenes);
  const [w,h] = config.grids[data.round];
  const ids = Array.from({length:w*h},(_,i)=>i);
  if (!order || !subset(data.placed, ids) || !subset(data.tray, ids) || data.placed.length + data.tray.length !== ids.length ||
      data.placed.some(i=>data.tray.includes(i)) || !data.tray.length) return null;
  return {...data, order};
}
