// The brick he builds with: soft corners, and a round hole in the top and in each side.
// Its colours are only light and dark: the block's own colour is laid over them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isLightDevice } from '../../../shared/graphics.js';

const SOFT = 0.1, // how round the corners are
  WIDE = 0.17, // the hole: from its middle to its rim
  DEEP = 0.15;
const shaded = (geo, light) => {
  const out = geo.index ? geo.toNonIndexed() : geo,
    { position } = out.attributes,
    colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) colours.fill(light(position, i), i * 3, i * 3 + 3);
  out.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  out.deleteAttribute('uv');
  return out;
};
// The soft box, without the flat middle of the sides that get a hole.
function shell(segments) {
  const box = new RoundedBoxGeometry(1, 1, 1, segments, SOFT).toNonIndexed(),
    { position, normal } = box.attributes,
    at = [],
    way = [];
  for (let i = 0; i < position.count; i += 3) {
    const flat = [0, 1, 2].some((axis) => [0, 1, 2].every((n) => Math.abs(normal.array[(i + n) * 3 + axis]) > 0.999)),
      under = [0, 1, 2].every((n) => normal.getY(i + n) < -0.999);
    if (flat && !under) continue;
    at.push(...position.array.slice(i * 3, i * 3 + 9));
    way.push(...normal.array.slice(i * 3, i * 3 + 9));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(way), 3));
  return shaded(geo, () => 1);
}
// One side, facing up, with the hole in the middle of it.
function side(round) {
  const half = 0.5 - SOFT,
    square = new THREE.Shape();
  square.moveTo(-half, -half);
  square.lineTo(half, -half);
  square.lineTo(half, half);
  square.lineTo(-half, half);
  square.closePath();
  const way = new THREE.Path();
  way.absarc(0, 0, WIDE, 0, Math.PI * 2, true);
  square.holes.push(way);
  const flat = new THREE.ShapeGeometry(square, round);
  flat.rotateX(-Math.PI / 2).translate(0, 0.5, 0);
  // From a soft rim, down the wall, to the middle of the bottom: in this order its inside is what can be seen.
  const line = [
    [WIDE, 0.5],
    [WIDE - 0.035, 0.465],
    [WIDE - 0.035, 0.5 - DEEP],
    [0, 0.5 - DEEP],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const hole = new THREE.LatheGeometry(line, round);
  return [shaded(flat, () => 1), shaded(hole, (p, i) => (p.getY(i) > 0.48 ? 0.96 : p.getY(i) > 0.4 ? 0.66 : 0.4))];
}
// The same brick for a land full of them: its holes are painted on, which takes half as many corners.
export function farBrick() {
  const line = [0.18, 0.13, 0].map((far) => new THREE.Vector2(far, 0.503));
  const hole = shaded(new THREE.LatheGeometry(line, 10), (p, i) => (Math.hypot(p.getX(i), p.getZ(i)) > 0.16 ? 0.74 : 0.5));
  const box = shaded(new RoundedBoxGeometry(1, 1, 1, 1, SOFT).toNonIndexed(), () => 1);
  return mergeGeometries([
    box,
    hole,
    ...[0, 1, 2, 3].map((n) =>
      hole
        .clone()
        .rotateX(Math.PI / 2)
        .rotateY((n * Math.PI) / 2),
    ),
  ]);
}
export function brick(weak = isLightDevice()) {
  const top = side(weak ? 9 : 16),
    turned = (turn) => top.map((geo) => turn(geo.clone()));
  return mergeGeometries([
    shell(weak ? 1 : 3),
    ...top,
    ...[0, 1, 2, 3].flatMap((n) => turned((geo) => geo.rotateX(Math.PI / 2).rotateY((n * Math.PI) / 2))),
  ]);
}
// A hole in the board. The board itself is one flat piece, so the hole is drawn on it: dark, with a light rim.
export function pit() {
  const line = [
    [0.21, 0.003],
    [0.185, 0.016],
    [0.17, 0.004],
    [0.15, 0.003],
    [0, 0.003],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(line, 20);
  return shaded(geo, (p, i) => {
    const far = Math.hypot(p.getX(i), p.getZ(i));
    return far < 0.1 ? 0.66 : far < 0.16 ? 0.56 : far < 0.18 ? 0.7 : 1.06;
  });
}
