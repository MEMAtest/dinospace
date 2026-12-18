import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rounds,
  initial,
  advance,
  checkNumber,
  readProgress,
  saveProgress,
  validProgress,readPick,savePick,shortcut,
} from '../src/components/games/makeTen.js';
import { mathsModel } from '../src/components/games/mathsModel.js';
import { rocketModel } from '../src/components/little/games/rocketModel.js';
import { timings } from '../src/components/little/games/rocketWorkshop.js';

for (const [round, [known, choices]] of rounds.entries()) {
  test('Make 10 round ' + (round + 1) + ' holds wrong choices and awards a single star', () => {
    const state = { round, solved: false, best: round };
    assert.equal(new Set(choices).size, 4);
    assert.deepEqual(
      choices.filter((x) => x + known === 10),
      [10 - known],
    );
    assert.equal(advance(state), state);
    for (const pick of [...choices, 0, 11, null]) {
      const solved = checkNumber(state, pick);
      if (pick !== 10 - known) {
        assert.equal(solved, state);
        continue;
      }
      assert.deepEqual(solved, { round, solved: true, best: round + 1 });
      assert.equal(checkNumber(solved, pick), solved);
      assert.equal(advance(solved).round, round + 1);
    }
  });
}
test('Make 10 replay, failed storage, player isolation and best score retention', () => {
  const data = new Map();
  const store = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  let p = initial;
  for (const [known] of rounds) {
    p = checkNumber(p, 10 - known);
    assert.ok(saveProgress('a', p, store));
    assert.deepEqual(readProgress('a', store), p);
    p = advance(p);
  }
  assert.equal(validProgress({ ...p, solved: true }), false);
  assert.deepEqual(readProgress('b', store), initial);
  assert.ok(saveProgress('a', advance(p), store));
  assert.deepEqual(readProgress('a', store), { ...initial, best: 6 });
  assert.equal(saveProgress('a', initial, store), false);
  assert.equal(
    saveProgress('a', initial, {
      getItem() {
        throw Error();
      },
    }),
    false,
  );
  assert.equal(saveProgress('a', initial, { getItem: () => '{', setItem: () => assert.fail() }), false);
});
test('all guesses have matching 3D counters including over ten, and all rocket parts produce finite meshes', () => {
  const original = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ strokeText() {}, fillText() {} }) }) };
  try {
    for (const [k, choices] of rounds) {
      for (const n of choices) {
        const model = mathsModel(k, n, false, false, false);
        const shown = model.group.children.filter(
          (x) => x.name === 'planet' && x.children.some(part=>part.geometry?.type==='SphereGeometry'),
        );
        assert.equal(shown.length, k + n);
      }
    }
    for (const phase of ['build', ...Object.keys(timings), 'landed']) {
      for (let i = 0; i < 5; i++) {
        const model = rocketModel(Array(6).fill(i), phase);
        model.pose(330, false);
        model.root.updateMatrixWorld();
        model.root.traverse((obj) => assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
      }
    }
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});
test('sparse planets, old choices and surplus survive for just the correct player and round',()=>{
 const m=new Map(),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.ok(savePick('x',0,[9,6],store));
 assert.deepEqual(readPick('x',initial,store),[9,6]);
 assert.deepEqual(readPick('y',initial,store),[]);
 assert.deepEqual(readPick('x',{round:1},store),[]);
 assert.deepEqual(readPick('x',{round:0,solved:true},store),[]);
 m.set('make10_pick:x',JSON.stringify({round:0,guess:6}));
 assert.deepEqual(readPick('x',initial,store),shortcut(6,6));
 for(const invalid of [[6,6],[1],[12],[6.5],[7,9,10]]) {
   savePick('x',0,invalid,store);
   assert.deepEqual(readPick('x',initial,store),[]);
 }
});
test('planet centres line up with their selectable cells on wide and tall boards',()=>{
 const model=mathsModel(6,2,false,false,false,[9,6]);
 for(const aspect of [.51,1,1.73]){
   model.pose(300,false,aspect);
   const cols=aspect<1?2:5,w=Math.max(model.width,model.height*aspect);
   model.group.children.forEach((node,index)=>{
     assert.equal(node.name,[7,8].includes(index)?'socket':'planet');
     assert.ok(Math.abs(node.position.x/w+.5-(index%cols+.5)/cols)<1e-6);
     assert.ok(Math.abs(.5-node.position.y*aspect/w-(Math.floor(index/cols)+.5)/(10/cols))<1e-6);
   });
 }
});
