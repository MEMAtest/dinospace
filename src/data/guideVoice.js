import { speakOut, stopSpeaking } from './speakOut.js';

// Short spoken starts, so a child who cannot read is never left with a silent
// screen. Every line here is recorded; see src/data/spokenLines.js.
export const GUIDE_LINES = Object.freeze({
  rocketbuilder: 'Let’s build a rocket! Tap a part to put it on.',
  rocketready: 'Your rocket is ready. Press the big button to launch!',
  dinodiscovery: 'Tap the ground and the dinosaur will walk there. Can you find some food?',
  colormix: 'Let’s paint! Pick a colour and draw. Mix two colours to make a new one.',
  storybooks: 'Story time! Tap a picture to choose a book.',
  rescuestreet: 'Someone needs help! Press and hold to drive the fire engine.',
  streetFire: 'Another fire! Drive to the house.',
  streetLadder: 'Somebody is stuck! Drive to the house.',
  streetHome: 'Everyone is on board. Let’s drive home!',
  streetSafe: 'Hooray! Everyone is safe. Let’s find a new street!',
  make10: 'Fill the empty rings to make ten!',
  astronaut: 'Let’s go for a spacewalk! Tap where you want to fly.',
  codecadets: 'Pip needs your help! Tap where Pip should go.',
  chess: 'Let’s play chess! It is you against the computer.',
  spot: 'Look at both pictures. Tap anything that is different.',
  writingdesk: 'Let’s write a postcard from space!',
  solar: 'Where shall we fly? Tap a planet!',
  home: 'What shall we play? Tap a picture!',
  timeteller: 'The short red hand shows the hour.',
});

export const stopGuide = stopSpeaking;

export const speakGuide = (line, { soundOn = true } = {}) => (soundOn && line ? speakOut(line) : 'silent');
