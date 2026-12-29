// What is said in the Big Railway, and the pictures of its stops.
export const STOP_PIC = Object.freeze({
  shed: '🔧',
  town: '🛍️',
  bridge: '🌉',
  peak: '⚙️',
  steam: '♨️',
  signals: '🚦',
  power: '⚡',
  harbour: '⚓',
  fuel: '⛽',
  magnets: '🧲',
});
export const STOP_NAME = Object.freeze({
  shed: 'Engine shed',
  town: 'Train Town',
  bridge: 'Bridge stop',
  peak: 'Mountain stop',
  steam: 'Steam stop',
  signals: 'Signal stop',
  power: 'Power stop',
  harbour: 'Harbour',
  fuel: 'Fuel stop',
  magnets: 'Magnet stop',
  sky: 'Sky train',
});
// On his first visit.
export const STOP_SAY = Object.freeze({
  shed: 'This is the engine shed. All the trains live here!',
  town: 'This is Train Town! Trains bring everything that the shops need.',
  bridge: 'The bridge stop! Bridges carry trains over the water.',
  peak: 'The top of the mountain! Wheels with teeth help trains to climb.',
  steam: 'The steam stop! Steam trains drink water and eat coal.',
  signals: 'The signal stop! Lights tell the drivers when to stop and go.',
  power: 'The power stop! Wind and sun make electricity here.',
  harbour: 'The harbour! Big cranes lift boxes from the ships to the trains.',
  fuel: 'The fuel stop! Diesel trains fill up their tanks here.',
  magnets: 'The magnet stop! Magnets can make a whole train float.',
});
export const KIND_NAME = Object.freeze({
  steam: 'Steam train',
  diesel: 'Diesel train',
  electric: 'Electric train',
  cog: 'Mountain train',
  metro: 'Underground train',
  bullet: 'Bullet train',
  maglev: 'Magnet train',
});
export const KIND_SAY = Object.freeze({
  steam: 'A steam train! Fire heats the water, and the steam pushes the wheels.',
  diesel: 'A diesel train! A strong engine inside burns fuel.',
  electric: 'An electric train! It takes its power from the wire above.',
  cog: 'A mountain train! Its wheel with teeth holds on when it is steep.',
  metro: 'An underground train! It has many doors, so everyone gets in quickly.',
  bullet: 'A bullet train! Its long nose cuts through the air, so it is very fast.',
  maglev: 'A magnet train! It floats over its track, high up in the sky.',
});
export const CAR_NAME = Object.freeze({
  coach: 'People carriage',
  dining: 'Restaurant carriage',
  post: 'Post wagon',
  animals: 'Animal wagon',
  logs: 'Log wagon',
  tanker: 'Tank wagon',
  boxes: 'Box wagon',
});
export const CAR_SAY = Object.freeze({
  coach: 'A carriage for people.',
  dining: 'A restaurant on wheels!',
  post: 'This one carries letters and parcels.',
  animals: 'This one is for the animals.',
  logs: 'This one carries tree trunks.',
  tanker: 'This one carries milk, water or oil.',
  boxes: 'This one carries big boxes from the ships.',
});
export const SAY = Object.freeze({
  hello: 'All aboard! Press the green button, and your train will go.',
  back: 'Your train is waiting! Where shall we go today?',
  go: 'Press the green button to go!',
  job: 'Tap the round picture. There is something to do here!',
  fork: 'Which way? Tap an arrow!',
  wish: 'May I come with you? I would like to go there!',
  aboard: 'Hop on! Look at the picture, that is where we are going.',
  thanks: 'We are here! Thank you for the ride!',
  tunnel: 'Into the tunnel! Toot toot!',
  bridge: 'Look down! We are high above the water.',
  map: 'This is your railway. Tap a place, and the train will find the way.',
  chosen: 'Good choice! Now press the green button.',
  sky: 'Up here only the magnet train can go. Choose another train to visit the stops.',
  full: 'Four wagons are enough! Take one off first.',
  train: 'Which train do you want to drive?',
  stamp: 'A gold stamp for your train pass!',
  all: 'All ten gold stamps! You are a real train driver, and you get the golden paint!',
  ride: 'Toot toot! Off we go!',
});
export const RAIL_LINES = Object.freeze([STOP_SAY, KIND_SAY, CAR_SAY, SAY].flatMap((one) => Object.values(one)));
