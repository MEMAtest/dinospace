// Small 3D pictures for the buttons, drawn once with a renderer of their own that is given back at once.
import { Group, MeshBasicMaterial, SRGBColorSpace, WebGLRenderer } from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { glossy } from '../../shared/polish.js';
import { snapThing } from '../../shared/snap.js';
import { createCrowd } from '../../little/games/blocks/blockCrowd.js';
import { drawnOf } from '../../little/games/blocks/blockLook.js';
import { questKit } from '../worldquest/questKit.js';
import { dressed } from './cadetActor.js';
import { buildBattery } from './pipModels.js';
import { buildFlag, buildPool, buildRocks, buildStar, buildTuft } from './cadetModels.js';
import { PLACES } from './cadetThemes.js';

const PX = 360;

function tiles(k, w, h, place = PLACES[0]) {
  const g = new Group();
  k.box(g, w * 2 + 0.6, 0.7, h * 2 + 0.6, place.slab, 0, -0.55, 0, 0.3);
  for (let x = 0; x < w; x += 1)
    for (let z = 0; z < h; z += 1)
      k.box(g, 1.86, 0.24, 1.86, place.tiles[(x + z) % 2], (x - (w - 1) / 2) * 2, -0.12, (z - (h - 1) / 2) * 2, 0.1);
  return g;
}
const at = (parent, model, x, z, { y = 0, size = 1, turn = 0 } = {}) => {
  model.position.set(x, y, z);
  model.scale.setScalar(size);
  model.rotation.y = turn;
  parent.add(model);
  return model;
};
const pip = (k, parent, x, z, turn = -0.9) => at(parent, dressed(k), x, z, { size: 1.35, turn });
const dots = (k, parent, list) => list.forEach(([x, z]) => k.ball(parent, 0.14, '#7c5fd3', x, 0.15, z));

const SCENES = {
  plan(k, g) {
    g.add(tiles(k, 3, 2));
    pip(k, g, -2, 1);
    dots(k, g, [
      [-1, 1],
      [-0.4, 1],
      [0.2, 0.9],
      [0.2, 0.2],
      [0.2, -0.5],
      [0.8, -1],
      [1.4, -1],
    ]);
    at(g, buildStar(k), 2.1, -1, { y: 0.8, size: 1.25 });
  },
  repeat(k, g) {
    g.add(tiles(k, 3, 2));
    pip(k, g, -2, 1);
    const ring = new Group();
    k.hoop(ring, 1, 0.2, '#8f6fe0', 0, 0, 0);
    k.cone(ring, 0.42, 0.62, '#8f6fe0', 1, 0, 0, 16).rotation.x = Math.PI;
    k.cone(ring, 0.42, 0.62, '#8f6fe0', -1, 0, 0, 16);
    at(g, ring, 1.1, -0.6, { y: 1.5 });
  },
  fix(k, g) {
    g.add(tiles(k, 3, 2));
    pip(k, g, -1.9, 0.8, -0.3);
    at(g, buildRocks(k, PLACES[0], 3), 0.4, 0.8, { size: 1.15 });
    const badge = new Group();
    k.drum(badge, 0.62, 0.62, 0.2, '#ffb21f', 0, 0, 0, 30).rotation.x = Math.PI / 2;
    k.box(badge, 0.17, 0.5, 0.1, '#ffffff', 0, 0.12, 0.15, 0.06);
    k.ball(badge, 0.11, '#ffffff', 0, -0.3, 0.14);
    at(g, badge, 1.6, -0.2, { y: 2 });
    at(g, buildTuft(k, 2), 2.1, -1, { size: 1.2 });
  },
  islands(k, g) {
    k.drum(g, 2.5, 2.8, 0.6, '#f6dfa4', 0, -0.4, 0, 40);
    k.drum(g, 2.2, 2.3, 0.4, '#8fdc6a', 0, 0, 0, 40);
    for (let i = 0; i < 3; i += 1) at(g, buildBattery(k), (i - 1) * 1.1, 0.9, { y: 0.2, size: 1.15 });
    at(g, buildStar(k), 0, -0.6, { y: 2.2, size: 1.4 });
  },
  maze(k, g) {
    g.add(tiles(k, 3, 2, PLACES[2]));
    pip(k, g, -2, 1);
    at(g, buildRocks(k, PLACES[0], 1), 0, 1);
    at(g, buildRocks(k, PLACES[0], 8), 0, -1, { size: 0.9 });
    at(g, buildPool(k), 2, 1);
    at(g, buildFlag(k), 2, -1, { size: 0.9 });
  },
};

// `ids` are the names above; `builds` are { id, blocks }. Returns { id: picture }.
export function drawPictures(ids, builds = []) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PX;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setSize(PX, PX, false);
  const k = questKit(),
    solid = glossy({}, true),
    glow = new MeshBasicMaterial({ vertexColors: true }),
    out = {};
  const snap = (id, build, tilt) =>
    snapThing(renderer, k, `cadet-${id}`, {
      px: PX,
      build: () => {
        const inner = build();
        inner.rotation.x = tilt;
        return new Group().add(inner);
      },
    });
  for (const id of ids)
    out[id] = snap(
      id,
      () => {
        const g = new Group(),
          made = new Group();
        SCENES[id](k, made);
        bake(made, solid, glow);
        g.add(made);
        return g;
      },
      0.62,
    );
  // The builds are made of the Block Builder's own bricks.
  for (const one of builds) {
    const inner = new Group(),
      crowd = createCrowd(inner);
    crowd.fill(drawnOf(one.blocks), 0);
    out[one.id] = snap(one.id, () => new Group().add(inner), 0.36);
    crowd.dispose();
  }
  k.dispose();
  solid.dispose();
  glow.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
