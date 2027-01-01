// The boys' photos. They are kept on this tablet only, in the browser's own store, and are never sent anywhere or put into
// a saved copy of the progress.
const NAME = 'dinospace_faces',
  SHELF = 'photos';
export const MOST = 60; // for each boy; then the oldest makes room

const open = () =>
  new Promise((done, fail) => {
    if (!globalThis.indexedDB) {
      fail(new Error('no store'));
      return;
    }
    const ask = indexedDB.open(NAME, 1);
    ask.onupgradeneeded = () =>
      ask.result.createObjectStore(SHELF, { keyPath: 'id', autoIncrement: true }).createIndex('player', 'player');
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => fail(ask.error);
  });
const run = async (mode, job) => {
  const db = await open();
  try {
    return await new Promise((done, fail) => {
      const turn = db.transaction(SHELF, mode);
      let result;
      job(turn.objectStore(SHELF), (value) => {
        result = value;
      });
      turn.oncomplete = () => done(result);
      turn.onerror = turn.onabort = () => fail(turn.error);
    });
  } finally {
    db.close();
  }
};
// The newest first: [{ id, player, at, blob, still }]. A film has a still picture with it, a photo is one.
export const listPhotos = (player) =>
  run('readonly', (shelf, give) => {
    const ask = shelf.index('player').getAll(player);
    ask.onsuccess = () => give(ask.result.reverse());
  });
export const addPhoto = (player, blob, still = null) =>
  run('readwrite', (shelf, give) => {
    const ask = shelf.add({ player, at: Date.now(), blob, still });
    ask.onsuccess = () => give(ask.result);
    const keys = shelf.index('player').getAllKeys(player);
    keys.onsuccess = () => keys.result.slice(0, Math.max(0, keys.result.length - MOST)).forEach((id) => shelf.delete(id));
  });
export const removePhoto = (id) => run('readwrite', (shelf) => shelf.delete(id));
