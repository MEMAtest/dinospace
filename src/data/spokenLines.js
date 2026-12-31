import { GUIDE_LINES } from './guideVoice.js';
import { LITTLE_WORLDS } from './littleWorlds.js';
import { LEARNING_WORLDS } from './learningWorlds.js';
import { JOURNEYS } from './journeys.js';
import { TRAIN_LINES } from '../components/little/games/train/trainWords.js';
import { MARBLE_LINES } from '../components/little/games/marble/marbleWords.js';
import { JIGSAW_LINES } from '../components/little/games/jigsaw/jigsawWords.js';
import { BLOCK_LINES, MISSION_LINES } from '../components/little/games/blocks/blockWords.js';
import { SHOP_LINES } from '../components/little/games/shop/shopWords.js';
import { DRAW_LINES } from '../components/games/drawdrive/drawWords.js';
import { LETTER_LINES } from '../components/little/games/letters/letterWords.js';
import { TOGETHER_LINES } from '../components/little/together/togetherWords.js';
import { STUDIO_LINES } from '../components/games/studioWords.js';
import { STREET_LINES } from '../components/little/games/rescue/streetWords.js';
import { OLDER_LINES } from '../components/games/olderWords.js';
import { DAY_LINES } from '../components/games/time/dayWords.js';
import { QUEST_LINES } from '../components/games/worldquest/questWords.js';
import { LITTLE_LINES } from '../components/games/worldquest/littleWords.js';
import { RACE_LINES } from '../components/games/racer/raceWords.js';
import { PARK_LINES } from '../components/games/wildpark/parkWords.js';
import { SPACE_LINES } from '../components/games/space/spaceWords.js';
import { GARAGE_LINES } from '../components/games/garage/garageWords.js';
import { JOB_LINES as GERMAN_JOB_LINES } from '../components/games/garage/jobs/jobWords.js';
import { TOWN_LINES } from '../components/games/town/townWords.js';
import { TUNE_LINES } from '../components/games/tunes/tunesWords.js';
import { STORY_LINES } from '../components/games/story/storyWords.js';
import { POP_LINES } from '../components/games/popup/popWords.js';
import { RESCUE_LINES } from '../components/games/dinorescue/rescueWords.js';
import { PARK_LINES as DINO_PARK_LINES } from '../components/games/dinopark/parkSay.js';
import { TOWN_LINES as CAR_TOWN_LINES } from '../components/games/cartown/carWords.js';
import { JOB_LINES as CAR_JOB_LINES } from '../components/games/cartown/jobs/jobWords.js';
import { RAIL_LINES } from '../components/games/railway/railWords.js';
import { JOB_LINES as RAIL_JOB_LINES } from '../components/games/railway/jobs/jobWords.js';
import { EAGLE_LINES } from '../components/games/eagle/eagleWords.js';
import { FACE_LINES } from '../components/games/faces/faceWords.js';
import { CARNIVAL_LINES } from '../components/games/carnival/carnivalWords.js';
import { SHOW_LINES } from '../components/games/memory/show/showWords.js';
import { PIP_LINES } from '../components/games/pip/pipWords.js';
import { TABLE_LINES } from '../components/games/gamestable/tableWords.js';
import { CHESS_LINES } from '../components/games/chess/chessWords.js';
import { CARD_LINES } from '../components/games/solitaire/cardWords.js';
import { CROSSWORD_LINES } from '../components/games/crossword/crosswordWords.js';
import { MAGIC_LINES } from '../components/games/magicwords/spellWords.js';
import { TRICK_LINES } from '../components/games/magicwords/tricks/trickWords.js';
import { colourName, pigments, quests } from '../components/games/splashPaint.js';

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
  ...DAY_LINES,
  ...BLOCK_LINES,
  ...Object.values(MISSION_LINES),
  ...LETTER_LINES,
  ...DRAW_LINES,
  ...QUEST_LINES,
  ...LITTLE_LINES,
  ...RACE_LINES, ...PARK_LINES, ...TOWN_LINES, ...SPACE_LINES, ...GARAGE_LINES, ...GERMAN_JOB_LINES,
  ...TUNE_LINES,
  ...STORY_LINES,
  ...POP_LINES,
  ...MAGIC_LINES,
  ...TRICK_LINES,
  ...RESCUE_LINES,
  ...DINO_PARK_LINES,
  ...RAIL_LINES,
  ...CAR_TOWN_LINES,
  ...CAR_JOB_LINES,
  ...Object.values(RAIL_JOB_LINES).flat(),
  ...TABLE_LINES,
  ...CHESS_LINES,
  ...CARD_LINES,
  ...CROSSWORD_LINES,
  ...PIP_LINES,
  ...SHOW_LINES,
  ...CARNIVAL_LINES,
  ...FACE_LINES,
  ...EAGLE_LINES,
  ...JOURNEYS.map(({ title }) => `${title}!`),
  ...LITTLE_WORLDS.map(({ title }) => title),
  ...LEARNING_WORLDS.map(({ say }) => say),
  ...pigments,
  ...quests.flatMap(({ name, mask }) => [name, `It makes ${colourName(mask)}.`]),
  ...pigments.map((name) => `It makes ${name}.`),
  'It makes New colour.',
  'Your sticker book.',
  'Collect the treasure first.', 'Help Pip reach the star!', 'Plan first, then press Run.', 'Turn left.', 'Turn right.',
])].filter(Boolean));
