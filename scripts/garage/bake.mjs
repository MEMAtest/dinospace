// Makes src/components/games/garage/carShapes.data.js: node scripts/garage/bake.mjs [names]
import { bakery, pack } from '../face-heads/bakery.mjs';
import { wheel } from '../street/street.mjs';
import { car, stickers } from './cars.mjs';

const KINDS = ['beetle', 'pickup', 'racer', 'jeep'];
const jobs = { wheel: () => pack(wheel(0.07)) };
for (const kind of KINDS) {
  for (const [name, make] of Object.entries(car(kind))) jobs[name] = () => pack(make(), { reach: 2.2 });
  jobs[`${kind}-stickers`] = () => stickers(kind);
}
await bakery(jobs, import.meta.url, new URL('../../src/components/games/garage/carShapes.data.js', import.meta.url));
