// Everything Funny Faces says. One line, one recording.
export const NAMES = Object.freeze({
  lion: 'lion',
  bunny: 'bunny',
  tiger: 'tiger',
  dino: 'Triceratops',
  elephant: 'elephant',
  panda: 'panda',
  dog: 'dog',
  fox: 'fox',
  shark: 'shark',
  owl: 'owl',
  frog: 'frog',
  unicorn: 'unicorn',
});
export const YOU = Object.freeze({
  lion: 'You are a lion! Open your mouth wide, and roar!',
  bunny: 'You are a bunny! Lift your eyebrows, and your ears go up!',
  tiger: 'You are a tiger! Show me your big tiger mouth!',
  dino: 'You are a Triceratops! Open wide, and roar like a dinosaur!',
  elephant: 'You are an elephant! Open your mouth, and up goes your trunk!',
  panda: 'You are a panda! Give me a big panda smile!',
  dog: 'You are a dog! Open your mouth, and out comes your tongue!',
  fox: 'You are a fox! Lift your eyebrows, and prick up your ears!',
  shark: 'You are a shark! Show me all your teeth!',
  owl: 'You are an owl! Open your eyes very wide!',
  frog: 'You are a frog! Open your mouth, and croak!',
  unicorn: 'You are a unicorn! Shake your rainbow hair!',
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
export const PRAISE = Object.freeze(['Ha ha! Brilliant!', 'That is so funny!', 'Just like me!', 'What a face!', 'You did it!']);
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
export const SAY = Object.freeze({
  door: 'Touch the camera, and see who is in the mirror!',
  sum: 'Snack time! Eat the biscuit with the right answer!',
  where: 'Where are you? Put your face in the mirror!',
  mine: 'What a funny creature! Nobody has ever seen one like that!',
  maker: 'Make your own creature! Try the ears, the noses and the hats.',
  kept: 'Your creature has moved in!',
  cheese: 'Three, two, one, cheese!',
  album: 'Here are your funny photos!',
  empty: 'No photos yet. Touch the big red button by the mirror!',
  boot: 'Yuck! That is an old boot!',
  sock: 'Yuck! A smelly sock!',
  yuck: 'Yuck! Not that one!',
  again: 'Not that number. Look again!',
  full: 'Yum, yum, yum! Your tummy is full!',
  strip: 'Look at all your funny faces!',
  shut: 'The camera is shut. Ask a grown-up to help you.',
  wait: 'The mirror is waking up. Just a moment!',
  files: 'The mirror did not wake up. Ask a grown-up to check the internet.',
  toy: 'Put your finger on the head, and move it about!',
  noface: 'I cannot see a face in this photo. Try another one!',
  two: 'Two of you! Touch a face to choose who changes.',
});
export const FACE_LINES = Object.freeze([
  ...new Set([YOU, ASK, PRAISE, EAT, COUNT, SAY].flatMap((lines) => Object.values(lines))),
]);
export const PART_NAMES = Object.freeze({
  top: 'Ears',
  nose: 'Noses',
  paint: 'Face paint',
  extra: 'Hats and more',
  colour: 'Colours',
  mine: 'My creatures',
});
