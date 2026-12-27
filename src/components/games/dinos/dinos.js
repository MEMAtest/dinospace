import { Group } from 'three';
import { buildSculpted } from '../worldquest/animals.js';
import { DINOS } from './dinoData.js';

// The dinosaurs are sculpted ahead of time by `npm run animals dinos` (scripts/animals/dinos.mjs).
export const DINO_IDS = Object.freeze(Object.keys(DINOS));
export const buildDino = (k, id, g = new Group()) => buildSculpted(k, g, `dino-${id}`, DINOS[id]);
