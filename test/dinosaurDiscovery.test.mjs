import assert from 'node:assert/strict';
import test from 'node:test';
import { DISCOVERY_CREATURES, DISCOVERY_HABITATS, readDiscoveryStickers } from '../src/data/dinosaurDiscovery.js';

test('the preschool roster includes the requested creatures across distinct habitats', () => {
  assert.equal(DISCOVERY_CREATURES.length, 24);
  assert.equal(new Set(DISCOVERY_CREATURES.map(item => item.id)).size, 24);
  assert.deepEqual(DISCOVERY_HABITATS.map(item => [item.id, item.creatures.length]), [['land', 19], ['sea', 3], ['sky', 2]]);
  for (const name of ['T-Rex', 'Triceratops', 'Spinosaurus', 'Elasmosaurus']) {
    assert.ok(DISCOVERY_CREATURES.some(item => item.name === name), name);
  }
});

test('stickers from the old game are still read, one album for each child', () => {
  const store = (value) => ({ getItem: (key) => (key === 'askia_dinosaur_discovery_v1' ? value : null) });
  assert.deepEqual(readDiscoveryStickers(store('["spino","elasmo"]'), 'askia'), ['spino', 'elasmo']);
  assert.deepEqual(readDiscoveryStickers(store('["spino"]'), 'amari'), []);
  assert.throws(() => readDiscoveryStickers(store('{"unreadable":true}'), 'askia'));
});
