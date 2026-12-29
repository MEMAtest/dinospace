// What every button is called, what it does and why a child would press it.
// The word shows under the picture. The line is read aloud, and is shown only
// when somebody asks for help with the question mark.
export const TELL = Object.freeze({
  ramp: { word: 'Ramp', line: 'This is a ramp. The marble rolls down it and drops off the end.' },
  loop: { word: 'Loop', line: 'This is a loop. It spins the marble right round, just for fun.' },
  music: { word: 'Music', line: 'These bars play music when the marble rolls over them.' },
  bell: { word: 'Bell', line: 'This is a bell. It rings when the marble lands on it.' },
  funnel: { word: 'Funnel', line: 'This is a funnel. It swirls the marble round and round, to slow it down.' },
  bouncer: { word: 'Bouncer', line: 'This is a bouncer. It throws the marble over to the side.' },
  wheel: { word: 'Wheel', line: 'This wheel carries the marble across, so it can go somewhere new.' },
  splitter: { word: 'Splitter', line: 'This sends one marble left and the next one right, so they can race.' },
  tunnel: { word: 'Tunnel', line: 'This is a tunnel. The marble hides inside and pops out at the end.' },
  boost: { word: 'Rocket', line: 'This is a rocket track. It makes the marble super fast.' },
  balloon: { word: 'Balloon', line: 'This is a balloon. It lifts the marble up, and lets it go at the side.' },
  cannon: { word: 'Cannon', line: 'This is a cannon. Boom! It shoots the marble far away.' },
  undo: { word: 'Undo', line: 'This takes back the last thing you did, if you change your mind.' },
  bin: { word: 'Bin', line: 'This is the bin. Tap it, then tap a part to take it away.' },
  clear: { word: 'Clear', line: 'This sweeps everything off the wall, so you can start again.' },
  magic: { word: 'Finish', line: 'This is the magic wand. It finishes the marble run for you.' },
  surprise: { word: 'Surprise', line: 'This is the magic wand. It builds a surprise for you, a new one every time.' },
  marbles: { word: 'Marbles', line: 'This changes how many marbles you let go.' },
  go: { word: 'Go', line: 'Green lets the marble go. Red brings it back.' },
  goal: { word: 'Goal', line: 'This is your challenge. Every picture lights up when you have done it.' },
  view: { word: 'Look', line: 'This changes how you watch. Stay back, or follow the marble.' },
  place: { word: 'Place', line: 'This takes your marble run to a different place.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  own: { word: 'My wall', line: 'This is your very own wall. Build anything you like.' },
  puzzle: { word: 'Puzzles', line: 'This takes you back to the challenges.' },
  skin: { word: 'Marble', line: 'Here you choose your marble. Finish more walls to win new ones.' },
  next: { word: 'New wall', line: 'You did it! This takes you to a new wall.' },
});

export const VIEWS = Object.freeze({ wall: 'Now you can see the whole wall.', follow: 'Now you are following the marble.' });
export const PLACE_NAMES = Object.freeze({ playroom: 'The Playroom', garden: 'The Garden', ocean: 'Under the Sea', space: 'Outer Space', snow: 'Snowy Land', sweets: 'Sweet Land' });
export const COUNTS = Object.freeze({ 1: 'One marble.', 3: 'Three marbles!', 5: 'Five marbles!' });

// What to try on this wall.
export const GOAL_LINES = Object.freeze({
  bells: 'Can you ring three bells?', stars: 'Can you collect all three stars?', loops: 'Can you go round two loops?', both: 'Two marbles! Can you fill both cups?',
  music: 'Can you play three music bars?', bounce: 'Can you bounce two times?',
  tunnels: 'Can you go through three tunnels?', fly: 'Can you fly in a balloon, and then land in the cup?', boom: 'Can you fire two cannons?',
});
export const cupLine = (colour) => `Can you land in the ${colour} cup?`;
// Askia's goals ask for two of something.
export const LITTLE_LINES = Object.freeze({
  bells: 'Can you ring two bells?', stars: 'Can you collect two stars?', music: 'Can you play two music bars?', tunnels: 'Can you go through two tunnels?', loops: 'Can you go round two loops?',
});
export const goalLine = (wall, big) => (wall.own ? TELL.own.line : !big ? LITTLE_LINES[wall.goal.id] ?? (wall.number ? SAY.cup : SAY.start) : wall.goal.id === 'cup' ? cupLine(wall.cups[wall.goal.cup].colour) : GOAL_LINES[wall.goal.id]);

export const SAY = Object.freeze({
  start: 'Let’s build a marble run! Tap the glowing square.',
  cup: 'Can you land in the cup? Tap the glowing square to build.',
  prize: 'You won a new marble! Tap it to roll with it.',
  locked: 'Finish more walls to win this marble.',
  mine: 'This is your marble now!',
  cheer: 'Straight into the cup!',
  move: 'You can slide the red machine along the top.',
  surprise: 'Surprise! Look what I built.',
  slide: 'You can slide your finger along the wall to build, too.',
  again: 'A new wall! Tap the glowing square to build.',
  ready: 'Your marble run is ready. Press Go!',
  gap: 'Oops-a-daisy! There is a gap. Tap the glowing square to fix it.',
  nearly: 'So close! Look at the pictures at the top, then try again.',
  won: 'You did it! What a brilliant marble run!',
  wonToo: 'Hooray! That was amazing!',
  wand: 'Abracadabra!',
  bin: 'Tap a part to take it away.',
});

export const partLine = (kind) => `${TELL[kind].word}!`;
export const MARBLE_LINES = Object.freeze([...new Set([
  ...Object.values(TELL).map(({ line }) => line), ...Object.values(VIEWS), ...Object.values(PLACE_NAMES).map((name) => `${name}!`), ...Object.values(COUNTS),
  ...Object.values(GOAL_LINES), ...Object.values(LITTLE_LINES), ...['blue', 'red', 'yellow'].map(cupLine), ...Object.values(SAY),
  ...['ramp', 'loop', 'music', 'bell', 'funnel', 'bouncer', 'wheel', 'splitter', 'tunnel', 'boost', 'balloon', 'cannon'].map(partLine),
])]);

// Long enough to hear a line before the tour moves on.
export const tellTime = (line) => 900 + line.split(/\s+/).length * 285;
