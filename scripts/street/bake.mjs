// Makes src/components/little/games/rescue/streetShapes.data.js: node scripts/street/bake.mjs [names]
import { bakery, pack } from '../face-heads/bakery.mjs';
import { bush, cottage, crown, engine, hydrant, pine, tree, wheel } from './street.mjs';

const jobs = {
  engine: () => pack(engine(), { reach: 4.5 }),
  wheel: () => pack(wheel()),
  tree: () => pack(tree(), { reach: 6 }),
  tree2: () => pack(tree(1), { reach: 6 }),
  pine: () => pack(pine(), { reach: 6 }),
  bush: () => pack(bush()),
  cottage: () => pack(cottage(), { reach: 6 }),
  crown: () => pack(crown(), { reach: 4 }),
  hydrant: () => pack(hydrant()),
};
await bakery(jobs, import.meta.url, new URL('../../src/components/little/games/rescue/streetShapes.data.js', import.meta.url));
