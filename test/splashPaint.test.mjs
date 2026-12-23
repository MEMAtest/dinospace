import test from 'node:test';
import assert from 'node:assert/strict';
import { paintBoard, shades, quests } from '../src/components/games/splashPaint.js';

test('overlap respects paint recipes, single stroke and paper boundaries',()=>{
 const board=paintBoard(32,32);
 board.daub(8,12,6,1,{}); board.checkpoint();
 const hits={};
 board.daub(15,12,6,2,hits); board.daub(15,12,6,2,hits);
 assert.equal(shades[board.sample(11,12)],'#f28b35');
 assert.ok(hits[3]>0);
 assert.equal(board.sample(6,12),1);
 assert.equal(board.sample(17,12),2);
 board.undo();assert.equal(board.sample(11,12),1);
 board.daub(0,0,8,4,{});
 assert.equal(board.sample(31,0),0);
 board.clear(); assert.equal(board.sample(0,0),0);
 board.undo(); assert.equal(board.sample(0,0),4);
});
test('all goals make a distinct scarf colour in either order',()=>{
 assert.equal(new Set(quests.map(q=>shades[q.mask])).size,7);
 for(const {a,b,mask} of quests){
  assert.equal(mask,b|a);
  assert.match(shades[mask],/^#[0-9a-f]{6}$/);
 }
});
test('undo restores the scarf and paint together, including after clearing a sheet',()=>{
 const pad=paintBoard(80,80);
 for(const mask of [1,2]){
   pad.checkpoint();pad.daub(40,40,12,mask,{});pad.mark(pad.sample(40,40));
 }
 pad.clear();
 assert.equal(pad.lastShade,undefined);
 pad.undo();
 assert.equal(pad.lastShade,3);
 pad.undo();
 assert.equal(pad.lastShade,1);
 assert.equal(pad.sample(40,40),1);
});
test('turning the device keeps round paint, the original pixels and undo history',()=>{
 const pad=paintBoard(100,200);
 pad.checkpoint();pad.daub(50,100,20,1,{});pad.mark(1);
 pad.checkpoint();pad.daub(50,100,20,2,{});pad.mark(3);
 const before=pad.pixels.slice();
 pad.resize(200,100);
 assert.equal(pad.sample(100,50),3);
 assert.equal(pad.sample(111,50),0);
 assert.equal(pad.sample(100,61),0);
 assert.equal(pad.sample(109,50),3);
 assert.equal(pad.sample(100,59),3);
 pad.resize(100,200);
 assert.deepEqual(pad.pixels,before);
 pad.resize(200,100);
 pad.undo();
 assert.equal(pad.sample(100,50),1);
 assert.equal(pad.lastShade,1);
 pad.resize(100,200);
 assert.equal(pad.sample(50,100),1);
 pad.undo();
 assert.equal(pad.sample(50,100),0);
});

import { packSheet,unpackSheet } from '../src/components/games/splashPaint.js';
test('reload retains exact pigments and rejects incomplete or oversized drafts',()=>{
 const pixels=Uint8Array.from([0,0,3,3,31,4]);
 const draft={width:3,height:2,shade:3,runs:packSheet(pixels)};
 assert.deepEqual(unpackSheet(draft).pixels,pixels);
 assert.equal(unpackSheet({...draft,width:2001}),undefined);
 assert.equal(unpackSheet({...draft,runs:'z'}),undefined);
});
