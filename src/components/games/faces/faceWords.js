// Everything Funny Faces says. One line, one recording.
export const NAMES = Object.freeze({
  lion: 'lion',
  hero: 'comet hero',
  dino: 'T. rex',
  pirate: 'pirate',
  eyes: 'big eyes',
  tiger: 'tiger',
  astro: 'astronaut',
  unicorn: 'unicorn',
  robot: 'robot',
  panda: 'panda',
  knight: 'knight',
  mouth: 'big mouth',
  shark: 'shark',
  wizard: 'wizard',
  dog: 'dog',
  king: 'king',
  monster: 'monster',
  elephant: 'elephant',
  balloon: 'balloon head',
  pharaoh: 'Tutankhamun',
  fox: 'fox',
  bunny: 'bunny',
  owl: 'owl',
  tiny: 'tiny face',
  frog: 'frog',
});
export const ASK = Object.freeze({
  roar: 'Do what I do! Open your mouth very wide!',
  smile: 'Do what I do! A great big smile!',
  wow: 'Do what I do! Eyebrows up. Wow!',
  sleep: 'Do what I do! Shut both eyes, until you hear the bell.',
  left: 'Do what I do! Turn your head this way.',
  right: 'Do what I do! Now turn your head this way.',
  lean: 'Do what I do! Lean your head to one side.',
});
export const EAT = Object.freeze({
  meat: 'Snack time! Open your mouth, and catch the meat!',
  carrot: 'Snack time! Open your mouth, and catch the carrots!',
  fish: 'Snack time! Open your mouth, and catch the fish!',
  leaf: 'Snack time! Open your mouth, and catch the leaves!',
  banana: 'Snack time! Open your mouth, and catch the bananas!',
  bamboo: 'Snack time! Open your mouth, and catch the bamboo!',
  bone: 'Snack time! Open your mouth, and catch the bones!',
  berries: 'Snack time! Open your mouth, and catch the berries!',
  worm: 'Snack time! Open your mouth, and catch the worms!',
  fly: 'Snack time! Open your mouth, and catch the flies!',
  apple: 'Snack time! Open your mouth, and catch the apples!',
});
export const COUNT = Object.freeze({
  1: 'Snack time! Eat the number that comes next!',
  2: 'Snack time! Count in twos, and eat the next number!',
  5: 'Snack time! Count in fives, and eat the next number!',
  10: 'Snack time! Count in tens, and eat the next number!',
});
// The mirror itself keeps quiet. Something is said at the door, once at the start of a game, and when it does not work.
export const SAY = Object.freeze({
  door: 'Touch the camera, and see who is in the mirror!',
  sum: 'Snack time! Eat the biscuit with the right answer!',
  shut: 'The camera is shut. Ask a grown-up to help you.',
  files: 'The mirror did not wake up. Ask a grown-up to check the internet.',
  noface: 'I cannot see a face in this photo. Try another one!',
});
export const FACE_LINES = Object.freeze([...new Set([ASK, EAT, COUNT, SAY].flatMap((lines) => Object.values(lines)))]);
