export const LEARNING_WORLDS = Object.freeze([
  { id: 'read-write', short: 'Read', say: 'Let’s read and write!', covers: 'Letter sounds · Listening · Spelling · Handwriting · Word rescue · Storybooks', title: 'Read & Write', desc: 'Sounds, spelling, stories and handwriting', gameIds: ['firstsounds', 'wordrescue', 'trace', 'magicwords', 'storybooks'] },
  { id: 'maths', short: 'Numbers', say: 'Number missions!', covers: 'Counting · Addition and subtraction · Number lines · Shopping and money · Telling the time · Rescue missions', title: 'Maths Missions', desc: 'Numbers, jumps and clever problems', gameIds: ['buildtown', 'racer', 'shop', 'timeteller', 'rescuestreet'] },
  { id: 'explore', short: 'Explore', say: 'Let’s go exploring!', covers: 'Planets · Space trips · Dinosaur facts · German · Maps · Looking after animals', title: 'Explore & Languages', desc: 'Space, dinosaurs, languages and the wider world', gameIds: ['spaceexplorer', 'dinopark', 'german', 'worldmap', 'wildpark'] },
  { id: 'creative', short: 'Make', say: 'Let’s make something!', covers: 'Block building · Coding · Writing · Train building · Music · Rocket building · Jigsaws · Shapes · Colour mixing', title: 'Creative Lab', desc: 'Code, write, draw and build', gameIds: ['blockbuilder', 'codecadets', 'writingdesk', 'trainbuilder', 'marblerun', 'band', 'tunes', 'rocketbuilder', 'artstudio', 'jigsaws'] },
  { id: 'thinking', short: 'Think', say: 'Thinking games!', covers: 'Memory · Matching · Patterns · Sudoku · Spotting differences · Chess · Strategy', title: 'Thinking & Play', desc: 'Patterns, memory and strategy', gameIds: ['memory', 'eagleeyes', 'pattern', 'sudoku', 'chess', 'tictactoe'] },
]);

export const PRACTICE_GAME_IDS = Object.freeze(['wordrescue', 'firstsounds', 'trace', 'buildtown', 'memory', 'pattern', 'timeteller']);
export const BONUS_GAME_IDS = Object.freeze(['tictactoe']);
export const MATHS_LESSON_GAME_IDS = Object.freeze(['addition', 'numberline', 'subtraction', 'timeteller']);
export const LITTLE_MATHS_GAME_IDS = Object.freeze(['counting', ...MATHS_LESSON_GAME_IDS]);

// Askia's home screen: picture-led games that need no reading. New
// little-explorer games come first, then the gentlest existing games (which
// run on their starter level for this profile).
export const LITTLE_EXPLORER_GAME_IDS = Object.freeze([
  'worldmap', 'wildpark', 'dinopark', 'jigsaws', 'shadowmatch', 'trainbuilder', 'blockbuilder', 'racer', 'spaceexplorer', 'german', 'marblerun', 'rocketbuilder', 'rescuestreet', 'buildtown', 'shop', 'timeteller',
  'firstletters', 'bigtrace', 'magicwords', 'storybooks', 'tunes', 'band', 'memory', 'pattern', 'sudoku', 'artstudio',
]);
// His alone: these have no picture on the older child's shelves.
export const LITTLE_ONLY_GAME_IDS = Object.freeze(['firstletters', 'bigtrace']);
