// What every button is called, what it does and why a child would press it.
// The word shows under the picture. The line is read aloud, and is shown only
// when somebody asks for help with the question mark.
export const TELL = Object.freeze({
  track: { word: 'Track', line: 'This is the track. Lay the rails, so your train has somewhere to go.' },
  engine: { word: 'Engine', line: 'This is the engine. It pulls the whole train along.' },
  cars: { word: 'Carriages', line: 'These are the carriages. The animals ride in them.' },
  drive: { word: 'Drive', line: 'This is for driving. Start your train and take the animals home.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  undo: { word: 'Undo', line: 'This takes away the last piece, if you change your mind.' },
  clear: { word: 'Clear', line: 'This sweeps the track away, so you can start again.' },
  magic: { word: 'Finish', line: 'This is the magic wand. It joins up the track for you.' },
  next: { word: 'Next', line: 'All done here? This takes you to the next step.' },
  body: { word: 'Engine', line: 'Choose what kind of engine you want.' },
  colour: { word: 'Paint', line: 'Choose a colour to paint your engine.' },
  top: { word: 'Top', line: 'Choose what goes on top of your engine.' },
  wheels: { word: 'Wheels', line: 'Choose the wheels. They help your engine roll.' },
  off: { word: 'Take off', line: 'This takes the last carriage off your train.' },
  view: { word: 'Look', line: 'This changes where you look from. You can even sit in the driver’s seat!' },
  speed: { word: 'Speed', line: 'The tortoise goes slowly. The hare goes fast.' },
  go: { word: 'Go', line: 'Green makes the train go. Red makes it stop.' },
  whistle: { word: 'Toot', line: 'This blows the whistle, to tell everyone your train is coming.' },
  home: { word: 'Home', line: 'These are the animals you have taken home. Fill them all to open a new land!' },
  land: { word: 'New land', line: 'Everyone is home! This takes your train to a new land.' },
});

// Why a step cannot be opened yet.
export const FIRST = Object.freeze({
  track: 'Join up your track first, so the train can go all the way round.',
  engine: 'Build your engine first, so something can pull the train.',
  cars: 'Add a carriage first, so the animals have somewhere to sit.',
});

export const VIEWS = Object.freeze([
  { id: 'board', word: 'Above', line: 'Now you are looking from above.' },
  { id: 'chase', word: 'Follow', line: 'Now you are following the train.' },
  { id: 'cab', word: 'Driver', line: 'Now you are in the driver’s seat!' },
]);
export const SPEEDS = Object.freeze({ slow: 'Slow and steady.', fast: 'Super fast!' });

export const PART_NAMES = Object.freeze({
  body: ['Steam engine', 'Diesel engine', 'Fast train', 'Dinosaur engine'],
  colour: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'],
  top: ['Chimney', 'Star', 'Flashing light', 'Crown'],
  wheels: ['Black wheels', 'Gold wheels', 'Red wheels'],
});
export const CAR_NAMES = Object.freeze({ coach: 'Passenger carriage', logs: 'Log wagon', icecream: 'Ice cream wagon', treasure: 'Treasure wagon', tanker: 'Water tank', garden: 'Flower wagon' });

export const partLine = (part, i) => (part === 'colour' ? `Your engine is ${PART_NAMES.colour[i].toLowerCase()} now!` : `${PART_NAMES[part][i]}!`);

export const TRAIN_LINES = Object.freeze([
  ...Object.values(TELL).map(({ line }) => line), ...Object.values(FIRST), ...VIEWS.map(({ line }) => line), ...Object.values(SPEEDS),
  ...Object.entries(PART_NAMES).flatMap(([part, names]) => names.map((_, i) => partLine(part, i))), ...Object.values(CAR_NAMES).map((name) => `${name}!`),
]);

// Long enough to hear a line before the tour moves on.
export const tellTime = (line) => 900 + line.split(/\s+/).length * 285;
