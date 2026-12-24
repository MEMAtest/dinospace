// What every button is called and what it does. The word shows under the
// picture; the line is read aloud, and is shown when somebody asks for help.
// Three lines here, and the praise, already have recordings.
export const TELL = Object.freeze({
  animal: { word: 'Band', line: 'Tap an animal to hear it play.' },
  notes: { word: 'Notes', line: 'These colours play high and low notes.' },
  beat: { word: 'Beat', line: 'This starts a soft beat to play along with.' },
  play: { word: 'Play', line: 'Play any way you like.' },
  copy: { word: 'Copy', line: 'Listen to the band, then copy the tune.' },
  again: { word: 'Again', line: 'Hear the tune one more time.' },
  song: { word: 'Song', line: 'Make your very own song.' },
  grid: { word: 'Boxes', line: 'Tap a box to put a sound in your song.' },
  go: { word: 'Go', line: 'Press here and the band plays your song.' },
  songs: { word: 'Songs', line: 'Three songs to keep: sun, moon and star.' },
  clear: { word: 'Clear', line: 'This empties your song. Undo brings it back.' },
  undo: { word: 'Undo', line: 'This takes back the last thing you did, if you change your mind.' },
  more: { word: 'More', line: 'This shows the rest of your song.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  sound: { word: 'Sound', line: 'This turns the sound on, or off when you want quiet.' },
});

export const SAY = Object.freeze({
  turn: 'Now it is your turn!',
  colours: 'Now copy the colours!',
  rhythm: 'Listen to the drum, and tap it just the same.',
  miss: 'Listen again, and follow the glow.',
});
export const PRAISE = Object.freeze(['Well done!', 'Great job!', 'Super!', 'Brilliant!']);

const RECORDED = [TELL.undo.line, TELL.help.line, TELL.sound.line];
// Only the lines which need a new recording.
export const BAND_LINES = Object.freeze([...Object.values(TELL).map(({ line }) => line).filter((line) => !RECORDED.includes(line)), ...Object.values(SAY)]);

export const sayTime = (line) => 900 + line.split(/\s+/).length * 285;
