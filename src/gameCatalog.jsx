/* eslint-disable react-refresh/only-export-components -- Catalogue registry exports data and lookup functions, not refreshable components. */
import letterRocketArt from './assets/little/fuel-rocket.webp';
import { lazyGame } from './lazyGame.js';
import { ANIMALS_IN } from './data/animalNeeds.js';
import {
  AudioLines,
  BookOpen,
  Brain,
  CarFront,
  Clock3,
  Crown,
  Gamepad2,
  Globe2,
  Grid3X3,
  Hash,
  Minus,
  Palette,
  Plus,
  Rocket,
  ScanSearch,
  Search,
  Shapes,
  Sparkles,
  Truck,
  Type,
} from 'lucide-react';
import { Dino } from './components/little/DinoArt.jsx';
import { FireTruck, Flame, FuelUpIcon } from './components/little/VehicleArt.jsx';
import { JOURNEYS, MERGED } from './data/journeys.js';
import { ArtIcon, GameIcon } from './components/shared/GameIcons.jsx';

// Each game is its own file, fetched when it is opened, so the app itself opens
// quickly on a small tablet. The service worker keeps every one for offline play.
const GermanGarage = lazyGame(() => import('./components/games/garage/GermanGarage.jsx'), ANIMALS_IN.GermanGarage);
const MemoryMatch = lazyGame(() => import('./components/games/MemoryMatch.jsx'));
const PatternParade = lazyGame(() => import('./components/games/carnival/Carnival.jsx'));
const FunnyFaces = lazyGame(() => import('./components/games/faces/FunnyFaces.jsx'));
const EagleEyes = lazyGame(() => import('./components/games/eagle/EagleEyes.jsx'), ANIMALS_IN.EagleEyes);
const PaintShop = lazyGame(() => import('./components/games/paint/PaintShop.jsx'));
const TimeTeller = lazyGame(() => import('./components/games/time/TimeTeller.jsx'), ANIMALS_IN.TimeTeller);
const board = (name) => lazyGame(() => import('./components/games/gamestable/GamesTable.jsx').then((all) => ({ default: all[name] })), ANIMALS_IN.GamesTable);
const ChessLand = lazyGame(() => import('./components/games/chess/ChessLand.jsx'));
const SudokuTable = board('SudokuTable');
const RowTable = board('RowTable');
const Solitaire = lazyGame(() => import('./components/games/solitaire/Solitaire.jsx'));
const Crossword = lazyGame(() => import('./components/games/crossword/Crossword.jsx'));
const WorldQuest = lazyGame(() => import('./components/games/worldquest/WorldQuest.jsx'), ANIMALS_IN.WorldQuest);
const StoryStudio = lazyGame(() => import('./components/games/story/StoryStudio.jsx'));
const Jigsaws = lazyGame(() => import('./components/little/games/jigsaw/Jigsaws.jsx'));
const FireRescue = lazyGame(() => import('./components/little/games/FireRescue.jsx'));
const RescueStreet = lazyGame(() => import('./components/little/games/RescueStreet.jsx'));
const TrainBuilder = lazyGame(() => import('./components/little/games/train/TrainBuilder.jsx'));
const BlockBuilder = lazyGame(() => import('./components/little/games/blocks/BlockBuilder.jsx'));
const MarbleRun = lazyGame(() => import('./components/little/games/marble/MarbleRun.jsx'));
const CarGames = lazyGame(() => import('./components/games/cartown/CarGames.jsx'), ANIMALS_IN.CarGames);
const MagicWords = lazyGame(() => import('./components/games/magicwords/MagicWords.jsx'), ANIMALS_IN.MagicWords);
const MusicParty = lazyGame(() => import('./components/games/tunes/MusicParty.jsx'));
const TheShop = lazyGame(() => import('./components/little/games/shop/TheShop.jsx'));
const DrawDrive = lazyGame(() => import('./components/games/drawdrive/DrawDrive.jsx'), ANIMALS_IN.DrawDrive);
const LadderRescue = lazyGame(() => import('./components/little/games/LadderRescue.jsx'));
const CodeCadetsGame = lazyGame(() => import('./components/games/pip/CodeCadets.jsx'), ANIMALS_IN.CodeCadets);
const ArtStudio = lazyGame(() => import('./components/games/ArtStudio.jsx'), ANIMALS_IN.ArtStudio);
const BuildTown = lazyGame(() => import('./components/games/town/BuildTown.jsx'), ANIMALS_IN.BuildTown);
const SpaceExplorer = lazyGame(() => import('./components/games/space/SpaceExplorer.jsx'));
const DinoPark = lazyGame(() => import('./components/games/dinopark/DinoPark.jsx'), ANIMALS_IN.DinoPark);
const DinoRescue = lazyGame(() => import('./components/games/dinorescue/DinoRescue.jsx'), ANIMALS_IN.DinoRescue);
const WildPark = lazyGame(() => import('./components/games/wildpark/WildPark.jsx'), ANIMALS_IN.WildPark);

