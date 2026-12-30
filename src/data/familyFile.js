// The browser side of "Save a copy" and "Put it back": the boys' own stories,
// the file itself, and handing it over.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { makeFamilyFile, readFamilyFile, restoreSaves, undoRestore, UNDO_KEY } from './familySave.js';
import { createStorybookBackup, readStorybookBackup } from './storybookBackup.js';
import { storyAssetInventory, validateStoryMediaAssets } from './storybookAssets.js';
import { getStoryAsset, getStoryLibraryInventory, importStorybookRecords } from './storybookStorage.js';

const TYPE = 'text/plain';
// The tablet app's own way of keeping a file (android/.../KeepCopyPlugin.java): it cannot download like a browser.
const KeepCopy = registerPlugin('KeepCopy');
export const fileName = (now = new Date()) => `dinospace-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.txt`;

async function packStories() {
  const { available, books } = await getStoryLibraryInventory();
  const ready = books.filter((book) => book.custom === true && book.status === 'ready');
  if (!available || !ready.length) return { stories: null, left: 0 };
  // One story with a missing picture must not stop everything else being kept.
  const good = [], assets = [];
  for (const book of ready) {
    const found = await Promise.all(storyAssetInventory(book).map(async ({ key }) => ({ key, blob: await getStoryAsset(key) })));
    if (found.every(({ blob }) => blob?.size)) { good.push(book); assets.push(...found); }
  }
  try { return good.length ? { stories: await createStorybookBackup({ books: good, assets }), left: ready.length - good.length } : { stories: null, left: ready.length }; } catch { return { stories: null, left: ready.length }; }
}

export async function prepareCopy(storage = window.localStorage) {
  const { stories, left } = await packStories();
  return { file: new File([makeFamilyFile(storage, { stories })], fileName(), { type: TYPE }), left };
}
// Sharing lets it leave the tablet (email, Drive). Otherwise it is downloaded.
export async function handOver(file) {
  if (Capacitor.isNativePlatform()) return (await KeepCopy.save({ name: file.name, text: await file.text() })).how;
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Dinospace' }); return 'shared'; } catch (error) { if (error?.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = file.name; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export async function putBack(file, storage = window.localStorage) {
  const { savedAt, saves, stories } = readFamilyFile(await file.text());
  const result = restoreSaves(storage, saves);
  if (!result.ok) throw new Error('This tablet is too full to put it back. Free some space, then try again.');
  let storyProblem = false, added = 0;
  if (stories) {
    try {
      const backup = readStorybookBackup(stories), blobs = new Map(backup.assets.map(({ key, blob }) => [key, blob]));
      await validateStoryMediaAssets(backup.books.flatMap((book) => storyAssetInventory(book).map((item) => ({ ...item, blob: blobs.get(item.key) }))));
      added = (await importStorybookRecords(backup)).added;
    } catch { storyProblem = true; }
  }
  try { if (result.changed) window.sessionStorage.setItem(UNDO_KEY, JSON.stringify(result.undo)); } catch { /* undo is a kindness, not a promise */ }
  return { savedAt, changed: result.changed, added, storyProblem };
}
export const canUndo = () => { try { return window.sessionStorage.getItem(UNDO_KEY) !== null; } catch { return false; } };
export function undoPutBack(storage = window.localStorage) {
  undoRestore(storage, JSON.parse(window.sessionStorage.getItem(UNDO_KEY) || '{}'));
  window.sessionStorage.removeItem(UNDO_KEY);
}
