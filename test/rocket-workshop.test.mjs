import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nextSlot,
  readDesign,
  saveDesign,
  steps,
  variants,
  timings,
} from '../src/components/little/games/rocketWorkshop.js';
test('every workshop step has five choices, saves per player and allows revisiting the finished rocket', () => {
  const slots = new Map();
  const store = { getItem: (key) => slots.get(key) ?? null, setItem: (key, value) => slots.set(key, value) };
  const design = readDesign('a', store);
  for (let i = 0; i < steps.length; i++) {
    assert.equal(nextSlot(design), i);
    assert.equal(variants[i].length, 5);
    design[i] = i % 5;
    assert.ok(saveDesign('a', design, store));
    assert.deepEqual(readDesign('a', store), design);
  }
  assert.equal(nextSlot(design), -1);
  assert.equal(nextSlot(readDesign('b', store)), 0);
  design[1] = 4;
  assert.ok(saveDesign('a', design, store));
  assert.equal(readDesign('a', store)[1], 4);
});
test('bad designs and unreadable saves cannot overwrite another rocket', () => {
  const store = { getItem: () => '{', setItem: () => assert.fail('write') };
  assert.equal(saveDesign('a', [0, 1, 2, 3, 4, 1], store), false);
  assert.equal(saveDesign('a', [0, 1, 2, 3, 4, 5], store), false);
  assert.equal(saveDesign('a', [], store), false);
});

test('a test stops at ready for a child to launch and flight always ends at landing', () => {
  assert.equal(timings.testing[1], 'ready');
  assert.equal(timings.ready, undefined);
  let phase = 'three';
  for (const next of ['two', 'one', 'flight', 'landing', 'landed']) {
    assert.ok(timings[phase][0] >= 1000);
    assert.equal(timings[phase][1], next);
    phase = next;
  }
  assert.equal(timings.landed, undefined);
});

import {choices,ports,saveTrips,readTrips,validDesign} from '../src/components/little/games/rocketWorkshop.js';
test('every arrival opens a new body and paint for this pilot, including after a circuit',()=>{
  const db=new Map(),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  for(let i=1;i<=ports.length;i++){
    assert.ok(saveTrips('pilot',i,store));
    assert.equal(readTrips('pilot',store),i);
    assert.equal(readTrips('other',store),0);
    const ids=choices(0,i);
    assert.deepEqual(ids,choices(4,i));
    assert.equal(new Set(ids).size,5+Math.min(i,3));
    for(const id of ids)assert.ok(validDesign([id,1,2,3,id,null]));
  }
  assert.equal(validDesign([8,1,2,3,0,null]),false);
});
