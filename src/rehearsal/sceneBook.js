export const heroes = ['I', 'Dino', 'Pip'];
export const locations = ['the moon', 'Dino Valley', 'the coral reef', 'Rainbow Island'];
export const actions = [
  ['explore', 'explores'],
  ['read a book on', 'reads a book on'],
  ['fly over', 'flies over'],
];
export const pageLimit = 8;

export function sentence({ hero, place, action }) {
  const verb =
    action === 1 && place === 1
      ? hero
        ? 'reads a book in'
        : 'read a book in'
      : actions[action][Number(hero !== 0)];
  return [heroes[hero], verb, locations[place]];
}

export const freshPage = (i) => ({ hero: i % 3, place: i % 4, action: i % 3, words: '' });
export const storyLine = (page) => page.words.trim() || sentence(page).join(' ') + '.';
const key = (id) => 'scene_book_v1:' + encodeURIComponent(id);
const validIndex = (value, limit) => Number.isInteger(value) && value >= 0 && value < limit;
function valid(pages) {
  return (
    Array.isArray(pages) &&
    pages.length > 0 &&
    pages.length <= pageLimit &&
    pages.every(
      (p) =>
        p &&
        validIndex(p.hero, heroes.length) &&
        validIndex(p.action, actions.length) &&
        validIndex(p.place, locations.length) &&
        typeof p.words === 'string' &&
        p.words.length <= 180,
    )
  );
}

export function loadScenes(id, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(key(id));
    if (raw === null) return { pages: [freshPage(0)], raw };
    const pages = JSON.parse(raw);
    if (valid(pages)) return { pages, raw };
  } catch {
    /* Keep unreadable records intact. */
  }
  return { pages: [freshPage(0)], blocked: true };
}

export function storeScenes(id, pages, expected, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const value = JSON.stringify(pages);
    if (!valid(pages) || target.getItem(key(id)) !== expected) return null;
    target.setItem(key(id), value);
    return target.getItem(key(id)) === value ? value : null;
  } catch {
    return null;
  }
}
