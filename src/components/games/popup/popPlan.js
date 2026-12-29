// The pop-up books: which stories there are, how a page is finished, and what each boy has read.
// No drawing and no sound in this file.
import cake from './tales/cake.js';
import crab from './tales/crab.js';
import ruby from './tales/ruby.js';
import sneeze from './tales/sneeze.js';
import snow from './tales/snow.js';
import star from './tales/star.js';

export const TALES = Object.freeze([ruby, star, cake, sneeze, snow, crab]);
export const taleOf = (id) => TALES.find((one) => one.id === id) ?? null;
export const nextOf = (page) => (page.ask ? page.ask.map(({ to }) => to) : page.next ? [page.next] : []);
export const endsOf = (tale) => Object.keys(tale.pages).filter((id) => tale.pages[id].end);
export const mouseOf = (page) => (Number.isInteger(page.dot) ? page.dot : null);
export const micePages = (tale) => Object.keys(tale.pages).filter((id) => mouseOf(tale.pages[id]) !== null);
export const moodOf = (page) => page.sky ?? (['snow', 'ice'].includes(page.at) ? 'snow' : 'day');

// ---- the job on a page -----------------------------------------------------------------------
// `each`: tap every one. `many`: tap one thing again and again. `rub`: rub it. `find`: look under each until it is found.
export const newJob = (job) => (job ? { hit: [], n: 0, rub: 0, done: false } : null);
export const targetsOf = (job, state) => {
  if (!job || state?.done) return [];
  if (job.each) return job.each.filter((key) => !state?.hit.includes(key));
  if (job.among) return job.among.filter((key) => !state?.hit.includes(key));
  return [job.on ?? job.rub];
};
export function press(job, state, key) {
  if (!job || state.done || !targetsOf(job, state).includes(key)) return { ...state, ok: false };
  const hit = job.on || job.rub ? state.hit : [...state.hit, key],
    n = state.n + 1,
    rub = job.rub ? Math.min(1, state.rub + 0.13) : 0;
  const done = job.each ? hit.length === job.each.length : job.among ? key === job.find : job.rub ? rub >= 1 : n >= job.many;
  return { hit, n, rub, done, ok: true };
}
// `far`: how far his finger moved over it, where 1 is the whole job.
export function rubOn(job, state, far) {
  if (!job?.rub || state.done) return { ...state, ok: false };
  const rub = Math.min(1, state.rub + Math.max(0, far));
  return { ...state, rub, done: rub >= 1, ok: true };
}

// ---- what he has read --------------------------------------------------------------------------
export const newShelf = () => ({ version: 1, books: {}, open: null });
const blank = () => ({ ends: [], mice: [] });
export const bookOf = (save, id) => save.books[id] ?? blank();
// A way through a book must follow the pages, from the first one on.
export function mendWay(tale, way) {
  if (!tale || !Array.isArray(way) || way[0] !== tale.first) return null;
  const good = [tale.first];
  for (const id of way.slice(1)) {
    if (!nextOf(tale.pages[good.at(-1)]).includes(id)) break;
    good.push(id);
  }
  return good;
}
export function mendShelf(v) {
  if (!v || typeof v !== 'object' || v.version !== 1) return newShelf();
  const books = {};
  for (const tale of TALES) {
    const one = v.books?.[tale.id];
    if (!one) continue;
    const keep = (list, all) => all.filter((id) => Array.isArray(list) && list.includes(id));
    books[tale.id] = { ends: keep(one.ends, endsOf(tale)), mice: keep(one.mice, micePages(tale)) };
  }
  const tale = taleOf(v.open?.id),
    way = mendWay(tale, v.open?.way);
  return { version: 1, books, open: way && way.length > 1 && !tale.pages[way.at(-1)].end ? { id: tale.id, way } : null };
}
const key = (id) => `dinospace-popups-${id}`;
export function readShelf(id, storage) {
  try {
    return mendShelf(JSON.parse((storage ?? globalThis.localStorage).getItem(key(id))));
  } catch {
    return newShelf();
  }
}
export function writeShelf(id, save, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(id), JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
// He is on this page now. The end of a story is kept for ever.
export function visit(save, id, way) {
  const tale = taleOf(id),
    last = way.at(-1),
    book = bookOf(save, id),
    end = tale.pages[last].end;
  return {
    ...save,
    books: { ...save.books, [id]: end && !book.ends.includes(last) ? { ...book, ends: [...book.ends, last] } : book },
    open: end || way.length < 2 ? null : { id, way },
  };
}
export function foundMouse(save, id, pageId) {
  const book = bookOf(save, id);
  return book.mice.includes(pageId)
    ? save
    : { ...save, books: { ...save.books, [id]: { ...book, mice: [...book.mice, pageId] } } };
}
// Back to the last page where he had to choose.
export const lastChoice = (tale, way) => {
  for (let i = way.length - 2; i >= 0; i -= 1) if (tale.pages[way[i]].ask) return way.slice(0, i + 1);
  return [tale.first];
};
