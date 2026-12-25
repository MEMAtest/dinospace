/* eslint-disable react-refresh/only-export-components -- Catalogue registry exports data and lookup functions, not refreshable components. */
import letterRocketArt from './assets/little/fuel-rocket.webp';
import { lazyGame } from './lazyGame.js';
import {
  AudioLines, BookOpen, Brain, CarFront, Clock3, Crown, Gamepad2, Globe2, Grid3X3, Hash, Minus,
  Palette, PenLine, Plus, Rocket, ScanSearch, Search, Shapes, Sparkles, Truck, Type,
} from 'lucide-react';
import { Dino } from './components/little/DinoArt.jsx';
import { FireTruck, Flame, FuelUpIcon, RocketBlueprint } from './components/little/VehicleArt.jsx';
import titleTrex from './assets/dinos/title-trex.png';
import titleTrike from './assets/dinos/title-trike.png';
import { JOURNEYS, MERGED } from './data/journeys.js';
import { ArtIcon, GameIcon } from './components/shared/GameIcons.jsx';

// Each game is its own file, fetched when it is opened, so the app itself opens
// quickly on a small tablet. The service worker keeps every one for offline play.
const DinoDetective = lazyGame(() => import('./components/games/DinoDetective.jsx'));
const JetSkyShapes = lazyGame(() => import('./components/games/JetSkyShapes.jsx'));
const GermanGarage = lazyGame(() => import('./components/games/GermanGarage.jsx'));
const MonsterMath = lazyGame(() => import('./components/games/MonsterMath.jsx'));
const LetterLaunch = lazyGame(() => import('./components/games/LetterLaunch.jsx'));
const MemoryMatch = lazyGame(() => import('./components/games/MemoryMatch.jsx'));
const PatternParade = lazyGame(() => import('./components/games/PatternParade.jsx'));
const LetterTrace = lazyGame(() => import('./components/games/LetterTrace.jsx'));
const SoundSafari = lazyGame(() => import('./components/games/SoundSafari.jsx'));
const SpotDifference = lazyGame(() => import('./components/games/SpotDifference.jsx'));
const AdditionAdventure = lazyGame(() => import('./components/games/AdditionAdventure.jsx'));
const SubtractionStation = lazyGame(() => import('./components/games/SubtractionStation.jsx'));
const AstronautAcademy = lazyGame(() => import('./components/games/AstronautAcademy.jsx'));
const CountTheStars = lazyGame(() => import('./components/games/CountTheStars.jsx'));
const WordBuilder = lazyGame(() => import('./components/games/WordBuilder.jsx'));
const ColorMixingLab = lazyGame(() => import('./components/games/ColorMixingLab.jsx'));
const OddOneOut = lazyGame(() => import('./components/games/OddOneOut.jsx'));
const TimeTeller = lazyGame(() => import('./components/games/TimeTeller.jsx'));
const NumberLineJump = lazyGame(() => import('./components/games/NumberLineJump.jsx'));
const ChessExplorers = lazyGame(() => import('./components/games/ChessExplorers.jsx'));
const TicTacToe = lazyGame(() => import('./components/games/TicTacToe.jsx'));
const WorldQuest = lazyGame(() => import('./components/games/worldquest/WorldQuest.jsx'));
const DinoHangman = lazyGame(() => import('./components/games/Hangman.jsx'));
const StorybookStudio = lazyGame(() => import('./components/games/StorybookStudio.jsx'));
const Jigsaws = lazyGame(() => import('./components/little/games/jigsaw/Jigsaws.jsx'));
const ShadowMatch = lazyGame(() => import('./components/little/games/ShadowMatch.jsx'));
const DinosaurDiscovery = lazyGame(() => import('./components/little/games/DinosaurDiscovery.jsx'));
const MakeTen = lazyGame(() => import('./components/games/MakeTen.jsx'));
const RocketBuilder = lazyGame(() => import('./components/little/games/RocketBuilder.jsx'));
const FuelUp = lazyGame(() => import('./components/little/games/FuelUp.jsx'));
const FireRescue = lazyGame(() => import('./components/little/games/FireRescue.jsx'));
const RescueStreet = lazyGame(() => import('./components/little/games/RescueStreet.jsx'));
const TrainBuilder = lazyGame(() => import('./components/little/games/train/TrainBuilder.jsx'));
const BlockBuilder = lazyGame(() => import('./components/little/games/blocks/BlockBuilder.jsx'));
const MarbleRun = lazyGame(() => import('./components/little/games/marble/MarbleRun.jsx'));
const TheBand = lazyGame(() => import('./components/little/games/band/TheBand.jsx'));
const StarRacers = lazyGame(() => import('./components/games/racer/StarRacers.jsx'));
const MagicWords = lazyGame(() => import('./components/games/magicwords/MagicWords.jsx'));
const PianoParty = lazyGame(() => import('./components/games/tunes/PianoParty.jsx'));
const TheShop = lazyGame(() => import('./components/little/games/shop/TheShop.jsx'));
const FirstSounds = lazyGame(() => import('./components/little/games/letters/FirstSounds.jsx'));
const BigTrace = lazyGame(() => import('./components/little/games/letters/BigTrace.jsx'));
const LadderRescue = lazyGame(() => import('./components/little/games/LadderRescue.jsx'));
const CodeCadetsGame = lazyGame(() => import('./rehearsal/DigitalSkillGame.jsx').then(m=>({default:m.CodeCadetsGame})));
const WritingDeskGame = lazyGame(() => import('./rehearsal/DigitalSkillGame.jsx').then(m=>({default:m.WritingDeskGame})));
const ArtStudio = lazyGame(() => import('./components/games/ArtStudio.jsx'));
const FactFinder = lazyGame(() => import('./components/games/FactFinder.jsx'));
const SolarSystem = lazyGame(() => import('./components/games/SolarSystem.jsx'));

