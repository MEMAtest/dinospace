// Every line the two letter games say. Lines already recorded for other games
// are spelled exactly as they were recorded; only LETTER_LINES are new.
export const SAY = Object.freeze({
  same: 'Which one starts the same?',
  shelf: 'Tap a letter.',
  road: 'Drive along the road!',
  rocket: 'Fly the rocket!',
  steps: 'Follow the footprints!',
  circle: 'Go round the circle.',
  cross: 'Draw a cross.',
  square: 'Draw a square.',
  triangle: 'Draw a triangle.',
});

export const PRAISE = Object.freeze(['Well done!', 'Great job!', 'Super!', 'Brilliant!']);

// Picture names. The first list has clips already.
export const KNOWN = Object.freeze({
  sun: 'sun!', ant: 'ant', pig: 'pig!', insect: 'insect', nose: 'nose', moon: 'moon', dog: 'dog', goat: 'goat',
  orange: 'orange', cat: 'cat', cup: 'cup!', rain: 'rain', hat: 'hat!', hen: 'hen', fish: 'fish', frog: 'frog',
  lion: 'lion', leaf: 'leaf', yellow: 'yellow', fox: 'fox',
});
export const NEW_WORDS = Object.freeze({
  tiger: 'Tiger.', king: 'King.', key: 'Key.', monkey: 'Monkey.', duck: 'Duck.', grapes: 'Grapes.', octopus: 'Octopus.',
  egg: 'Egg.', elephant: 'Elephant.', umbrella: 'Umbrella.', up: 'Up.', rocket: 'Rocket.', ball: 'Ball.', bus: 'Bus.',
  jigsaw: 'Jigsaw.', jeans: 'Jeans.', van: 'Van.', violin: 'Violin.', whale: 'Whale.', web: 'Web.', yes: 'Yes.',
  zebra: 'Zebra.', zip: 'Zip.', queen: 'Queen.', question: 'Question.',
});

export const LETTER_LINES = Object.freeze([...Object.values(SAY), ...Object.values(NEW_WORDS)]);
