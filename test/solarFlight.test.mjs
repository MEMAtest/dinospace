import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectionDistance, flightPose, nextDiscovery } from '../src/components/games/solarFlight.js';

test('Solar flight climbs, coasts then lands even after a delayed frame', () => {
  assert.deepEqual(flightPose(0), {progress:0, lift:0, landed:false});
  assert.deepEqual(flightPose(820), {progress:.5, lift:1, landed:false});
  let previous=0;
  for(let ms=0;ms<1640;ms+=10) {
    const pose=flightPose(ms);
    assert.ok(pose.progress>=previous && pose.progress<=1);
    assert.ok(pose.lift>=0 && pose.lift<=1);
    assert.equal(pose.landed,false);
    previous=pose.progress;
  }
  assert.deepEqual(flightPose(5000), {progress:1, lift:0, landed:true});
});

test('Solar close-ups leave visible margins on the short side including Saturn rings', () => {
  for (const aspect of [.4,.75,1,1.75,3]) {
    const fov=48;
    const halfAngle = Math.atan(Math.min(1,aspect)*Math.tan(fov*Math.PI/360));
    assert.ok(inspectionDistance(.5,false,fov,aspect)*Math.sin(halfAngle) > .5);
    assert.ok(inspectionDistance(1.48,true,fov,aspect)*Math.sin(halfAngle) > 1.48*2.05);
  }
});

test('Direct spins collect fresh discoveries before repeating and mission replay is independent', () => {
  const planet = {name:'Mars',facts:['one','two','three']};
  const earned = {'Mars-0':true,'Mars-2':true,'Earth-1':true};
  assert.equal(nextDiscovery(planet, earned, undefined, 2),1);
  const all = {...earned,'Mars-1':true};
  assert.equal(nextDiscovery(planet, all, undefined, 2),0);
  assert.equal(nextDiscovery(planet, all, undefined, 0),1);
  assert.equal(nextDiscovery(planet, all, [], 2),0);
  assert.equal(nextDiscovery(planet, all, [0,1], 0),2);
});
