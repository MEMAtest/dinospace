import test from 'node:test';
import assert from 'node:assert/strict';
import { createClockDay, getCanonicalTimeQuestionPool, isValidTimeRun } from '../src/data/timeLineAdventure.js';
import { readBookmark } from '../src/data/mathsBookmark.js';
import { timeNarrationSegments } from '../src/data/batch4Narration.js';

test('Clock days mix reading and setting, keep bank narration and avoid duplicate times', () => {
  const prompts = new Set([0,1,2].flatMap(getCanonicalTimeQuestionPool).map(q=>q.prompt));
  for(const chapter of [0,1,2]){
    let recentIds=[];
    for(let seed=0;seed<120;seed++){
      const run=createClockDay({chapter,seed,recentIds});
      assert.equal(isValidTimeRun(run,chapter),true);
      assert.equal(new Set(run.map(q=>q.label)).size,6);
      if(chapter<2) assert.deepEqual(run.map(q=>q.type),['read','set','read','set','read','set']);
      for(const q of run){
        assert.ok(prompts.has(q.prompt));
        assert.equal(timeNarrationSegments(q).join(' '),q.prompt);
      }
      recentIds=run.map(q=>q.id);
    }
  }
});

test('A player can resume a half-set clock, with no cross-player, altered or locked-level restores',()=>{
  const day=createClockDay({chapter:1,seed:8});
  const state={seed:8,level:1,round:1,first:1,locked:false,mistake:false,hint:true,clock:{hour:4,minute:45},recent:[],ids:day.map(q=>q.id)};
  const store={getItem:key=>key==='test_timeteller_bookmark_v1'?JSON.stringify(state):null};
  const resume=(player='test',unlock=1)=>readBookmark(player,'timeteller',unlock,store);
  assert.deepEqual(resume().clock,state.clock);
  assert.deepEqual(resume().run,day);
  assert.equal(resume('other'),null);
  assert.equal(resume('test',0),null);
  state.clock.minute=7;
  assert.equal(resume(),null);
  state.clock.minute=15;
  state.ids.reverse();
  assert.equal(resume(),null);
});
