// The Art Studio's saved sheets. It keeps the paint canvas key and format, and
// brings in work from the older Sky Shapes canvas without touching that key.
import { COLOURING_GROUPS } from './colouringPictures.js';
import { BLANK_SHEET, newSheet, packCanvas, readCanvas } from './creativeCanvasState.js';
import { playerStorageKey } from './players.js';

export const MAX_UNDO = 20;
export const PICTURE_IDS = Object.freeze([BLANK_SHEET, ...COLOURING_GROUPS.flatMap((group) => group.pictures)]);
export const studioKey = (playerId) => playerStorageKey(playerId, 'mixing_canvas_v1');
export const oldKey = (playerId) => playerStorageKey(playerId, 'shape_canvas_v1');

export const isEmpty = (sheet) => !sheet || (sheet.fill === '#ffffff' && !sheet.strokes.length && !sheet.stamps.length
  && !Object.keys(sheet.colours).length && !Object.keys(sheet.textures).length);

const rawValue = (storage, key) => { try { return storage.getItem(key); } catch { return null; } };
const isAdopted = (raw) => { try { return JSON.parse(raw)?.studio === 1; } catch { return false; } };

export function openStudio(playerId, storage = globalThis.localStorage) {
  const raw = rawValue(storage, studioKey(playerId)), older = rawValue(storage, oldKey(playerId));
  const art = readCanvas(studioKey(playerId), storage);
  const first = raw !== null ? art.template : older !== null ? readCanvas(oldKey(playerId), storage).template : PICTURE_IDS[1];
  if (older !== null && !isAdopted(raw)) {
    for (const [id, sheet] of Object.entries(readCanvas(oldKey(playerId), storage).sheets)) {
      if (!isEmpty(sheet) && isEmpty(art.sheets[id])) art.sheets[id] = sheet;
    }
  }
  return { ...art, template: first };
}

export function saveStudio(playerId, art, storage = globalThis.localStorage) {
  try {
    storage.setItem(studioKey(playerId), JSON.stringify({ ...packCanvas(art), studio: 1 }));
    return true;
  } catch { return false; }
}

// Every change can be taken back, per picture.
export function changeSheet(art, history, next) {
  const id = art.template, sheet = art.sheets[id] || newSheet();
  return {
    art: { ...art, sheets: { ...art.sheets, [id]: next } },
    history: { ...history, [id]: [...(history[id] || []), sheet].slice(-MAX_UNDO) },
  };
}
export function undoSheet(art, history) {
  const id = art.template, past = history[id] || [];
  if (!past.length) return { art, history };
  return {
    art: { ...art, sheets: { ...art.sheets, [id]: past.at(-1) } },
    history: { ...history, [id]: past.slice(0, -1) },
  };
}
// One tap, and nothing to lose: an already clean sheet is left alone, so a
// second tap cannot bury the picture the first one wiped.
export const clearSheet = (art, history) => (isEmpty(art.sheets[art.template])
  ? { art, history } : changeSheet(art, history, newSheet()));

export function paintRegion(sheet, id, { colour, material, erase = false }) {
  const colours = { ...sheet.colours }, textures = { ...sheet.textures };
  if (erase) {
    if (!colours[id] && !textures[id]) return sheet;
    delete colours[id];
    delete textures[id];
  } else {
    const made = material === 'smooth' ? undefined : material;
    if (colours[id] === colour && textures[id] === made) return sheet;
    colours[id] = colour;
    if (made) textures[id] = made; else delete textures[id];
  }
  return { ...sheet, colours, textures };
}
