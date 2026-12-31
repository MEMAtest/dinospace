export const LEARNING_WORLDS = Object.freeze([
  { id: 'read-write', short: 'Read', say: 'Let’s read and write!', covers: 'Letter sounds · Spelling · Reading words and sentences · Handwriting · Storybooks', title: 'Read & Write', desc: 'Sounds, spelling, stories and handwriting', gameIds: ['dinorescue', 'bigtrace', 'magicwords', 'storybooks'] },
  { id: 'maths', short: 'Numbers', say: 'Number missions!', covers: 'Counting · Addition and subtraction · Number lines · Shopping and money · Telling the time · Rescue missions', title: 'Maths Missions', desc: 'Numbers, jumps and clever problems', gameIds: ['buildtown', 'racer', 'shop', 'timeteller', 'rescuestreet'] },
  { id: 'explore', short: 'Explore', say: 'Let’s go exploring!', covers: 'Planets · Rocket building · Space trips · Dinosaur facts · German · Maps · Looking after animals', title: 'Explore & Languages', desc: 'Space, dinosaurs, languages and the wider world', gameIds: ['spaceexplorer', 'dinopark', 'german', 'worldmap', 'wildpark'] },
  { id: 'creative', short: 'Make', say: 'Let’s make something!', covers: 'Block building · Coding · Writing · Train building · Music · Jigsaws · Shapes · Colour mixing', title: 'Creative Lab', desc: 'Code, write, draw and build', gameIds: ['blockbuilder', 'codecadets', 'trainbuilder', 'marblerun', 'tunes', 'artstudio', 'jigsaws'] },
  { id: 'thinking', short: 'Think', say: 'Thinking games!', covers: 'Memory · Matching · Patterns · Sudoku · Chess · Tic-tac-toe · Solitaire · Crosswords · Spotting differences · Funny faces', title: 'Thinking & Play', desc: 'Patterns, memory and strategy', gameIds: ['sudoku', 'chess', 'tictactoe', 'solitaire', 'crossword', 'memory', 'funnyfaces', 'eagleeyes', 'pattern'] },
]);

export const PRACTICE_GAME_IDS = Object.freeze(['dinorescue', 'bigtrace', 'buildtown', 'memory', 'pattern', 'timeteller']);
export const BONUS_GAME_IDS = Object.freeze(['sudoku', 'chess', 'tictactoe', 'solitaire', 'crossword']);
export const MATHS_LESSON_GAME_IDS = Object.freeze(['addition', 'numberline', 'subtraction', 'timeteller']);
export const LITTLE_MATHS_GAME_IDS = Object.freeze(['counting', ...MATHS_LESSON_GAME_IDS]);

// Askia's home screen: picture-led games that need no reading. New
// little-explorer games come first, then the gentlest existing games (which
// run on their starter level for this profile).
export const LITTLE_EXPLORER_GAME_IDS = Object.freeze([
  'worldmap', 'wildpark', 'dinopark', 'jigsaws', 'trainbuilder', 'blockbuilder', 'racer', 'spaceexplorer', 'german', 'marblerun', 'rescuestreet', 'buildtown', 'shop', 'timeteller',
  'dinorescue', 'bigtrace', 'magicwords', 'storybooks', 'codecadets', 'tunes', 'memory', 'funnyfaces', 'eagleeyes', 'pattern', 'sudoku', 'tictactoe', 'chess', 'artstudio',
]);
// His alone: these have no picture on the older child's shelves. There are none just now.
export const LITTLE_ONLY_GAME_IDS = Object.freeze([]);