const icon = (Icon, tone, label, kind = 'default') => (
  <GameIcon Icon={Icon} tone={tone} label={label} kind={kind} image={kind === 'letters' ? letterRocketArt : undefined} />
);

const GAME_MENU_DEFINITIONS = [
  {
    id: 'dinorescue',
    icon: icon(Type, 'text-emerald-600', 'Dino Rescue'),
    title: 'Dino Rescue',
    desc: 'Read, spell and set the dinosaurs free!',
    color: 'bg-gradient-to-br from-emerald-500 to-lime-500',
    category: 'Words',
    badge: 'NEW',
    component: DinoRescue,
    ownsScreen: true,
  },
  {
    id: 'codecadets',
    icon: <GameIcon image="/art/discovery-v2/pip.webp" alt="Pip the rover" label="Code Cadets" />,
    title: 'Code Cadets',
    desc: 'Show Pip the way and wake up the machines!',
    color: 'bg-gradient-to-br from-blue-500 to-cyan-500',
    category: 'Create',
    badge: 'NEW',
    component: CodeCadetsGame,
    ownsScreen: true,
  },
  {
    id: 'german',
    icon: icon(CarFront, 'text-red-600', 'German garage car', 'german'),
    title: 'German Garage',
    desc: 'Build a car in German, then race it!',
    color: 'bg-gradient-to-br from-red-400 to-rose-500',
    category: 'Words',
    component: GermanGarage,
    ownsScreen: true,
  },
  {
    id: 'memory',
    icon: icon(Brain, 'text-rose-600', 'Memory match brain', 'memory'),
    title: 'Memory Match',
    desc: 'Find the pairs',
    color: 'bg-gradient-to-br from-rose-400 to-pink-500',
    category: 'Quick Think',
    component: MemoryMatch,
    ownsScreen: true,
  },
  {
    id: 'pattern',
    icon: icon(Shapes, 'text-amber-600', 'Pattern shapes', 'pattern'),
    title: 'Pattern Parade',
    desc: 'March to the fair and build your own carnival!',
    color: 'bg-gradient-to-br from-amber-400 to-orange-500',
    category: 'Quick Think',
    component: PatternParade,
    ownsScreen: true,
  },
  {
    id: 'funnyfaces',
    title: 'Funny Faces',
    desc: 'Look in the mirror and turn into a lion!',
    color: 'bg-gradient-to-br from-amber-400 to-rose-500',
    category: 'Quick Think',
    badge: 'NEW',
    component: FunnyFaces,
    ownsScreen: true,
  },
  {
    id: 'eagleeyes',
    title: 'Eagle Eyes',
    desc: 'Fly on safari and find who is hiding!',
    color: 'bg-gradient-to-br from-amber-400 to-emerald-600',
    category: 'Quick Think',
    badge: 'NEW',
    component: EagleEyes,
    ownsScreen: true,
  },
  {
    id: 'buildtown',
    title: 'Build the Town',
    desc: 'Work the crane and build a town!',
    color: 'bg-gradient-to-br from-sky-400 to-amber-500',
    category: 'Maths',
    badge: 'NEW',
    component: BuildTown,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'spaceexplorer',
    title: 'Space Explorer',
    desc: 'Build your rocket, fly it and explore!',
    color: 'bg-gradient-to-br from-indigo-700 to-orange-500',
    category: 'Discover',
    badge: 'NEW',
    component: SpaceExplorer,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'dinopark',
    title: 'Dino Park',
    desc: 'Ride a dinosaur and look after the park!',
    color: 'bg-gradient-to-br from-lime-400 to-emerald-600',
    category: 'Discover',
    badge: 'NEW',
    component: DinoPark,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'wildpark',
    title: 'Wildlife Park',
    desc: 'Drive the truck and look after the animals!',
    color: 'bg-gradient-to-br from-lime-500 to-emerald-700',
    category: 'Discover',
    badge: 'NEW',
    component: WildPark,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'worldmap',
    icon: icon(Globe2, 'text-sky-700', 'World Quest world map', 'worldmap'),
    title: 'World Quest',
    desc: 'Fly off and help around the world!',
    color: 'bg-gradient-to-br from-sky-500 to-indigo-600',
    category: 'Discover',
    badge: 'NEW',
    component: WorldQuest,
    ownsScreen: true,
  },
  {
    id: 'storybooks',
    icon: icon(BookOpen, 'text-indigo-700', 'Storybook library', 'storybooks'),
    title: 'Storybook Studio',
    desc: 'Read a book, or make your own film!',
    color: 'bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600',
    category: 'Words',
    badge: 'NEW',
    component: StoryStudio,
  },
  {
    id: 'colormix',
    icon: icon(Palette, 'text-fuchsia-700', 'Colour mixing palette', 'colormix'),
    title: 'Paint Shop',
    desc: 'Mix paint for the toys!',
    color: 'bg-gradient-to-br from-fuchsia-500 to-purple-600',
    category: 'Create',
    component: PaintShop,
  },
  {
    id: 'timeteller',
    icon: icon(Clock3, 'text-lime-700', 'Learning clock', 'timeteller'),
    title: 'Time Teller',
    desc: 'Turn the hands and live a whole day!',
    color: 'bg-gradient-to-br from-lime-500 to-green-600',
    category: 'Maths',
    component: TimeTeller,
    ownsScreen: true,
  },
  {
    id: 'chess',
    title: 'Chess',
    desc: 'Learn each piece, then play the dinosaur!',
    color: 'bg-gradient-to-br from-blue-500 to-indigo-800',
    category: 'Quick Think',
    component: ChessLand,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'solitaire',
    title: 'Solitaire',
    desc: 'Red on black, black on red, and every card goes home!',
    color: 'bg-gradient-to-br from-amber-500 to-rose-700',
    category: 'Quick Think',
    badge: 'NEW',
    component: Solitaire,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'crossword',
    title: 'Crossword',
    desc: 'Look at the picture and build the word!',
    color: 'bg-gradient-to-br from-teal-500 to-indigo-700',
    category: 'Words',
    badge: 'NEW',
    component: Crossword,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    desc: 'One of each toy in every line!',
    color: 'bg-gradient-to-br from-violet-500 to-purple-800',
    category: 'Quick Think',
    component: SudokuTable,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'tictactoe',
    title: 'Tic-Tac-Toe',
    desc: 'Three dinosaurs in a row!',
    color: 'bg-gradient-to-br from-amber-400 to-orange-600',
    category: 'Quick Think',
    component: RowTable,
    little: true,
    ownsScreen: true,
  },
];

