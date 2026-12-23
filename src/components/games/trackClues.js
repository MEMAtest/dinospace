import { expeditionFor } from '../../data/expedition.js';
import {
  DINO_DETECTIVE_WORLDS,
  DINO_SEARCH_SPOTS,
  createDinoDetectiveRun,
} from '../../data/dinoDetectiveBatch3.js';

// The two alternatives lack the named feature. Keep a picture clue even on a muted tablet.
const evidence = {
  trex: ['Short arms and powerful jaws', 'trike', 'stego'],
  spino: ['A tall sail on my back', 'trex', 'brachio'],
  para: ['A long crest sweeping back from my head', 'ankyl', 'trex'],
  brachio: ['A very long neck and tall front legs', 'stego', 'trex'],
  stego: ['A row of big plates on my back', 'trike', 'brachio'],
  dillo: ['Two crests on my head', 'brachio', 'ankyl'],
  ankyl: ['Armour and a club on my tail', 'para', 'trex'],
  trike: ['Three horns and a frill', 'stego', 'brachio'],
  raptor: ['A big curved claw on each foot', 'trike', 'stego'],
  allo: ['Little horns above my eyes', 'ankyl', 'stego'],
  carno: ['Two horns and tiny arms', 'para', 'brachio'],
  cory: ['A crest like a helmet', 'trex', 'stego'],
};

export function caseFile(species, seed) {
  const [clue, a, b] = evidence[species];
  const ids = [a, b];
  ids.splice(seed % 3, 0, species);
  return { clue, choices: ids.map((id) => DINO_DETECTIVE_WORLDS.find((w) => w.targetSpecies === id)) };
}

export const coverSize = (w, h) => Math.max(48, Math.min(w * 0.26, h * 0.4, 200));

export function spotAt(x, y, w, h) {
  const radius = coverSize(w, h) / 2;
  return DINO_SEARCH_SPOTS.find(
    (s) => Math.abs((s.x * w) / 100 - x) <= radius && Math.abs((s.y * h) / 100 - y) <= radius,
  );
}

export function discoveries(world) {
  const { food, tracks, egg, lookout } = expeditionFor({
    id: world.targetSpecies,
    feature: world.targetFact,
  }).facts;
  return [food, tracks, egg, lookout, world.targetFact];
}

// Walk up the clear centre aisle before turning between the two rows.
export function trailPoint(spot, t) {
  if (spot.y > 50) return { x: 50 + (spot.x - 50) * t, y: 92 - 16 * t };
  const turn = Math.min(1, Math.max(0, (t - 0.52) / 0.16));
  return { x: 50 + (spot.x - 50) * turn * turn * (3 - 2 * turn), y: 92 - 69 * t };
}

const saveKey = (id) => id + '_detective_trail_v1';
export function bookmark(player, record) {
  try {
    if (record) localStorage.setItem(saveKey(player), JSON.stringify(record));
    else localStorage.removeItem(saveKey(player));
  } catch {
    /* A hunt can still be played without storage. */
  }
}

export function restoreTrail(player, progress) {
  try {
    const record = JSON.parse(localStorage.getItem(saveKey(player)));
    if (!record) return null;
    const { index, seed, recent, step, mistakes, hints, hintStage } = record;
    if (
      ![index, seed, step, mistakes, hints, hintStage].every((v) => Number.isSafeInteger(v) && v >= 0) ||
      index > progress.unlockedWorldIndex ||
      step > 4 ||
      hintStage > 2 ||
      hints < hintStage ||
      !Array.isArray(recent) ||
      recent.length > 8
    )
      return null;
    const run = createDinoDetectiveRun(index, seed, recent);
    if (!step && !hintStage && !checkedPlaces(run?.rounds ?? [], step, record.checked).length) return null;
    if (run && run.signature === progress.recentRunSignatures[run.worldId]?.at(-1)) return { ...record, run };
  } catch {
    /* Ignore unreadable or stale bookmarks. */
  }
  return null;
}

// A checked place belongs to this find only. Never trust saved positions
// to hide this round's answer or a discovery from an earlier round.
export function checkedPlaces(rounds,step,ids) {
  if(!Array.isArray(ids))return [];
  const remaining = new Set(rounds.slice(step+1).map(round=>round.targetSpotId));
  return [...new Set(ids.filter(id=>remaining.has(id)))];
}

export function glassPosition(x,y,width,height) {
  const radius=Math.min(82,width*.19,height*.2);
  const gap=radius+25;
  const clamp=(n,max)=>Math.max(radius,Math.min(max-radius,n));
  return {left:clamp(x,width), top:clamp(y<gap+radius?y+gap:y-gap,height),radius};
}
