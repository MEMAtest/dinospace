import { BufferAttribute } from 'three';

// The fine paints expect to know how much light comes to every point. Here it is the same everywhere.
export function evenly(shape, much = 0.96) {
  const n = shape.attributes.position.count;
  shape.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(much), 3));
  return shape;
}
