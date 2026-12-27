import { GUIDE_LINES } from './guideVoice.js';
import { LITTLE_WORLDS } from './littleWorlds.js';
import { LEARNING_WORLDS } from './learningWorlds.js';
import { JOURNEYS } from './journeys.js';
import { TRAIN_LINES } from '../components/little/games/train/trainWords.js';
import { MARBLE_LINES } from '../components/little/games/marble/marbleWords.js';
import { JIGSAW_LINES } from '../components/little/games/jigsaw/jigsawWords.js';
import { BLOCK_LINES } from '../components/little/games/blocks/blockWords.js';
import { SHOP_LINES } from '../components/little/games/shop/shopWords.js';
import { LETTER_LINES } from '../components/little/games/letters/letterWords.js';
import { TOGETHER_LINES } from '../components/little/together/togetherWords.js';
import { STUDIO_LINES } from '../components/games/studioWords.js';
import { STREET_LINES } from '../components/little/games/rescue/streetWords.js';
import { OLDER_LINES } from '../components/games/olderWords.js';
import { QUIZ_LINES } from '../components/games/time/clockQuiz.js';
import { QUEST_LINES } from '../components/games/worldquest/questWords.js';
import { LITTLE_LINES } from '../components/games/worldquest/littleWords.js';
import { RACE_LINES } from '../components/games/racer/raceWords.js';
import { PARK_LINES } from '../components/games/wildpark/parkWords.js';
import { SPACE_LINES } from '../components/games/space/spaceWords.js';
import { GARAGE_LINES } from '../components/games/garage/garageWords.js';
import { TOWN_LINES } from '../components/games/town/townWords.js';
import { TUNE_LINES } from '../components/games/tunes/tunesWords.js';
import { STORY_LINES } from '../components/games/story/storyWords.js';
import { RESCUE_LINES } from '../components/games/dinorescue/rescueWords.js';
import { MAGIC_LINES } from '../components/games/magicwords/spellWords.js';
import { DISCOVERY_CREATURES, DISCOVERY_HABITATS } from './dinosaurDiscovery.js';
import { expeditionFor } from './expedition.js';
import { DETECTIVE_ROSTER, DINO_CLUE_PROMPTS } from './littleDinoDetective.js';
import { DINO_NAMES } from './littleGames.js';
import { colourName, pigments, quests } from '../components/games/splashPaint.js';
import { discoveries } from '../components/games/trackClues.js';
import { DINO_DETECTIVE_WORLDS } from './dinoDetectiveBatch3.js';
import { LESSONS, NAMES, ROUTES } from '../rehearsal/pipAdventure.js';

// Everything read through speakOut. scripts/generate-offline-voices.mjs
// records these, and test/spokenLines.test.mjs fails if one has no clip.
export const SPOKEN_LINES = Object.freeze([...new Set([
  ...Object.values(GUIDE_LINES),
  ...TRAIN_LINES,
  ...MARBLE_LINES,
  ...SHOP_LINES,
  ...TOGETHER_LINES,
  ...JIGSAW_LINES,
  ...STUDIO_LINES,
  ...OLDER_LINES,
  ...STREET_LINES,
  ...QUIZ_LINES,
  ...BLOCK_LINES,
  ...LETTER_LINES,
  ...QUEST_LINES,
  ...LITTLE_LINES,
  ...RACE_LINES, ...PARK_LINES, ...TOWN_LINES, ...SPACE_LINES, ...GARAGE_LINES,
  ...TUNE_LINES,
  ...STORY_LINES,
  ...MAGIC_LINES,
  ...RESCUE_LINES,
  ...JOURNEYS.map(({ title }) => `${title}!`),
  ...LITTLE_WORLDS.map(({ title }) => title),
  ...LEARNING_WORLDS.map(({ say }) => say),
  ...pigments,
  ...quests.flatMap(({ name, mask }) => [name, `It makes ${colourName(mask)}.`]),
  ...pigments.map((name) => `It makes ${name}.`),
  'It makes New colour.',
  'Your sticker book.',
  'Tap the ground to move. Find my food!',
  'Move to a treasure to learn about me.',
  'Move to any treasure to hear its story.',
  ...DISCOVERY_HABITATS.map(({ name }) => name),
  ...['meat', 'plants', 'fish'].map((food) => `I eat ${food}. Can you find some?`),
  ...DISCOVERY_CREATURES.flatMap((creature) => [
    `Meet ${creature.spokenName || creature.name}.`, ...Object.values(expeditionFor(creature).facts),
  ]),
  ...DINO_DETECTIVE_WORLDS.flatMap(discoveries),
  ...DINO_CLUE_PROMPTS,
  'How many tracks can you count?', 'You worked it out!', 'Have another look.',
  'Follow the footprints. Where is the dinosaur hiding?',
  ...[...new Set([...Object.values(DINO_NAMES), ...DETECTIVE_ROSTER.map(({ name }) => name)])].map((name) => `You found ${name}!`),
  'Collect the treasure first.', 'Help Pip reach the star!', 'Plan first, then press Run.', 'Turn left.', 'Turn right.',
  ...LESSONS, ...ROUTES.map(({ prompt }) => prompt), ...NAMES.map((name) => `Move ${name.toLowerCase()}.`),
])].filter(Boolean));
