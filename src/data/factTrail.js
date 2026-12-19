import { FACT_FINDER_ENTRIES, getFactFinderAudio } from './factFinder.js';

// Every stop has a recorded discovery. Start with animals, then explore space.
const stops = FACT_FINDER_ENTRIES.filter(x => getFactFinderAudio(x,x.facts[0].text));
export function factStop(cursor) {
  const index = cursor % stops.length;
  const target = stops[index];
  const pictures = [target, stops[(index+1)%stops.length], stops[(index+5)%stops.length]];
  const position = (cursor*7 + Math.floor(cursor/3)) % 3;
  pictures.unshift(...pictures.splice(3-position));
  return {target,pictures,fact:target.facts[0].text};
}
export function readTrail(player) {
  try {
    const {cursor, solved} = JSON.parse(localStorage.getItem(player+'_factfinder_bookmark_v1'));
    if(Number.isSafeInteger(cursor) && cursor>=0 && cursor<1e8 && typeof solved==='boolean') return {cursor,solved};
  } catch { /* New player or unavailable storage */ }
  return {cursor:0,solved:false};
}
