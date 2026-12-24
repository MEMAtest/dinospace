// Friendly spoken prompts and button explanations for Build Lab.
export const TELL = Object.freeze({
  build: { word: 'Build', line: 'Tap anywhere on the board or a block to snap a new piece on!' },
  edit: { word: 'Edit', line: 'Tap any placed block to turn it, change its shape, paint it, or take it off!' },
  erase: { word: 'Erase', line: 'Tap any block to pop it off.' },
  paint: { word: 'Paint', line: 'Pick a colour, then tap any block to paint it.' },
  rotate: { word: 'Turn', line: 'Tap to spin your piece round — or tap the selected piece again!' },
  undo: { word: 'Undo', line: 'This takes away your last change, so you can try again.' },
  clear: { word: 'Clear', line: 'This sweeps the board clean for a brand new build.' },
  spin: { word: 'View', line: 'This turns the board round so you can see every side.' },
  night: { word: 'Night', line: 'Switch between day and night so your lamps and windows glow!' },
  test: { word: 'Test', line: 'Bring your creation to life! LEGO people explore, wheels drive, and rockets fly!' },
  worlds: { word: 'Worlds', line: 'Pick a land for your build, like River Meadow or Moon Base.' },
  modes: { word: 'Modes', line: 'Switch between Free Build, Build Challenges, and My Creations.' },
  help: { word: 'Help', line: 'What does everything do? Tap any button and I will tell you.' },
  blocks: { word: 'Blocks', line: 'Walls, beams, foundations and big building blocks.' },
  shapes: { word: 'Shapes', line: 'Roof ramps, archways and round domes.' },
  wheels: { word: 'Wheels', line: 'Wheels and car fronts to make cars, trains and rovers.' },
  moving: { word: 'Moving', line: 'Swinging doors, spinning propellers and rocket jets!' },
  decor: { word: 'People & Fun', line: 'Little LEGO people, glowing windows, lamps, trees and dinos!' },
  place: { word: 'Place', line: 'Press this big button to snap the glowing piece right into place!' },
});

export const LAB_START = Object.freeze({
  hub: 'Welcome to Build Lab! Choose Free Build, Build Challenges, or My Creations.',
  freeLittle: 'Free Build! Pick a block and tap the board to snap it on.',
  freeBig: 'Free Build! Tap the board to snap pieces, or tap Edit to turn or change any block.',
});

export const SKY_LINES = Object.freeze({
  night: 'Night time! Your lamps and windows are glowing.',
  day: 'Good morning! The sun is up.',
});

export const TEST_LINES = Object.freeze({
  fly: 'Blast off! Press Launch to fly your creation!',
  drive: 'Vroom! Use the arrows to drive your creation around!',
  alive: 'Woohoo! Look at the little LEGO explorers checking out your build!',
  off: 'Back to building! Keep adding or changing whatever you like.',
});

export const CHALLENGE_DONE_LINE = 'Hooray! You built it! Press Test to bring it to life, or keep adding blocks.';

export const BLOCK_LINES = Object.freeze([
  ...Object.values(TELL).map(({ line }) => line),
  ...Object.values(LAB_START),
  ...Object.values(SKY_LINES),
  ...Object.values(TEST_LINES),
  CHALLENGE_DONE_LINE,
]);

export const tellTime = (line) => 900 + line.split(/\s+/).length * 285;