// Games built for little explorers (ages 3–5). They are also open to older
// players, who get more pieces, bigger numbers and more floors.
const LITTLE_GAME_DEFINITIONS = [
  {
    id: 'jigsaws',
    title: 'Jigsaws',
    desc: 'Pick a picture, pick how many pieces',
    color: 'bg-gradient-to-br from-emerald-400 to-teal-700',
    category: 'Dino puzzles',
    component: Jigsaws,
    little: true,
  },
  {
    id: 'marblerun',
    title: 'Marble Run',
    desc: 'Build it and let it roll!',
    color: 'bg-gradient-to-br from-amber-400 to-rose-600',
    category: 'Building',
    component: MarbleRun,
    little: true,
  },
  {
    id: 'trainbuilder',
    title: 'Train Builder',
    desc: 'Lay the track and drive!',
    color: 'bg-gradient-to-br from-sky-400 to-emerald-600',
    category: 'Trains',
    component: TrainBuilder,
    little: true,
  },
  {
    id: 'blockbuilder',
    title: 'Block Builder',
    desc: 'Build with blocks and bring it to life!',
    color: 'bg-gradient-to-br from-violet-500 to-indigo-600',
    category: 'Create',
    badge: 'NEW',
    component: BlockBuilder,
    little: true,
  },
  {
    id: 'shop',
    title: 'The Shop',
    desc: 'Serve, count and give change!',
    color: 'bg-gradient-to-br from-amber-400 to-pink-600',
    category: 'Maths',
    component: TheShop,
    little: true,
  },
  {
    id: 'racer',
    title: 'Star Racers',
    desc: 'Race to win, or drive around Car Town!',
    color: 'bg-gradient-to-br from-sky-400 to-rose-500',
    category: 'Maths',
    badge: 'NEW',
    component: CarGames,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'magicwords',
    title: 'Magic Words',
    desc: 'Type a word and it comes alive!',
    color: 'bg-gradient-to-br from-violet-500 to-fuchsia-600',
    category: 'Words',
    badge: 'NEW',
    component: MagicWords,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'tunes',
    title: 'Music Party',
    desc: 'Play twelve instruments and make songs!',
    color: 'bg-gradient-to-br from-amber-400 to-pink-600',
    category: 'Create',
    badge: 'NEW',
    component: MusicParty,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'bigtrace',
    title: 'Draw and Drive',
    desc: 'Draw a road, then drive on it!',
    color: 'bg-gradient-to-br from-sky-400 to-blue-600',
    category: 'Words',
    component: DrawDrive,
    little: true,
    ownsScreen: true,
  },
  {
    id: 'rescuestreet',
    title: 'Rescue Street',
    desc: 'Drive, spray and climb!',
    color: 'bg-gradient-to-br from-orange-400 to-red-600',
    category: 'Fire trucks',
    component: RescueStreet,
    little: true,
  },
  {
    id: 'firerescue',
    icon: (
      <ArtIcon gameId="firerescue" label="Fire">
        <Flame />
      </ArtIcon>
    ),
    title: 'Fire Truck Rescue',
    desc: 'Put out fires and rescue cats!',
    color: 'bg-gradient-to-br from-red-500 to-orange-500',
    category: 'Fire trucks',
    component: FireRescue,
    little: true,
  },
  {
    id: 'ladder',
    icon: (
      <ArtIcon gameId="ladder" label="Fire truck">
        <FireTruck />
      </ArtIcon>
    ),
    title: 'Ladder Rescue',
    desc: 'Save the animals!',
    color: 'bg-gradient-to-br from-rose-500 to-red-600',
    category: 'Fire trucks',
    component: LadderRescue,
    little: true,
  },
];

