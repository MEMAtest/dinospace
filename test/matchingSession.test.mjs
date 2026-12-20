import test from 'node:test';
import assert from 'node:assert/strict';
import {MEMORY_LEVELS} from '../src/data/index.js';
import {LITTLE_LEVELS} from '../src/data/littleGames.js';
import {memorySession,newShadows,shadowSession} from '../src/data/matchingSession.js';

test('Memory restores exact positions and rejects impossible saves in every level',()=>{
  for(const level of MEMORY_LEVELS){
    const saved={id:level.id,seed:24,pairs:[level.emojis[0]],moves:2,seconds:7,peek:true,open:null};
    const {deck}=memorySession(level,saved);
    assert.equal(deck.filter(c=>c.matched).length,2);
    const open=deck.findIndex(c=>!c.matched);
    assert.deepEqual(memorySession(level,{...saved,open}).deck,deck.map((c,i)=>({...c,flipped:i===open})));
    for(const change of [{seed:0},{open:deck.findIndex(c=>c.matched)},{moves:0},{pairs:level.emojis},{open:deck.length}]){
      assert.equal(memorySession(level,{...saved,...change}),null);
    }
  }
});
test('Shadow restores unique playable boards and rejects corrupted choices',()=>{
  for(const config of LITTLE_LEVELS.shadowmatch){
    const boards=newShadows(config,null);
    const saved={boards,kinds:config.kinds,round:boards.length-1,mistakes:2};
    assert.deepEqual(shadowSession(config,structuredClone(saved)),saved);
    for(const bad of [null,{...boards[0],target:'missing'},{...boards[0],choices:boards[0].choices.map(()=>boards[0].target)}]){
      assert.equal(shadowSession(config,{...saved,boards:[bad,...boards.slice(1)]}),null);
    }
    assert.equal(shadowSession(config,{...saved,round:boards.length}),null);
  }
});
