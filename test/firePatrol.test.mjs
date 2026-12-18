import test from 'node:test';
import assert from 'node:assert/strict';
import {newBlock,readPatrol,writePatrol,streetPlan,transaction} from '../src/components/little/games/firePatrol.js';
import {commitPairLittleResult} from '../src/data/pairLittleProgress.js';
import {LITTLE_LEVELS} from '../src/data/littleGames.js';
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
test('All streets have reachable fires and 1–5 cats in distinct windows',()=>{
  let street=1;
  LITTLE_LEVELS.firerescue.forEach(({fires},level)=>fires.forEach((n,round)=>{
    const plan=streetPlan({...newBlock(level,level,street++),round});
    assert.equal(new Set(plan.fires.map(f=>f.slot)).size,n);
    assert.equal(new Set(plan.cats).size,1+(street-2)%5);
    assert.ok(plan.cats.every(i=>i>=0&&i<6));
  }));
});
test('Partial rescue is isolated by profile, ignores impossible rescues',()=>{
  const s=memory(),v=newBlock(2,0,1);
  v.out=[streetPlan(v).fires[0].slot];writePatrol('amari',v,s);
  assert.deepEqual(readPatrol('amari',true,s),v);
  assert.deepEqual(readPatrol('askia',false,s),newBlock(0,0,1));
  v.safe=streetPlan(v).cats;writePatrol('amari',v,s);
  assert.deepEqual(readPatrol('amari',true,s),newBlock(2,0,1));
});
test('Final street reload retries same transaction without a second play',()=>{
  const s=memory(),v={...newBlock(2,0,5),round:4};
  v.out=streetPlan(v).fires.map(f=>f.slot);v.safe=streetPlan(v).cats;
  writePatrol('amari',v,s);
  const save=()=>commitPairLittleResult({storage:s,gameId:'firerescue',playerId:'amari',bigKid:true,playedLevel:2,stars:3,transactionId:transaction(v)});
  assert.equal(save().plays,1);
  assert.deepEqual(readPatrol('amari',true,s),v);
  const result=save();assert.ok(result.recovered);assert.equal(result.plays,1);
});
