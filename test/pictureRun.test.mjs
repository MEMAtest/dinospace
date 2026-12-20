import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreDino,restoreRun} from '../src/data/pictureRun.js';
import {JIGSAW_SCENES,LITTLE_LEVELS} from '../src/data/littleGames.js';
import {PUZZLE_POP_CHAPTERS} from '../src/data/puzzlePopBatch2.js';
import {SPOT_DIFFERENCE_SCENES} from '../src/data/spotDifferenceBatch2.js';
const base={seed:7,hints:1,missed:true,index:1};
test('all Spot pairs restore only distinct marks from the correct scene',()=>{
 for(const scene of SPOT_DIFFERENCE_SCENES){
  const scenes=SPOT_DIFFERENCE_SCENES.filter(s=>s.chapterIndex===scene.chapterIndex);
  const data={...base,order:scenes.map(s=>s.id),index:scenes.indexOf(scene),wrong:1,hinted:[],done:[scene.differences[0].id]};
  assert.equal(restoreRun(data,scenes).queue[data.index],scene);
  for(const done of [[...data.done,...data.done],['missing'],scene.differences.map(d=>d.id)])assert.equal(restoreRun({...data,done},scenes),null);
 }
});
test('Puzzle Pop restores tray order and rejects full, corrupt and out-of-range saves',()=>{
 for(const {scenes,grid} of PUZZLE_POP_CHAPTERS){
  const layout=Array.from({length:grid*grid},(_,i)=>i).reverse();
  const data={...base,order:scenes.map(s=>s.id),moves:3,layout,done:[2,0]};
  assert.deepEqual(restoreRun(data,scenes,grid).layout,layout);
  for(const bad of [{index:-1},{done:layout},{layout:[0,0]},{done:[layout.length]},{order:[]}]){
    assert.equal(restoreRun({...data,...bad},scenes,grid),null);
  }
 }
});
test('Dino Jigsaw restores all four rounds at each level with no duplicated pieces',()=>{
 for(const config of LITTLE_LEVELS.dinojigsaw)config.grids.forEach(([w,h],round)=>{
  const data={round,order:JIGSAW_SCENES.map(s=>s.id),placed:[0],tray:Array.from({length:w*h-1},(_,i)=>i+1),mistakes:1};
  assert.equal(restoreDino(data,config,JIGSAW_SCENES).round,round);
  assert.equal(restoreDino({...data,placed:[1]},config,JIGSAW_SCENES),null);
 });
});
