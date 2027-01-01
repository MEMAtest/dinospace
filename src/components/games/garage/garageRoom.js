import { Group } from 'three';
import { buildTyre } from './carModels.js';
import { floorPad } from '../../shared/stagePad.js';
import { INK, TAU } from '../worldquest/questKit.js';
import { KINDS } from './garagePlan.js';

// The workshop: a floor, a back wall with paint, tools and a window, and the lift in the middle.
export function buildRoom(k) {
  const g = new Group();
  k.pane(g, 60, 0.1, 40, '#c7d3e6', 0, -0.06, 8);
  for (let i = -5; i <= 5; i += 1) k.pane(g, 0.05, 0.02, 14, '#b2c0d8', i * 2.4, 0, 2.6);
  for (let i = 0; i < 6; i += 1) k.pane(g, 60, 0.02, 0.05, '#b2c0d8', 0, 0, -3.6 + i * 2.4);
  // The wall
  k.pane(g, 60, 9, 0.2, '#ffe9b8', 0, 4.5, -4.4);
  k.pane(g, 60, 1.5, 0.3, '#3b82c4', 0, 0.75, -4.35);
  k.pane(g, 60, 0.14, 0.4, '#ffffff', 0, 1.55, -4.35);
  // A window with hills outside
  k.box(g, 4.6, 2.7, 0.2, '#ffffff', 4.7, 3.5, -4.28, 0.1);
  k.pane(g, 4.2, 2.3, 0.1, k.paint('#9adcff', true), 4.7, 3.5, -4.18);
  k.egg(g, k.paint('#7fce7a', true), [3.8, 2.6, -4.13], [2.4, 1, 0.04]);
  k.egg(g, k.paint('#5fb866', true), [5.7, 2.55, -4.12], [2.2, 1.1, 0.04]);
  k.ball(g, 0.3, k.paint('#ffe27a', true), 5.9, 4.15, -4.2).scale.z = 0.1;
  k.pane(g, 0.12, 2.4, 0.1, '#ffffff', 4.7, 3.5, -4.08);
  k.pane(g, 4.3, 0.12, 0.1, '#ffffff', 4.7, 3.5, -4.08);
  // Every colour of paint, on a shelf
  k.box(g, 5.2, 0.14, 0.7, '#a8682f', -0.6, 2.35, -4, 0.04);
  Object.values(KINDS.colour).forEach(({ hex }, i) => {
    const x = -2.85 + i * 0.64;
    k.drum(g, 0.24, 0.24, 0.5, '#eef2f8', x, 2.68, -3.95, 20);
    k.drum(g, 0.245, 0.245, 0.26, hex, x, 2.66, -3.95, 20);
    k.egg(g, hex, [x, 2.95, -3.95], [0.44, 0.12, 0.44]);
  });
  // Tools on a board
  k.box(g, 5.2, 1.5, 0.1, '#e8a94a', -0.6, 4.1, -4.25, 0.06);
  for (let i = 0; i < 5; i += 1) {
    const x = -2.6 + i;
    k.limb(g, i % 2 ? '#ef3b45' : '#7d8bb0', [x, 3.7, -4.1], [x, 4.3, -4.1], 0.07);
    if (i % 2) k.box(g, 0.44, 0.2, 0.16, '#7d8bb0', x, 4.46, -4.1, 0.04);
    else k.hoop(g, 0.15, 0.06, '#7d8bb0', x, 4.52, -4.1);
  }
  // Flags along the top
  for (let i = 0; i < 22; i += 1) {
    const x = -10.4 + i,
      flag = k.cone(g, 0.32, 0.62, ['#2b3145', '#ef3b45', '#ffcf2e'][i % 3], x, 5.55 + Math.cos(i * 0.9) * 0.1, -4.1, 3);
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.12;
  }
  // Tyres, a toolbox and cones
  for (let i = 0; i < 4; i += 1) buildTyre(k, g, -6.7 + (i % 2) * 0.06, 0.24 + i * 0.45, -2.7);
  k.box(g, 1.3, 0.7, 0.7, '#ef3b45', 3.4, 0.36, -3.2, 0.08);
  k.box(g, 1.34, 0.1, 0.74, '#ffffff', 3.4, 0.6, -3.2, 0.03);
  k.hoop(g, 0.22, 0.05, INK, 3.4, 0.78, -3.2);
  for (const x of [5.4, 6.3]) {
    k.cone(g, 0.3, 0.8, '#ff7a1f', x, 0.44, -2.8, 16);
    k.box(g, 0.7, 0.08, 0.7, '#ff7a1f', x, 0.05, -2.8, 0.03);
  }
  // A yellow and black ring round the lift
  k.drum(g, 2.7, 2.7, 0.04, '#ffffff', 0, 0.01, 0, 48);
  floorPad(k, g, 2.2, 0.03);
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TAU,
      bar = k.pane(g, 0.36, 0.03, 0.36, i % 2 ? '#ffcf2e' : '#2b3145', Math.cos(a) * 2.5, 0.03, Math.sin(a) * 2.5);
    bar.rotation.y = -a;
  }
  return g;
}

// The board on little wheels that brings a car with no wheels of its own.
export function buildTrolley(k) {
  const g = new Group();
  k.box(g, 2.2, 0.12, 1.3, '#2f86ff', 0, 0.24, 0, 0.05);
  for (const x of [-0.8, 0.8])
    for (const z of [-0.5, 0.5]) k.drum(g, 0.12, 0.12, 0.12, '#39425f', x, 0.12, z, 14).rotation.x = Math.PI / 2;
  return g;
}
export function buildLift(k) {
  const g = new Group();
  k.drum(g, 0.34, 0.34, 1, '#7d8bb0', 0, -0.5, 0, 24);
  k.box(g, 1.9, 0.12, 0.9, '#ffcf2e', 0, 0.04, 0, 0.05);
  return g;
}
