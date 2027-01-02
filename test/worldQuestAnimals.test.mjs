import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { questKit } from '../src/components/games/worldquest/questKit.js';
import { ANIMAL_IDS, buildAnimal, needAnimals } from '../src/components/games/worldquest/animals.js';
import { Group } from 'three';
import { SPECIES } from '../scripts/animals/species.mjs';

await needAnimals();

test('every sculpted animal is in the game', () => assert.deepEqual([...ANIMAL_IDS].sort(), Object.keys(SPECIES).sort()));

test('every animal opens, has bones that move, and is small enough for a tablet', () => {
  for (const id of ANIMAL_IDS) {
    const g = buildAnimal(questKit(), new Group(), id); let skin; g.traverse((node) => { if (node.isSkinnedMesh) skin = node; });
    const { index, attributes: { position, skinIndex, color } } = skin.geometry; assert.ok(index.count / 3 <= 10000, `${id} is too heavy`);
    assert.ok(index.array.every((v) => v < position.count), `${id} has a broken triangle`); assert.ok(skinIndex.array.every((b) => b < skin.skeleton.bones.length), `${id} has a missing bone`); assert.ok(color.array.every((v) => v >= 0 && v <= 1), `${id} has a bad colour`);
    assert.ok(g.userData.wheels.filter((part) => part.userData.swing).length >= 2, `${id} does not move`);
    const box = new Box3().setFromObject(g); assert.ok(box.max.y - box.min.y < 4.2 && box.max.x > 0.3, `${id} is the wrong size`);
  }
});

test('land animals stand on the ground', () => { for (const id of ['zebra', 'elephant', 'lion', 'giraffe', 'camel', 'ostrich', 'fennec', 'jaguar', 'tapir', 'emperor', 'chick', 'cryo', 'macaw', 'treefrog']) { const low = new Box3().setFromObject(buildAnimal(questKit(), new Group(), id)).min.y; assert.ok(Math.abs(low) < 0.05, `${id} stands at ${low}`); } });