const icon = (Icon, tone, label, kind = 'default') => <GameIcon Icon={Icon} tone={tone} label={label} kind={kind} image={kind === 'letters' ? letterRocketArt : undefined} />;


const GAME_MENU_DEFINITIONS = [
  { id: 'make10', title: 'Make 10', desc: 'Fill the ten frame', catalogueArt: '/art/adventures/make-ten.webp', color: 'bg-gradient-to-br from-indigo-500 to-blue-800', category: 'Maths', badge: 'NEW', component: MakeTen },
  {id:'codecadets',icon:<GameIcon image="/art/discovery-v2/pip.webp" alt="Pip the rover" label="Code Cadets"/>,title:'Code Cadets',desc:'Build, fix and shorten Pip’s programs',color:'bg-gradient-to-br from-blue-500 to-cyan-500',category:'Create',badge:'NEW',component:CodeCadetsGame},
  {id:'writingdesk',icon:icon(PenLine,'text-fuchsia-500','My Writing Desk'),title:'My Writing Desk',desc:'Postcards, field notes and reports',color:'bg-gradient-to-br from-violet-500 to-pink-500',category:'Create',badge:'NEW',component:WritingDeskGame},
  { id: 'tictactoe', icon: icon(Grid3X3, 'text-cyan-600', 'Cosmic noughts and crosses', 'tictactoe'), title: 'Cosmic Tic-Tac-Toe', desc: 'Dinos vs rockets!', color: 'bg-gradient-to-br from-slate-800 via-indigo-800 to-cyan-700', category: 'Quick Think', badge: 'NEW' , component: TicTacToe },
  { id: 'hangman', icon: <GameIcon image={titleTrex} alt="Rex the complete T-Rex" label="Rex the dinosaur" kind="hangman" />, title: 'Dino Hangman', desc: 'Rescue dinosaur words!', color: 'bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700', category: 'Words', badge: 'NEW' , component: DinoHangman },
  { id: 'dino', icon: <GameIcon image={titleTrike} alt="Trix the complete Triceratops" label="Trix the triceratops" kind="dino" />, title: 'Dino Detective', desc: 'Find hidden dinosaurs!', color: 'bg-gradient-to-br from-green-400 to-emerald-500', category: 'Discover' , component: DinoDetective },
  { id: 'jet', icon: icon(Rocket, 'text-sky-600', 'Rocket drawing shapes', 'jet'), title: 'Sky Shapes', desc: 'Draw with a jet!', color: 'bg-gradient-to-br from-sky-400 to-blue-500', category: 'Create' , component: JetSkyShapes },
  { id: 'solar', icon: <GameIcon image="/models/solar-v1/saturn.png" alt="Saturn with its rings" label="The Solar System" kind="solar"/>, title: 'Solar System', desc: 'Visit the planets', color: 'bg-gradient-to-br from-indigo-500 to-violet-600', category: 'Discover' , component: SolarSystem },
  { id: 'german', icon: icon(CarFront, 'text-red-600', 'German garage car', 'german'), title: 'German Garage', desc: 'Explore colours, vehicles, parts and directions in German', color: 'bg-gradient-to-br from-red-400 to-rose-500', category: 'Words' , component: GermanGarage, ownsScreen: true },
  { id: 'math', icon: icon(Truck, 'text-orange-600', 'Monster math truck', 'math'), title: 'Monster Math', desc: 'Count, add and solve stories', color: 'bg-gradient-to-br from-orange-400 to-red-500', category: 'Maths' , component: MonsterMath },
  { id: 'letters', icon: icon(Rocket, 'text-teal-600', 'Letter launch rocket', 'letters'), title: 'Letter Launch', desc: 'Letters and sounds', color: 'bg-gradient-to-br from-teal-400 to-cyan-500', category: 'Words' , component: LetterLaunch },
  { id: 'memory', icon: icon(Brain, 'text-rose-600', 'Memory match brain', 'memory'), title: 'Memory Match', desc: 'Find the pairs', color: 'bg-gradient-to-br from-rose-400 to-pink-500', category: 'Quick Think' , component: MemoryMatch, ownsScreen: true },
  { id: 'pattern', icon: icon(Shapes, 'text-amber-600', 'Pattern shapes', 'pattern'), title: 'Pattern Parade', desc: 'Finish the pattern', color: 'bg-gradient-to-br from-amber-400 to-orange-500', category: 'Quick Think' , component: PatternParade, ownsScreen: true },
  { id: 'spot', icon: icon(ScanSearch, 'text-indigo-700', 'Find the difference', 'spot'), title: 'Spot the Difference', desc: 'Find what changed', color: 'bg-gradient-to-br from-indigo-400 to-blue-600', category: 'Quick Think' , component: SpotDifference },
  { id: 'trace', icon: icon(PenLine, 'text-blue-700', 'Letter tracing pencil', 'trace'), title: 'Letter Trace', desc: 'Trace big and small letters', color: 'bg-gradient-to-br from-blue-400 to-indigo-500', category: 'Words' , component: LetterTrace },
  { id: 'phonics', icon: icon(AudioLines, 'text-emerald-700', 'Hear the sounds', 'phonics'), title: 'Sound Safari', desc: 'Match the sounds', color: 'bg-gradient-to-br from-emerald-400 to-green-600', category: 'Words' , component: SoundSafari },
  { id: 'addition', icon: icon(Plus, 'text-teal-700', 'Addition plus', 'addition'), title: 'Addition Adventure', desc: 'Add it up!', color: 'bg-gradient-to-br from-teal-500 to-emerald-600', category: 'Maths' , component: AdditionAdventure },
  { id: 'subtraction', icon: icon(Minus, 'text-violet-700', 'Subtraction minus', 'subtraction'), title: 'Subtraction Station', desc: 'Take it away!', color: 'bg-gradient-to-br from-violet-500 to-purple-700', category: 'Maths' , component: SubtractionStation },
  { id: 'astronaut', icon: icon(Gamepad2, 'text-purple-700', 'Astronaut mission', 'astronaut'), title: 'Astronaut Academy', desc: 'Explore space heroes', color: 'bg-gradient-to-br from-purple-600 to-indigo-800', category: 'Discover' , component: AstronautAcademy },
  { id: 'factfinder', icon: icon(BookOpen, 'text-teal-700', 'Fact Finder encyclopedia'), title: 'Fact Finder', desc: 'Search animals, dinosaurs, space and nature', color: 'bg-gradient-to-br from-teal-500 to-cyan-700', category: 'Discover', badge: 'NEW', component: FactFinder },
  { id: 'worldmap', icon: icon(Globe2, 'text-sky-700', 'World Quest world map', 'worldmap'), title: 'World Quest', desc: 'Fly off and help around the world!', color: 'bg-gradient-to-br from-sky-500 to-indigo-600', category: 'Discover', badge: 'NEW' , component: WorldQuest, ownsScreen: true },
  { id: 'counting', icon: icon(Hash, 'text-indigo-700', 'Count the stars', 'counting'), title: 'Count the Stars', desc: 'Tap and count!', color: 'bg-gradient-to-br from-indigo-600 to-blue-800', category: 'Maths' , component: CountTheStars },
  { id: 'words', icon: icon(Type, 'text-pink-700', 'Spelling letters', 'words'), title: 'Spelling Studio', desc: 'Learn sounds and spell!', color: 'bg-gradient-to-br from-pink-500 to-rose-600', category: 'Words' , component: WordBuilder },
  { id: 'storybooks', icon: icon(BookOpen, 'text-indigo-700', 'Storybook library', 'storybooks'), title: 'Storybook Studio', desc: 'Read, listen and explore!', color: 'bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600', category: 'Words', badge: 'NEW' , component: StorybookStudio },
  { id: 'colormix', icon: icon(Palette, 'text-fuchsia-700', 'Colour mixing palette', 'colormix'), title: 'Colour Mixing Lab', desc: 'Mix colours together!', color: 'bg-gradient-to-br from-fuchsia-500 to-purple-600', category: 'Create' , component: ColorMixingLab },
  { id: 'oddoneout', icon: icon(Search, 'text-cyan-700', 'Find the odd one out', 'oddoneout'), title: 'Odd One Out', desc: 'Which one does not belong?', color: 'bg-gradient-to-br from-cyan-500 to-blue-600', category: 'Quick Think' , component: OddOneOut },
  { id: 'timeteller', icon: icon(Clock3, 'text-lime-700', 'Learning clock', 'timeteller'), title: 'Time Teller', desc: 'Read the clock!', color: 'bg-gradient-to-br from-lime-500 to-green-600', category: 'Maths' , component: TimeTeller, ownsScreen: true },
  { id: 'numberline', icon: icon(Truck, 'text-emerald-700', 'Number line jumper', 'numberline'), title: 'Number Line Jump', desc: 'Hop to the answer!', color: 'bg-gradient-to-br from-emerald-600 to-teal-700', category: 'Maths' , component: NumberLineJump },
  { id: 'chess', icon: icon(Crown, 'text-amber-700', 'Chess crown', 'chess'), title: 'Chess Explorers', desc: 'Play against the computer', color: 'bg-gradient-to-br from-amber-600 to-yellow-800', category: 'Quick Think' , component: ChessExplorers },
];


