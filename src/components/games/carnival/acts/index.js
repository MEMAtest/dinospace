import { danceAct } from './dance.js';
import { drumsAct } from './drums.js';
import { lightsAct } from './lights.js';
import { lineAct } from './line.js';
import { ownAct } from './own.js';
import { paintAct } from './paint.js';
import { stonesAct } from './stones.js';
import { towerAct } from './tower.js';

// Every act gets the same helpers and answers the same questions: how big it is, what to say,
// what a finger does, what to point at. The street knows nothing else about them.
export const ACT_MAKERS = Object.freeze({
  line: lineAct,
  drums: drumsAct,
  paint: paintAct,
  tower: towerAct,
  dance: danceAct,
  lights: lightsAct,
  stones: stonesAct,
  own: ownAct,
});
