// The chess kingdom in the clouds: the map with its islands, the board, and the dinosaur who plays against him.
import { Group, Raycaster, Vector2, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildGuest, guestOf, makeGuest } from '../../little/games/shop/shopGuests.js';
import { stagePad } from '../../shared/stagePad.js';
import { createStage, fitView } from '../dinos/stage.js';
import { buildCritter } from '../critters/critters.js';
import { cloudTop, goldPaint } from '../gamestable/cloudTop.js';
import { FRAME, GOLDEN, HIGH, WIDE, createBoard } from '../gamestable/tableBoard.js';
import { createPieces } from '../gamestable/tablePieces.js';
import { snapThing } from '../worldquest/questModels.js';
import { plasterTable } from '../../shared/fine/slabs.js';
import { fineStuff } from '../../shared/fine/stuff.js';
import { RIM, fineBoard } from './fineBoard.js';
import { finePieces } from './finePieces.js';
import { buildDinoKing } from './dinoKing.js';
import { buildKingdom, castleWall } from './kingdom.js';

const HALF = WIDE / 2 + FRAME,
  FOV = 30,
  ROOM = { top: '#e3d8ce', low: '#e3d8ce', fog: '#d9ccc0', air: ['#fbf6f2', '#c9b9ab', 2.3], sun: ['#fff3e6', 1.4] };

