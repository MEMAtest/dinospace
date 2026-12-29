// The puffed-up toy: two skins, front and back, with the painted picture on both, that can bend, flap and walk.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { gridOf } from './artPicture.js';
import { boxOf, puffHeights } from './puffShape.js';

const BEND = {
  head: `#include <common>
uniform float uWave; uniform float uFlap; uniform float uStep; uniform float uHalf; uniform float uTall; uniform float uClock;`,
  body: `#include <begin_vertex>
float across = transformed.x / uHalf;
float low = clamp( 1.0 - transformed.y / ( uTall * 0.34 ), 0.0, 1.0 );
transformed.z += uWave * sin( transformed.x * 1.5 - uClock * 6.0 ) * ( 0.35 + 0.65 * abs( across ) );
transformed.z += uFlap * across * across * uHalf;
transformed.x *= 1.0 - abs( uFlap ) * 0.22 * across * across;
float leg = sin( clamp( across * 6.0, -1.57, 1.57 ) );
transformed.x += uStep * low * low * leg;
transformed.y += abs( uStep ) * 0.35 * low * max( 0.0, leg * sign( uStep ) );`,
};
// The colours run out a little over the edge, so that no gap shows along the outline.
function spread(art) {
  const wide = document.createElement('canvas'),
    c = wide.getContext('2d');
  wide.width = art.width;
  wide.height = art.height;
  c.fillStyle = '#263044';
  c.fillRect(0, 0, wide.width, wide.height);
  for (const r of [5, 2.5])
    for (let i = 0; i < 8; i += 1) c.drawImage(art, Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r);
  c.drawImage(art, 0, 0);
  return wide;
}
// `cut` is from artPicture.js. `unit`: how many steps of the picture make one step of the world.
export function puffMesh(stage, cut, { step = 5, unit = 140, deep = 0.44, wide = 11 } = {}) {
  const cell = step * cut.size,
    { inside, w, h } = gridOf(cut.mask, cell),
    box = boxOf(inside, w, h);
  if (!box) return null;
  const { front, back } = puffHeights(inside, cut.partGrids(cell), w, h, {
      deep,
      wide: wide * (5 / step),
      partWide: 5 * (5 / step),
    }),
    midX = (box.x0 + box.x1) / 2,
    k = step / unit,
    at = [],
    uv = [],
    index = [],
    seat = new Map();
  // A corner outside the picture is pulled in to its very edge, so that the outline is smooth.
  const look = cut.mask.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cut.mask.width, cut.mask.height),
    solid = (x, y) =>
      look.data[(Math.min(look.height - 1, Math.round(y)) * look.width + Math.min(look.width - 1, Math.round(x))) * 4 + 3] > 150,
    pulled = new Map();
  function edge(x, y) {
    const i = y * w + x;
    if (inside[i]) return [x, y];
    if (!pulled.has(i)) {
      let sx = 0,
        sy = 0;
      for (let dy = -1; dy < 2; dy += 1)
        for (let dx = -1; dx < 2; dx += 1)
          if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && inside[(y + dy) * w + x + dx]) {
            sx += dx;
            sy += dy;
          }
      const long = Math.hypot(sx, sy);
      let at2 = [x + Math.round(sx / (long || 1)), y + Math.round(sy / (long || 1))];
      for (let t = 0; long && t <= 1.5; t += 0.1) {
        const px = x + (sx / long) * t,
          py = y + (sy / long) * t;
        if (solid(px * cell, py * cell)) {
          at2 = [px, py];
          break;
        }
      }
      pulled.set(i, at2);
    }
    return pulled.get(i);
  }
  const corner = (x, y, side) => {
    const i = y * w + x,
      id = i * 2 + (side > 0 ? 0 : 1);
    if (!seat.has(id)) {
      seat.set(id, at.length / 3);
      const [px, py] = edge(x, y);
      at.push((px - midX) * k, (box.y1 + 1 - py) * k, (side > 0 ? front[i] : -back[i]) || 0);
      uv.push((px * cell) / cut.art.width, 1 - (py * cell) / cut.art.height);
    }
    return seat.get(id);
  };
  for (let y = Math.max(0, box.y0 - 1); y <= Math.min(h - 2, box.y1); y += 1)
    for (let x = Math.max(0, box.x0 - 1); x <= Math.min(w - 2, box.x1); x += 1) {
      const i = y * w + x;
      if (!(inside[i] || inside[i + 1] || inside[i + w] || inside[i + w + 1])) continue;
      for (const side of [1, -1]) {
        const a = corner(x, y, side),
          b = corner(x + 1, y, side),
          c = corner(x, y + 1, side),
          d = corner(x + 1, y + 1, side);
        index.push(...(side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    }
  const shape = stage.own(new BufferGeometry());
  shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  shape.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const picture = (canvas, colour) => {
    const map = stage.own(new CanvasTexture(canvas));
    map.anisotropy = 4;
    if (colour) map.colorSpace = SRGBColorSpace;
    return map;
  };
  const finish = { map: picture(spread(cut.art), true), roughness: 0.38, metalness: 0 };
  if (cut.shine) {
    const map = picture(cut.shine);
    Object.assign(finish, { roughnessMap: map, metalnessMap: map, roughness: 1, metalness: 1 });
  }
  const paint = stage.own(
      stage.light
        ? new MeshStandardMaterial(finish)
        : new MeshPhysicalMaterial({ ...finish, clearcoat: 0.55, clearcoatRoughness: 0.18 }),
    ),
    tall = (box.y1 - box.y0) * k,
    half = Math.max(0.2, ((box.x1 - box.x0) * k) / 2),
    bend = {
      uWave: { value: 0 },
      uFlap: { value: 0 },
      uStep: { value: 0 },
      uHalf: { value: half },
      uTall: { value: tall },
      uClock: { value: 0 },
    };
  paint.onBeforeCompile = (made) => {
    Object.assign(made.uniforms, bend);
    made.vertexShader = made.vertexShader.replace('#include <common>', BEND.head).replace('#include <begin_vertex>', BEND.body);
  };
  paint.customProgramCacheKey = () => 'puff';
  const mesh = new Mesh(shape, paint);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  return { mesh, bend, tall, half, corners: at.length / 3, box, cell };
}
