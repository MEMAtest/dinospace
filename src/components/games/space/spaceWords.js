import { CAMP_LINES } from './camp/campWords.js';
import { KINDS, PARTS } from './rocketParts.js';
import { MAP, PLACES } from './spacePlan.js';

// Everything said in Space Explorer. Short, spoken and true (NASA Solar System Exploration).
const COUNT = ['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!', 'Seven!', 'Eight!'];
export const NUMBER = Object.freeze(COUNT);
export const NAME = Object.freeze({
  moon: 'the Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  venus: 'Venus',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
  pluto: 'Pluto',
});
export const CLUE = Object.freeze({
  moon: 'Fly to the place that goes round and round the Earth!',
  mars: 'Fly to the red planet!',
  mercury: 'Fly to the planet closest to the Sun!',
  venus: 'Fly to the hottest planet of all!',
  jupiter: 'Fly to the biggest planet! It is round and stripy.',
  saturn: 'Fly to the planet with the big bright rings!',
  uranus: 'Fly to the pale blue planet!',
  neptune: 'Fly to the dark blue planet!',
  pluto: 'Fly to the tiny world with a big heart on it!',
});
export const flyTo = (id) => `Let’s fly to ${NAME[id]}!`;
export const thatIs = (id) => `That is ${NAME[id]}.`;
export const LANDED = Object.freeze({
  moon: 'We are on the Moon! You can jump very high here.',
  mars: 'We are on Mars! Everything is red and dusty.',
  mercury: 'We are on Mercury! It is the smallest planet.',
  venus: 'We are on Venus! Our suits keep us cool.',
  jupiter: 'Jupiter has no ground, so we are on its moon, Europa!',
  saturn: 'Saturn has no ground, so we are on its icy moon!',
  uranus: 'Uranus has no ground, so we are on its little moon!',
  neptune: 'Neptune has no ground, so we are on its big moon!',
  pluto: 'We are on Pluto! It is very, very cold.',
});
export const FACT = Object.freeze({
  moon: {
    prints: 'Footprints stay on the Moon for a very long time. There is no wind to blow them away.',
    flag: 'People have walked on the Moon!',
    earthview: 'Look, that blue ball is the Earth. That is our home!',
  },
  mars: {
    redrock: 'Mars is red because it is rusty!',
    volcano: 'The tallest volcano we know is on Mars.',
    dust: 'The wind makes big dust storms on Mars.',
  },
  mercury: {
    crater: 'Space rocks crashed here and made these big holes.',
    bigsun: 'The Sun looks very big from here!',
    hotrock: 'It is boiling hot in the day, and freezing at night.',
  },
  venus: {
    volcano: 'Venus has lots and lots of volcanoes.',
    clouds: 'Thick yellow clouds keep Venus very hot.',
    lava: 'Venus is so hot that it could melt metal!',
  },
  jupiter: {
    redspot: 'That big red spot is a giant storm!',
    cracks: 'The ice here is full of long cracks.',
    giant: 'Jupiter is bigger than all the other planets!',
  },
  saturn: {
    rings: 'Saturn’s rings are made of ice and rock.',
    fountain: 'Icy water shoots up into space here!',
    manymoons: 'Saturn has more moons than any other planet.',
  },
  uranus: {
    cliff: 'This is the tallest cliff we know!',
    sideways: 'Uranus rolls round on its side, like a ball.',
    thinrings: 'Uranus has thin, dark rings.',
  },
  neptune: {
    wind: 'Neptune has the fastest winds of all the planets.',
    faraway: 'Neptune is the planet farthest from the Sun.',
    backwards: 'This moon goes round the wrong way!',
  },
  pluto: {
    heart: 'Pluto has a giant heart made of ice!',
    smallsun: 'The Sun looks like a tiny bright star from here.',
    dwarf: 'Pluto is so small, we call it a dwarf planet.',
  },
});
export const JOB = Object.freeze({
  moon: 'Can you pick up the moon rocks?',
  mars: 'Oh no, the rover has lost its wheels! Can you find them?',
  mercury: 'The robot is too hot! Bring it the sun shades.',
  venus: 'Let’s send up the balloons. Can you touch them all?',
  jupiter: 'There is water under the ice. Let’s drill a hole!',
  saturn: 'Can you catch the ice from the fountain?',
  uranus: 'It is dark here. Can you turn on the lamps?',
  neptune: 'The wind machine is broken! Can you find its parts?',
  pluto: 'Can you put up our flags?',
});
export const DONE = Object.freeze({
  moon: 'You got all the moon rocks!',
  mars: 'You fixed the rover! Look at it go!',
  mercury: 'You did it! The robot is nice and cool.',
  venus: 'Up they go! They can fly above the clouds.',
  jupiter: 'Water! There is a deep sea under the ice.',
  saturn: 'You caught all the ice!',
  uranus: 'Hooray, now we can see!',
  neptune: 'You fixed it! Look how fast it spins!',
  pluto: 'Hooray! Everyone will know we came here.',
});
export const SAY = Object.freeze({
  hello: 'Hello, space explorer! The rocket is ready.',
  pick: 'Where shall we fly? Touch a planet!',
  off: 'Hold the screen to fly!',
  earth: 'That is the Earth. That is our home!',
  steer: 'Fly through the stars!',
  land: 'Hold the screen to land softly.',
  down: 'Touch down!',
  walk: 'Touch the ground to walk there.',
  bring: 'Good! Now take it over there.',
  another: 'Now get the other one.',
  hold: 'Hold the screen to drill!',
  home: 'Great work! Walk back to the rocket.',
  ready: 'Press the rocket when you want to go!',
  badge: 'You have a new space badge!',
  back: 'Well done, space explorer!',
  all: 'You have been to every place in the Solar System!',
});
// The rocket yard.
export const PICK = Object.freeze({
  body: 'Pick a rocket!',
  nose: 'Now pick a nose!',
  wings: 'Now pick some wings!',
  engine: 'Now pick an engine!',
  paint: 'Pick a colour!',
  badge: 'Pick a picture for your rocket!',
});
export const YARD = Object.freeze({
  hello: 'Let’s build your own rocket!',
  ready: 'Your rocket is ready! Press the green button.',
  gift: 'Look, a present! Touch it!',
  open: 'A new part for your rocket!',
});
export const COUNTDOWN = 'Three, two, one, blast off!';
export const SPACE_LINES = Object.freeze([
  ...new Set([
    ...COUNT,
    ...CAMP_LINES,
    ...Object.values(SAY),
    COUNTDOWN,
    ...Object.values(PICK),
    ...Object.values(YARD),
    ...KINDS.flatMap((kind) => PARTS[kind].map(({ say }) => say)),
    ...MAP.flatMap((id) => [
      CLUE[id],
      flyTo(id),
      thatIs(id),
      LANDED[id],
      JOB[id],
      DONE[id],
      ...PLACES[id].finds.map((kind) => FACT[id][kind]),
    ]),
  ]),
]);
