// Every piece is a handful of simple shapes. All shapes of a kind are drawn
// together as one instanced mesh, so hundreds of blocks cost a few draw calls.
import * as THREE from 'three';
import { COLOUR } from './blockCatalog.js';

const wedge = () => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, -0.5); shape.lineTo(0.5, -0.5); shape.lineTo(0.5, 0.5); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  geo.translate(0, 0, -0.5);
  return geo;
};

// A block with a round way through it.
const bridge = () => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, -0.5); shape.lineTo(-0.36, -0.5); shape.absarc(0, -0.5, 0.36, Math.PI, 0, true); shape.lineTo(0.5, -0.5); shape.lineTo(0.5, 0.5); shape.lineTo(-0.5, 0.5); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -0.5);
  return geo;
};
// Half a ball, stretched to fill its box.
const dome = () => { const geo = new THREE.SphereGeometry(0.5, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); geo.scale(1, 2, 1); geo.translate(0, -0.5, 0); return geo; };

// Each shape fits a 1 x 1 x 1 box centred on its own middle.
export const SHAPES = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  glow: () => new THREE.BoxGeometry(1, 1, 1),
  flame: () => new THREE.ConeGeometry(0.5, 1, 8),
  drum: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: () => new THREE.CylinderGeometry(0.22, 0.5, 1, 12),
  ball: () => new THREE.SphereGeometry(0.5, 10, 8),
  wedge,
  bridge,
  dome,
};

const DARK = '#283247', WHITE = '#ffffff', GOLD = '#facc15', SKIN = '#f2b27e', WOOD = '#8a5326';
// [shape, x, y, z, width, height, depth, colour ('' = the block's own), extra]
const PARTS = {
  block: [['box', 0, 0.48, 0, 0.96, 0.96, 0.96, '']],
  roof: [['wedge', 0, 0.48, 0, 0.98, 0.96, 0.98, '']],
  arch: [['bridge', 0, 0.48, 0, 0.98, 0.96, 0.96, '']],
  dome: [['box', 0, 0.08, 0, 0.96, 0.16, 0.96, ''], ['dome', 0, 0.53, 0, 0.94, 0.78, 0.94, '']],
  window: [['box', 0, 0.09, 0, 0.96, 0.18, 0.96, ''], ['box', 0, 0.87, 0, 0.96, 0.18, 0.96, ''], ['box', -0.39, 0.48, 0, 0.18, 0.6, 0.96, ''], ['box', 0.39, 0.48, 0, 0.18, 0.6, 0.96, ''],
    ['glow', 0, 0.48, 0, 0.62, 0.62, 0.86, ''], ['box', 0, 0.48, 0, 0.07, 0.6, 0.9, WHITE], ['box', 0, 0.48, 0, 0.62, 0.07, 0.9, WHITE]],
  door: [['box', 0, 1.9, 0, 0.96, 0.18, 0.96, ''], ['box', -0.4, 0.9, 0, 0.16, 1.82, 0.96, ''], ['box', 0.4, 0.9, 0, 0.16, 1.82, 0.96, ''],
    ['box', 0, 0.9, 0.36, 0.66, 1.8, 0.16, WOOD, 'door'], ['ball', 0.18, 0.9, 0.47, 0.14, 0.14, 0.14, GOLD, 'door']],
  wheel: [['drum', 0, 0.5, 0, 0.98, 0.62, 0.98, DARK, 'wheel'], ['drum', 0, 0.5, 0, 0.46, 0.72, 0.46, '', 'wheel'], ['box', 0, 0.5, 0, 0.7, 0.12, 0.76, GOLD, 'wheel']],
  face: [['box', 0, 0.48, 0, 0.96, 0.96, 0.96, ''], ...[-0.21, 0.21].flatMap((x) => [['ball', x, 0.62, 0.47, 0.32, 0.36, 0.16, WHITE], ['ball', x, 0.6, 0.54, 0.16, 0.18, 0.1, DARK]]),
    ['box', 0, 0.26, 0.49, 0.44, 0.09, 0.04, DARK]],
  lamp: [['drum', 0, 0.08, 0, 0.6, 0.16, 0.6, DARK], ['drum', 0, 0.34, 0, 0.16, 0.44, 0.16, DARK], ['glow', 0, 0.72, 0, 0.6, 0.5, 0.6, ''], ['cone', 0, 1.02, 0, 0.5, 0.14, 0.5, '#f59e0b']],
  jet: [['cone', 0, 0.55, 0, 0.98, 0.8, 0.98, ''], ['drum', 0, 0.92, 0, 0.7, 0.12, 0.7, '#e0474c'], ['drum', 0, 0.12, 0, 0.6, 0.14, 0.6, DARK],
    ['flame', 0, -0.55, 0, 0.7, 1.2, 0.7, '#ff9f1c', 'flame']],
  prop: [['drum', 0, 0.24, 0, 0.5, 0.48, 0.5, ''], ['drum', 0, 0.56, 0, 0.14, 0.24, 0.14, DARK], ['box', 0, 0.68, 0, 1.9, 0.06, 0.26, '#ef4444', 'spin'], ['box', 0, 0.68, 0, 0.26, 0.06, 1.9, '#3b82f6', 'spin'], ['ball', 0, 0.74, 0, 0.26, 0.2, 0.26, GOLD]],
  tree: [['drum', 0, 0.45, 0, 0.3, 0.9, 0.3, WOOD], ['ball', 0, 1.2, 0, 0.98, 0.9, 0.98, '', 'sway'], ['ball', 0, 1.65, 0, 0.66, 0.66, 0.66, '', 'sway']],
  dino: [['box', -0.14, 0.11, 0.05, 0.18, 0.22, 0.24, ''], ['box', 0.14, 0.11, 0.05, 0.18, 0.22, 0.24, ''], ['ball', 0, 0.38, -0.04, 0.6, 0.48, 0.7, ''],
    ['box', 0, 0.34, -0.42, 0.18, 0.16, 0.3, ''], ['ball', 0, 0.72, 0.22, 0.52, 0.46, 0.52, ''], ['ball', -0.14, 0.8, 0.42, 0.15, 0.15, 0.12, WHITE], ['ball', 0.14, 0.8, 0.42, 0.15, 0.15, 0.12, WHITE],
    ['ball', -0.14, 0.8, 0.48, 0.07, 0.07, 0.05, DARK], ['ball', 0.14, 0.8, 0.48, 0.07, 0.07, 0.05, DARK], ['cone', 0, 0.68, -0.12, 0.2, 0.22, 0.2, GOLD]],
  person: [['box', -0.11, 0.15, 0, 0.18, 0.3, 0.22, DARK], ['box', 0.11, 0.15, 0, 0.18, 0.3, 0.22, DARK], ['box', 0, 0.47, 0, 0.44, 0.36, 0.28, ''],
    ['box', -0.29, 0.47, 0, 0.12, 0.32, 0.16, ''], ['box', 0.29, 0.47, 0, 0.12, 0.32, 0.16, '', 'wave'], ['drum', 0, 0.82, 0, 0.4, 0.32, 0.4, SKIN], ['ball', 0, 0.98, -0.02, 0.46, 0.2, 0.46, WOOD],
    ['ball', -0.08, 0.84, 0.19, 0.08, 0.08, 0.06, DARK], ['ball', 0.08, 0.84, 0.19, 0.08, 0.08, 0.06, DARK]],
};

// The faces of blocks, doors and windows look toward +z; a turned roof faces
// its high side the quarter turn says.
export const partsOf = (kind) => PARTS[kind] ?? PARTS.block;
export const colourOf = (part, block) => part[7] || COLOUR[block.c];
