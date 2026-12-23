import { LITTLE_MATHS_GAME_IDS } from './learningWorlds.js';

// Askia's five picture worlds. Every game on his list appears in exactly one.
export const LITTLE_WORLDS = Object.freeze([
  { id: 'dino', title: 'Dino World', tone: 'green', gameIds: ['dinodiscovery', 'dinojigsaw', 'shadowmatch', 'dino'] },
  { id: 'rocket', title: 'Rockets and Trains', tone: 'blue', gameIds: ['trainbuilder', 'rocketbuilder', 'fuelup'] },
  { id: 'rescue', title: 'Rescue World', tone: 'red', gameIds: ['rescuestreet', 'firerescue', 'ladder'] },
  { id: 'maths', title: 'Number World', tone: 'gold', gameIds: LITTLE_MATHS_GAME_IDS },
  { id: 'thinkers', title: 'Stories and Play', tone: 'purple', gameIds: ['storybooks', 'memory', 'pattern', 'colormix'] },
]);
