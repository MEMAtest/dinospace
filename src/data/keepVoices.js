import { clipsFor } from './speakOut.js';

// Fetches a game's spoken lines once, a few at a time, so it still talks with no internet.
// The service worker keeps whatever is fetched; clips already kept are skipped.
export const keepVoices = (lines, more = [], { load = globalThis.fetch, store = globalThis.caches, controlled = () => Boolean(globalThis.navigator?.serviceWorker?.controller), wait = 4000 } = {}) => {
  let stopped = false;
  const job = async () => {
    if (!store || !controlled() || globalThis.navigator?.connection?.saveData) return;
    const left = [...new Set([...lines.flatMap((line) => clipsFor(line) ?? []), ...more])].filter(Boolean);
    const next = async () => {
      while (!stopped && left.length) {
        const clip = left.shift();
        try { if (!(await store.match(clip))) await (await load(clip)).arrayBuffer(); } catch { return; }
      }
    };
    await Promise.all([next(), next(), next()]);
  };
  const timer = setTimeout(job, wait);
  return () => { stopped = true; clearTimeout(timer); };
};
