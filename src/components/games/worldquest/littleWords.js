import { NUMBERS } from './questWords.js';
import { PLACE_IDS } from './questPlan.js';

// Everything said to the youngest explorer: a few easy words at a time.
export const LITTLE_SAY = Object.freeze({
  hello: 'Hello! The animals need you!',
  globe: 'Who shall we help? Tap a picture!',
  go: 'Off we go!',
  drive: 'Put your finger down, and drive!',
  tow: 'Pip will help you drive!',
  stamp: 'A sticker for you!',
  book: 'Look at all your stickers!',
  two: 'You counted two!',
  three: 'You counted three!',
});
export const LITTLE_LANDS = Object.freeze({ ocean: 'Splash! We are in the sea.', savanna: 'Look! It is safari time.', egypt: 'Look at all the sand!', antarctica: 'Brrr! It is so cold here.', rainforest: 'Wow! Look at the big trees.', uk: 'Beep beep! We are on the red bus.', japan: 'Look at the pretty pink trees!' });

// `call` is who needs help, `steps` is what to do, `done` is said when it is done.
// `end` comes with the dance, and the fact stays in the sticker book.
const talk = (title, call, steps, done, end, fact) => ({ title, call, steps, done, end, facts: [fact] });
export const LITTLE_TALK = Object.freeze({
  turtle: talk('Turtle', 'The turtle is stuck!', ['Let’s find the turtle!', 'Rub the net off!', 'Take the turtle up for some air!'], ['Hello, turtle!', 'Hooray! The turtle is free!', 'What a big breath!'], 'You helped the turtle!', 'Turtles swim in the sea.'),
  whale: talk('Baby whale', 'The baby whale wants her mummy!', ['Let’s find the baby whale!', 'Give the baby whale some milk!', 'Take her to her mummy!'], ['Hello, baby whale!', 'Yum yum! Lots of milk.', 'Mummy is so happy!'], 'You helped the baby whale!', 'Whales are very, very big.'),
  fish: talk('Clownfish', 'The little fish is lost!', ['Pick up the rubbish!', 'Let’s find the little fish!', 'Take the little fish home!'], ['The sea is clean!', 'Hello, little fish!', 'Home at last!'], 'You helped the little fish!', 'This fish is called a clownfish.'),
  elephant: talk('Baby elephant', 'The baby elephant is all muddy!', ['Let’s find the baby elephant!', 'Rub the mud off!', 'Take him to his mummy!'], ['Hello, baby elephant!', 'All clean!', 'Mummy is so happy!'], 'You helped the baby elephant!', 'Elephants have long trunks.'),
  giraffe: talk('Giraffe', 'The giraffe is hungry!', ['Pick up the leaves!', 'Let’s find the giraffe!', 'Give the giraffe the leaves!'], ['We have lots of leaves!', 'Hello, giraffe!', 'Munch, munch, munch!'], 'You helped the giraffe!', 'Giraffes have long necks.'),
  lion: talk('Baby lion', 'The baby lion wants his mummy!', ['Let’s find the baby lion!', 'Pull the prickles off!', 'Take him to his mummy!'], ['Hello, baby lion!', 'All better!', 'Mummy is so happy!'], 'You helped the baby lion!', 'Big lions can roar!'),
  camel: talk('Camel', 'The camel is all sandy!', ['Let’s find the camel!', 'Rub the sand off!', 'Take the camel to his friend!'], ['Hello, camel!', 'All clean!', 'Now they can have a drink.'], 'You helped the camel!', 'Camels live where it is hot.'),
  fennec: talk('Little fox', 'The little fox is hungry!', ['Let’s find the little fox!', 'Give the fox a beetle!', 'Here come the foxes! Tap each one.'], ['Hello, little fox!', 'Crunch, crunch!', null], 'You helped the little fox!', 'This fox has very big ears.'),
  toy: talk('Toy horse', 'Something is hiding in the sand!', ['Let’s find it!', 'Rub the sand away!'], ['It is under here!', 'Wow! It is a toy horse!'], 'You found the toy horse!', 'This toy is very, very old.'),
  chick: talk('Baby penguin', 'The baby penguin is lost!', ['Let’s find the baby penguin!', 'Rub the snow off!', 'Take him to his mummy!'], ['Hello, baby penguin!', 'All clean!', 'Mummy is so happy!'], 'You helped the baby penguin!', 'Baby penguins are soft and fluffy.'),
  seal: talk('Seal', 'The seal is hungry!', ['Pick up the fish!', 'Let’s find the seal!', 'Give the seal a fish!'], ['We have lots of fish!', 'Hello, seal!', 'Yum yum! What a big bite.'], 'You helped the seal!', 'Seals swim under the ice.'),
  penguins: talk('Penguins', 'The penguins want to swim!', ['Let’s find the hole in the ice!', 'Rub the ice away!', 'Here come the penguins! Tap each one.'], ['Here it is!', 'I can see the water!', null], 'You helped the penguins!', 'Penguins love to swim.'),
  sloth: talk('Sloth', 'The sloth is hungry!', ['Let’s find the sloth!', 'Give the sloth some leaves!', 'Take the sloth home to his tree!'], ['Hello, sloth!', 'Munch, munch, munch!', 'He is hanging upside down!'], 'You helped the sloth!', 'Sloths are very, very slow.'),
  frog: talk('Frog', 'The little frog wants some rain!', ['Let’s find the little frog!', 'Take the frog to the big plant!', 'Tap the button to make it rain!'], ['Hello, little frog!', 'Here is the plant!', 'Splish, splash! Happy frog.'], 'You helped the little frog!', 'Frogs can jump!'),
  parrot: talk('Parrot', 'The parrot is stuck!', ['Let’s find the parrot!', 'Rub the leaves off!', 'Take the parrot to her friend!'], ['Hello, parrot!', 'Hooray! The parrot is free!', 'Hello, friend!'], 'You helped the parrot!', 'Parrots can fly up high.'),
  hedgehog: talk('Hedgehog', 'The hedgehog is lost!', ['Let’s find the hedgehog!', 'Rub the leaves off!', 'Take the hedgehog home!'], ['Hello, hedgehog!', 'There you are!', 'Time for bed!'], 'You helped the hedgehog!', 'Hedgehogs are very prickly.'),
  squirrel: talk('Squirrel', 'The squirrel is hungry!', ['Let’s find the squirrel!', 'Give the squirrel some nuts!', 'Take the squirrel to his tree!'], ['Hello, squirrel!', 'Crunch, crunch!', 'Home at last!'], 'You helped the squirrel!', 'Squirrels can climb trees.'),
  sheep: talk('Sheep', 'The sheep is too hot!', ['Let’s find the sheep!', 'Rub the wool off!', 'Here come the lambs! Tap each one.'], ['Hello, sheep!', 'That feels better!', null], 'You helped the sheep!', 'A baby sheep is a lamb.'),
  monkey: talk('Monkey', 'The monkey is very cold!', ['Let’s find the monkey!', 'Rub the snow off!', 'Take the monkey to the warm bath!'], ['Hello, monkey!', 'All clean!', 'What a lovely warm bath!'], 'You helped the monkey!', 'These monkeys love a warm bath.'),
  dog: talk('Dog', 'The dog is hungry!', ['Let’s find the dog!', 'Give the dog his dinner!', 'Take the dog home!'], ['Hello, dog!', 'Yum yum! All gone.', 'Home at last!'], 'You helped the dog!', 'Happy dogs wag their tails.'),
  train: talk('Fast train', 'The train has stopped!', ['Let’s find the train!', 'Rub the petals off!', 'Tap the button to make it go!'], ['Hello, train!', 'All clean!', 'Choo choo! Off it goes.'], 'You helped the train!', 'This train goes very, very fast.'),
});
export const LITTLE_LINES = Object.freeze([...new Set([...Object.values(LITTLE_SAY), ...PLACE_IDS.map((place) => LITTLE_LANDS[place]), ...NUMBERS.slice(0, 3), ...Object.values(LITTLE_TALK).flatMap(({ call, steps, done, end, facts }) => [call, ...steps, ...done.filter(Boolean), end, ...facts])])]);
