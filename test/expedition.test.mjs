import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {DISCOVERY_CREATURES} from '../src/data/dinosaurDiscovery.js';
import {buildCreature,discoveryColours} from '../src/components/little/games/discoveryModel.js';
import {expeditionFor,readTrail,recordFind,discover} from '../src/data/expedition.js';

test('all creatures have an animated model, five distinct facts and a reachable diet',()=>{
  assert.equal(DISCOVERY_CREATURES.length,24);
  for(const creature of DISCOVERY_CREATURES){
    const trail=expeditionFor(creature);
    assert.equal(new Set(Object.values(trail.facts)).size,5);
    assert.ok(Object.values(trail.facts).every(s=>s?.length>10));
    const choices=['plants',trail.food==='fish'?'fish':'meat'];
    assert.equal(choices.filter(c=>discover(trail,c)==='food').length,trail.food==='both'?2:1);
    assert.equal(discover(trail,'other'),null);
    assert.ok(discoveryColours[creature.id]);
    const model=buildCreature(creature.id);
    const snapshots=[0,390,900].map(t=>{
      model.pose(t,false,1,{moving:true,call:t/1000});
      const bounds=new Box3().setFromObject(model.group);
      assert.ok(!bounds.isEmpty()&&Number.isFinite(bounds.max.x));
      return bounds.min.toArray();
    });
    assert.notDeepEqual(snapshots[0],snapshots[1]);
  }
});
test('facts persist once per player and species, preserving unknown or damaged records',()=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  for(const key of ['food','food','legacy','egg'])recordFind(storage,'a','rex',key);
  assert.deepEqual(readTrail(storage,'a','rex'),['food','legacy','egg']);
  assert.deepEqual(readTrail(storage,'b','rex'),[]);
  assert.deepEqual(readTrail(storage,'a','spino'),[]);
  const key=[...map.keys()][0];
  map.set(key,'invalid');
  assert.throws(()=>recordFind(storage,'a','rex','egg'));
  assert.equal(map.get(key),'invalid');
});
