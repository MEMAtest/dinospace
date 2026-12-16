import test from 'node:test';
import assert from 'node:assert/strict';
import { climb, hitsRocket, towerLayout, floorAt, ladderTip } from '../src/components/little/games/adventureMotion.js';

test('Fuel Up counts drops on the ship and rejects empty sky at both sides and above', () => {
  for(const [left,top,width,height] of [[47,133,296,459],[98,168,623,650],[90,125,720,710]]){
    const box={left,top,width,height};
    const hit=(x,y)=>hitsRocket({x:left+width*x,y:top+height*y}, box);
    assert.equal(hit(.5,.5),true);
    for(const [x,y] of [[.036,.25],[.965,.25],[.5,.01],[.01,.8],[.5,1]])assert.equal(hit(x,y),false);
  }
});
test('Every can raises the flight by one marker, with a bounded stop at the destination',()=>{
  for(let n=1;n<=10;n++){
    assert.equal(climb(n,-1).distance,0);
    assert.equal(climb(n,1125).distance,n/2);
    assert.equal(climb(n,2250).distance,n);
    assert.equal(climb(n,9000).distance,n);
  }
  assert.deepEqual([2,5,10].map(n=>climb(n,2250).destination),['Clouds','Sky','Space']);
});
test('All tower windows are individually reachable and the ladder brings each animal back to the truck',()=>{
  for (const [w,h] of [[320,508],[390,785],[820,1118],[1440,838],[844,331]]){
    for(let n=2;n<=5;n++){
      const scene=towerLayout(w,h,n);
      assert.equal(floorAt(scene,scene.nozzle),0);
      assert.equal(floorAt(scene,{x:0,y:h*.6}),0);
      scene.windows.forEach((spot,i)=>{
        assert.equal(floorAt(scene,spot),i+1);
        assert.equal(floorAt(scene,{x:scene.x,y:spot.y}),i+1);
        assert.equal(floorAt(scene,ladderTip(scene,i+1,1)),i+1);
        assert.deepEqual(ladderTip(scene,i+1,0),scene.nozzle);
        assert.ok(spot.y+scene.size/2<h && spot.x+scene.size/2<w);
      });
    }
  }
});
