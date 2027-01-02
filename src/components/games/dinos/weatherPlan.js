// What the weather is on a dinosaur day, and what each sky looks like. Nothing is drawn in this file.
import { takeTurns } from '../../../data/dice.js';

const S = (top, low, fog, air, sun) => Object.freeze({ top, low, fog, air, sun });
const FAR = Object.freeze([70, 230]);
export const WEATHERS = Object.freeze({
  sunny: { sky: S('#4fb4f2', '#e6f7ee', '#cfeee0', ['#ffffff', '#a8cf8d', 1.75], ['#fff1cf', 2.5]), fog: FAR },
  sunset: {
    sky: S('#5b62cf', '#ffb488', '#f3b593', ['#ffcfae', '#a8745f', 1.25], ['#ff9a4d', 3]),
    fog: FAR,
    air: 'motes',
  },
  rain: {
    sky: S('#5f7d9b', '#b9cdd8', '#a5bcc6', ['#d3e2ee', '#6f9482', 1.35], ['#d9e6ef', 0.9]),
    fog: [45, 170],
    air: 'rain',
  },
  night: {
    sky: S('#14235c', '#4d70b8', '#35548f', ['#93b2ff', '#2b4a5a', 1], ['#b9d0ff', 1.5]),
    fog: [55, 210],
    air: 'fireflies',
  },
  blossom: {
    sky: S('#7cc4f7', '#ffe3ee', '#f9d3e2', ['#fff0f6', '#c9bd9a', 1.7], ['#ffeede', 2.4]),
    fog: [60, 210],
    air: 'petals',
  },
  rainbow: {
    sky: S('#5aaef0', '#f1f8e6', '#d8eedd', ['#ffffff', '#a8cf8d', 1.8], ['#fff0c4', 2.7]),
    fog: FAR,
    air: 'drizzle',
    rainbow: true,
  },
  misty: {
    sky: S('#b7d3dd', '#edf5f2', '#dfeaea', ['#f4fbff', '#9fb9ac', 1.6], ['#fff1dc', 1.3]),
    fog: [16, 92],
    air: 'motes',
  },
  autumn: {
    sky: S('#5d9fe0', '#ffdca8', '#f2d09a', ['#ffe3bd', '#b88f58', 1.5], ['#ffc06a', 3]),
    fog: [60, 210],
    air: 'leaves',
  },
});
export const WEATHER_IDS = Object.freeze(Object.keys(WEATHERS));
// The first day is sunny. After that they take turns, and none comes back until most others have been.
export const weatherOf = (day, luck = 0) => (day > 0 ? takeTurns(WEATHER_IDS, day + luck, 1)[0] : 'sunny');
