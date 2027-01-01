// Makes src/components/games/worldquest/kidShapes.data.js: node scripts/kids/bake.mjs [names]
import { bakery, pack } from '../face-heads/bakery.mjs';
import { hanging, leg, reaching, torso } from './body.mjs';
import { head } from './child.mjs';

const LOOKS = {
  amari: { skin: '#8d5738', dark: '#754429', blush: '#a8563f', lips: '#9a4a3e', hair: '#1d1620', glint: '#3a2f3e' },
  askia: {
    skin: '#9a6242',
    dark: '#804d31',
    blush: '#b5624a',
    lips: '#a55446',
    hair: '#1d1620',
    glint: '#3a2f3e',
    big: 1.1,
    full: 0.05,
  },
};
const jobs = {
  'amari-head': () => pack(head(LOOKS.amari), { size: 0.385, turned: true }),
  'askia-head': () => pack(head(LOOKS.askia), { size: 0.385, turned: true }),
  torso: () => pack(torso(), { turned: true }),
  'arm-left': () => pack(hanging(1), { turned: true }),
  'arm-right': () => pack(hanging(-1), { turned: true }),
  'hold-left': () => pack(reaching(1), { turned: true }),
  'hold-right': () => pack(reaching(-1), { turned: true }),
  leg: () => pack(leg(), { turned: true }),
  'leg-bare': () => pack(leg(true), { turned: true }),
};
await bakery(jobs, import.meta.url, new URL('../../src/components/games/worldquest/kidShapes.data.js', import.meta.url));
