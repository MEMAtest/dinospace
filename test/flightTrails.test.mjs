import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUTES,walkTo,trace} from '../src/rehearsal/pipAdventure.js';
test('Pip walks to chosen objects, respects locked goals and avoids walls on every route',()=>{
  for(const map of ROUTES){
    let code=[];
    const start=trace(map,code);
    for(const cell of map.walls)assert.equal(walkTo(map,start,cell),null);
    if(map.item!=null){
      assert.equal(walkTo(map,start,map.goal),null);
      code=walkTo(map,start,map.item);
      assert.equal(trace(map,code).got,true);
    }
    code.push(...walkTo(map,trace(map,code),map.goal));
    assert.equal(trace(map,code).won,true);
    assert.ok(code.length<=72);
  }
});
