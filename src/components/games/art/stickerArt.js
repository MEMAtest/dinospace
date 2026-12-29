import { STICKERS } from '../../../data/artStickers.js';

// Where each painted sticker is, and the picture itself once it has arrived.
let FILES = {};
try {
  FILES = import.meta.glob('../../../assets/memory-match/*.webp', { eager: true, query: '?url', import: 'default' });
} catch {
  // Outside the app, in the tests, there are no pictures.
}
const URLS = new Map(
  STICKERS.map(({ id, name }) => [
    id,
    FILES[`../../../assets/memory-match/${name}-v1-card.webp`] ?? FILES[`../../../assets/memory-match/${name}-v1.webp`],
  ]),
);
export const stickerUrl = (id) => URLS.get(id);

const kept = new Map();
export function loadSticker(id) {
  if (!kept.has(id)) {
    const image = new Image();
    image.src = stickerUrl(id);
    const one = { image, ready: false, wait: null };
    one.wait = image
      .decode()
      .then(() => {
        one.ready = true;
      })
      .catch(() => kept.delete(id));
    kept.set(id, one);
  }
  return kept.get(id);
}
export const stickerNow = (id) => {
  const one = loadSticker(id);
  return one.ready ? one.image : null;
};
export const loadStickers = (stamps) =>
  Promise.all([...new Set(stamps.map(({ kind }) => kind))].filter((id) => URLS.has(id)).map((id) => loadSticker(id).wait));
