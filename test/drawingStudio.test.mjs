import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pictureFrame,inkPoint,stampAt} from '../src/components/games/creativeInk.js';

for(const [width,height] of [[366,569],[780,840],[1400,615]]){
  test('studio fits picture and maps taps onto original art at '+width,()=>{
    const bounds={x:110,y:60,width:760,height:580};
    const surface={width,height,...pictureFrame(width,height,bounds)};
    assert.deepEqual(inkPoint(surface,{x:.5,y:.5},true),[490,350]);
    const stamps=[{point:[490,350],region:'face'},{point:[490,350],region:'coat'}];
    assert.equal(stampAt(surface,stamps,{x:.5,y:.5},'face'),0);
    assert.equal(stampAt(surface,stamps,{x:.5,y:.5},'coat'),1);
    assert.equal(stampAt(surface,stamps,{x:.2,y:.2},'face'),-1);
    assert.equal(stampAt(surface,[{point:[500,350]}],{x:.5,y:.5}),0);
  });
}
