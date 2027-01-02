import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { entries, needsFile, needsOf } from '../scripts/animals/needs.mjs';
import { ANIMALS_IN } from '../src/data/animalNeeds.js';
import { ANIMAL_IDS, needAnimals } from '../src/components/games/worldquest/animals.js';
import { MODELS, buildThing } from '../src/components/games/worldquest/questModels.js';
import { CRITTERS } from '../src/components/games/critters/critters.js';
import { SPELL } from '../src/components/games/dinorescue/rescueList.js';
import { questKit } from '../src/components/games/worldquest/questKit.js';

const squeeze = (text) => text.replace(/[\s]+/g, '');

test('the list of animals in each game is up to date (node scripts/animals/needs.mjs)', () => {
  const now = readFileSync(new URL('../src/data/animalNeeds.js', import.meta.url), 'utf8');
  assert.equal(squeeze(now), squeeze(needsFile()));
});

test('the loader of every game with animals asks for them', () => {
  const list = ['gameCatalog.jsx', 'components/games/story/StoryStudio.jsx', 'components/games/room/GamesRoom.jsx']
    .map((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'))
    .join('\n');
  for (const name of Object.keys(ANIMALS_IN)) {
    const lines = list.split('\n').filter((line) => line.includes(`/${name}.jsx'`));
    assert.ok(lines.length, `${name} is in no list`);
    lines.forEach((line) => assert.ok(line.includes(`ANIMALS_IN.${name}`), line));
  }
  assert.ok(entries().every((entry) => needsOf(entry).every((id) => ANIMAL_IDS.includes(id))));
});

test('names in tables are found too: the fish of Dino Rescue is a clownfish', () => {
  const ids = ANIMALS_IN.DinoRescue.split(' ');
  for (const { model } of SPELL) {
    if (ANIMAL_IDS.includes(model) && !CRITTERS[model]) assert.ok(ids.includes(model), `${model} is not fetched`);
  }
  assert.ok(ids.includes('clownfish'));
});

test('an animal that was not fetched is an egg for now and never stops a game; it is there the next time', async () => {
  const said = [],
    { error } = console;
  console.error = (text) => said.push(text);
  let egg;
  try {
    egg = buildThing(questKit(), 'walrus');
  } finally {
    console.error = error;
  }
  assert.match(said[0], /walrus has not been fetched/);
  assert.equal(egg.children.length, 1);
  await needAnimals();
  assert.ok(buildThing(questKit(), 'walrus').children.length > 1);
  MODELS.forEach((id) => assert.ok(buildThing(questKit(), id), id));
});
