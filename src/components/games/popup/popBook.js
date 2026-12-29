// The book: its cover, two open pages, the page that turns, and the painted cards that stand up behind the story.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DoubleSide,
  FrontSide,
  BackSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { TAU } from '../worldquest/questKit.js';
import { CARD, CUT, D, W, paintCut, paintPages, paintSky, paintWood } from './popPaint.js';
import { SETS } from './popSets.js';
import { clamp, smooth } from '../dinos/stage.js';

const SEG = 18,
  dip = (x) => -0.13 * Math.exp(-((x / 0.42) ** 2));
export const springy = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
// Half of the open book. `side` is -1 for the left page and 1 for the right one.
function half(side) {
  const at = new Float32Array((SEG + 1) * 6),
    uv = new Float32Array((SEG + 1) * 4),
    index = [];
  for (let i = 0; i <= SEG; i += 1) {
    const s = i / SEG,
      x = side * s * W;
    [-D, D].forEach((z, j) => {
      at.set([x, dip(x), z], (i * 2 + j) * 3);
      uv.set([0.5 + (side * s) / 2, 1 - j], (i * 2 + j) * 2);
    });
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(side > 0 ? index : [...index].reverse());
  g.computeVertexNormals();
  return g;
}
export function createBook(stage, { paint = '#e2475a' } = {}) {
  const { scene, k, own, solid, glow } = stage,
    maps = new Map(),
    book = new Group();
  scene.add(book);

  // ---- the table, the cover and the thick block of pages ---------------------------------------
  const desk = new Group(),
    wood = own(new CanvasTexture(paintWood())),
    board = new Mesh(
      own(new CircleGeometry(21, 72).rotateX(-Math.PI / 2)),
      own(new MeshStandardMaterial({ map: wood, roughness: 0.55 })),
    );
  wood.colorSpace = SRGBColorSpace;
  wood.anisotropy = 4;
  board.material.envMapIntensity = 0.5;
  board.position.y = -1.11;
  board.receiveShadow = true;
  book.add(board);
  k.drum(desk, 21.3, 21.3, 0.5, '#a97648', 0, -1.38, 0, 72);
  k.box(desk, W * 2 + 0.9, 0.24, D * 2 + 0.8, paint, 0, -0.98, 0, 0.12);
  for (const s of [-1, 1]) {
    k.box(desk, W - 0.1, 0.62, D * 2 + 0.04, '#f3e8d2', s * (W / 2 + 0.03), -0.5, 0, 0.1);
    for (let i = 0; i < 5; i += 1)
      k.box(desk, W - 0.06, 0.025, D * 2 + 0.1, '#dccdb0', s * (W / 2 + 0.04), -0.72 + i * 0.11, 0, 0.01);
  }
  // Things of his own, lying about.
  const pencil = (x, z, turn, colour) => {
    const g = new Group();
    g.position.set(x, -0.98, z);
    g.rotation.set(0, turn, Math.PI / 2, 'YXZ');
    k.drum(g, 0.15, 0.15, 2.8, colour, 0, 0, 0, 6);
    k.cone(g, 0.15, 0.44, '#ffe2b8', 0, 1.62, 0, 6);
    k.cone(g, 0.06, 0.17, colour, 0, 1.77, 0, 6);
    k.drum(g, 0.16, 0.16, 0.24, '#ff9fb8', 0, -1.5, 0, 12);
    desk.add(g);
  };
  pencil(-10.3, 2.4, 0.7, '#ff5d6c');
  pencil(-11.1, 0.7, 0.35, '#36b56a');
  pencil(10.4, 3, -0.5, '#4a8dff');
  k.drum(desk, 0.95, 0.8, 1.7, '#8d5cf6', 10.6, -0.3, -1.4, 32);
  k.hoop(desk, 0.95, 0.07, '#ffffff', 10.6, 0.55, -1.4).rotation.x = Math.PI / 2;
  ['#ff7a3c', '#ffd23c', '#37b6ff', '#ff6fae', '#4ccf7a'].forEach((c, i) => {
    const a = (i / 5) * TAU,
      g = new Group();
    g.position.set(10.6 + Math.cos(a) * 0.45, 0.4, -1.4 + Math.sin(a) * 0.45);
    g.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
    k.drum(g, 0.17, 0.17, 1.8, c, 0, 0.6, 0, 12);
    k.cone(g, 0.17, 0.4, c, 0, 1.7, 0, 12);
    desk.add(g);
  });
  const cube = (x, y, z, turn, colour) => (k.box(desk, 1.3, 1.3, 1.3, colour, x, y, z, 0.2).rotation.y = turn);
  cube(-10.4, -0.45, -1.8, 0.3, '#ffb02e');
  cube(-11.8, -0.45, -1.2, -0.2, '#4aa3ff');
  cube(-11, 0.85, -1.6, 0.1, '#ff6f91');
  book.add(bake(desk, solid, glow));

  // ---- the pages ----------------------------------------------------------------------------
  const paper = (side) => {
      const m = own(new MeshStandardMaterial({ roughness: 0.92, side }));
      m.envMapIntensity = 0.5;
      return m;
    },
    texture = (id, draw) => {
      if (!maps.has(id)) {
        const map = own(new CanvasTexture(draw()));
        map.colorSpace = SRGBColorSpace;
        map.anisotropy = 4;
        maps.set(id, map);
      }
      return maps.get(id);
    },
    pages = ({ at, mood }) =>
      texture(`pages-${at}-${mood === 'night'}`, () =>
        paintPages({ ...SETS[at].land, dark: mood === 'night' && at !== 'moon' ? 0.32 : 0 }),
      ),
    left = new Mesh(own(half(-1)), paper(FrontSide)),
    right = new Mesh(own(half(1)), paper(FrontSide));
  left.receiveShadow = right.receiveShadow = true;
  book.add(left, right);
  const leafAt = new BufferAttribute(new Float32Array((SEG + 1) * 6), 3),
    leaf = [FrontSide, BackSide].map((side, n) => {
      const g = half(1),
        uv = g.attributes.uv;
      g.setAttribute('position', leafAt);
      if (n) for (let i = 0; i < uv.count; i += 1) uv.setX(i, 1 - uv.getX(i));
      const m = new Mesh(own(g), paper(side));
      m.visible = false;
      m.frustumCulled = false;
      book.add(m);
      return m;
    });
  const dress = (mesh, map) => {
    if (mesh.material.map === map) return;
    const first = !mesh.material.map;
    mesh.material.map = map;
    if (first) mesh.material.needsUpdate = true;
  };
  function bend(turn) {
    const a = turn * Math.PI,
      lag = Math.sin(a) * 1.05;
    let x = 0,
      y = 0.03;
    for (let i = 0; i <= SEG; i += 1) {
      const s = i / SEG;
      if (i) {
        const way = clamp(a - lag * s + lag * 0.18, 0, Math.PI);
        x += (Math.cos(way) * W) / SEG;
        y += (Math.sin(way) * W) / SEG;
      }
      const lift = y + dip(x) * (1 - Math.sin(a));
      leafAt.setXYZ(i * 2, x, lift, -D);
      leafAt.setXYZ(i * 2 + 1, x, lift, D);
    }
    leafAt.needsUpdate = true;
    leaf.forEach((m) => m.geometry.computeVertexNormals());
  }

  // ---- the cards -----------------------------------------------------------------------------
  const cardPaint = () => own(new MeshBasicMaterial({ alphaTest: 0.5, side: DoubleSide, fog: false })),
    card = ({ wide, high }, z) => {
      const g = own(new PlaneGeometry(wide, high));
      g.translate(0, high / 2, 0);
      const m = new Mesh(g, cardPaint());
      m.position.set(0, -0.02, z);
      m.visible = false;
      book.add(m);
      return m;
    },
    sky = card(CARD, -D + 0.12),
    cut = card(CUT, -D + 0.78);
  function stand(rise) {
    [sky, cut].forEach((m, i) => {
      const r = clamp(rise * 1.25 - i * 0.25, 0, 1),
        up = springy(r);
      m.visible = r > 0.01;
      m.rotation.x = (1 - up) * 1.5;
    });
  }
  let now = null,
    going = null;
  // Paints a place before it is needed, so that turning the page is smooth.
  const ready = (place) => {
    const { at, mood } = place;
    pages(place);
    texture(`sky-${at}-${mood}`, () => paintSky(mood, SETS[at].back));
    texture(`cut-${at}-${mood}`, () => paintCut(mood, SETS[at].cut));
  };
  const hang = (place) => {
    ready(place);
    dress(sky, maps.get(`sky-${place.at}-${place.mood}`));
    dress(cut, maps.get(`cut-${place.at}-${place.mood}`));
  };
  function show(place) {
    now = place;
    going = null;
    leaf.forEach((m) => (m.visible = false));
    dress(left, pages(place));
    dress(right, pages(place));
    hang(place);
  }
  // Turns to another place. `back` turns the other way.
  function turn(place, back = false) {
    const from = now ?? place;
    going = { place, back, t: 0 };
    now = place;
    const [first, last] = back ? [place, from] : [from, place];
    dress(left, pages(first));
    dress(right, pages(last));
    dress(leaf[0], pages(first));
    dress(leaf[1], pages(last));
    leaf.forEach((m) => (m.visible = true));
    bend(back ? 1 : 0);
  }
  return {
    ready,
    show,
    turn,
    stand,
    hang,
    dress(place) {
      now = place;
      dress(left, pages(place));
      dress(right, pages(place));
      hang(place);
    },
    // Moves the turning page; `part` goes from 0 to 1.
    leafTo(part) {
      if (!going) return;
      const e = smooth(clamp(part, 0, 1));
      bend(going.back ? 1 - e : e);
      if (part >= 1) show(going.place);
    },
  };
}
