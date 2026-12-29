import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { fitView } from '../../../../games/dinos/stage.js';
import { createJobStage } from '../../../../games/jobs/jobStage.js';
import { bake } from '../../train/trainModels.js';
import { buildGood } from '../shopGoods.js';
import { LOOKS, buildBag, shade } from '../shopModels.js';
import { bagsJob } from './bags.js';
import { giftJob } from './gift.js';
import { makeJob } from './make.js';
import { scalesJob } from './scales.js';
import { shelfJob } from './shelf.js';

const MAKERS = { scales: scalesJob, shelf: shelfJob, gift: giftJob, bags: bagsJob, make: makeJob };
const AT = new Vector3(0, 1, 0.9),
  UP = new Vector3(0, 1, 0);
// A thin rod from one place to another.
const withRods = (kit) => ({
  ...kit,
  limb(parent, colour, a, b, r) {
    const from = new Vector3(...a),
      way = new Vector3(...b).sub(from),
      long = way.length(),
      m = kit.put(
        parent,
        kit.shape(`rod${r},${long.toFixed(3)}`, () => new CylinderGeometry(r, r, long, 8)),
        colour,
        0,
        0,
        0,
      );
    m.position.copy(from).addScaledVector(way, 0.5);
    m.quaternion.setFromUnitVectors(UP, way.normalize());
    return m;
  },
});

// The big table at the back of the shop, where the other jobs are done. While one is on, `hide(true)` puts the
// shop itself away; the wall and the light stay.
export function createJobRoom({ kit, scene, camera, toy, glow, own, reduced, sparkle, guest, hide, size, on }) {
  const rig = new Group(),
    paper = own(new PlaneGeometry(1, 0.44)),
    cards = new Map(),
    kept = new Map(),
    p = new Vector3();
  rig.position.copy(AT);
  rig.visible = false;
  scene.add(rig);
  const wood = own(new MeshStandardMaterial({ roughness: 0.6 })),
    edge = own(new MeshStandardMaterial({ roughness: 0.7 })),
    table = new Mesh(own(new BoxGeometry(40, 0.3, 11)), wood),
    under = new Mesh(own(new BoxGeometry(40, 9, 10.6)), edge);
  table.position.set(0, -0.15, 2.65);
  table.receiveShadow = true;
  under.position.set(0, -4.8, 2.65);
  rig.add(table, under);
  const project = (v) => {
    p.copy(v).add(AT).project(camera);
    return { x: ((p.x + 1) / 2) * size.width, y: ((1 - p.y) / 2) * size.height };
  };
  const stage = createJobStage(
    {
      k: withRods(kit),
      solid: toy,
      glow,
      camera,
      reduced,
      own,
      project,
      burst: (v, n, { speed = 3 } = {}) => sparkle(v.x + AT.x, v.y + AT.y, v.z + AT.z, n, speed / 3.4),
      local: (line) => line.origin.sub(AT),
    },
    { rig: () => rig, size, makers: MAKERS, on },
  );
  // ---- what the shop lends to a job ----
  let shop = null;
  const lend = () => ({
    shop,
    top: LOOKS[shop].till,
    pets: [],
    own: (id, make) => {
      if (!kept.has(id)) kept.set(id, own(make()));
      return kept.get(id);
    },
    good: (ctx, id, at, big = 1) => {
      const holder = new Group(),
        g = bake(buildGood(kit, id), toy, glow);
      g.scale.setScalar(big);
      holder.add(g);
      holder.position.set(...at);
      ctx.box.add(holder);
      return holder;
    },
    bag: (ctx, at, big, what) => {
      const g = bake(buildBag(kit, shop, what), toy, glow);
      g.position.set(...at);
      g.scale.setScalar(big);
      ctx.box.add(g);
      return g;
    },
    pet: (ctx, id, at, big) => {
      const one = guest(id);
      one.position.set(...at);
      one.scale.setScalar(big);
      ctx.box.add(one);
      return one;
    },
    // A price on a card.
    label(text, at, big) {
      if (!cards.has(text)) {
        const c = document.createElement('canvas');
        [c.width, c.height] = [256, 113];
        const g = c.getContext('2d');
        g.fillStyle = '#fffdf2';
        g.beginPath();
        g.roundRect(4, 4, 248, 105, 26);
        g.fill();
        g.lineWidth = 7;
        g.strokeStyle = '#18304d';
        g.stroke();
        g.fillStyle = '#18304d';
        g.font = '900 82px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 128, 61);
        const map = own(new CanvasTexture(c));
        map.colorSpace = SRGBColorSpace;
        cards.set(text, own(new MeshBasicMaterial({ map, transparent: true })));
      }
      const m = new Mesh(paper, cards.get(text));
      m.position.set(...at);
      m.scale.setScalar(big);
      return m;
    },
  });
  let shown = '';
  function aim(force = false) {
    const see = stage.look();
    if (!see) return;
    const key = `${stage.key()}${Math.round(size.width)}x${Math.round(size.height)}`;
    if (key === shown && !force) return;
    shown = key;
    const { x0, x1, y1, z, back } = see;
    // Room for the button at the top, and a finger's width all round.
    const { p: eye, l } = fitView({
      points: [x0, x1].flatMap((x) => [new Vector3(x, 0, z).add(AT), new Vector3(x, y1, back).add(AT)]),
      mid: new Vector3(0, 1, 0).add(AT),
      way: 0,
      lean: size.width < size.height ? 0.68 : 0.42,
      fov: camera.fov,
      aspect: size.width / size.height,
      free: { bottom: 0.03, top: size.width < size.height ? 0.16 : 0.05, left: 0.02, right: 0.02 },
      from: 5,
      to: 40,
    });
    camera.position.copy(eye);
    camera.lookAt(l);
    camera.updateMatrixWorld();
  }
  return {
    begin(kind, plan, { shop: id, pets }) {
      shop = id;
      wood.color.set(shade(LOOKS[id].top, 0.5)); // light, so that brown and yellow goods stand out
      edge.color.set(LOOKS[id].counter[0]);
      rig.visible = true;
      hide(true);
      shown = '';
      const asks = stage.begin(kind, plan, { ...lend(), pets });
      aim(true);
      return asks;
    },
    clear() {
      if (!rig.visible) return;
      stage.clear();
      rig.visible = false;
      hide(false);
    },
    on: () => rig.visible,
    aim,
    tick(dt, clock) {
      if (!rig.visible) return;
      stage.tick(dt, clock);
      aim();
    },
    down: (x, y) => stage.down(x, y),
    move: (x, y) => stage.move(x, y),
    up: () => stage.up(),
    step: () => stage.step(),
    ask: () => stage.ask(),
    targets: () => stage.targets(),
    state: () => stage.state(),
  };
}
