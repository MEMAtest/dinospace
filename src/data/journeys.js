// Games that belong together share one picture on the shelf and one map. Each
// stop on the map is a full game with its own saves, stars and address, so
// nothing a child has earned moves. The map remembers where they are.
import { playerStorageKey } from './players.js';

export const JOURNEYS = Object.freeze([
  { id: 'eagleeyes', title: 'Eagle Eyes', desc: 'Look closely and crack the case', world: 'thinking', scene: 'city', parts: ['spot', 'oddoneout'], little: [] },
  { id: 'artstudio', title: 'Art Studio', desc: 'Colour and mix paint', world: 'creative', scene: 'studio', parts: ['colormix'], little: ['colormix'], direct: true },
].map(Object.freeze));

// Rescue Street already plays both of these, so they have no picture of their own.
// The two old jigsaw games are now one; their addresses, stars and favourites
// still lead to it. Fact Finder's animals live in the Wildlife Park now, and
// Build the Town took over from Number Town and its seven games.
// Space Explorer is one game now, in place of Solar System, Astronaut Academy and Rocket Builder.
// The Band and Piano Party are one Music Party. The Writing Desk is on the shelf inside Story Movies.
// Dino Rescue is the one reading game: Sound Safari, Letter Launch, Spelling Studio, Dino Hangman and First Sounds lead to it.
// Draw and Drive (bigtrace) is the one tracing game, in place of Letter Trace, Big Tracing and Sky Shapes.
// Dino Park is one game too: Dino Detective, Dinosaur Discovery and Shadow Match lead to it.
// The Games Table holds the boards of Chess Explorers, Cosmic Tic-Tac-Toe and Picture Sudoku.
export const MERGED = Object.freeze({
  chess: 'gamestable', tictactoe: 'gamestable', sudoku: 'gamestable',
  trace: 'bigtrace', jet: 'bigtrace', rocketbuilder: 'spaceexplorer', dino: 'dinopark', dinodiscovery: 'dinopark', shadowmatch: 'dinopark',
  firstsounds: 'dinorescue', wordrescue: 'dinorescue', phonics: 'dinorescue', letters: 'dinorescue', words: 'dinorescue', hangman: 'dinorescue', firstletters: 'dinorescue',
  storymaker: 'storybooks', writingdesk: 'storybooks', dinojigsaw: 'jigsaws', puzzle: 'jigsaws', factfinder: 'wildpark', numbertown: 'buildtown', counting: 'buildtown', addition: 'buildtown', subtraction: 'buildtown', numberline: 'buildtown', make10: 'buildtown', math: 'buildtown', fuelup: 'buildtown', solar: 'spaceexplorer', astronaut: 'spaceexplorer', band: 'tunes',
});
const INSIDE = Object.freeze({ firerescue: 'rescuestreet', ladder: 'rescuestreet', ...MERGED });

export const getJourney = (id) => JOURNEYS.find((journey) => journey.id === id) || null;
// A direct journey has no map: its picture opens a screen with buttons to the rest.
export const getMap = (id) => (getJourney(id)?.direct ? null : getJourney(id));
export const stopsFor = (journey, little = false) => (little ? journey.little : journey.parts);
export const journeyOf = (gameId, little = false) => JOURNEYS.find((journey) => stopsFor(journey, little).includes(gameId)) || null;
// The picture on the shelf that a game now lives behind.
export const tileFor = (gameId, little = false) => INSIDE[gameId] ?? journeyOf(gameId, little)?.id ?? gameId;
export const tilesFor = (ids, little = false) => [...new Set(ids.map((id) => tileFor(id, little)))];

const key = (playerId) => playerStorageKey(playerId, 'journeys_v1');
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const readAll = (playerId, storage) => {
  try {
    const value = JSON.parse(storage?.getItem(key(playerId)) ?? 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
};

export function readJourney(playerId, journey, little = false, { start, storage = store() } = {}) {
  const stops = stopsFor(journey, little), saved = readAll(playerId, storage)[journey.id];
  const done = Array.isArray(saved?.done) ? stops.filter((id) => saved.done.includes(id)) : [];
  const laps = Number.isInteger(saved?.laps) && saved.laps >= 0 ? saved.laps : 0;
  const at = stops.includes(saved?.at) ? saved.at : stops.includes(start) ? start : stops[0];
  return { at, done: done.length === stops.length ? [] : done, laps };
}
export function writeJourney(playerId, journey, value, storage = store()) {
  try {
    storage.setItem(key(playerId), JSON.stringify({ ...readAll(playerId, storage), [journey.id]: value }));
    return true;
  } catch { return false; }
}

// One stop finished: tick it and choose the next one that has no tick yet.
export function finishStop(state, stops, id) {
  const done = stops.filter((stop) => stop === id || state.done.includes(stop)), from = stops.indexOf(id);
  const next = [...stops.slice(from + 1), ...stops.slice(0, from + 1)].find((stop) => !done.includes(stop));
  return next ? { at: next, done, laps: state.laps, from: id } : { at: stops[(from + 1) % stops.length], done: [], laps: state.laps + 1, from: id, round: true };
}

// Phases that mean "this round is over" across the different games.
export const isRoundOver = (phase) => ['finish', 'complete', 'done', 'chapter-results', 'chapter-complete'].includes(phase);
