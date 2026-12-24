export const LEARNING_WORLDS = Object.freeze([
  { id: 'read-write', covers: 'Letter sounds · Listening · Spelling · Handwriting · Word rescue · Storybooks', title: 'Read & Write', desc: 'Sounds, spelling, stories and handwriting', icon: '📚', color: 'from-fuchsia-500 via-pink-500 to-rose-500', gameIds: ['firstsounds', 'wordrescue', 'trace', 'storybooks'] },
  { id: 'maths', covers: 'Counting · Addition and subtraction · Number lines · Shopping and money · Telling the time · Rescue missions', title: 'Maths Missions', desc: 'Numbers, jumps and clever problems', icon: '🚀', color: 'from-orange-400 via-amber-500 to-yellow-500', gameIds: ['numbertown', 'shop', 'timeteller', 'rescuestreet'] },
  { id: 'explore', covers: 'Planets · Astronaut missions · Dinosaur facts · German · Maps · Animal and nature library', title: 'Explore & Languages', desc: 'Space, dinosaurs, languages and the wider world', icon: '🪐', color: 'from-indigo-600 via-blue-600 to-cyan-500', gameIds: ['spaceexplorer', 'dinopark', 'german', 'worldmap', 'factfinder'] },
  { id: 'creative', covers: 'Block building · Coding · Writing · Train building · Music · Rocket building · Jigsaws · Shapes · Colour mixing', title: 'Creative Lab', desc: 'Code, write, draw and build', icon: '🎨', color: 'from-violet-500 via-purple-500 to-indigo-500', gameIds: ['blockbuilder', 'codecadets', 'writingdesk', 'trainbuilder', 'marblerun', 'band', 'rocketbuilder', 'artstudio', 'jigsaws'] },
  { id: 'thinking', covers: 'Memory · Matching · Patterns · Spotting differences · Chess · Strategy', title: 'Thinking & Play', desc: 'Patterns, memory and strategy', icon: '🧠', color: 'from-emerald-500 via-teal-500 to-cyan-600', gameIds: ['memory', 'eagleeyes', 'pattern', 'chess', 'tictactoe'] },
]);

export const PRACTICE_GAME_IDS = Object.freeze(['wordrescue', 'firstsounds', 'trace', 'numbertown', 'memory', 'pattern', 'timeteller']);
export const BONUS_GAME_IDS = Object.freeze(['tictactoe']);
export const MATHS_LESSON_GAME_IDS = Object.freeze(['addition', 'numberline', 'subtraction', 'timeteller']);
export const LITTLE_MATHS_GAME_IDS = Object.freeze(['counting', ...MATHS_LESSON_GAME_IDS]);

const searchWords = text => text.toLowerCase().match(/[a-z0-9]+/g) || [];
const fillerWords = new Set(['a', 'an', 'of', 'the', 'to']);
export const mathsSearchAliases = {
  make10: 'make ten number bonds missing number planets',
  addition: 'adding numbers add sum plus',
  numberline: 'numbers line numberline jump hopping',
  subtraction: 'subtract subtracting numbers take away minus difference',
  timeteller: 'tell telling time clock clocks analogue analog hour minute',
};

export const gameSearchTerms = query => {
  const words = searchWords(query);
  const meaningful = words.filter(word => !fillerWords.has(word));
  return meaningful.length ? meaningful : words;
};

export const matchesGameSearch = (game, terms) => {
  const words = searchWords(`${game.title} ${game.desc} ${game.category} ${mathsSearchAliases[game.id] || ''} ${game.search || ''}`).join(' ');
  return terms.every(term => words.includes(term));
};

// Askia's home screen: picture-led games that need no reading. New
// little-explorer games come first, then the gentlest existing games (which
// run on their starter level for this profile).
export const LITTLE_EXPLORER_GAME_IDS = Object.freeze([
  'dinopark', 'jigsaws', 'shadowmatch', 'trainbuilder', 'blockbuilder', 'marblerun', 'rocketbuilder', 'rescuestreet', 'numbertown', 'shop', 'timeteller',
  'firstletters', 'bigtrace', 'storybooks', 'band', 'memory', 'pattern', 'artstudio',
]);
// His alone: these have no picture on the older child's shelves.
export const LITTLE_ONLY_GAME_IDS = Object.freeze(['firstletters', 'bigtrace']);
