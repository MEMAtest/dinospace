import { BufferAttribute, BufferGeometry, Group, Matrix3, Matrix4, Mesh } from 'three';

// Melts many shapes into one, so that a toy or a whole wood is drawn at once. Every game does this while it opens, with
// long lists, so the lists are made once in their full size and filled in plain loops.
const way = new Matrix3(),
  place = new Matrix4();
function fill(mesh, home, to) {
  const { geometry, material } = mesh,
    { position, normal, color } = geometry.attributes,
    { index } = geometry,
    many = position.count,
    from = to.at,
    m = place.multiplyMatrices(home, mesh.matrixWorld).elements,
    w = way.getNormalMatrix(place).elements,
    own = color && (geometry.userData.painted || !material),
    { r, g, b } = own ? { r: 1, g: 1, b: 1 } : material.color;
  for (let i = 0, n = from * 3; i < many; i += 1, n += 3) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i),
      nx = normal.getX(i),
      ny = normal.getY(i),
      nz = normal.getZ(i),
      vx = w[0] * nx + w[3] * ny + w[6] * nz,
      vy = w[1] * nx + w[4] * ny + w[7] * nz,
      vz = w[2] * nx + w[5] * ny + w[8] * nz,
      long = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
    to.spots[n] = m[0] * x + m[4] * y + m[8] * z + m[12];
    to.spots[n + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    to.spots[n + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    to.ways[n] = vx / long;
    to.ways[n + 1] = vy / long;
    to.ways[n + 2] = vz / long;
    to.tints[n] = own ? color.getX(i) : r;
    to.tints[n + 1] = own ? color.getY(i) : g;
    to.tints[n + 2] = own ? color.getZ(i) : b;
  }
  if (index) for (let i = 0; i < index.count; i += 1) to.corners[to.end + i] = from + index.array[i];
  else for (let i = 0; i < many; i += 1) to.corners[to.end + i] = from + i;
  to.at += many;
  to.end += index ? index.count : many;
}
// `meshes` stay as they are. The new one lies in the room of `root`.
export function meltInto(root, meshes, paint, lit) {
  if (!meshes.length) return null;
  const home = root.matrixWorld.clone().invert(),
    points = meshes.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0),
    corners = meshes.reduce((sum, { geometry }) => sum + (geometry.index ?? geometry.attributes.position).count, 0),
    to = {
      spots: new Float32Array(points * 3),
      ways: new Float32Array(points * 3),
      tints: new Float32Array(points * 3),
      corners: points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners),
      at: 0,
      end: 0,
    };
  meshes.forEach((mesh) => fill(mesh, home, to));
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(to.spots, 3));
  shape.setAttribute('normal', new BufferAttribute(to.ways, 3));
  shape.setAttribute('color', new BufferAttribute(to.tints, 3));
  shape.setIndex(new BufferAttribute(to.corners, 1));
  const mesh = new Mesh(shape, paint);
  mesh.castShadow = mesh.receiveShadow = !lit;
  mesh.userData.baked = true;
  root.add(mesh);
  return mesh;
}
// The same for loose shapes that lie where they belong and have their colours.
const HERE = new Matrix4();
export function joinShapes(shapes) {
  const root = new Group();
  return meltInto(
    root,
    shapes.map((geometry) => ({ geometry, matrixWorld: HERE, material: null })),
    null,
    false,
  ).geometry;
}