export function createChessWorld(canvas, { ids, who = 'amari', reduced = false, onLost } = {}) {
  const stage = createStage(canvas, { calm: true, reduced, onLost, reach: 9, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, solid, glow } = stage,
    gold = goldPaint(stage),
    pieces = createPieces(stage, gold),
    // Two boards: the castle with the toy pieces, and the one of stone and brass with the classic pieces.
    stuff = fineStuff(stage),
    turned = finePieces(stage, stuff),
    boards = {
      toy: createBoard(stage, pieces, 'chess', gold, castleWall),
      classic: createBoard(stage, turned, 'chess', gold, null, {
        make: () => [fineBoard(stage, stuff, { wide: WIDE, high: HIGH })],
        lights: GOLDEN,
        way: '#b9791b',
      }),
    },
    table = plasterTable(stage, HIGH - 0.42, { wide: WIDE + RIM * 2 }),
    kingdom = buildKingdom(stage, pieces, gold, ids),
    place = cloudTop(stage, gold, { edge: HALF + 0.9 }),
    free = { bottom: 0.03, top: 0.03, left: 0.02, right: 0.02 };
  camera.fov = FOV;
  camera.updateProjectionMatrix();
  Object.values(boards).forEach((one) => {
    scene.add(one.root);
    one.appear(false, true);
  });
  scene.add(table);
  let board = boards.toy,
    room = null;
  // The clouds, or the table in a quiet room.
  function around(next) {
    if (room === next) return;
    room = next;
    // The real board is seen from further away, through a longer lens.
    camera.fov = next === 'room' ? 21 : FOV;
    camera.updateProjectionMatrix();
    place.show(next === 'clouds');
    table.visible = next === 'room';
    if (next === 'room') stage.sky('room', ROOM);
  }
  around('clouds');
  let open = null, // null is the map, 'board' is a mission, 'battle' has the other one beside it
    rival = 'dino',
    shape = '',
    view = null;

  // ---- who plays against him: the dinosaur with a little crown, or his brother -----------------------------------
  const pad = new Group(),
    brother = who === 'askia' ? 'amari' : 'askia',
    guests = {
      dino: guestOf(buildDinoKing(k), solid, glow),
      friend: makeGuest(k, brother, null, solid, glow),
    },
    mood = { joy: 0, sad: 0, think: 0 },
    shown = { dino: 0, friend: 0 };
  stagePad(k, pad, 1.2, 0);
  bake(pad, solid, glow);
  scene.add(pad, guests.dino.all, guests.friend.all);
  const wideOne = () => stage.size.width > stage.size.height * 1.12,
    seat = () => (wideOne() ? [HALF + 1.85, -1.5] : [0, -HALF - 1.7]);

  const ray = new Raycaster(),
    pen = new Vector2(),
    middle = new Vector3();
  const at = (x, y) => {
    pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
    ray.setFromCamera(pen, camera);
    return ray.ray;
  };
  function aim() {
    const { width, height } = stage.size,
      now = [width, height, open, ...Object.values(free)].join();
    if (now === shape) return;
    shape = now;
    let points = [];
    if (!open) {
      kingdom.lay(width > height * 1.9 ? 'long' : wideOne() ? 'wide' : width > height * 0.62 ? 'square' : 'tall');
      points = kingdom.points();
    } else {
      // On a small screen a big board needs all the room there is: there the wall may go to the very edge.
      const real = open === 'real' || open === 'menu',
        fine = room === 'room',
        tight = !real && board.size() === 8 && Math.min(width, height) < 480,
        more = tight ? -0.3 : 0.2;
      if (fine) {
        const [side, far] = [WIDE / 2 + RIM, WIDE / 2 + RIM];
        for (const x of [-side - 0.7, side + 0.1])
          points.push(new Vector3(x, HIGH - 0.4, far + 0.15), new Vector3(x, HIGH, -far));
        for (const x of [-1, 1]) points.push(new Vector3(x * WIDE * 0.42, 1.5, -WIDE * 0.44));
      } else {
        for (const x of [-HALF - more, HALF + more]) for (const z of [-HALF, HALF + more]) points.push(new Vector3(x, 0, z));
        // What stands in the last row must not be cut off, and the towers neither.
        if (!tight && !real) for (const x of [-HALF, HALF]) points.push(new Vector3(x, 1.95, -HALF));
        for (const x of [-1, 1])
          points.push(new Vector3(x * WIDE * 0.45, board.size() === 8 ? 1.35 : 1.75, -WIDE * (real ? 0.47 : 0.42)));
      }
      if (open === 'battle') {
        const [x, z] = seat();
        points.push(new Vector3(x + 1.15, 0, z), new Vector3(x - 1.15, 0, z), new Vector3(x, 2.75, z));
      }
    }
    view = fitView({
      points,
      mid: new Vector3(0, 0, 0),
      way: 0,
      lean: open
        ? room === 'room'
          ? height > width
            ? 0.98
            : 0.86
          : board.size() === 8 && height < 480
            ? 1.16
            : open === 'real' || open === 'menu'
              ? 1.1
              : 1.03
        : width > height * 1.9
          ? 0.5
          : wideOne()
            ? 0.62
            : 0.78,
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
    kingdom.tick(dt, clock);
    Object.values(boards).forEach((one) => one.tick(dt, clock));
    const [x, z] = seat();
    for (const key of Object.keys(mood)) mood[key] = Math.max(0, mood[key] - dt);
    pad.position.set(x, 0, z);
    const here = open === 'battle';
    pad.visible = here;
    for (const [id, guest] of Object.entries(guests)) {
      const yes = here && rival === id;
      shown[id] = yes ? Math.min(1, shown[id] + dt * 2.4) : here ? Math.max(0, shown[id] - dt * 4) : 0;
      const { all } = guest,
        size = 2.35;
      all.visible = shown[id] > 0.01;
      all.scale.setScalar(Math.max(0.001, shown[id]) * size);
      const hop = mood.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.55 : 0;
      all.position.set(x, 0.02 + size * 0.5 * shown[id] + hop, z);
      // It looks at the board; it bends over it while it thinks.
      all.rotation.y = wideOne() ? -0.55 : 0;
      all.rotation.x = reduced ? 0 : mood.think > 0 ? 0.2 + Math.sin(clock * 5) * 0.05 : mood.sad > 0 ? 0.3 : 0;
      guest.move(clock * 1000, dt, { joy: mood.joy, reduced });
    }
    if (view) {
      stage.look(`${open}`, view.p, view.l, dt, { seconds: 1.1, lift: 0.8 });
      stage.shine(middle.set(0, 0, 0));
    }
  }
  const world = {
    get board() {
      return board;
    },
    map(next, crowns) {
      open = null;
      around('clouds');
      shape = '';
      kingdom.mark(next, crowns);
      kingdom.appear(true);
      Object.values(boards).forEach((one) => one.appear(false));
    },
    // `kind`: 'board' for a mission, 'battle' with the other one beside it, 'real' for a whole game of chess.
    play(kind, against = 'dino', look = 'toy') {
      open = kind;
      board = boards[look];
      around(look === 'classic' ? 'room' : 'clouds');
      Object.values(boards).forEach((one) => one !== board && one.appear(false));
      board.arrow();
      rival = against;
      shape = '';
      kingdom.appear(false);
      board.appear(true);
      board.light([]);
      board.hold(null);
      board.cursor(null);
      board.lost([], [], true);
    },
    greet: (id) => kingdom.greet(id),
    against(next) {
      rival = next;
    },
    under(next) {
      Object.assign(free, next);
      shape = '';
    },
    settled: () => stage.settled(),
    touch: (x, y) => (open ? board.touch(at(x, y)) : null),
    carry(i, x, y) {
      board.carry(i, at(x, y));
    },
    find: (i) => stage.project(board.spot(i)),
    // The buttons on the map: where each island is on the screen, and how big it looks.
    islands: () =>
      ids.map((id) => {
        const a = stage.project(kingdom.spot(id, id === 'castle' ? 1.35 : 0.75)),
          b = stage.project(kingdom.spot(id, -0.35)),
          rim = stage.project(kingdom.spot(id, -0.02, 1)),
          c = stage.project(kingdom.spot(id, id === 'castle' ? 3.6 : 2));
        return { id, x: a.x, y: a.y, foot: rim.y, high: Math.abs(b.y - c.y) };
      }),
    think: () => (mood.think = 1),
    // `mine`: he did something good, and the other one hangs its head; or the other one is glad.
    cheer(mine, long = 2.2) {
      mood[mine ? 'sad' : 'joy'] = long;
      if (rival === 'friend') mood.joy = long;
    },
    sparkle(cells, many = 14) {
      cells.forEach((i) => stage.burst(middle.copy(board.spot(i, 0.6)), many, { speed: 4.5, size: 0.9 }));
    },
    // The face on the button for who plays: the dinosaur or his brother.
    face(one) {
      const url = snapThing(stage.renderer, k, `chess-face-${one}`, {
        ratio: stage.ratio(),
        px: 260,
        build: () => {
          const g = new Group(),
            body =
              one === 'dino'
                ? buildDinoKing(k)
                : one === 'owl'
                  ? buildCritter(k, 'owl')
                  : buildGuest(k, one === 'me' ? who : brother);
          body.rotation.y = -0.75;
          g.add(body);
          return g;
        },
      });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    // A little picture of a piece for a button.
    picture(kind, px = 160, set = pieces) {
      const url = snapThing(stage.renderer, k, `chess-${kind}${set === turned ? '-classic' : ''}`, {
        ratio: stage.ratio(),
        px,
        build: () => {
          const g = new Group(),
            one = set.straight(kind);
          // `snapThing` turns everything a little; a piece looks straight at him.
          one.rotation.y = /^[wb]/.test(kind) && kind.length === 2 ? 0.55 : one.rotation.y;
          g.add(one);
          return g;
        },
      });
      stage.renderer.setClearColor('#000000', 1);
      return url;
    },
    classic: (kind, px) => world.picture(kind, px, turned),
    state: () => ({ open, rival, busy: board.busy(), size: board.size(), ratio: stage.ratio() }),
    stage,
    dispose() {
      kingdom.dispose();
      guests.dino.free();
      guests.friend.free();
      pieces.dispose();
      turned.dispose();
      stage.dispose();
    },
  };
  return world;
}
