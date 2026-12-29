import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three'; // prettier-ignore
import { bake } from '../little/games/train/trainModels.js';
import { ground } from '../shared/texture.js';
import { odd } from './dinos/stage.js';
import { TAU } from './worldquest/questKit.js';

// Parts of a big land to drive through: the ground, the sea, clouds, trees, and bands such as a road. The Big Railway and Car Town use them.
// The ground as one net of places. `paint(c, x, z, high, steep)` gives each its colour; what lies under `sea` - 3 is left out.
export function terrain(stage, { cell, half, middle, heightAt, paint, sea, grass }) {
  const nx = Math.ceil((half[0] * 2) / cell),
    nz = Math.ceil((half[1] * 2) / cell),
    at = new Float32Array((nx + 1) * (nz + 1) * 3),
    colour = new Float32Array(at.length),
    index = [],
    c = new Color();
  let n = 0;
  for (let j = 0; j <= nz; j += 1)
    for (let i = 0; i <= nx; i += 1) {
      const x = middle[0] - half[0] + i * cell,
        z = middle[1] - half[1] + j * cell;
      at.set([x, heightAt(x, z), z], n);
      n += 3;
    }
  const high = (i, j) => at[(Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))) * 3 + 1];
  n = 0;
  for (let j = 0; j <= nz; j += 1)
    for (let i = 0; i <= nx; i += 1) {
      const steep = Math.hypot(high(i + 1, j) - high(i - 1, j), high(i, j + 1) - high(i, j - 1)) / (2 * cell);
      paint(c, at[n], at[n + 2], at[n + 1], steep).toArray(colour, n);
      n += 3;
    }
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const a = j * (nx + 1) + i,
        b = a + 1,
        d = a + nx + 1;
      // What lies deep under the sea is never seen.
      if (Math.max(at[a * 3 + 1], at[b * 3 + 1], at[d * 3 + 1], at[(d + 1) * 3 + 1]) < sea - 3) continue;
      index.push(a, d, b, b, d, d + 1);
    }
  const g = stage.own(new BufferGeometry());
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new Mesh(g, ground(stage.own, stage.own(new MeshStandardMaterial({ vertexColors: true, roughness: 1 })), new Color(grass))); // prettier-ignore
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
export function sea(stage, y) {
  const deep = stage.own(new MeshStandardMaterial({ color: '#35b4ea', roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.86 })), // prettier-ignore
    m = new Mesh(stage.own(new PlaneGeometry(1400, 1400)), deep);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  stage.scene.add(m);
  return m;
}

export const bandMesh = (stage, geometry, colour, more = {}) => {
  const m = new Mesh(stage.own(geometry), stage.own(new MeshStandardMaterial({ color: colour, roughness: 0.9, side: DoubleSide, ...more }))); // prettier-ignore
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
};
// Many of the same thing drawn at once.
export function many(stage, geometry, material, places, shadow = false) {
  const m = new InstancedMesh(geometry, material, places.length),
    m4 = new Matrix4(),
    turn = new Quaternion(),
    up = new Vector3(0, 1, 0),
    size = new Vector3(1, 1, 1),
    at = new Vector3();
  places.forEach(({ x, y, z, dx, dz, climb = 0, big = 1 }, i) => {
    turn.setFromAxisAngle(up, Math.atan2(-dz, dx));
    if (climb) turn.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), climb));
    m.setMatrixAt(i, m4.compose(at.set(x, y, z), turn, size.setScalar(big)));
  });
  m.computeBoundingSphere();
  m.castShadow = shadow;
  m.receiveShadow = true;
  stage.scene.add(m);
  return m;
}
// A thin sheet: places in threes, and which of them make a triangle.
export const sheet = (at, index) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};
// Clouds, and hills far away over the sea.
export function skyline(stage) {
  const { low, solid, glow, scene } = stage,
    g = new Group();
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * TAU + odd(i) * 0.2,
      r = 330 + odd(i + 4) * 40;
    low.egg(g, ['#7fc6a4', '#8fd0b4', '#72b99a'][i % 3], [Math.cos(a) * r, -4, Math.sin(a) * r], [120 + odd(i + 8) * 50, 34 + odd(i + 2) * 40, 90]).castShadow = false; // prettier-ignore
  }
  bake(g, solid, glow);
  scene.add(g);
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const cloud = new Group();
    for (let j = 0; j < 5; j += 1) low.ball(cloud, 2.4, low.paint('#ffffff', true), j * 2.5 - 5, Math.sin(j * 2 + i) * 0.8, odd(i + j) * 1.6).scale.y = 0.66; // prettier-ignore
    bake(cloud, solid, glow);
    cloud.position.set((odd(i) - 0.5) * 380, 46 + odd(i + 3) * 26, (odd(i + 7) - 0.5) * 340);
    cloud.scale.setScalar(1.3 + odd(i + 5));
    scene.add(cloud);
    return cloud;
  });
  return (dt) =>
    clouds.forEach((cloud) => {
      cloud.position.x += dt * 0.9;
      if (cloud.position.x > 210) cloud.position.x = -210;
    });
}