// Games built for little explorers (ages 3–5). They are also open to older
// players, who get more pieces, bigger numbers and more floors.
const LITTLE_GAME_DEFINITIONS = [
  { id: 'dinodiscovery', title: 'Dinosaur Discovery World', desc: 'Meet creatures from Land, Sea and Sky', color: 'bg-gradient-to-br from-green-500 to-emerald-700', category: 'Discover', component: DinosaurDiscovery, little: true, catalogueArt: '/art/shadow-match-v2/spino.webp' },
  { id: 'jigsaws', title: 'Jigsaws', desc: 'Pick a picture, pick how many pieces', color: 'bg-gradient-to-br from-emerald-400 to-teal-700', category: 'Dino puzzles', component: Jigsaws, little: true },
  { id: 'shadowmatch', icon: <ArtIcon gameId="shadowmatch" label="Dino shadow"><Dino kind="stego" silhouette /></ArtIcon>, title: 'Shadow Match', desc: 'Whose shadow is it?', color: 'bg-gradient-to-br from-violet-500 to-indigo-600', category: 'Dino puzzles', component: ShadowMatch, little: true },
  { id: 'rocketbuilder', icon: <ArtIcon gameId="rocketbuilder" label="Half-built rocket"><RocketBlueprint colour="#ef4444" /></ArtIcon>, title: 'Rocket Builder', desc: 'Build it, then blast off!', color: 'bg-gradient-to-br from-indigo-600 to-sky-500', category: 'Rockets', component: RocketBuilder, little: true },
  { id: 'fuelup', icon: <ArtIcon gameId="fuelup" label="Rocket and fuel"><FuelUpIcon /></ArtIcon>, title: 'Fuel Up', desc: 'Count the fuel cans', color: 'bg-gradient-to-br from-sky-500 to-violet-600', category: 'Rockets', component: FuelUp, little: true },
  { id: 'marblerun', title: 'Marble Run', desc: 'Build it and let it roll!', color: 'bg-gradient-to-br from-amber-400 to-rose-600', category: 'Building', component: MarbleRun, little: true },
  { id: 'trainbuilder', title: 'Train Builder', desc: 'Lay the track and drive!', color: 'bg-gradient-to-br from-sky-400 to-emerald-600', category: 'Trains', component: TrainBuilder, little: true },
  { id: 'blockbuilder', title: 'Block Builder', desc: 'Build with blocks and bring it to life!', color: 'bg-gradient-to-br from-violet-500 to-indigo-600', category: 'Create', badge: 'NEW', component: BlockBuilder, little: true },
  { id: 'shop', title: 'The Shop', desc: 'Serve, count and give change!', color: 'bg-gradient-to-br from-amber-400 to-pink-600', category: 'Maths', component: TheShop, little: true },
  { id: 'racer', title: 'Star Racers', desc: 'Race, listen and drive through the right gate!', color: 'bg-gradient-to-br from-sky-400 to-rose-500', category: 'Maths', badge: 'NEW', component: StarRacers, little: true, ownsScreen: true },
  { id: 'magicwords', title: 'Magic Words', desc: 'Type a word and it comes alive!', color: 'bg-gradient-to-br from-violet-500 to-fuchsia-600', category: 'Words', badge: 'NEW', component: MagicWords, little: true, ownsScreen: true },
  { id: 'tunes', title: 'Piano Party', desc: 'Play real tunes on a piano and guitar!', color: 'bg-gradient-to-br from-amber-400 to-pink-600', category: 'Create', badge: 'NEW', component: PianoParty, little: true, ownsScreen: true },
  { id: 'band', title: 'The Band', desc: 'Play, copy and make songs!', color: 'bg-gradient-to-br from-fuchsia-500 to-violet-700', category: 'Create', component: TheBand, little: true },
  { id: 'firstletters', title: 'First Sounds', desc: 'Hear a letter, find its picture', color: 'bg-gradient-to-br from-rose-400 to-red-600', category: 'Words', component: FirstSounds, little: true, ownsScreen: true },
  { id: 'bigtrace', title: 'Big Tracing', desc: 'Trace roads, shapes and letters', color: 'bg-gradient-to-br from-sky-400 to-blue-600', category: 'Words', component: BigTrace, little: true, ownsScreen: true },
  { id: 'rescuestreet', title: 'Rescue Street', desc: 'Drive, spray and climb!', color: 'bg-gradient-to-br from-orange-400 to-red-600', category: 'Fire trucks', component: RescueStreet, little: true },
  { id: 'firerescue', icon: <ArtIcon gameId="firerescue" label="Fire"><Flame /></ArtIcon>, title: 'Fire Truck Rescue', desc: 'Put out fires and rescue cats!', color: 'bg-gradient-to-br from-red-500 to-orange-500', category: 'Fire trucks', component: FireRescue, little: true },
  { id: 'ladder', icon: <ArtIcon gameId="ladder" label="Fire truck"><FireTruck /></ArtIcon>, title: 'Ladder Rescue', desc: 'Save the animals!', color: 'bg-gradient-to-br from-rose-500 to-red-600', category: 'Fire trucks', component: LadderRescue, little: true },
];

