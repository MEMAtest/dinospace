// A board in one of the five lands, and a friend on a round stage beside it.
import { Group, Raycaster, Vector2, Vector3 } from 'three';
import { buildGuest } from '../../little/games/shop/shopGuests.js';
import { bake } from '../../little/games/train/trainModels.js';
import { stagePad } from '../../shared/stagePad.js';
import { buildKid } from '../worldquest/crewModels.js';
import { snapThing } from '../worldquest/questModels.js';
import { buildCritter } from '../critters/critters.js';
import { createStage, fitView } from '../dinos/stage.js';
import { goldPaint } from './cloudTop.js';
import { landTop } from './landTop.js';
import { plasterTable } from '../../shared/fine/slabs.js';
import { ROOM, fineStuff } from '../../shared/fine/stuff.js';
import { RIM, fineMarks, fineRowBoard } from './fineRow.js';
import { FRAME, GOLDEN, HIGH, WIDE, createBoard } from './tableBoard.js';
import { createPieces } from './tablePieces.js';
import { buildToy } from './tableToys.js';
import { sizeUp } from '../popup/popModels.js';

const HALF = WIDE / 2 + FRAME,
  FOV = 30;
// The board of each game.
export const boardIds = (kind) => ({ sudoku: ['grid'], tictactoe: ['row'] })[kind];

