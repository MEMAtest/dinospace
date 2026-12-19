import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {getFactFinderAudio} from '../src/data/factFinder.js';
import {factStop} from '../src/data/factTrail.js';

test('Every voiced trail stop offers three distinct pictures and one match with a local name or fact clip',()=>{
  const seen = new Set();
  for(let i=0;i<48;i++){
    const {target,pictures,fact}=factStop(i);
    seen.add(target.id);
    assert.equal(new Set(pictures.map(p=>p.id)).size,3);
    assert.equal(pictures.filter(p=>p===target).length,1);
    const clip=getFactFinderAudio(target,fact);
    assert.ok([fact,target.name].includes(clip.text));
    assert.ok(existsSync('public'+clip.src));
    assert.ok(target.artKind || existsSync(target.image.src.startsWith('/')?'public'+target.image.src:new URL(target.image.src)));
  }
  assert.equal(seen.size,16);
});
