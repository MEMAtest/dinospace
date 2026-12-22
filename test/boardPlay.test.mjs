import test from 'node:test';
import assert from 'node:assert/strict';
import {cosmicDraft,chessTravel} from '../src/data/boardPlay.js';
const draft = marks=>({seed:4,round:2,board:[...marks].map(m=>m==='-'?null:m)});
test('Cosmic restores the player to move including pending bot replies',()=>{
 assert.equal(cosmicDraft(draft('X--------')).turn,'O');
 assert.equal(cosmicDraft(draft('X---O----')).turn,'X');
});
test('Cosmic excludes completed or impossible games from resume',()=>{
 for(const s of ['---------','XXXOO----','XO--','O--------','XX-------','OOOXX-X--','XOXXOOOXX','Z-X------'])assert.equal(cosmicDraft(draft(s)),null);
});
test('Chess travel starts on the correct square from either perspective',()=>{
 assert.deepEqual(chessTravel({from:'g1',to:'f3'},'white'),{x:1,y:2});
 assert.deepEqual(chessTravel({from:'g1',to:'f3'},'black'),{x:-1,y:-2});
});
