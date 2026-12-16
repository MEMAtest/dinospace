import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUTES,walkTo,trace} from '../src/rehearsal/pipAdventure.js';
import {fly,starLanes} from '../src/components/little/games/orbitLogic.js';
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
test('each wing responds differently and all 25 combinations can collect three stars',()=>{
  const initial={x:.5,count:0,altitude:0};
  const speeds=new Set(),climbs=new Set();
  for(let wing=0;wing<5;wing++)for(let engine=0;engine<5;engine++){
    const start=fly(initial,.2,.12,wing,engine);
    speeds.add(start.x);climbs.add(start.altitude);
    let state=initial;
    for(let i=0;i<200;i++)state=fly(state,.5,.04,wing,engine);
    assert.equal(state.count,0);
    for(let i=0;i<400&&state.count<3;i++)state=fly(state,starLanes[state.count],.04,wing,engine);
    assert.equal(state.count,3);
    assert.equal(state.altitude,1);
  }
  assert.equal(speeds.size,5);
  assert.equal(climbs.size,5);
});
