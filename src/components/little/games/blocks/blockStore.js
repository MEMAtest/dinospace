// Pure grid occupancy, placement, in-place rotation/morphing of placed blocks,
// step-by-step challenge progress, and per-child save store.
import {
  CHALLENGE_BY_ID, COLOUR_BY_ID, MAX_BLOCKS, MAX_HEIGHT, PIECE_BY_ID, WORLD_BY_ID,
  pieceCells, stepBlocks,
} from './blockCatalog.js';

export const SLOT_COUNT = 4;
const key = (id) => `${id || 'askia'}_blocks_v1`;
const cellKey = (x, y, z) => `${x},${y},${z}`;

export const occupiedSet = (blocks, ignoreId = null) => {
  const set = new Set();
  for (const block of blocks) {
    if (ignoreId && block.id === ignoreId) continue;
    for (const [dx, dy, dz] of pieceCells(block.kind, block.rot)) {
      set.add(cellKey(block.x + dx, block.y + dy, block.z + dz));
    }
  }
  return set;
};

export function canPlace(blocks, candidate, gridSize, ignoreId = null) {
  if (!candidate || !PIECE_BY_ID[candidate.kind] || !COLOUR_BY_ID[candidate.colour]) return false;
  if (!ignoreId && blocks.length >= MAX_BLOCKS) return false;
  const rot = ((candidate.rot ?? 0) % 4 + 4) % 4;
  const cells = pieceCells(candidate.kind, rot);
  const used = occupiedSet(blocks, ignoreId);
  for (const [dx, dy, dz] of cells) {
    const x = candidate.x + dx;
    const y = candidate.y + dy;
    const z = candidate.z + dz;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) return false;
    if (x < 0 || x >= gridSize || z < 0 || z >= gridSize || y < 0 || y >= MAX_HEIGHT) return false;
    if (used.has(cellKey(x, y, z))) return false;
  }
  return true;
}

