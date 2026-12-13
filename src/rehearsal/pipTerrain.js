import {
  Group,
  MeshStandardMaterial,
  MeshBasicMaterial,
  InstancedMesh,
  Color,
  Object3D,
  SphereGeometry,
  DodecahedronGeometry,
  CylinderGeometry,
  TorusGeometry,
  Shape,
  ExtrudeGeometry,
  OctahedronGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Foreshortening correction at the centre of the board.
export const slope = 0.72;
export const square = (n) => [(n % 5) - 2, (Math.floor(n / 5) - 2) / slope];
const palettes = [
  [0x663262, 0xb44334, 0xff863d, 0xffa544, 0xf28a46],
  [0x492d59, 0x99502c, 0x36aa54, 0xa1e531, 0x83d831],
  [0x293d89, 0x1178b6, 0x00cdbb, 0x56eeea, 0x32dcdf],
  [0x783269, 0xbe5e47, 0xff81b1, 0xffcca0, 0xffb07e],
];

function starShape() {
  const outline = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.208 : 0.397;
    outline[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
  }
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth: 0.07,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
}

// Batch repeated geometry by layer. Only the pickup, gate and goal change during a route.
export function buildTerrain(scene, world, map) {
  const [rock, soil, edge, light, dark] = palettes[world];
  const forms = {
    tile: new RoundedBoxGeometry(1, 1, 1, 2, 0.13),
    ball: new SphereGeometry(1, 12, 8),
    stone: new DodecahedronGeometry(1),
    trunk: new CylinderGeometry(0.85, 1, 1, 10),
    crystal: new OctahedronGeometry(1),
    ring: new TorusGeometry(1, 0.18, 8, 24),
    star: starShape(),
  };
  const paint = new MeshStandardMaterial({ roughness: 0.54 });
  const shade = new MeshBasicMaterial({
    color: 0x160c46,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const batches = [],
    temp = new Object3D();
  function layer(draw) {
    const group = new Group(),
      byShape = new Map();
    function add(type, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      temp.rotation.set(rx, ry, rz);
      temp.updateMatrix();
      if (!byShape.has(type)) byShape.set(type, []);
      byShape.get(type).push([temp.matrix.clone(), new Color(color)]);
    }
    draw(add);
    for (const [type, parts] of byShape) {
      const mesh = new InstancedMesh(
        type === 'shadow' ? forms.ball : forms[type],
        type === 'shadow' ? shade : paint,
        parts.length,
      );
      parts.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      group.add(mesh);
      batches.push(mesh);
    }
    scene.add(group);
    return group;
  }
  function scenery(add, x, z, s, i) {
    const part = (type, c, a, b, f, w, h, d, rz = 0, rx = 0) =>
      add(type, c, x + a * s, b * s, z + f * s, w * s, h * s, d * s, rx, 0, rz);
    if (world === 0) {
      for (let j = -1; j <= 1; j++) {
        const h = j === 0 ? 0.49 : 0.26;
        part(
          'crystal',
          j === 0 ? 0x9940ff : 0x38deff,
          j * 0.2,
          h * 0.65,
          Math.abs(j) * 0.12,
          0.175,
          h,
          0.19,
          -j * 0.35,
        );
      }
    } else if (world === 1) {
      part('trunk', 0x874522, 0, 0.31, 0, 0.102, 0.65, 0.12);
      part('ball', 0x08884e, 0, 0.59, 0, 0.396, 0.31, 0.36);
      part('ball', 0x5dcc13, -0.13, 0.73, 0.01, 0.28, 0.29, 0.29);
      part('ball', 0xb4ed25, 0.11, 0.84, -0.06, 0.245, 0.24, 0.24);
      part('ball', 0xff4e21, 0.16, 0.61, 0.29, 0.086, 0.086, 0.086);
      part('ball', 0xff9825, -0.15, 0.73, 0.28, 0.069, 0.069, 0.069);
    } else if (world === 2) {
      for (let j = -2; j <= 2; j++) {
        const h = [0.23, 0.33, 0.45, 0.27, 0.32][j + 2],
          c = i % 2 ? 0xff3965 : 0xff6846;
        part('ball', c, j * 0.145, h * 0.76, 0.05 * Math.abs(j), 0.073, h, 0.082, -j * 0.24);
        part('ball', 0xffadb6, j * 0.16, h * 1.68, 0.05 * Math.abs(j), 0.071, 0.074, 0.071);
      }
      for (const k of [-1, 1]) part('ball', 0x00a597, k * 0.17, 0.12, 0.22, 0.11, 0.26, 0.1, -k * 0.8);
      part('ring', 0xd2ffff, 0.22, 1, -0.03, 0.078, 0.078, 0.078, -0.1, -0.75);
    } else {
      part('trunk', 0xfff7e5, 0, 0.4, 0, 0.05, 0.8, 0.05);
      const c = [0xff378c, 0x8241ff, 0xff9734][i % 3];
      part('ball', c, 0, 0.79, 0, 0.355, 0.36, 0.31);
      part('ring', 0xfff3ea, 0, 0.95, 0.18, 0.224, 0.224, 0.224, 0, -0.8);
      part('ball', 0xfff8cf, 0, 1, 0.215, 0.095, 0.095, 0.095);
    }
  }
  layer((add) => {
    add('tile', rock, 0, -0.48, 0, 5.22, 0.55, 7.12);
    add('tile', soil, 0, -0.31, 0, 5.4, 0.4, 7.26);
    add('tile', soil, 0, -0.23, 0, 5.43, 0.24, 7.29);
    for (let i = 0; i < 25; i++) {
      const [x, z] = square(i);
      add('tile', map.walls.includes(i) ? edge : i % 2 ? dark : light, x, -0.11, z, 0.953, 0.22, 1.303);
      if (map.walls.includes(i)) {
        add('shadow', 0xffffff, x + 0.04, 0.012, z + 0.04, 0.39, 0.01, 0.44);
        if (world === 0) {
          add('stone', 0x6d5a99, x, 0.29, z, 0.42, 0.45, 0.43, 0, i);
          add('stone', 0x9b87c1, x - 0.22, 0.13, z + 0.22, 0.21, 0.21, 0.2);
        } else if (world === 3) {
          for (const k of [-1, 0, 1])
            add(
              'ball',
              k ? 0xdbddff : 0xffffff,
              x + k * 0.225,
              k ? 0.19 : 0.31,
              z,
              0.203,
              k ? 0.2 : 0.29,
              0.23,
            );
        } else scenery(add, x, z + 0.09, 0.91, i);
      } else {
        for (let j = 0; j < 3; j++) {
          const a = ((i * 17 + j * 7) % 11) / 17 - 0.3,
            b = ((i * 7 + j * 13) % 17) / 18 - 0.45;
          add('ball', i % 2 ? light : dark, x + a, 0, z + b, 0.035 + j * 0.014, 0.008, 0.058);
        }
      }
    }
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 0.302;
      add('stone', i % 3 ? soil : rock, x, -0.46, 3.48, 0.26, 0.21 + 0.1 * Math.cos(i * 4), 0.19, 0.3, i);
      add('ball', i % 3 ? edge : light, x, -0.14, 3.55, 0.23, 0.135, 0.13);
      if (i % 3 === 0) scenery(add, x, -3.5, 0.57, i / 3);
      for (const sign of [-1, 1]) {
        const z = (i - 8) * 0.41;
        add('stone', i % 3 ? edge : soil, sign * 2.63, -0.18, z, 0.24, 0.21, 0.34, 0, i);
        if (i % 4 === 1) scenery(add, sign * 2.68, z, 0.58, i);
        else add('ball', i % 2 ? light : edge, sign * 2.65, -0.02, z, 0.12, 0.15, 0.18);
      }
    }
  });
  const goal = layer((add) => {
    const [x, z] = square(map.goal);
    add('shadow', 0xffffff, x, 0.012, z, 0.35, 0.01, 0.34);
    add('ring', 0xffad02, x, 0.045, z, 0.36, 0.36, 0.36, Math.PI / 2);
    add('star', 0xffae00, x, 0.305, z + 0.17, 1, 1, 1, -0.79);
    add('star', 0xffeb29, x, 0.402, z + 0.27, 0.77, 0.77, 0.77, -0.79);
  });
  const pickup = layer((add) => {
    if (map.item == null) return;
    const [x, z] = square(map.item);
    add('shadow', 0xffffff, x, 0.012, z, 0.32, 0.01, 0.33);
    if (world === 1) {
      add('ball', 0xfff3c2, x, 0.31, z, 0.28, 0.39, 0.28);
      for (const k of [-1, 1]) add('ball', 0x149870, x + 0.13 * k, 0.43, z + 0.15 * k, 0.096, 0.115, 0.094);
      add('ball', 0x149870, x, 0.59, z + 0.14, 0.094, 0.1, 0.12);
    } else if (world === 2) {
      add('crystal', 0xa12aff, x, 0.39, z, 0.39, 0.48, 0.39, 0.46, 0.35);
      add('crystal', 0xffcaff, x - 0.12, 0.64, z + 0.12, 0.08, 0.12, 0.09);
    } else {
      add('ball', 0xffedbb, x, 0.21, z, 0.42, 0.1, 0.48);
      [0xef2156, 0x6632ed, 0x1688ff, 0x03cc63, 0xff9911].forEach((c, k) =>
        add(
          'ball',
          c,
          x + 0.265 * Math.cos(k * 1.15),
          0.29,
          z + 0.292 * Math.sin(k * 1.15),
          0.102,
          0.066,
          0.107,
        ),
      );
    }
  });
  const gate = layer((add) => {
    if (map.gate == null) return;
    const [x, z] = square(map.gate);
    add('ring', 0x452783, x, 0.53, z, 0.205, 0.23, 0.2, -0.6);
    add('tile', 0xff9a0b, x, 0.25, z + 0.15, 0.63, 0.48, 0.32, -0.6);
    add('ball', 0x382577, x, 0.36, z + 0.29, 0.084, 0.115, 0.08);
  });
  const shadow = layer((add) => add('shadow', 0xffffff, 0, 0.015, 0, 0.38, 0.01, 0.43));
  return {
    goal,
    pickup,
    gate,
    shadow,
    dispose() {
      batches.forEach((mesh) => mesh.dispose());
      Object.values(forms).forEach((geometry) => geometry.dispose());
      paint.dispose();
      shade.dispose();
    },
  };
}
