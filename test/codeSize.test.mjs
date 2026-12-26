import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// Every file does one job and can be read in one go: 1,000 lines at most, laid out normally.
// Long lines count too, or a crowded file could look small.
const MOST_LINES = 1000;
const WIDEST = 120; // average characters on a line

// Written by scripts, never by hand.
const MADE = new Set([
  'data/offlineVoiceManifest.js',
  'components/games/worldquest/animalData.js',
]);
// Older files that still need tidying. Take a name off when its file is done; never add one.
const TO_TIDY = new Set([
  'components/games/StorybookSeriesLibrary.jsx',
  'components/games/StorybookStudio.jsx',
  'components/games/critters/critters.js',
  'components/games/critters/things.js',
  'components/games/magicwords/MagicWords.jsx',
  'components/games/magicwords/magicWorld.js',
  'components/games/racer/raceModels.js',
  'components/games/racer/raceWorld.js',
  'components/games/racer/starRacers.css',
  'components/games/town/BuildTown.jsx',
  'components/games/town/townModels.js',
  'components/games/town/townWorld.js',
  'components/games/tunes/partyWorld.js',
  'components/games/wildpark/WildPark.jsx',
  'components/games/wildpark/parkModels.js',
  'components/games/wildpark/parkWords.js',
  'components/games/wildpark/parkWorld.js',
  'components/games/wildpark/wildPark.css',
  'components/games/worldquest/Mission.jsx',
  'components/games/worldquest/crewModels.js',
  'components/games/worldquest/iceModels.js',
  'components/games/worldquest/japanModels.js',
  'components/games/worldquest/littleWords.js',
  'components/games/worldquest/oldModels.js',
  'components/games/worldquest/questScenery.js',
  'components/games/worldquest/questWords.js',
  'components/games/worldquest/questWorld.js',
  'components/games/worldquest/ukModels.js',
  'components/games/worldquest/worldQuest.css',
  'components/little/games/rescue/streetWorld.js',
  'components/little/games/train/TrainIcons.jsx',
  'components/shared/KidPopIcon.jsx',
  'data/curriculumModules.js',
  'data/factFinder.js',
  'data/index.js',
  'data/oddOneOutAdventure.js',
  'discoveryPremium.css',
  'gameCatalog.jsx',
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
  const big = files().filter((path) => !MADE.has(path) && tooBig(path));
  assert.deepEqual(big.filter((path) => !TO_TIDY.has(path)), [], 'split these into smaller files');
  assert.deepEqual([...TO_TIDY].filter((path) => !big.includes(path)), [], 'these are tidy now: take them off the list');
});
