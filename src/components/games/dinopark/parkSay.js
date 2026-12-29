// Everything Dino Park says. Every line is recorded.
import { DINO_NAME, camper } from '../dinorescue/rescueWords.js';
import { WONDERS } from './wonderList.js';
import { TREASURES } from './treasureList.js';
import { FOODS, ORDER, PARK, SKELETONS } from './parkList.js';

const an = (id) => (/^[AEIOU]/.test(DINO_NAME[id]) ? 'an' : 'a');
export const lost = (id) => `Somebody is lost! It is ${an(id)} ${DINO_NAME[id]}. Follow these footprints!`;
export const shadowOf = (id) => `Find the shadow of the ${DINO_NAME[id]}!`;
export const found = (id) => `You found the ${DINO_NAME[id]}!`;
export const factOf = (id) => PARK[id].fact;
export const hello = camper;
export const rideOn = (id) => `Hop on! Let’s ride the ${DINO_NAME[id]}!`;
export const hungry = (id) => `The ${DINO_NAME[id]} is hungry!`;
export const digFor = (id) => `Let’s dig up ${an(id)} ${DINO_NAME[id]}!`;
const NAMES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  MORE = [...NAMES, 'eleven', 'twelve'];
export const count = (n) => `${MORE[n][0].toUpperCase()}${MORE[n].slice(1)}!`;
export const bring = (food, n) =>
  `Bring ${NAMES[n]} ${{ plants: n === 1 ? 'leaf' : 'leaves', meat: n === 1 ? 'piece of meat' : 'pieces of meat', fish: 'fish' }[food]}.`;
export const iWant = (n) => `What do I eat? I want ${NAMES[n]}!`;
export const wants = (have, want) => `There are ${NAMES[have]} already. I want ${NAMES[want]}. How many more?`;

// The jobs that take turns with the old ones. `...Go` is said when he sets off.
export const JOB_SAY = Object.freeze({
  eggsGo: 'The eggs have rolled out of their nests! Let’s go and help!',
  eggs: 'Put each egg in the nest that looks the same.',
  eggsWords: 'Read the egg. Then find the nest with that many dots.',
  eggsNo: 'That is not its nest!',
  eggsTap: 'They are ready to hatch! Tap the eggs!',
  eggsDone: 'Look at all the babies! Welcome to Dino Park!',
  bridgeGo: 'The bridge is broken, and they cannot get home! Let’s go and help!',
  bridge: 'Which log fits in the gap?',
  bridgeLong: 'That one is too long!',
  bridgeShort: 'That one is too short!',
  bridgeDone: 'You mended the bridge! Here they come!',
  lineGo: 'They want to stand in a line for a picture. Let’s go and help!',
  lineUp: 'Who is the smallest? Tap the smallest one first!',
  lineDown: 'Who is the biggest? Tap the biggest one first!',
  nextUp: 'Now the next smallest!',
  nextDown: 'Now the next biggest!',
  lineNo: 'Not that one. Look again!',
  lineDone: 'What a lovely line!',
  babiesGo: 'The babies have run away! Ride to them, and take them back to their mum!',
  babiesOrder: 'Smallest number first!',
  babiesNo: 'Not yet! Look for the smallest number.',
  babiesAll: 'That is all of them! Now take them to their mum!',
  babiesDone: 'Thank you! All my babies are back!',
});

// A treasure: who can get it, that one cannot, and now he can.
export const WHO_CAN = Object.freeze({
  smash: 'There is a treasure inside this rock! Who is strong enough to break it?',
  reach: 'There is a treasure up in this tree! Who can reach it?',
  swim: 'There is a treasure on the island! Who can swim there?',
  small: 'There is a treasure in this tiny tunnel! Who is small enough?',
  fly: 'There is a treasure high up there! Who can fly?',
});
export const CANNOT = Object.freeze({
  smash: 'That one cannot break it. Look for big horns, or a very hard head!',
  reach: 'That one cannot reach it. Look for a very long neck!',
  swim: 'That one cannot swim there. Look for the one with a sail on its back!',
  small: 'That one is too big! Look for a little one!',
  fly: 'That one cannot fly. Look for the one with wings!',
});
export const DO_IT = Object.freeze({
  smash: 'So strong! Tap the rock to break it!',
  reach: 'What a long neck! Tap the tree to shake it!',
  swim: 'Splash! Swim to the island!',
  small: 'Just the right size! Tap the tunnel!',
  fly: 'What big wings! Tap the treasure to fly up!',
});

export const SAY = Object.freeze({
  hello: 'Welcome to Dino Park! Press the green arrow.',
  back: 'There is more to do in the park! Press the green arrow.',
  touch: 'Touch the ground to ride there!',
  whoRide: 'Which dinosaur do you want to ride?',
  which: 'Which way? Look for the same footprints.',
  astray: 'Follow the yellow arrow! It takes you back to the footprints.',
  roam: 'Off we go! What can you find? The yellow arrow shows you the way.',
  roamAll: 'You have found everything in Dino Park! Ride wherever you like.',
  allFound: 'You found every wonder in Dino Park! What an explorer!',
  chest: 'There it is! Tap the treasure chest!',
  gone: 'The one who can do this is lost! Follow the footprints first.',
  allChests: 'You opened every treasure chest! Your camp is wonderful!',
  frog: 'Ribbit! No dinosaur here. Those are not the right footprints!',
  yuck: 'Yuck! I don’t eat that!',
  more: 'Yum! A few more, please.',
  full: 'Yum yum! I’m full now.',
  over: 'Yum yum! That was too many for me!',
  bones: 'Which bone fits in the shadow?',
  notit: 'That doesn’t fit. Try another one!',
  dance: 'You did it! Look at the bones dance!',
  day: 'What a great day in Dino Park! Well done!',
});
export const TELL = Object.freeze({
  ask: { word: 'Again', line: 'Tap this to hear it again.' },
  cards: { word: 'Choose', line: 'Tap the one that you think is right.' },
  roam: { word: 'Explore', line: 'Tap this to ride about and look for surprises.' },
  ride: { word: 'My dinosaur', line: 'Tap this to choose your dinosaur.' },
  go: { word: 'Go', line: 'Tap this to start the next job.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  sound: { word: 'Sound', line: 'This turns the sound on and off.' },
});
export const PARK_LINES = Object.freeze([
  ...new Set([
    ...Object.values(SAY),
    ...Object.values(JOB_SAY),
    ...[WHO_CAN, CANNOT, DO_IT].flatMap((one) => Object.values(one)),
    ...TREASURES.map(({ line }) => line),
    ...ORDER.flatMap((id) => [lost(id), shadowOf(id), found(id), factOf(id), hello(id), rideOn(id), hungry(id)]),
    ...WONDERS.map(({ line }) => line),
    ...SKELETONS.map(digFor),
    ...MORE.slice(1).map((_, i) => count(i + 1)),
    ...NAMES.slice(1).map((_, i) => iWant(i + 1)),
    ...FOODS.flatMap((food) => NAMES.slice(1).map((_, i) => bring(food, i + 1))),
    ...Array.from({ length: 5 }, (_, i) => i + 6).flatMap((want) =>
      Array.from({ length: want - 4 }, (_, i) => wants(i + 2, want)),
    ),
    ...Object.values(TELL).map(({ line }) => line),
  ]),
]);
