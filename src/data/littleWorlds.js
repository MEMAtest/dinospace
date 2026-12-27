import { LITTLE_MATHS_GAME_IDS } from './learningWorlds.js';

// Askia's five picture worlds. Every game on his list appears in exactly one.
export const LITTLE_WORLDS = Object.freeze([
  { id: 'dino', title: 'Dino World', tone: 'green', gameIds: ['dinoexpedition', 'puzzlestudio'] },
  { id: 'rocket', title: 'Rockets and Trains', tone: 'blue', gameIds: ['blockbuilder', 'trainbuilder', 'rocketbuilder'] },
  { id: 'rescue', title: 'Rescue World', tone: 'red', gameIds: ['rescuehq'] },
  { id: 'maths', title: 'Number World', tone: 'gold', gameIds: ['numbergalaxy'] },
  { id: 'thinkers', title: 'Stories and Play', tone: 'purple', gameIds: ['beatlab', 'sudoku', 'memory', 'storybooks', 'brainarcade', 'colormix'] },
]);
