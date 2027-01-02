import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// Every file does one job and can be read in one go: 1,000 lines at most, laid out normally.
// Long lines count too, or a crowded file could look small.
const MOST_LINES = 1000;
const WIDEST = 120; // average characters on a line

// Written by scripts, never by hand.
const MADE = new Set([
  'components/games/garage/carShapes.data.js',
  'components/games/chess/pieceShapes.data.js',
  'components/games/worldquest/kidShapes.data.js',
  'components/little/games/rescue/streetShapes.data.js',
  'data/offlineVoiceManifest.js',
  'components/games/worldquest/animalShelf.js',
  'components/games/dinos/dinoData.js',
  'components/games/faces/faceMap.js',
]);
// Older files that still need tidying. Take a name off when its file is done; never add one.
const TO_TIDY = new Set([
  'components/games/StorybookStudio.jsx',
  'components/games/worldquest/Mission.jsx',
  'components/games/worldquest/questWorld.js',
  'components/games/worldquest/worldQuest.css',
  'data/curriculumModules.js',
  'data/index.js',
  'discoveryPremium.css',
  'rehearsal/studio.css',
]);

const root = new URL('../src/', import.meta.url);
const files = (folder = '') =>
  readdirSync(new URL(folder, root), { withFileTypes: true }).flatMap((entry) => {
    const path = folder + entry.name;
    return entry.isDirectory() ? files(`${path}/`) : /\.(jsx?|css)$/.test(path) ? [path] : [];
  });
const tooBig = (path) => {
  const text = readFileSync(new URL(path, root), 'utf8');
  const lines = text.split('\n').length;
  return lines > MOST_LINES || (text.length > 6000 && Math.round(text.length / lines) > WIDEST);
};

test('no code file is too long or too crowded', () => {
  const big = files().filter((path) => !MADE.has(path) && !path.startsWith('components/games/worldquest/sculpted/') && tooBig(path));
  assert.deepEqual(big.filter((path) => !TO_TIDY.has(path)), [], 'split these into smaller files');
  assert.deepEqual([...TO_TIDY].filter((path) => !big.includes(path)), [], 'these are tidy now: take them off the list');
});
