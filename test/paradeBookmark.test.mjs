import test from 'node:test';
import assert from 'node:assert/strict';
import {createPatternRun,PATTERN_CHAPTERS} from '../src/data/patternAdventure.js';
import {readParade,saveParade} from '../src/data/paradeBookmark.js';
test('Pattern checkpoint restores only the current chapter and same player order and support flags',t=>{
  const items=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)}});
  t.after(()=>delete globalThis.localStorage);
  const recent=['blue-gold','leaf-coral'];
  for(const [chapter,{id}] of PATTERN_CHAPTERS.entries()){
    const run=createPatternRun(id,241,recent);
    const progress={unlockedChapterIndex:chapter,recentMissionIds:run.rounds.map(r=>r.id)};
    const saved={seed:run.seed,recent,chapter,index:3,hint:true,assisted:2};
    saveParade('a',saved);
    const resume=readParade('a',progress);
    assert.deepEqual(resume.run,run);
    assert.ok(resume.mistake&&resume.hint&&resume.index===3);
    assert.equal(readParade('b',progress),null);
    assert.equal(readParade('a',{...progress,unlockedChapterIndex:chapter-1}),null);
    for(const error of [{seed:1234},{chapter:5},{recent:null},{assisted:6},{index:-1},{index:6}]){
      saveParade('a',{...saved,...error});
      assert.equal(readParade('a',progress),null);
    }
    saveParade('a',null);assert.equal(readParade('a',progress),null);
  }
});
