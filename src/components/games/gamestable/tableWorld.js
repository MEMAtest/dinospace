// The Games Table in the dinosaur valley: boards on a big round table, and a friend on the other side.
import { Group, Raycaster, Vector2, Vector3 } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { buildAny } from '../critters/things.js';
import { buildKid } from '../worldquest/crewModels.js';
import { snapThing } from '../worldquest/questModels.js';
import { createDino } from '../dinos/dinoActor.js';
import { disc, landOf, plant } from '../dinos/jungle.js';
import { createStage, fitView, odd } from '../dinos/stage.js';
import { HIGH, WIDE, createBoard } from './tableBoard.js';
import { createPieces } from './tablePieces.js';

const TOP = 5; // how high the table is
const STEP = 8.2; // from one board to the next
export const boardIds = (little) => (little ? ['row', 'grid', 'stars'] : ['row', 'grid', 'stars', 'chess']);

export function createTableWorld(canvas, { who = 'amari', little = false, reduced = false, onLost } = {}) {
  const stage = createStage(canvas, { reduced, onLost, reach: 15, tick: (dt, clock) => tick(dt, clock) }),
    { scene, camera, k, solid, glow } = stage,
    pieces = createPieces(stage),
    ids = boardIds(little),
    boards = Object.fromEntries(ids.map((id) => [id, createBoard(stage, pieces, id)])),
    free = { bottom: 0.03, top: 0.03, left: 0.02, right: 0.02 };
  let open = null,
    rival = 'dino',
    shape = '',
    view = null,
    away = 0;

  // ---- the place -----------------------------------------------------------------------------------------
  stage.sky('day');
  landOf(stage, { far: 170 });
  scene.add(disc(stage, '#7ccb62', 0, 0, 0, 340));
  const wood = [];
  for (let i = 0; i < 64; i += 1) {
    const a = odd(i) * Math.PI * 2,
      r = 27 + odd(i + 90) * 46;
    wood.push([
      ['palm', 'giant', 'leaves', 'fern', 'bloom', 'palm'][i % 6],
      Math.cos(a) * r,
      Math.sin(a) * r - 6,
      1.2 + odd(i + 7) * 0.7,
      i,
    ]);
  }
  plant(stage, wood);
  const table = new Group();
  k.drum(table, 13.2, 13.2, 0.7, '#d8955a', 0, TOP - 0.35, 0, 64);
  k.drum(table, 12.5, 12.5, 0.06, '#eab27a', 0, TOP + 0.0, 0, 64);
  k.drum(table, 1.6, 2.6, TOP - 0.6, '#a9683a', 0, (TOP - 0.6) / 2, 0, 20);
  // Planks, and what is left of a picnic.
  for (let i = -5; i <= 5; i += 1) {
    const half = Math.sqrt(12.4 ** 2 - (i * 2.2 + 1.1) ** 2);
    if (half > 0) k.pane(table, half * 2, 0.02, 0.07, '#d9995f', 0, TOP + 0.03, i * 2.2 + 1.1).castShadow = false;
  }
  const picnic = [
    ['cup', -11, 1.5, 1.1],
    ['apple', 11.1, 1.2, 0.8],
    ['cake', 0.4, -11.2, 1.2],
    ['drum', -9.2, -7.2, 1],
    ['robot', 9.4, -7, 1.1],
  ].map(([id, x, z, s]) => {
    const one = new Group();
    one.add(buildAny(k, id));
    bake(one, solid, glow);
    one.position.set(x, TOP, z);
    one.scale.setScalar(s);
    one.rotation.y = -Math.PI / 2 + x * 0.05;
    scene.add(one);
    return one;
  });
  bake(table, solid, glow);
  scene.add(table);

  // ---- the boards ------------------------------------------------------------------------------------------
  const spots = () => {
    const wide = stage.size.width > stage.size.height * 1.5,
      tall = stage.size.height > stage.size.width * 1.35;
    if (ids.length === 3 && tall)
      return [
        [0, STEP],
        [0, 0],
        [0, -STEP],
      ];
    if (ids.length === 3)
      return wide
        ? [
            [-STEP, 0],
            [0, 0],
            [STEP, 0],
          ]
        : [
            [-STEP / 2, STEP / 2 - 0.6],
            [STEP / 2, STEP / 2 - 0.6],
            [0, -STEP / 2 - 0.6],
          ];
    return [
      [-STEP / 2, STEP / 2],
      [STEP / 2, STEP / 2],
      [-STEP / 2, -STEP / 2],
      [STEP / 2, -STEP / 2],
    ];
  };
  ids.forEach((id) => scene.add(boards[id].root));

  // ---- who sits opposite -------------------------------------------------------------------------------------
  const rex = createDino(stage, 'babyrex', { size: 2.5, seed: 3 }),
    other = new Group();
  scene.add(rex.body, other);
  other.add(bake(buildKid(k, who === 'askia' ? 'amari' : 'askia'), solid, glow));
  const friend = { x: 0, z: 0, joy: 0, shown: 0 };

  const ray = new Raycaster(),
    pen = new Vector2();
  const at = (x, y) => {
    pen.set((x / stage.size.width) * 2 - 1, 1 - (y / stage.size.height) * 2);
    ray.setFromCamera(pen, camera);
    return ray.ray;
  };
  // Beside the board on a wide screen, behind it on a tall one.
  const seat = () => {
    const { x, z } = boards[open].root.position,
      wide = stage.size.width > stage.size.height * 1.15;
    return wide ? [x + WIDE / 2 + 2.1, z + (open === 'chess' ? 1.2 : -0.8)] : [x + 0.9, z - WIDE / 2 - 1.7];
  };
  function place(quick) {
    const list = spots();
    ids.forEach((id, i) => boards[id].root.position.set(list[i][0], TOP, list[i][1]));
    // Nothing stands on a board.
    picnic.forEach((one) => {
      one.visible = list.every(([x, z]) => Math.max(Math.abs(one.position.x - x), Math.abs(one.position.z - z)) > WIDE / 2 + 1);
    });
    const to = open ? seat() : null;
    if (to && (quick || !rex.placed)) Object.assign(rex, { x: to[0], z: to[1] });
  }
  function aim() {
    const { width, height } = stage.size,
      now = [width, height, open, ...Object.values(free)].join();
    if (now === shape) return;
    shape = now;
    place(true);
    const points = [],
      add = (x, z, r = WIDE / 2 + 0.3, high = 0) => {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) points.push(new Vector3(x + sx * r, TOP + high, z + sz * r));
      };
    let mid = new Vector3(0, TOP, 0),
      lean = 0.98;
    if (open) {
      const { x, z } = boards[open].root.position,
        [sx, sz] = seat();
      add(x, z);
      add(x, z - WIDE * 0.36, WIDE * 0.12, 1.1);
      // The chess board needs all the room there is; on a wide screen the rival is beside it anyway.
      if (open === 'row' || (open === 'chess' && height > width)) {
        points.push(new Vector3(sx + 1.4, TOP, sz), new Vector3(sx, TOP + 3.7, sz));
      }
      mid = new Vector3(x, TOP, z);
      lean = { grid: 1.12, chess: height > width ? 1.06 : 1.12 }[open] ?? 0.95;
    } else spots().forEach(([x, z]) => (add(x, z), add(x, z - WIDE * 0.36, WIDE * 0.12, 1.1)));
    view = fitView({ points, mid, way: 0, lean, aspect: width / height, free, from: 7, to: 90 });
  }
  function tick(dt, clock) {
    aim();
    ids.forEach((id) => boards[id].tick(dt, clock));
    // They stay away until there is a game for two.
    const playing = open === 'row' || open === 'chess',
      dino = playing && rival === 'dino',
      grow = (v, yes) => (yes ? Math.min(1, v + dt * 2.4) : Math.max(0, v - dt * 3));
    away = grow(away, dino);
    friend.shown = grow(friend.shown, playing && rival === 'friend');
    rex.shown = away;
    rex.y = TOP;
    if (open) {
      const [x, z] = seat();
      rex.x = other.position.x = x;
      rex.z = other.position.z = z;
      const { x: bx, z: bz } = boards[open].root.position;
      rex.face = rex.turn = Math.atan2(-(bz + 3.2 - z), bx - x);
      other.rotation.y = rex.turn;
    }
    rex.tick(dt, clock);
    // `tick` lets it grow by itself; here it only comes when it is wanted.
    rex.body.visible = away > 0.01;
    rex.body.scale.setScalar(rex.big * Math.max(0.001, away));
    friend.joy = Math.max(0, friend.joy - dt);
    other.visible = friend.shown > 0.01;
    other.scale.setScalar(Math.max(0.001, friend.shown) * 2);
    other.position.y = TOP + (friend.joy > 0 && !reduced ? Math.abs(Math.sin(clock * 8)) * 0.8 : 0);
    if (view) {
      stage.look(open ?? 'all', view.p, view.l, dt, { seconds: 1, lift: 0.6 });
      stage.shine(open ? boards[open].root.position : new Vector3(0, TOP, 0));
    }
  }
  const middle = new Vector3();
  return {
    ids,
    board: (id) => boards[id],
    // Goes to one board, or back to the whole table with null.
    open(id, against = 'dino') {
      open = id;
      rival = against;
      shape = '';
      ids.forEach((one) => boards[one].appear(!id || one === id));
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
    // Where something is on the screen: a square of the open board, or a whole board.
    find(i) {
      return stage.project(boards[open].spot(i).add(boards[open].root.position));
    },
    where(id) {
      const { x, z } = boards[id].root.position,
        half = WIDE / 2 + 0.3,
        all = [
          [-half, -half],
          [half, -half],
          [half, half],
          [-half, half],
        ].map(([a, b]) => stage.project(new Vector3(x + a, TOP + HIGH, z + b))),
        xs = all.map((p) => p.x),
        ys = all.map((p) => p.y);
      return {
        x: Math.min(...xs),
        y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
      };
    },
    nod() {
      rex.eat = 0.55;
    },
    cheer(mine) {
      rex.joy = mine ? 1.6 : 2.4;
      friend.joy = 2;
    },
    sparkle(id, cells, many = 14) {
      cells.forEach((i) =>
        stage.burst(middle.copy(boards[id].spot(i, 0.6)).add(boards[id].root.position), many, { speed: 4.5, size: 0.9 }),
      );
    },
    // The face on the button for who plays: the dinosaur or his brother.
    faces: () =>
      ['dino', 'friend'].map((one) => {
        const url = snapThing(stage.renderer, k, `gt-face-${one}`, {
          ratio: stage.ratio(),
          px: 200,
          build: () => {
            const g = new Group();
            g.add(one === 'dino' ? buildAny(k, 'dinosaur') : buildKid(k, who === 'askia' ? 'amari' : 'askia'));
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
      rex.leave();
      pieces.dispose();
      stage.dispose();
    },
  };
}
