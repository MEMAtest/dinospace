import { buildAlien } from './alienModels.js';

export const putAlien = (ctx, one, at, big = 1) => ctx.put((k, g) => buildAlien(k, g, one), ...at, null, big);