export function placeBlock(blocks, candidate, gridSize) {
  const rot = ((candidate.rot ?? 0) % 4 + 4) % 4;
  if (!canPlace(blocks, { ...candidate, rot }, gridSize)) return null;
  const id = candidate.id || `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return [...blocks, { id, kind: candidate.kind, x: candidate.x, y: candidate.y, z: candidate.z, colour: candidate.colour, rot }];
}

export function removeBlock(blocks, id) {
  const next = blocks.filter((item) => item.id !== id);
  return next.length === blocks.length ? null : next;
}

export function paintBlock(blocks, id, colour) {
  if (!COLOUR_BY_ID[colour]) return null;
  let changed = false;
  const next = blocks.map((item) => {
    if (item.id !== id || item.colour === colour) return item;
    changed = true;
    return { ...item, colour };
  });
  return changed ? next : null;
}

// Rotate an already-placed block 90° in place! If rotating a long brick hits
// the edge or a neighbour, gently try a 1-cell nudge so turning almost always works.
export function rotatePlacedBlock(blocks, id, gridSize) {
  const target = blocks.find((item) => item.id === id);
  if (!target) return null;
  const nextRot = (target.rot + 1) % 4;
  const nudges = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1], [-2, 0], [0, -2]];
  for (const [nx, nz] of nudges) {
    const candidate = { ...target, rot: nextRot, x: target.x + nx, z: target.z + nz };
    if (canPlace(blocks, candidate, gridSize, id)) {
      return blocks.map((item) => (item.id === id ? candidate : item));
    }
  }
  return null;
}

// Swap the shape of an already-placed block right where it sits!
export function morphPlacedBlock(blocks, id, nextKind, gridSize) {
  const target = blocks.find((item) => item.id === id);
  if (!target || !PIECE_BY_ID[nextKind] || target.kind === nextKind) return null;
  const nudges = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]];
  for (const [nx, nz] of nudges) {
    const candidate = { ...target, kind: nextKind, x: target.x + nx, z: target.z + nz };
    if (canPlace(blocks, candidate, gridSize, id)) {
      return blocks.map((item) => (item.id === id ? candidate : item));
    }
  }
  return null;
}

export function challengeStepState(blocks, challengeId, stepIndex, gridSize) {
  const ch = CHALLENGE_BY_ID[challengeId];
  if (!ch) return { ghosts: [], remaining: [], stepDone: false, allDone: false, completedSteps: [] };
  const used = occupiedSet(blocks);
  const isGhostFilled = (ghost) => pieceCells(ghost.kind, ghost.rot)
    .every(([dx, dy, dz]) => used.has(cellKey(ghost.x + dx, ghost.y + dy, ghost.z + dz)));

  const completedSteps = ch.steps.map((_, idx) => {
    const list = stepBlocks(challengeId, idx, gridSize);
    return list.length > 0 && list.every(isGhostFilled);
  });
  const clampedStep = Math.max(0, Math.min(stepIndex, ch.steps.length - 1));
  const ghosts = stepBlocks(challengeId, clampedStep, gridSize);
  const remaining = ghosts.filter((g) => !isGhostFilled(g));
  return {
    ghosts,
    remaining,
    stepDone: remaining.length === 0,
    allDone: completedSteps.every(Boolean),
    completedSteps,
  };
}

export function creationAbilities(blocks) {
  let hasWheels = false;
  let hasFly = false;
  let hasDoors = false;
  let hasLights = false;
  let hasFriends = false;
  for (const item of blocks) {
    const p = PIECE_BY_ID[item.kind];
    if (!p) continue;
    if (p.spins) hasWheels = true;
    if (p.flies) hasFly = true;
    if (p.swings) hasDoors = true;
    if (p.glows) hasLights = true;
    if (p.alive) hasFriends = true;
  }
  return { hasWheels, hasFly, hasDoors, hasLights, hasFriends };
}

export const emptySlot = (world = 'meadow', title = '') => ({ world, title, blocks: [] });

export const newBlocksSave = () => ({
  version: 1,
  slot: 0,
  night: false,
  slots: [
    emptySlot('meadow', 'Rocket Meadow'),
    emptySlot('river', 'River Build'),
    emptySlot('moon', 'Space Build'),
    emptySlot('dino', 'Dino World'),
  ],
  doneChallenges: {},
  milestones: 0,
});

const validBlock = (raw) => (
  raw && typeof raw === 'object'
  && typeof raw.id === 'string' && raw.id.length > 0 && raw.id.length <= 48
  && Boolean(PIECE_BY_ID[raw.kind])
  && Boolean(COLOUR_BY_ID[raw.colour])
  && Number.isInteger(raw.x) && raw.x >= 0 && raw.x < 16
  && Number.isInteger(raw.y) && raw.y >= 0 && raw.y < MAX_HEIGHT
  && Number.isInteger(raw.z) && raw.z >= 0 && raw.z < 16
  && Number.isInteger(raw.rot) && raw.rot >= 0 && raw.rot <= 3
);

export function readBlocks(playerId, storage) {
  const fresh = newBlocksSave();
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(key(playerId)));
    if (!raw || raw.version !== 1 || !Array.isArray(raw.slots) || raw.slots.length !== SLOT_COUNT) return fresh;
    const slot = Number.isInteger(raw.slot) && raw.slot >= 0 && raw.slot < SLOT_COUNT ? raw.slot : 0;
    const slots = raw.slots.map((entry, idx) => {
      const world = WORLD_BY_ID[entry?.world] ? entry.world : fresh.slots[idx].world;
      const title = typeof entry?.title === 'string' ? entry.title.slice(0, 32) : fresh.slots[idx].title;
      const blocks = Array.isArray(entry?.blocks)
        ? entry.blocks.filter(validBlock).slice(0, MAX_BLOCKS).map(({ id, kind, x, y, z, colour, rot }) => ({ id, kind, x, y, z, colour, rot }))
        : [];
      return { world, title, blocks };
    });
    const doneChallenges = {};
    if (raw.doneChallenges && typeof raw.doneChallenges === 'object') {
      for (const id of Object.keys(CHALLENGE_BY_ID)) {
        if (raw.doneChallenges[id] === true) doneChallenges[id] = true;
      }
    }
    const milestones = Number.isInteger(raw.milestones) && raw.milestones >= 0 && raw.milestones <= 999 ? raw.milestones : 0;
    return { version: 1, slot, night: raw.night === true, slots, doneChallenges, milestones };
  } catch {
    return fresh;
  }
}

export function writeBlocks(playerId, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(playerId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
