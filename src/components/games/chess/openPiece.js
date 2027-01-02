// Opens a piece that was carved beforehand: points, ways, shade and grain in small numbers, packed tight.
import { BufferAttribute, BufferGeometry } from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';

export function openPiece({ n, reach, data }) {
  const raw = atob(data),
    packed = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) packed[i] = raw.charCodeAt(i);
  const all = unzlibSync(packed).slice().buffer,
    spots = new Int16Array(all, 0, n * 3),
    grain = new Int16Array(all, n * 6, n * 2),
    ways = new Int8Array(all, n * 10, n * 3),
    light = new Uint8Array(all, n * 13, n),
    from = n * 14,
    index = new Uint16Array(all.slice(from)),
    position = new Float32Array(n * 3),
    tint = new Float32Array(n * 3),
    uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 3; i += 1) position[i] = (spots[i] / 32000) * reach;
  for (let i = 0; i < n; i += 1) tint[i * 3] = tint[i * 3 + 1] = tint[i * 3 + 2] = light[i] / 255;
  for (let i = 0; i < n * 2; i += 1) uv[i] = grain[i] / 8000;
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(position, 3));
  shape.setAttribute('normal', new BufferAttribute(ways, 3, true));
  shape.setAttribute('color', new BufferAttribute(tint, 3));
  shape.setAttribute('uv', new BufferAttribute(uv, 2));
  shape.setIndex(new BufferAttribute(index, 1));
  return shape;
}
