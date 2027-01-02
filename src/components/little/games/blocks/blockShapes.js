// The simple shapes every piece is made from. Each one fits a 1 x 1 x 1 box centred on its own middle.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isLightDevice } from '../../../shared/graphics.js';
import { brick, farBrick } from './blockBrick.js';

// `soft`: how far its front and back edges are rounded off.
const cut = (draw, curveSegments = 1, soft = 0) => {
  const shape = new THREE.Shape();
  draw(shape);
  const bevel = soft
    ? { bevelEnabled: true, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 2 }
    : { bevelEnabled: false };
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1 - soft * 2, curveSegments, ...bevel });
  geo.translate(0, 0, soft - 0.5);
  return geo;
};
const softBox = (plain) => new RoundedBoxGeometry(1, 1, 1, plain || isLightDevice() ? 1 : 2, 0.08);
// A round post with soft edges.
const drum = () => {
  if (isLightDevice()) return new THREE.CylinderGeometry(0.5, 0.5, 1, 14);
  const line = [[0, -0.5], [0.44, -0.5], [0.5, -0.43], [0.5, 0.43], [0.44, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)); // prettier-ignore
  return new THREE.LatheGeometry(line, 20);
};
const wedge = () =>
  cut(
    (s) => {
      s.moveTo(-0.5, -0.5);
      s.lineTo(0.5, -0.5);
      s.lineTo(0.5, 0.46);
      s.quadraticCurveTo(0.49, 0.5, 0.45, 0.47);
      s.lineTo(-0.5, -0.42);
      s.closePath();
    },
    3,
    0.08,
  );
// A block with a round way through it.
const bridge = () =>
  cut(
    (s) => {
      s.moveTo(-0.5, -0.5);
      s.lineTo(-0.36, -0.5);
      s.absarc(0, -0.5, 0.36, Math.PI, 0, true);
      s.lineTo(0.5, -0.5);
      s.lineTo(0.5, 0.5);
      s.lineTo(-0.5, 0.5);
      s.closePath();
    },
    14,
    0.07,
  );
// Half a ring that stands over a wheel.
const fender = () =>
  cut(
    (s) => {
      s.moveTo(-0.5, -0.5);
      s.absellipse(0, -0.5, 0.5, 1, Math.PI, 0, true);
      s.lineTo(0.41, -0.5);
      s.absellipse(0, -0.5, 0.41, 0.82, 0, Math.PI, false);
      s.closePath();
    },
    isLightDevice() ? 10 : 18,
    0.03,
  );
// Wide and tall enough for a train. It runs along x.
const tunnel = () => {
  const geo = cut((s) => {
    s.moveTo(-0.5, -0.5);
    s.lineTo(-0.41, -0.5);
    s.lineTo(-0.41, -0.06);
    s.absellipse(0, -0.06, 0.41, 0.34, Math.PI, 0, true);
    s.lineTo(0.41, -0.5);
    s.lineTo(0.5, -0.5);
    s.lineTo(0.5, 0.3);
    s.absellipse(0, 0.3, 0.5, 0.2, 0, Math.PI, false);
    s.closePath();
  }, 16);
  geo.rotateY(Math.PI / 2);
  return geo;
};
// Half a ball, stretched to fill its box.
const dome = () => {
  const geo = new THREE.SphereGeometry(0.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  geo.scale(1, 2, 1);
  geo.translate(0, -0.5, 0);
  return geo;
};
const spike = () => {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  geo.rotateY(Math.PI / 4);
  return geo.toNonIndexed();
};
// A quarter of a circle joining the +x side to the +z side, flat on the ground.
const quarter = (inner, outer) => {
  const geo = new THREE.RingGeometry(inner, outer, 12, 1, Math.PI, Math.PI / 2);
  geo.rotateX(-Math.PI / 2);
  geo.scale(1, 1, -1);
  geo.index.array.reverse();
  geo.computeVertexNormals();
  geo.translate(0.5, 0, 0.5);
  return geo;
};
const bend = () => mergeGeometries([quarter(0.27, 0.33), quarter(0.67, 0.73)]);
const ties = () =>
  mergeGeometries(
    [0.17, 0.5, 0.83].map((part) => {
      const a = (part * Math.PI) / 2,
        geo = new THREE.BoxGeometry(0.62, 1, 0.13);
      geo.rotateY(-a);
      geo.translate(0.5 - Math.cos(a) * 0.5, 0, 0.5 - Math.sin(a) * 0.5);
      return geo;
    }),
  );

// The front of a ship: straight at the back, and a rounded point along +x.
const bow = () => {
  const geo = cut((s) => {
    s.moveTo(-0.5, -0.5);
    s.quadraticCurveTo(0.3, -0.5, 0.5, 0);
    s.quadraticCurveTo(0.3, 0.5, -0.5, 0.5);
    s.closePath();
  }, 12);
  geo.rotateX(-Math.PI / 2);
  return geo;
};
const upsideDown = (geo) => geo.rotateX(Math.PI);
const facets = (geo) => {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  flat.computeVertexNormals();
  return flat;
};

export const SHAPES = {
  box: softBox,
  brick: (plain) => (plain ? farBrick() : brick()),
  seam: (plain) => new RoundedBoxGeometry(1, 1, 1, plain || isLightDevice() ? 1 : 3, 0.1),
  glow: () => new THREE.BoxGeometry(1, 1, 1),
  glass: () => new THREE.BoxGeometry(1, 1, 1),
  bulb: () => new THREE.SphereGeometry(0.5, 12, 8),
  flame: () => new THREE.ConeGeometry(0.5, 1, 8),
  drum,
  cone: () => new THREE.CylinderGeometry(0.22, 0.5, 1, 12),
  tip: () => new THREE.ConeGeometry(0.5, 1, 10),
  pipe: () => new THREE.CylinderGeometry(0.5, 0.5, 1, isLightDevice() ? 14 : 22, 1, true),
  orb: (plain) => (plain || isLightDevice() ? new THREE.SphereGeometry(0.5, 12, 9) : new THREE.SphereGeometry(0.5, 18, 12)),
  bead: () => new THREE.SphereGeometry(0.5, 8, 6), // something small and round
  chip: () => new THREE.BoxGeometry(1, 1, 1), // something small and flat
  peg: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 12), // a small round post
  ball: () => new THREE.SphereGeometry(0.5, 12, 9),
  ring: () => new THREE.TorusGeometry(0.44, 0.075, 8, 22),
  wedge,
  spike,
  bridge,
  fender,
  tunnel,
  dome,
  bend,
  ties,
  line: () => quarter(0.48, 0.54),
  bow,
  gem: () => facets(new THREE.OctahedronGeometry(0.5)),
  point: () => upsideDown(spike()),
  fang: () => upsideDown(new THREE.ConeGeometry(0.5, 1, 10)),
  funnel: () => upsideDown(new THREE.CylinderGeometry(0.22, 0.5, 1, 12)),
  bowl: () => upsideDown(dome()),
};
export const BRIGHT = new Set(['glow', 'flame', 'bulb']); // shine by themselves
export const CLEAR = new Set(['glass']); // can be seen through
