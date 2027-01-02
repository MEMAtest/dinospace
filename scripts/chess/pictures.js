// Makes the little pictures in src/assets/chess. Runs in a browser on the dev server, where a picture can be drawn:
// const all = await (await import('/scripts/chess/pictures.js')).pictures();  →  { name: data url }
import { Group } from 'three';
import { buildCritter } from '/src/components/games/critters/critters.js';
import { buildDinoKing } from '/src/components/games/chess/dinoKing.js';
import { finePieces } from '/src/components/games/chess/finePieces.js';
import { createStage } from '/src/components/games/dinos/stage.js';
import { goldPaint } from '/src/components/games/gamestable/cloudTop.js';
import { createPieces } from '/src/components/games/gamestable/tablePieces.js';
import { buildGuest } from '/src/components/little/games/shop/shopGuests.js';
import { fineStuff } from '/src/components/shared/fine/stuff.js';
import { snapThing } from '/src/components/shared/snap.js';

export function pictures() {
  const box = document.createElement('div'),
    canvas = document.createElement('canvas'),
    out = {};
  Object.assign(box.style, { position: 'fixed', inset: 0, width: '900px', height: '700px' });
  box.append(canvas);
  document.body.append(box);
  const stage = createStage(canvas, { calm: true, tick() {} }),
    { k } = stage,
    sets = { toy: createPieces(stage, goldPaint(stage)), classic: finePieces(stage, fineStuff(stage)) },
    snap = (name, px, make, turn) => {
      out[name] = snapThing(stage.renderer, k, `chess-${name}`, {
        ratio: stage.ratio(),
        px,
        build: () => {
          const g = new Group(),
            one = make();
          // `snapThing` turns everything a little; a piece looks straight at him.
          if (turn !== undefined) one.rotation.y = turn;
          g.add(one);
          return g;
        },
      });
    };
  for (const [look, set] of Object.entries(sets))
    for (const side of 'wb')
      for (const type of 'pnbrqk') snap(`${look}-${side}${type}`, 200, () => set.straight(side + type), 0.55);
  for (const one of ['star', 'gate']) snap(one, 200, () => sets.toy.straight(one));
  snap('dino', 260, () => buildDinoKing(k), -0.75);
  snap('owl', 260, () => buildCritter(k, 'owl'), -0.75);
  for (const boy of ['amari', 'askia']) snap(boy, 260, () => buildGuest(k, boy), -0.75);
  stage.dispose();
  box.remove();
  return out;
}
