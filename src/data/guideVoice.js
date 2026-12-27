import { speakOut, stopSpeaking } from './speakOut.js';

// Short spoken starts, so a child who cannot read is never left with a silent
// screen. Every line here is recorded; see src/data/spokenLines.js.
export const GUIDE_LINES = Object.freeze({
  rocketbuilder: 'Let’s build a rocket! Tap a part to put it on.',
  rocketready: 'Your rocket is ready. Press the big button to launch!',
  dinodiscovery: 'Tap the ground and the dinosaur will walk there. Can you find some food?',
  colormix: 'Let’s paint! Pick a colour and draw. Mix two colours to make a new one.',
  storybooks: 'Story time! Tap a picture to choose a book.',
  journeyNext: 'Well done! Let’s go to the next place.',
  journeyChoose: 'Where shall we go? Tap a picture!',
  journeyRound: 'You visited every place! Let’s go round again.',
  rescuestreet: 'Someone needs help! Press and hold to drive the fire engine.',
  streetFire: 'Another fire! Drive to the house.',
  streetLadder: 'Somebody is stuck! Drive to the house.',
  streetHome: 'Everyone is on board. Let’s drive home!',
  streetSafe: 'Hooray! Everyone is safe. Let’s find a new street!',
  trainbuilder: 'Let’s build a railway! Slide your finger on the grass to lay the track.',
  trainStars: 'Let’s build a railway! Slide your finger to lay the track. Can you reach every star?',
  trainAsk: 'Your track works! Do you want a second way round? Tap Junction.',
  trainTwoWays: 'Now there are two ways to go! You can choose with the arrows.',
  trainShort: 'That way is too short for your train. Try a longer one.',
  trainWay: 'Which way? Tap an arrow to switch the points.',
  trainWayTicket: 'Look at the tickets, then look at the arrows. Which way should we go?',
  trainMaps: 'Where shall we build? Tap a map!',
  trainEngine: 'Now build your engine! Which one do you like?',
  trainCars: 'What will your train pull? Tap a carriage.',
  trainLonger: 'Your train is full. A longer track can pull more carriages!',
  trainGo: 'All aboard! Press the green button to go.',
  trainStop: 'Someone is waiting! Tap them to hop on.',
  trainTickets: 'Look at the tickets. They show where everyone wants to go.',
  trainLand: 'Hooray! Everyone is home. Let’s build in a new land!',
  make10: 'Fill the empty rings to make ten!',
  astronaut: 'Let’s go for a spacewalk! Tap where you want to fly.',
  codecadets: 'Pip needs your help! Tap where Pip should go.',
  chess: 'Let’s play chess! It is you against the computer.',
  spot: 'Look at both pictures. Tap anything that is different.',
  writingdesk: 'Let’s write a postcard from space!',
  solar: 'Where shall we fly? Tap a planet!',
  home: 'What shall we play? Tap a picture!',
  today: 'Here are your games for today. Tap the next one!',
  todayDone: 'You played all of today’s games! Well done!',
  timeteller: 'The short red hand shows the hour.',
  lastGo: 'Last go! Then it is time for a rest.',
  rest: 'Time for a rest. See you soon!',
});

export const stopGuide = stopSpeaking;

export const speakGuide = (line, { soundOn = true, ...told } = {}) => (soundOn && line ? speakOut(line, told) : 'silent');
