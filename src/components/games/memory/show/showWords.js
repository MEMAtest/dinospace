// Everything the memory show says. Every line is recorded.
import { WHO } from './showPlan.js';

export const whereIs = (id) => `Where is the ${id}?`;
export const thereIs = (id) => `There is the ${id}!`;
export const thatIs = (id) => `That is the ${id}.`;
export const SHOW_SAY = Object.freeze({
  cups: 'Look who is here! Ring the bell, and keep your eye on the cup!',
  cupsNo: 'Not in there! Try another cup.',
  gone: 'Look at everybody! Ring the bell, and one of them will go away.',
  goneAsk: 'Who is gone?',
  goneNo: 'No, that one was not here. Try again!',
  song: 'They sing a song for you! Ring the bell to hear it.',
  songMore: 'Now a little longer! Ring the bell.',
  songGo: 'Your turn! Sing it too.',
  songNo: 'Oh oh! Listen once more.',
  doors: 'Look who lives behind each door! Then ring the bell.',
  more: 'Once more! Ring the bell.',
  yes: 'Yes!',
  done: 'Ta-da! What a memory!',
});
export const TRICK_PIC = Object.freeze({ cups: '🥤', gone: '👀', song: '🎵', doors: '🚪' });
// Who is asked for can be seen too, so that it is clear with the sound off.
export const FACE = Object.freeze({
  cat: '🐱',
  dog: '🐶',
  cow: '🐮',
  pig: '🐷',
  duck: '🦆',
  frog: '🐸',
  sheep: '🐑',
  bear: '🐻',
  fox: '🦊',
  hen: '🐔',
  mouse: '🐭',
  panda: '🐼',
  bunny: '🐰',
});
export const SHOW_LINES = Object.freeze([
  ...Object.values(SHOW_SAY),
  ...WHO.flatMap((id) => [whereIs(id), thereIs(id), thatIs(id)]),
]);
