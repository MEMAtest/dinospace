import { lazy } from 'react';

const KEY = 'amari-chunk-reload';
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const store = () => { try { return globalThis.sessionStorage || null; } catch { return null; } };

// Fetches one game when it is opened. A tablet left open through an update
// still holds the old page, whose files are gone: after two quick tries the
// page reloads itself once and carries on in the same place. If that does not
// help either, the error screen with its big button takes over.
export async function loadGame(load, { storage = store(), reload = () => globalThis.location.reload(), pause = wait, now = Date.now, online = () => globalThis.navigator?.onLine !== false } = {}) {
  for (let tries = 0; ; tries += 1) {
    try { return await load(); } catch (error) {
      if (tries < 2) { await pause(500 * (tries + 1)); continue; }
      let last = 0;
      try { last = Number(storage?.getItem(KEY)) || 0; } catch { throw error; }
      if (!storage || !online() || now() - last < 60000) throw error;
      try { storage.setItem(KEY, String(now())); } catch { throw error; }
      reload();
      return new Promise(() => {});
    }
  }
}
// `animals`: the sculpted animals that live in this game (data/animalNeeds.js). They are fetched next to it.
const fetchAnimals = async (names) => (await import('./components/games/worldquest/animals.js')).needAnimals(names.split(' '));
export const lazyGame = (load, animals) =>
  lazy(() => loadGame(async () => (await Promise.all([load(), animals && fetchAnimals(animals)]))[0]));
