// Photographs of our own boards and pieces, for the games room and the court cards. Nothing of this is in the app.
// Start the dev server, then: node scripts/room-photos/take.mjs [names]
import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  PlaneGeometry,
  Scene,
  Shape,
  Vector2,
} from 'three';
import { fineBoard } from '../../src/components/games/chess/fineBoard.js';
import { finePieces } from '../../src/components/games/chess/finePieces.js';
import { fineMarks, fineRowBoard } from '../../src/components/games/gamestable/fineRow.js';
import { BACK, INK, PIPS, RANKS, SUIT_PATHS, isUpsideDown, pipSize } from '../../src/components/games/solitaire/cardArt.js';
import { SERIF, rounded } from '../../src/components/shared/fine/slabs.js';
import { FINE, fineStuff, odd, paper, stone } from '../../src/components/shared/fine/stuff.js';
import { studioCamera } from './camera.js';

const { renderer, take } = studioCamera(),
  stage = { own: (one) => one, renderer };
await document.fonts.load(`600 40px "Fine Serif"`).catch(() => {});
const face = new FontFace('Fine Serif', 'url(/src/assets/fonts/fine-serif-600.woff2)');
document.fonts.add(await face.load());
const stuff = fineStuff(stage);
// Light comes from the lamps here, so the windows only shine.
for (const one of [stuff.ivory, stuff.wood]) one.envMapIntensity = 0.34;
const table = (colour = FINE.plaster) => {
  const one = new Mesh(
    new PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
    new MeshPhysicalMaterial({
      roughness: 0.95,
      map: paper(2048, 2048, (g, w) => stone(g, 0, 0, w, w, colour, 21, { cloud: 0.05, grain: 0.05, scratch: 0.04, size: 1 })),
    }),
  );
  one.receiveShadow = true;
  return one;
};
const solid = (shape, paint) => {
  const one = new Mesh(shape, paint);
  one.castShadow = one.receiveShadow = true;
  return one;
};
const slab = (w, d, high, r, edge = 0.03) =>
  new ExtrudeGeometry(rounded(Shape, w, d, r), {
    depth: high - edge * 2,
    bevelEnabled: true,
    bevelThickness: edge,
    bevelSize: edge,
    bevelOffset: -edge,
    bevelSegments: 6,
    curveSegments: 10,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, edge, 0);
const stoneOf = (colour, seed, w = 1, d = 1, more = {}) =>
  new MeshPhysicalMaterial({
    envMap: stuff.windows,
    envMapIntensity: 0.18,
    roughness: 0.6,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    map: (() => {
      const map = paper(
        512,
        512,
        (g, S) => stone(g, 0, 0, S, S, colour, seed, { cloud: 0.08, grain: 0.12, scratch: 0.12, size: 1.3 }),
        { repeat: true },
      );
      map.repeat.set(1 / w, 1 / d);
      map.offset.set(0.5, 0.5);
      return map;
    })(),
    ...more,
  });
// A letter or a number that is cut into the stone and filled with colour.
const letter = (text, size, colour) => {
  const one = new Mesh(
    new PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new MeshPhysicalMaterial({
      transparent: true,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      map: paper(384, 384, (g, S) => {
        g.font = `600 ${S * 0.74}px ${SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = 'rgba(255,250,240,.75)';
        g.fillText(text, S / 2 + 3, S * 0.755 + 4);
        g.fillStyle = colour;
        g.fillText(text, S / 2, S * 0.75);
      }),
    }),
  );
  one.receiveShadow = true;
  return one;
};
const WINDOW = { from: [-8, 6.6, -1.5], wide: [2, 4, 6], colour: '#ffe9cf', much: 3.7 },
  SKY = { colour: '#f1e2d3', much: 1.25 };
// Dark wood for things without colours of their own.
const walnut = stuff.wood.clone();
walnut.vertexColors = false;
walnut.color.set('#4d2d1c');

const SCENES = {
  chess() {
    const s = new Scene(),
      pieces = finePieces(stage, stuff),
      board = fineBoard(stage, stuff, { wide: 8, high: 0.5 });
    s.add(table(), board);
    const put = (kind, x, z, turn = 0) => {
      const one = pieces.get(kind);
      one.position.set(x - 3.5, 0.535, z - 3.5);
      one.rotation.y = turn;
      one.traverse((o) => o.isMesh && ((o.castShadow = o.receiveShadow = true), o.material.transparent && (o.visible = false)));
      s.add(one);
    };
    put('wk', 5, 5);
    put('bn', 6, 4, 0.35);
    put('wb', 6, 7);
    put('bp', 3, 3);
    put('bp', 5, 2);
    put('br', 7, 1);
    put('wp', 7, 6);
    return {
      scene: s,
      card: { from: [0.35, 1.75, 6.2], to: [2.02, 1.12, 1.0], fov: 19, lens: 0.055, sharp: [1.75, 1, 1.3] },
      wide: { from: [-0.9, 1.95, 7.0], to: [0.75, 1.1, 1.0], fov: 19, lens: 0.06, sharp: [1.75, 1, 1.3] },
    };
  },
  sudoku() {
    const s = new Scene(),
      g = new Group(),
      n = 9,
      given = '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
      mine = { 2: 4, 3: 6, 10: 7, 20: 8 };
    g.add(solid(slab(n + 0.9, n + 0.9, 0.42, 0.22, 0.06), stoneOf('#e6dacd', 5, 4, 4)));
    const brass = new Mesh(new BoxGeometry(n + 0.24, 0.1, n + 0.24), stuff.brass);
    brass.position.y = 0.4;
    brass.receiveShadow = true;
    g.add(brass);
    const shapes = slab(0.93, 0.93, 0.2, 0.09, 0.035);
    for (let i = 0; i < n * n; i += 1) {
      const [x, z] = [i % n, Math.floor(i / n)],
        push = (v) => (v - 4) * 1.0 + (Math.floor(v / 3) - 1) * 0.07,
        tile = solid(shapes, stoneOf(['#efe5da', '#ebe0d3', '#f1e8de'][i % 3], i * 3.7 + 2));
      tile.position.set(push(x), 0.4 + (odd(i) - 0.5) * 0.012, push(z));
      g.add(tile);
      const v = given[i] !== '0' ? given[i] : mine[i];
      if (v) {
        const mark = letter(String(v), 0.8, given[i] !== '0' ? '#2b211a' : '#9a641b');
        mark.position.set(push(x), tile.position.y + 0.202, push(z));
        g.add(mark);
      }
    }
    g.rotation.y = 0.42;
    s.add(table(), g);
    return {
      scene: s,
      card: { from: [-2.2, 7.2, 8.2], to: [-0.9, 0.3, 0.6], fov: 26, lens: 0.12, sharp: [-0.6, 0.6, 1] },
      wide: { from: [-6.5, 6.6, 10.6], to: [-2.6, 0.2, 0.5], fov: 27, lens: 0.13, sharp: [0, 0.6, 1.5] },
    };
  },
  crossword() {
    const s = new Scene(),
      g = new Group(),
      n = 13;
    g.add(solid(slab(n + 1.5, n + 1.5, 0.62, 0.2, 0.09), walnut));
    const floor = new Mesh(
      new BoxGeometry(n + 0.1, 0.02, n + 0.1),
      new MeshPhysicalMaterial({ color: '#6d5a49', roughness: 0.9 }),
    );
    floor.position.y = 0.622;
    floor.receiveShadow = true;
    g.add(floor);
    const words = [
        ['CROWN', 5, 3, 0, 1],
        ['PAWNS', 3, 6, 1, 0],
      ],
      spot = {};
    words.forEach(([w, r, c, dr, dc]) => [...w].forEach((ch, i) => (spot[`${r + dr * i}-${c + dc * i}`] = ch)));
    const low = slab(0.965, 0.965, 0.1, 0.03, 0.014),
      high = slab(0.95, 0.95, 0.34, 0.1, 0.045),
      dark = (r, c) =>
        (r % 2 === 0 && c % 2 === 0 && !spot[`${r}-${c}`]) ||
        ['4-9', '8-3', '5-9', '7-3', '5-2', '7-10', '10-7', '2-5'].includes(`${r}-${c}`);
    for (let r = 0; r < n; r += 1)
      for (let c = 0; c < n; c += 1) {
        const ch = spot[`${r}-${c}`],
          tile = solid(low, stoneOf(dark(r, c) && !ch ? '#4b4038' : '#eee4d8', r * 13 + c));
        tile.position.set(c - 6, 0.6, r - 6);
        g.add(tile);
        if (!ch) continue;
        const up = solid(high, stoneOf('#f3eadf', r * 7 + c * 3));
        up.position.set(c - 6, 0.7, r - 6);
        up.rotation.y = (odd(r + c * 5) - 0.5) * 0.05;
        const mark = letter(ch, 0.84, '#2b211a');
        mark.position.set(c - 6, 1.044, r - 6);
        mark.rotation.y = up.rotation.y;
        g.add(up, mark);
      }
    g.rotation.y = 0.3;
    // A pen of brass and dark wood.
    const pen = new Group(),
      part = (points, paint) => {
        const one = solid(
          new LatheGeometry(
            points.map(([r, y]) => new Vector2(r, y)),
            48,
          ),
          paint,
        );
        pen.add(one);
      };
    part(
      [
        [0, 0],
        [0.012, 0],
        [0.05, 0.3],
        [0.13, 0.62],
        [0.17, 0.7],
      ],
      stuff.gold,
    );
    part(
      [
        [0.17, 0.7],
        [0.2, 0.72],
        [0.2, 0.86],
        [0.18, 0.88],
      ],
      stuff.gold,
    );
    const barrel = stuff.wood.clone();
    barrel.vertexColors = false;
    barrel.map = null;
    part(
      [
        [0.18, 0.88],
        [0.23, 1.3],
        [0.24, 2.6],
        [0.225, 3.1],
      ],
      barrel,
    );
    part(
      [
        [0.225, 3.1],
        [0.255, 3.12],
        [0.255, 3.3],
        [0.23, 3.32],
      ],
      stuff.gold,
    );
    part(
      [
        [0.23, 3.32],
        [0.235, 4.4],
        [0.2, 4.7],
        [0.1, 4.82],
        [0, 4.84],
      ],
      barrel,
    );
    pen.rotation.set(Math.PI / 2, 0, 0.62, 'ZXY');
    pen.position.set(2.7, 0.96, 0.7);
    s.add(table(), g, pen);
    return {
      scene: s,
      card: { from: [-0.4, 8.4, 6.6], to: [0.15, 0.5, 0.75], fov: 33, lens: 0.1, sharp: [0, 0.8, 0.6] },
      wide: { from: [-4.4, 7.4, 9.4], to: [-2.0, 0.4, 0.7], fov: 31, lens: 0.12, sharp: [0, 0.8, 0.9] },
    };
  },
  async solitaire() {
    const s = new Scene(),
      [W, H] = [2.5, 3.55];
    const back = new Image();
    back.src = `data:image/svg+xml,${encodeURIComponent(BACK.replace('<svg ', "<svg width='1000' height='1420' "))}`;
    await back.decode();
    const draw = (card) => (g, w) => {
      const [suit, rank] = [Math.floor(card / 13), card % 13],
        red = suit % 2;
      g.scale(w / 250, w / 250);
      g.fillStyle = '#f4ecdf';
      g.fillRect(0, 0, 250, 355);
      for (let i = 0; i < 9000; i += 1) {
        g.fillStyle = odd(i) > 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(120,90,60,.045)';
        g.fillRect(odd(i * 1.3) * 250, odd(i * 2.1) * 355, 1.2, 1.2);
      }
      g.fillStyle = INK[red];
      g.font = `600 78px ${SERIF}`;
      if (rank === 9) g.letterSpacing = '-7px';
      g.fillText(RANKS[rank], 17, 72);
      const sign = (x, y, size, turned) => {
        g.save();
        g.translate(x, y);
        if (turned) g.rotate(Math.PI);
        g.scale(size / 100, size / 100);
        g.translate(-50, -50);
        g.fill(new Path2D(SUIT_PATHS[suit]));
        g.restore();
      };
      sign(45, 118, 50);
      if (rank < 10)
        PIPS[rank].forEach(([x, y]) => sign(rank ? x : x + 14, rank ? y : y + 12, pipSize(rank), isUpsideDown(rank, y)));
    };
    const shape = slab(W, H, 0.034, 0.2, 0.008),
      edge = new MeshPhysicalMaterial({ color: '#efe5d6', roughness: 0.7 });
    const cardOf = (paint) => {
      const g = new Group(),
        top = new Mesh(new PlaneGeometry(W - 0.02, H - 0.02).rotateX(-Math.PI / 2), paint);
      top.position.y = 0.0355;
      top.receiveShadow = true;
      g.add(solid(shape, edge), top);
      return g;
    };
    const cut = (map) => {
      // The corners of the paper are round.
      const g = map.image.getContext('2d'),
        { width: w, height: h } = map.image;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-in';
      g.beginPath();
      g.roundRect(0, 0, w, h, w * 0.078);
      g.fill();
      return map;
    };
    const paperOf = (map) =>
      new MeshPhysicalMaterial({
        map,
        transparent: true,
        roughness: 0.5,
        clearcoat: 0.25,
        clearcoatRoughness: 0.35,
        envMap: stuff.windows,
        envMapIntensity: 0.22,
      });
    // The deck.
    const deck = new Group(),
      backs = paperOf(cut(paper(1000, 1420, (g, w, h) => g.drawImage(back, 0, 0, w, h))));
    for (let i = 0; i < 26; i += 1) {
      const one = i === 25 ? cardOf(backs) : solid(shape, edge);
      one.position.set((odd(i) - 0.5) * 0.045, i * 0.037, (odd(i * 3) - 0.5) * 0.045);
      one.rotation.y = (odd(i * 7) - 0.5) * 0.022;
      deck.add(one);
    }
    deck.position.set(-2.5, 0, -2.35);
    deck.rotation.y = 0.5;
    s.add(deck);
    // The fan: jack, queen, king, ace.
    [3 * 13 + 10, 0 * 13 + 11, 1 * 13 + 12, 0].forEach((card, i) => {
      const one = cardOf(paperOf(cut(paper(1000, 1420, draw(card))))),
        hold = new Group();
      one.position.set(0, 0, -H * 0.86);
      hold.add(one);
      hold.position.set(1.1 + i * 0.5, 0.012 + i * 0.04, 3.1 - i * 0.06);
      hold.rotation.set(0.0035 * i, 0.4 - i * 0.2, 0);
      s.add(hold);
    });
    s.add(table('#cdbfb1'));
    return {
      scene: s,
      card: { from: [-0.3, 7.6, 7.2], to: [0.45, 0, 0.0], fov: 33, lens: 0.1, sharp: [1.6, 0.1, 0.6] },
      wide: { from: [-2.6, 6.8, 8.6], to: [-1.5, 0, 0.1], fov: 31, lens: 0.11, sharp: [1.6, 0.1, 1] },
    };
  },
  tictactoe() {
    const s = new Scene(),
      marks = fineMarks(stage, stuff, 'x'),
      g = new Group();
    g.add(fineRowBoard(stage, stuff, 3, { wide: 3.6, high: 0.5 }));
    [...'x.oox..xo'].forEach((v, i) => {
      if (v === '.') return;
      const one = marks.get(v);
      one.position.set(((i % 3) - 1) * 1.2, 0.54, (Math.floor(i / 3) - 1) * 1.2);
      one.scale.setScalar(1.22);
      one.rotation.y = (odd(i) - 0.5) * 0.12;
      g.add(one);
    });
    g.rotation.y = 0.45;
    const x = marks.get('x'),
      o = marks.get('o');
    x.position.set(-2.7, 0, 1.9);
    x.scale.setScalar(1.22);
    x.rotation.y = 0.6;
    o.position.set(-2.9, 0, 0.6);
    o.scale.setScalar(1.22);
    s.add(table(), g, x, o);
    return {
      scene: s,
      card: { from: [-1.9, 5.0, 6.2], to: [-0.25, 0.35, 0.35], fov: 27, lens: 0.09, sharp: [-0.2, 0.6, 1] },
      wide: { from: [-4.2, 4.6, 7.4], to: [-1.6, 0.3, 0.3], fov: 27, lens: 0.1, sharp: [0, 0.6, 1.2] },
    };
  },
};
// The king, the queen and the knight by themselves, for the court cards.
function court(kind, red) {
  const s = new Scene(),
    pieces = finePieces(stage, stuff),
    one = pieces.get(`b${{ king: 'k', queen: 'q', knight: 'n' }[kind]}`),
    paint = stuff.wood.clone();
  paint.envMapIntensity = 0.75;
  if (red) paint.color.set('#86190f');
  else paint.color.set('#3a2a22');
  one.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.transparent) o.visible = false;
    else o.material = paint;
    o.castShadow = o.receiveShadow = true;
  });
  one.rotation.y = kind === 'knight' ? 0.35 : 0.2;
  s.add(one);
  const high = { king: 1.36, queen: 1.24, knight: 1.0 }[kind];
  return {
    scene: s,
    w: 400,
    h: 520,
    from: [0, high * 0.62 + 0.55, 5.2],
    to: [0, high * 0.465, 0],
    fov: { king: 16, queen: 15, knight: 12.6 }[kind],
    clear: null,
    dark: 0,
  };
}
window.shoot = async (name, how, many, scale = 1) => {
  const [kind, tone] = name.split('-');
  if (tone) {
    const { scene, ...view } = court(kind, tone === 'red');
    return take(scene, { ...view, many, reach: 1.6, sun: { ...WINDOW, much: 3.2 }, sky: { ...SKY, much: 1.8 }, exposure: 1.05 });
  }
  const { scene, ...views } = await SCENES[name]();
  const [w, h] = how === 'wide' ? [1600, 760] : [960, 640];
  return take(scene, {
    ...views[how],
    w: w * scale,
    h: h * scale,
    many,
    sun: WINDOW,
    sky: SKY,
    reach: 9,
    clear: '#cfc2b7',
    exposure: 1.2,
    dark: 0.3,
  });
};
window.READY = true;
