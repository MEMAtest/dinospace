import assert from 'node:assert/strict';
import test from 'node:test';
import {steer,nextFriend} from '../src/components/little/games/expeditionPace.js';
import {DISCOVERY_CREATURES} from '../src/data/dinosaurDiscovery.js';

test('a reversal turns on the spot before accelerating, without snapping across the angle boundary',()=>{
  let {heading,drive}=steer(0,-1,0,1/60,false);
  assert.equal(drive,0);
  for(let i=0;i<22;i++)({heading,drive}=steer(heading,-1,0,1/60,false));
  assert.equal(drive,1);
  const across=steer(heading,-1,-.01,1/60,false);
  assert.ok(Math.abs(across.heading-heading)<.02);
  assert.equal(steer(0,-1,0,.01,true).drive,1);
});

test('a continuous journey visits all 24 friends before returning, skipping completed trails',()=>{
  const roster=DISCOVERY_CREATURES;
  let friend=roster[0];
  const seen=[];
  for(let i=0;i<24;i++){
    seen.push(friend.id);
    friend=nextFriend(roster,friend.id,seen);
  }
  assert.equal(new Set(seen).size,24);
  assert.equal(friend,roster[0]);
  assert.equal(nextFriend(roster,friend.id,[roster[1].id]),roster[2]);
});