// Generated card art is shared by home, world, practice and favourites views.
// Names stay as live HTML; bitmap artwork contains no controls.
const withCatalogueArtwork = (game) => ({
  ...game,
  icon: <img className="catalogue-game-art" src={game.catalogueArt ?? `/art/catalog-v3/game-${game.id}.webp`} alt={`${game.title} illustration`} width="640" height="426" loading="lazy" decoding="async" draggable={false} />,
});
export const GAME_MENU_ITEMS = GAME_MENU_DEFINITIONS.map(withCatalogueArtwork);
export const LITTLE_GAME_ITEMS = LITTLE_GAME_DEFINITIONS.map(withCatalogueArtwork);
const PART_ITEMS = [...LITTLE_GAME_ITEMS, ...GAME_MENU_ITEMS];
const JOURNEY_COLOURS = { town: 'bg-gradient-to-br from-amber-400 to-orange-600', jungle: 'bg-gradient-to-br from-emerald-400 to-teal-700', city: 'bg-gradient-to-br from-sky-400 to-indigo-600', dino: 'bg-gradient-to-br from-lime-500 to-emerald-700', space: 'bg-gradient-to-br from-indigo-600 to-violet-800', studio: 'bg-gradient-to-br from-pink-400 to-fuchsia-600' };
// Several games behind one picture.
export const JOURNEY_ITEMS = JOURNEYS.map((journey) => withCatalogueArtwork({
  ...(journey.id === 'artstudio' ? { component: ArtStudio, ownsScreen: true } : {}),
  id: journey.id, title: journey.title, desc: journey.desc, category: 'All in one', color: JOURNEY_COLOURS[journey.scene], journey: true,
}));
export const ALL_GAMES = [...PART_ITEMS, ...JOURNEY_ITEMS];

export const getGame = (id) => ALL_GAMES.find((game) => game.id === (MERGED[id] ?? id)) || null;