export const flowers = (k, g, x, y, z, seed) => {
  const colour = ['#ff5d8f', '#ffd23c', '#a76bff', '#ff7043', '#ffffff'][seed % 5];
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.1 + seed;
    k.ball(g, 0.2, colour, x + Math.cos(a) * 0.36, y + 0.36, z + Math.sin(a) * 0.36);
    k.ball(g, 0.24, '#3fae58', x + Math.cos(a) * 0.36, y + 0.12, z + Math.sin(a) * 0.36);
  }
};
export const TREES = {
  round(k, g) {
    k.drum(g, 0.26, 0.42, 2.4, '#7d5a3c', 0, 1.2, 0, 8);
    for (const [x, y, z, r, c] of [[0, 4, 0, 1.7, '#4bb45c'], [1, 3.2, 0.4, 1.2, '#3da552'], [-1, 3.3, -0.3, 1.25, '#5cc468'], [0.1, 3.2, -1, 1.1, '#45ad57'], [-0.2, 3.3, 1, 1.1, '#54bd62']]) k.ball(g, r, c, x, y, z); // prettier-ignore
  },
  pine(k, g) {
    k.drum(g, 0.22, 0.36, 1.4, '#6e4a30', 0, 0.7, 0, 8);
    [[1.9, 2.4, 2.2], [1.5, 2.1, 3.6], [1.05, 1.9, 4.9]].forEach(([r, h, y], i) => k.cone(g, r, h, ['#237a4b', '#2c8d57', '#37a264'][i], 0, y, 0, 12)); // prettier-ignore
  },
  snowy(k, g) {
    TREES.pine(k, g);
    [[1.45, 0.8, 3.1], [1.1, 0.7, 4.4], [0.66, 0.9, 5.5]].forEach(([r, h, y]) => k.cone(g, r, h, '#ffffff', 0, y, 0, 12)); // prettier-ignore
  },
  poplar(k, g) {
    k.drum(g, 0.2, 0.3, 1.4, '#8b6b4a', 0, 0.7, 0, 8);
    k.egg(g, '#7ccf5a', [0, 3.9, 0], [1.9, 5.4, 1.9]);
    k.egg(g, '#8fdc68', [0.3, 4.4, 0.3], [1.3, 3.6, 1.3]);
  },
  bush(k, g) {
    for (const [x, z, r, c] of [[0, 0, 0.9, '#4bb45c'], [0.8, 0.2, 0.66, '#5cc468'], [-0.7, 0.3, 0.7, '#3da552']]) k.ball(g, r, c, x, r * 0.7, z); // prettier-ignore
  },
  bed: (k, g) => [0, 1, 2, 3].forEach((i) => flowers(k, g, Math.cos(i * 1.57) * 0.8, 0, Math.sin(i * 1.57) * 0.8, i)),
  stone(k, g) {
    k.rock(g, 1, '#a49c98', 0, 0.4, 0);
    k.rock(g, 0.6, '#948c8a', 1, 0.2, 0.4);
  },
};
