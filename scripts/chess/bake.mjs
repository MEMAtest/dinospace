// Makes src/components/games/chess/pieceShapes.data.js: node scripts/chess/bake.mjs
// The pieces are carved very finely, and then get only as many triangles as can be seen.
import { writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { MAKE, join } from './pieces.mjs';

const REACH = 1.5;
// How far a point may move, in the size of a square, and no fewer triangles than this.
const FINE = { p: [0.0011, 1500], r: [0.0011, 2400], n: [0.0011, 6000], b: [0.0011, 3000], q: [0.0011, 5200], k: [0.0011, 2800] };
await MeshoptSimplifier.ready;
const shapes = {};
for (const [id, [far, least]] of Object.entries(FINE)) {
  const whole = mergeVertices(join(MAKE[id]()), 1e-5),
    { position, normal, color, uv } = whole.attributes,
    n = position.count,
    extra = new Float32Array(n * 6);
  for (let i = 0; i < n; i += 1)
    extra.set([normal.getX(i), normal.getY(i), normal.getZ(i), color.getX(i), uv.getX(i), uv.getY(i)], i * 6);
  const [index, off] = MeshoptSimplifier.simplifyWithAttributes(
      Uint32Array.from(whole.index.array),
      Float32Array.from(position.array),
      3,
      extra,
      6,
      [0.35, 0.35, 0.35, 0.3, 0.05, 0.05],
      null,
      least * 3,
      far * 6,
      ['ErrorAbsolute'],
    ),
    place = new Map();
  for (const v of index) if (!place.has(v)) place.set(v, place.size);
  const many = place.size,
    spots = new Int16Array(many * 3),
    grain = new Int16Array(many * 2),
    ways = new Int8Array(many * 3),
    light = new Uint8Array(many);
  for (const [from, to] of place) {
    spots.set(
      [position.getX(from), position.getY(from), position.getZ(from)].map((v) => Math.round((v / REACH) * 32000)),
      to * 3,
    );
    grain.set(
      [uv.getX(from), uv.getY(from)].map((v) => Math.round(v * 8000)),
      to * 2,
    );
    ways.set(
      [normal.getX(from), normal.getY(from), normal.getZ(from)].map((v) => Math.round(v * 127)),
      to * 3,
    );
    light[to] = Math.round(Math.min(1, color.getX(from)) * 255);
  }
  const bytes = Buffer.concat(
    [spots, grain, ways, light, Uint16Array.from(index, (v) => place.get(v))].map((a) => Buffer.from(a.buffer)),
  );
  shapes[id] = { n: many, reach: REACH, data: deflateSync(bytes, { level: 9 }).toString('base64') };
  console.log(
    id,
    whole.index.count / 3,
    '->',
    index.length / 3,
    'triangles',
    many,
    'points',
    Math.round(shapes[id].data.length / 1024),
    'KB, off by',
    off.toFixed(4),
  );
}
await writeFile(
  new URL('../../src/components/games/chess/pieceShapes.data.js', import.meta.url),
  `// Made by scripts/chess/bake.mjs. Do not change it by hand.\nexport const SHAPES = ${JSON.stringify(shapes)};\n`,
);