// Generated card art is shared by home, world, practice and favourites views.
// Names stay as live HTML; bitmap artwork contains no controls.
const withCatalogueArtwork = (game) => ({
  ...game,
  icon: (
    <img
      className="catalogue-game-art"
      src={game.catalogueArt ?? `/art/catalog-v3/game-${game.id}.webp`}
      alt={`${game.title} illustration`}
      width="640"
      height="426"
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  ),
});
export const GAME_MENU_ITEMS = GAME_MENU_DEFINITIONS.map(withCatalogueArtwork);
export const LITTLE_GAME_ITEMS = LITTLE_GAME_DEFINITIONS.map(withCatalogueArtwork);
const PART_ITEMS = [...LITTLE_GAME_ITEMS, ...GAME_MENU_ITEMS];
const JOURNEY_COLOURS = {
  town: 'bg-gradient-to-br from-amber-400 to-orange-600',
  jungle: 'bg-gradient-to-br from-emerald-400 to-teal-700',
  city: 'bg-gradient-to-br from-sky-400 to-indigo-600',
  dino: 'bg-gradient-to-br from-lime-500 to-emerald-700',
  space: 'bg-gradient-to-br from-indigo-600 to-violet-800',
  studio: 'bg-gradient-to-br from-pink-400 to-fuchsia-600',
};
// Several games behind one picture.
export const JOURNEY_ITEMS = JOURNEYS.map((journey) =>
  withCatalogueArtwork({
    ...(journey.id === 'artstudio' ? { component: ArtStudio, ownsScreen: true } : {}),
    id: journey.id,
    title: journey.title,
    desc: journey.desc,
    category: 'All in one',
    color: JOURNEY_COLOURS[journey.scene],
    journey: true,
  }),
);
export const ALL_GAMES = [...PART_ITEMS, ...JOURNEY_ITEMS];

export const getGame = (id) => ALL_GAMES.find((game) => game.id === (MERGED[id] ?? id)) || null;
