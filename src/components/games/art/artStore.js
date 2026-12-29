// What the studio remembers besides the pictures: his own mixed paints, wishes that came true, and who has woken up.
import { playerStorageKey } from '../../../data/players.js';
import { COLOURING_PICTURES } from '../../../data/colouringPictures.js';
import { MIXED_HEX, MOST_OWN } from './paintMixer.js';
import { wishOf } from './artWishes.js';

export const artKey = (id) => playerStorageKey(id, 'art_studio_v1');
export const newArt = () => ({ version: 1, own: [], wishes: [], woke: [], begun: {} });
// Wishes he has started: which parts have which paint already.
const started = (begun) =>
  Object.fromEntries(
    Object.entries(begun && typeof begun === 'object' ? begun : {}).flatMap(([id, colours]) => {
      const parts = COLOURING_PICTURES[wishOf(id)?.picture]?.regions,
        good = Object.entries((parts && colours) || {}).filter(
          ([part, hex]) => parts.some((one) => one.id === part) && /^#[0-9a-f]{6}$/i.test(hex),
        );
      return good.length ? [[id, Object.fromEntries(good)]] : [];
    }),
  );
const list = (value, good) => (Array.isArray(value) ? [...new Set(value.filter(good))] : []);
export function readArt(id, storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage.getItem(artKey(id)));
    return {
      version: 1,
      own: list(v?.own, (hex) => MIXED_HEX.has(hex)).slice(0, MOST_OWN),
      wishes: list(v?.wishes, (one) => Boolean(wishOf(one))),
      begun: started(v?.begun),
      woke: list(v?.woke, (one) => one === 'blank' || Object.hasOwn(COLOURING_PICTURES, one)),
    };
  } catch {
    return newArt();
  }
}
export function writeArt(id, value, storage = globalThis.localStorage) {
  try {
    storage.setItem(artKey(id), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
