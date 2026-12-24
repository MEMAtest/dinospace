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
  junction: { word: 'Junction', line: 'This adds a second way round, so you can choose where the train goes.' },
  points: { word: 'Points', line: 'These arrows switch the points. Green is the way your train will go.' },
  maps: { word: 'Maps', line: 'This opens the maps, so you can choose a new place to build.' },
  night: { word: 'Night', line: 'This turns day into night, so your train can switch on its lights.' },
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

export const LAND_NAMES = Object.freeze({ meadow: 'Green Meadow', dino: 'Dino Valley', snow: 'Snowy Hills', beach: 'Sunny Beach', city: 'Busy City', jungle: 'Jungle River', moon: 'Moon Base', candy: 'Candy Land' });
export const stationLine = (i) => `Next stop, station ${['one', 'two', 'three', 'four', 'five'][i]}!`;
export const SKY = Object.freeze({ night: 'It is night time. Lights on!', day: 'Good morning! The sun is up.' });

export const PART_NAMES = Object.freeze({
  body: ['Steam engine', 'Diesel engine', 'Fast train', 'Dinosaur engine'],
  colour: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'],
  top: ['Chimney', 'Star', 'Flashing light', 'Crown'],
  wheels: ['Black wheels', 'Gold wheels', 'Red wheels'],
});
export const CAR_NAMES = Object.freeze({ coach: 'Passenger carriage', logs: 'Log wagon', icecream: 'Ice cream wagon', treasure: 'Treasure wagon', tanker: 'Water tank', garden: 'Flower wagon' });

export const partLine = (part, i) => (part === 'colour' ? `Your engine is ${PART_NAMES.colour[i].toLowerCase()} now!` : `${PART_NAMES[part][i]}!`);

// "My own" railway and the first screen.
export const FREE = Object.freeze({
  choose: 'Missions, or build your own? Pick a picture!',
  track: 'Slide your finger to draw track anywhere you like.',
  things: 'Pick a picture, then tap a square to put it there.',
  onTrack: 'Now tap the track to put it there.',
  train: 'Pick a train, then tap the track.',
  first: 'Draw some track first, then add a train.',
  rub: 'Rub your finger on anything to take it away.',
  clear: 'All swept away. Tap undo to bring it back.',
  magic: 'Ta-da! Here comes a ready-made railway!',
  full: 'No room there. Rub something out first.',
  points: 'Tap the arrow to change the way the train goes.',
});

// Passengers, the driver's seat and the new things on "my own" railway.
export const RAIL = Object.freeze({
  wish: 'Can I go there, please?',
  ride: 'I want to go for a ride round!',
  aboard: 'All aboard!',
  arrived: 'Hooray, we are here!',
  lever: 'Push up to go fast. Push down to go slow.',
  dark: 'Into the dark tunnel!',
});

export const TRAIN_LINES = Object.freeze([
  ...Object.values(FREE), ...Object.values(RAIL),
  ...Object.values(TELL).map(({ line }) => line), ...Object.values(FIRST), ...VIEWS.map(({ line }) => line), ...Object.values(SPEEDS), ...Object.values(SKY),
  ...Object.values(LAND_NAMES).map((name) => `${name}!`), ...[0, 1, 2, 3, 4].map(stationLine),
  ...Object.entries(PART_NAMES).flatMap(([part, names]) => names.map((_, i) => partLine(part, i))), ...Object.values(CAR_NAMES).map((name) => `${name}!`),
]);

// Long enough to hear a line before the tour moves on.
export const tellTime = (line) => 900 + line.split(/\s+/).length * 285;
