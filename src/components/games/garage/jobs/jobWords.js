import { getGermanAudioPath } from '../../../../data/germanAudio.js';
import { factsOf } from '../garagePlan.js';
import { meaning } from '../garageWords.js';

// What is said at the four jobs. The question is English, the word that counts is always German, from its own recording.
export const JOB_SAY = Object.freeze({
  load: 'The lorry is hungry! Listen, and fill it up.',
  what: 'What goes in?',
  many: 'How many?',
  send: 'Is that enough? Then tap the lorry!',
  loadMore: 'Here comes another lorry!',
  loadNo: 'Not that one! Listen.',
  tooMany: 'Oh no, too many! Count again.',
  tooFew: 'Not enough yet! Count again.',
  drive: 'You are the driver! Which way?',
  where: 'We are going here!',
  way: 'Which way?',
  driveNo: 'Oh no, not that way!',
  there: 'We are there!',
  balloons: 'It is a balloon party!',
  colour: 'Which colour?',
  who: 'Who gets it?',
  balloonNo: 'Not that one! Listen.',
  call: 'The cars want to go! Which number may drive?',
  callMore: 'More cars! Which number may drive?',
  callOrder: 'Listen first! Then send them off, one after the other.',
  callNo: 'Beep beep! Not me yet!',
  done: 'Super job! You helped the whole town!',
});
export const JOB_LINES = Object.freeze(Object.values(JOB_SAY));
export const JOB_PIC = Object.freeze({ load: '🚚', drive: '🧭', balloons: '🎈', call: '🏁' });

const seen = (word) => `${word} (${factsOf(word).en})`;
// A German word, as the talk plays it. With the sound off he, or whoever is with him, can read it.
// `also`: the words that belong to it, so that they stay to be read together.
export const de = (word, also = []) => ({
  sound: getGermanAudioPath(word),
  words: [...also, word].map(seen).join(' · '),
});
// A new word says what it means, and then itself once more.
export const teach = (word, met, also) => (met(word) ? [de(word, also)] : [de(word), meaning(word), de(word, also)]);
