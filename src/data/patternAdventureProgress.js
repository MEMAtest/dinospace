// The three badges of the parade. They stay from the days when it was a quiz; now a carnival earns them.
export const PATTERN_CHAPTERS = [
  { id: 'colour-courtyard', title: 'First Carnival', badge: 'colour-badge' },
  { id: 'festival-friends', title: 'Third Carnival', badge: 'parade-badge' },
  { id: 'grand-finale', title: 'Sixth Carnival', badge: 'finale-badge' },
];
const AFTER = [1, 3, 6]; // so many carnivals
export const PATTERN_PROGRESS_KEY = 'amari_pattern_adventure_v2';
const safePlayerId = (playerId) => String(playerId || 'amari').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'amari';
const keyFor = (playerId) => `${PATTERN_PROGRESS_KEY}:${safePlayerId(playerId)}`;
const browserStorage = () => { try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; } };

export function readPatternProgress(playerId = 'amari', storage = browserStorage()) {
  try {
    const saved = JSON.parse(storage.getItem(keyFor(playerId)) || 'null'), done = saved?.version === 2 && Array.isArray(saved.completedChapterIds) ? saved.completedChapterIds : [];
    return { completedChapterIds: PATTERN_CHAPTERS.map(({ id }) => id).filter((id) => done.includes(id)) };
  } catch { return { completedChapterIds: [] }; }
}

/** Called when carnival number `count` reaches the fair. Says which badge is new, if any. */
export function earnPatternBadge(playerId, count, storage = browserStorage()) {
  const { completedChapterIds: had } = readPatternProgress(playerId, storage),
    now = PATTERN_CHAPTERS.map(({ id }) => id).filter((id, i) => had.includes(id) || count >= AFTER[i]),
    fresh = now.filter((id) => !had.includes(id));
  if (!fresh.length) return [];
  try {
    storage.setItem(keyFor(playerId), JSON.stringify({ version: 2, completedChapterIds: now }));
    return fresh;
  } catch { return []; }
}