// The colours of the boards: [frame, squares of Tic-Tac-Toe, squares of Sudoku].
const SKINS = {
  jungle: ['#a5612c', ['#f6d58e', '#e3b765'], ['#fff6da', '#b9e08f']],
  beach: ['#0f8fb8', ['#9fe0ee', '#6cc8e0'], ['#ffffff', '#a9dff0']],
  snow: ['#2f6fd6', ['#c9e0fa', '#94c0f2'], ['#ffffff', '#b4d3fa']],
  moon: ['#46379e', ['#7f73e6', '#6a5dd6'], ['#ffffff', '#d6ceff']],
};
// `fine`: the board of slate and brass on a plain table, without the land around it.
export function createTableWorld(canvas, { ids, land, fine = false, who = 'amari', reduced = false, onLost } = {}) {
  const stage = createStage(canvas, { calm: true, reduced, onLost, reach: 8, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, solid, glow } = stage,
    gold = goldPaint(stage),
    stuff = fine ? fineStuff(stage) : null,
    pieces = fine ? fineMarks(stage, stuff, land.row.mine) : createPieces(stage, gold, buildToy, ids[0] === 'grid' ? 1.12 : 1.4),
    skin = SKINS[land.id],
    boards = Object.fromEntries(
      ids.map((id) => {
        const [a, b] = skin?.[id === 'row' ? 1 : 2] ?? [];
        const dress = fine
          ? { make: (n) => [fineRowBoard(stage, stuff, n, { wide: WIDE, high: HIGH })], lights: GOLDEN, way: '#e0b15a' }
          : skin && { frame: skin[0], a, b };
        return [id, createBoard(stage, pieces, id, gold, null, dress)];
      }),
    ),
    free = { bottom: 0.03, top: 0.03, left: 0.02, right: 0.02 };
  const brother = who === 'askia' ? 'amari' : 'askia';
  let open = null,
    rival = 'dino',
    shape = '',
    view = null,
    away = 0;
  camera.fov = fine ? 21 : FOV;
  camera.updateProjectionMatrix();
  const place = fine ? { tick() {} } : landTop(stage, gold, land.id, { edge: HALF + 0.4 });
  if (fine) {
    scene.add(plasterTable(stage, HIGH - 0.42, { wide: WIDE + RIM * 2 }));
    stage.sky('room', ROOM);
  }
  ids.forEach((id) => scene.add(boards[id].root));

  // ---- who plays against him -----------------------------------------------------------------------------------
  const { rival: foe } = land.row,
    rex = guest(),
    other = new Group(),
    pad = new Group();
  stagePad(k, pad, 1.18, 0);
  bake(pad, solid, glow);
  scene.add(rex.body, other, pad);
  // In the clouds it is the round dinosaur.
  function buildFoe() {
    const g = new Group();
    g.add(foe === 'dinosaur' ? buildCritter(k, 'dino') : buildToy(k, foe));
    return g;
  }
  function guest() {
    const body = new Group(),
      one = buildFoe(),
      { box, size } = sizeUp(one),
      s = Math.min(2.5 / size.y, 2.3 / Math.max(size.x, size.z));
    one.scale.multiplyScalar(s);
    one.position.y = -box.min.y * s;
    body.add(bake(one, solid, glow));
    const me = {
      body,
      big: 1,
      joy: 0,
      eat: 0,
      tick(dt, clock) {
        me.joy = Math.max(0, me.joy - dt);
        me.eat = Math.max(0, me.eat - dt);
        body.position.set(me.x, me.y + (me.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.7 : 0), me.z);
        body.rotation.set(
          me.eat > 0 ? Math.sin((me.eat / 0.55) * Math.PI) * 0.3 : 0,
          me.turn + (reduced ? 0 : Math.sin(clock * 1.3) * 0.08),
          0,
        );
      },
    };
    return me;
  }
  other.add(bake(buildKid(k, brother), solid, glow));
  const friend = { joy: 0, shown: 0 };

  const ray = new Raycaster(),
    pen = new Vector2();
  const at = (x, y) => {
    pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
    ray.setFromCamera(pen, camera);
    return ray.ray;
  };
  // Beside the board on a wide screen, behind it on a tall one.
  const wideOne = () => stage.size.width > stage.size.height * 1.15,
    seat = () => (wideOne() ? [HALF + 1.4, -1.6] : [0, -HALF - 1.45]),
    two = () => open === 'row' && !fine;
  function aim() {
    const { width, height } = stage.size,
      now = [width, height, open, ...Object.values(free)].join();
    if (now === shape || !open) return;
    shape = now;
    const points = [];
    const side = fine ? WIDE / 2 + RIM + 0.12 : HALF;
    for (const x of [-side, side])
      for (const z of [-side, side]) points.push(new Vector3(x, !fine ? 0 : z < 0 ? HIGH + 0.3 : -0.1, z));
    // What stands in the last row must not be cut off.
    for (const x of fine ? [] : [-1, 1])
      points.push(new Vector3(x * WIDE * 0.45, land.id === 'clouds' ? 1.9 : 2.3, -WIDE * 0.42));
    if (two()) {
      const [x, z] = seat();
      points.push(new Vector3(x + 1.2, 0, z), new Vector3(x - 1.2, 0, z), new Vector3(x, 2.5, z));
    }
    view = fitView({
      points,
      mid: new Vector3(0, 0, 0),
      way: 0,
      lean: (open === 'grid' ? 1.05 : 0.93) - (land.id === 'clouds' ? 0 : 0.08),
      fov: camera.fov,
      aspect: width / height,
      free,
      from: 9,
      to: 130,
    });
  }
  function tick(dt, clock) {
    aim();
    place.tick(clock);
    ids.forEach((id) => boards[id].tick(dt, clock));
    const dino = two() && rival === 'dino',
      grow = (v, yes) => (yes ? Math.min(1, v + dt * 2.4) : Math.max(0, v - dt * 3));
    away = grow(away, dino);
    friend.shown = grow(friend.shown, two() && rival === 'friend');
    rex.shown = away;
    const [x, z] = seat();
    pad.visible = two();
    pad.position.set(x, 0, z);
    rex.x = other.position.x = x;
    rex.z = other.position.z = z;
    rex.y = 0.02;
    rex.face = rex.turn = Math.atan2(-(2.6 - z), -x * 0.62);
    other.rotation.y = rex.turn;
    rex.tick(dt, clock);
    // `tick` lets it grow by itself; here it only comes when it is wanted.
    rex.body.visible = away > 0.01;
    rex.body.scale.setScalar(rex.big * Math.max(0.001, away));
    friend.joy = Math.max(0, friend.joy - dt);
    other.visible = friend.shown > 0.01;
    other.scale.setScalar(Math.max(0.001, friend.shown) * 1.45);
    other.position.y = 0.02 + (friend.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.8 : 0);
    if (view) {
      stage.look(open, view.p, view.l, dt, { seconds: 1, lift: 0.6 });
      stage.shine(middle.set(0, 0, 0));
    }
  }
  const middle = new Vector3();
  return {
    ids,
    board: (id) => boards[id],
    open(id, against = 'dino') {
      open = id;
      rival = against;
      shape = '';
      ids.forEach((one) => boards[one].appear(one === id));
    },
    against(next) {
      rival = next;
    },
    under(next) {
      Object.assign(free, next);
      shape = '';
    },
    settled: () => stage.settled(),
    touch: (x, y) => (open ? boards[open].touch(at(x, y)) : null),
    // Where a square of the open board is on the screen.
    find(i) {
      return stage.project(boards[open].spot(i));
    },
    nod() {
      rex.eat = 0.55;
    },
    cheer(mine) {
      rex.joy = mine ? 1.6 : 2.4;
      friend.joy = 2;
    },
    sparkle(id, cells, many = 14) {
      cells.forEach((i) => stage.burst(middle.copy(boards[id].spot(i, 0.6)), many, { speed: 4.5, size: 0.9 }));
    },
    // The face on the button for who plays: the dinosaur or his brother.
    faces: () =>
      ['dino', 'friend', 'owl', 'me'].map((one) => {
        const url = snapThing(stage.renderer, k, `gt-face-${one}`, {
          ratio: stage.ratio(),
          px: 200,
          build: () => {
            const g = new Group();
            g.add(
              one === 'owl' ? buildCritter(k, 'owl') : one === 'dino' ? buildFoe() : buildGuest(k, one === 'me' ? who : brother),
            );
            // They look along +x, and turn towards him.
            g.children[0].rotation.y = -0.75;
            return g;
          },
        });
        stage.renderer.setClearColor('#000000', 1);
        return url;
      }),
    // A little picture of a piece for a button.
    picture(kind, px = 200) {
      const url = snapThing(stage.renderer, k, `gt-${kind}`, { ratio: stage.ratio(), px, build: () => pieces.straight(kind) });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    state: () => ({ open, rival, busy: open ? boards[open].busy() : false, ratio: stage.ratio() }),
    stage,
    dispose() {
      pieces.dispose();
      stage.dispose();
    },
  };
}
