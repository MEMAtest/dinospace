import test from 'node:test';
import assert from 'node:assert/strict';
import {blankCard,cardWords,loadCreative,saveCreative,validCards} from '../src/data/creativeDraft.js';
const fresh={at:0,cards:[blankCard(0)]};
function memory(){
  const db=new Map();
  return {getItem:key=>db.get(key)??null,setItem:(key,v)=>db.set(key,v)};
}
test('Cards stay with their author and a stale tab cannot replace another edit',()=>{
  const storage=memory();
  const read=id=>loadCreative(id,fresh,validCards,storage);
  const prior=read('one');
  const album={at:1,cards:[{planet:'Mars',message:'I see two moons!',stamped:true},blankCard(1)]};
  saveCreative('one',prior,album,storage);
  assert.equal(saveCreative('one',prior,fresh,storage).failed,true);
  assert.deepEqual(read('one').value,album);
  assert.deepEqual(read('two').value,fresh);
});
test('Unreadable drafts and write failures leave text recoverable',()=>{
  const storage=memory();
  storage.setItem('draft','broken');
  const prior=loadCreative('draft',fresh,validCards,storage);
  assert.equal(prior.blocked,true);
  assert.equal(saveCreative('draft',prior,fresh,storage).failed,true);
  assert.equal(storage.getItem('draft'),'broken');
  const denied={...storage,setItem(){throw Error()}};
  const edit={topic:'A little dinosaur',style:'3d'};
  const result=saveCreative('topic',{raw:null},edit,denied);
  assert.equal(result.failed,true);
  assert.deepEqual(result.value,edit);
});
test('A stamp needs four words and a recognised planet',()=>{
  assert.equal(cardWords('...  🌟 see   two moons!'),3);
  assert.equal(validCards({at:0,cards:[{...blankCard(0),stamped:true}]}),false);
  assert.equal(validCards({at:0,cards:[{...blankCard(0),planet:'unknown'}]}),false);
  assert.equal(validCards({at:1,cards:[blankCard(0)]}),false);
});
