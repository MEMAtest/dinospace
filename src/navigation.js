// Hash routes give every screen its own history entry, so the browser back
// button and the Android hardware back button step back one screen instead of
// closing the app.
//
//   #/                 welcome (who is playing?)
//   #/home             the active player's home
//   #/world/<worldId>  one learning world
//   #/play/<gameId>    a game
//   #/stickers         sticker shelf
//   #/grownups         progress and settings (behind the grown-up gate)

import { journeyOf, tileFor } from './data/journeys.js';
import { LEARNING_WORLDS, MATHS_LESSON_GAME_IDS } from './data/learningWorlds.js';

const PAGES = new Set(['home', 'stickers', 'grownups']);

export const parseRoute = (hash = '') => {
  const segments = String(hash).replace(/^#\/?/, '').split('/').filter(Boolean);
  let decoded;
  try {
    decoded = segments.map(decodeURIComponent);
  } catch {
    return { name: 'home' };
  }
  const [head, arg, module] = decoded;
  if (!head) return { name: 'welcome' };
  if (PAGES.has(head)) return { name: head };
  if (head === 'world' && arg) return { name: 'world', id: arg };
  if (head === 'play' && arg) return { name: 'game', id: arg, ...(arg === 'worldmap' && ['continents', 'time-detectives', 'nature-lab'].includes(module) ? { module } : {}) };
  return { name: 'home' };
};

export const routeHash = (route) => {
  switch (route?.name) {
    case 'welcome': return '#/';
    case 'world': return `#/world/${encodeURIComponent(route.id)}`;
    case 'game': return `#/play/${encodeURIComponent(route.id)}${route.id === 'worldmap' && ['continents', 'time-detectives', 'nature-lab'].includes(route.module) ? `/${route.module}` : ''}`;
    case 'stickers':
    case 'grownups':
    case 'home':
      return `#/${route.name}`;
    default: return '#/home';
  }
};

// The screen a "back" should land on when there is no earlier entry in this
// session's history (for example after a reload inside a game).
export const parentRoute = (route) => {
  switch (route?.name) {
    case 'welcome': return null;
    case 'home': return { name: 'welcome' };
    case 'game': {
      // Paint mixing and the jet are reached from inside the Art Studio.
      const home = journeyOf(route.id);
      if (home?.direct) return { name: 'game', id: home.id };
      const world = LEARNING_WORLDS.find((item) => item.gameIds.includes(tileFor(route.id)));
      return world ? { name: 'world', id: world.id } : { name: 'home' };
    }
    default: return { name: 'home' };
  }
};

export const sameRoute = (a, b) => routeHash(a) === routeHash(b);

const isFactFinderGame = (route) => route?.name === 'game'
  && ['solar', 'dino', 'worldmap'].includes(route.id);

// Related game links keep their known return destination through a reload.
export const gameReturnRoute = (route, historyState) => {
  if (route?.name === 'game' && route.id === 'timeteller' && historyState?.clockLessonOrigin === 'worldmap') {
    return { name: 'game', id: 'worldmap', module: 'time-detectives' };
  }
  if (isFactFinderGame(route) && historyState?.factFinderOrigin === true) {
    return { name: 'game', id: 'factfinder' };
  }
  return parentRoute(route);
};

export const nextRouteHistoryState = (from, next, previousState, depth) => ({
  depth,
  ...(next?.name === 'game' && next.id === 'timeteller'
    && ((from?.name === 'game' && from.id === 'worldmap')
      || (from?.name === 'game' && from.id === 'timeteller' && previousState?.clockLessonOrigin === 'worldmap'))
    ? { clockLessonOrigin: 'worldmap' } : {}),
  ...(isFactFinderGame(next) && from?.name === 'game'
    && (from.id === 'factfinder' || (from.id === next.id && previousState?.factFinderOrigin === true))
    ? { factFinderOrigin: true } : {}),
});

// A reload or browser history restoration keeps the known screen and its
// related-lesson origin. A fresh visit still begins with player selection.
export const startupNavigation = (hash, state, navigationType) => {
  const restoring = navigationType === 'reload' || navigationType === 'back_forward';
  const route = parseRoute(hash);
  if (!restoring || routeHash(route) !== hash) {
    const requestedGame = route.name === 'game' && routeHash(route) === hash && MATHS_LESSON_GAME_IDS.includes(route.id) ? route.id : null;
    return { hash: '#/', state: { depth: 0, ...(requestedGame ? { requestedGame } : {}) } };
  }
  const depth = Number.isSafeInteger(state?.depth) && state.depth >= 0 ? state.depth : 0;
  return {
    hash: routeHash(route),
    state: {
      depth,
      ...(route.name === 'game' && route.id === 'timeteller' && state?.clockLessonOrigin === 'worldmap' ? { clockLessonOrigin: 'worldmap' } : {}),
      ...(isFactFinderGame(route) && state?.factFinderOrigin === true ? { factFinderOrigin: true } : {}),
      ...(route.name === 'welcome' && MATHS_LESSON_GAME_IDS.includes(state?.requestedGame) ? { requestedGame: state.requestedGame } : {}),
    },
  };
};
