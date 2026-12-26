import { ANIMALS, FENCE, ORDER } from './parkPlan.js';

// Everything the park says. Short, spoken and true.
export const NAME = Object.freeze({
  zebra: ['zebra', 'zebras'],
  giraffe: ['giraffe', 'giraffes'],
  elephant: ['elephant', 'elephants'],
  lion: ['lion', 'lions'],
  penguin: ['penguin', 'penguins'],
  camel: ['camel', 'camels'],
  monkey: ['snow monkey', 'snow monkeys'],
  seal: ['seal', 'seals'],
  macaw: ['macaw', 'macaws'],
  fox: ['fox', 'foxes'],
  jaguar: ['jaguar', 'jaguars'],
  turtle: ['turtle', 'turtles'],
});
const many = (id) => NAME[id][1],
  big = (text) => text[0].toUpperCase() + text.slice(1),
  COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const DIET = {
  grass: 'grass',
  leaves: 'leaves',
  meat: 'meat',
  fish: 'fish',
  nuts: 'nuts',
  fruit: 'fruit',
  seagrass: 'sea grass',
};
export const GROUND_WORD = Object.freeze({
  grass: 'On the grass',
  sand: 'In the hot sand',
  ice: 'On the ice',
  jungle: 'In the rainforest',
  woods: 'In the woods',
  sea: 'In the sea',
});
export const FOOD_WORD = Object.freeze(Object.fromEntries(Object.entries(DIET).map(([id, word]) => [id, big(word)])));
export const SAY = Object.freeze({
  hello: 'This is your wildlife park! The animals need your help.',
  go: 'Hold your finger down to drive!',
  tap: 'Tap an animal’s home to find out about it.',
  next: 'Off to the next job, ranger!',
  gaps: 'Tap the gaps to build the fence!',
  built: 'What a lovely home!',
  helped: 'You helped them on your World Quest. Now they live here!',
  throw: 'Tap the food to give it to them.',
  yum: 'Yum, yum! They ate it all up.',
  clean: 'Squeaky clean!',
  together: 'Let’s count them together.',
  another: 'Have another look.',
  right: 'That is right!',
  done: 'All the jobs are done. What a super ranger!',
  soon: 'Somebody new will live here soon.',
  full: 'Your park is full of animals!',
  hut: 'This is the nature hut. Tap a picture!',
});
export const NUMBER = Object.freeze(COUNT.map((word) => `${big(word)}!`));
export const arriving = (id) => `The ${many(id)} are here! They need a new home.`;
export const askGround = (id) => `Where do ${many(id)} like to live?`;
export const groundSaid = (ground) => `${GROUND_WORD[ground]}!`;
export const askFence = (have) => `The fence needs ten pieces. We have ${COUNT[have]}. How many more?`;
export const askFood = (id) => `The ${many(id)} are hungry! What do they eat?`;
export const foodSaid = (id) => `Yes! ${big(many(id))} eat ${DIET[ANIMALS[id].food]}.`;
export const give = (n) => `Give them ${COUNT[n]}!`;
export const askShare = (there, each) => `There are ${COUNT[there]} of them. Give them ${COUNT[each]} each. How many is that?`;
export const askCount = (id) => `How many ${many(id)} can you see?`;
export const askWash = (id) => `This ${NAME[id][0]} is all muddy! Rub it clean.`;

// Three facts for every animal. Most were already recorded for World Quest.
export const FACT = Object.freeze({
  zebra: [
    'Every zebra has its own pattern of stripes.',
    'A zebra can run very fast to get away from a lion.',
    'A baby zebra is called a foal.',
  ],
  giraffe: [
    'The giraffe is the tallest animal in the world.',
    'A long neck helps it reach leaves in tall trees.',
    'A giraffe’s tongue is as long as your arm!',
  ],
  elephant: [
    'An elephant picks things up with its trunk.',
    'Elephants live in families, and they look after each other.',
    'An elephant’s footprint is big and round.',
  ],
  lion: ['A lion family is called a pride.', 'A baby lion is called a cub.', 'Lions eat meat. They are carnivores.'],
  penguin: [
    'A penguin is a bird. It cannot fly, but it swims!',
    'Penguins stand close together to keep warm.',
    'A penguin dad keeps the egg warm on his feet.',
  ],
  camel: [
    'A camel’s hump is full of fat, not water.',
    'Long eyelashes keep the sand out of its eyes.',
    'Wide feet stop it sinking in the sand.',
  ],
  monkey: [
    'Snow monkeys have thick fur and pink faces.',
    'Snow monkeys sit in hot water to keep warm.',
    'Snow monkeys live in the mountains of Japan.',
  ],
  seal: ['A seal has thick fat to keep it warm.', 'A baby seal is called a pup.', 'Seals hold their breath when they dive.'],
  macaw: ['A macaw is a big, bright parrot.', 'Its strong beak can crack hard nuts.', 'Macaws eat nuts and fruit.'],
  fox: [
    'A fox has a big, bushy tail to keep it warm.',
    'Foxes can hear a mouse under the ground.',
    'A baby fox is called a cub.',
  ],
  jaguar: [
    'A jaguar’s spots help it hide in the forest.',
    'Jaguars are very good swimmers.',
    'The jaguar is the biggest cat in South America.',
  ],
  turtle: [
    'Turtles live in the sea, but they breathe air like you.',
    'Green turtles eat sea grass.',
    'A turtle lays her eggs in the sand.',
  ],
});
// The nature hut: little creatures and plants, with the pictures from Fact Finder.
export const NATURE = Object.freeze(
  [
    ['ant', 'Ant', 'An ant has six legs, and it can carry things much heavier than itself.'],
    ['bee', 'Bee', 'Bees visit flowers and make honey.'],
    ['butterfly', 'Butterfly', 'A butterfly starts life as a caterpillar.'],
    ['ladybird', 'Ladybird', 'A ladybird is a little beetle. It hides its wings under its spots.'],
    ['spider', 'Spider', 'A spider has eight legs.'],
    ['snail', 'Snail', 'A snail carries its home on its back.'],
    ['earthworm', 'Worm', 'Worms make the soil good for plants.'],
    ['frog', 'Frog', 'A frog starts life as a tadpole.'],
    ['duck', 'Duck', 'A duck has feathers that keep it dry.'],
    ['dolphin', 'Dolphin', 'A dolphin is not a fish. It comes up to breathe air.'],
    ['jellyfish', 'Jellyfish', 'A jellyfish has no bones and no brain.'],
    ['shark', 'Shark', 'A shark is a fish. It has no bones at all!'],
    ['seedling', 'Seedling', 'A seedling is a baby plant. It grows towards the light.'],
    ['leaf', 'Leaf', 'A leaf uses sunlight to make food for the plant.'],
    ['tree', 'Tree', 'A tree drinks water with its roots.'],
    ['tulip', 'Tulip', 'A tulip grows from a bulb in the ground.'],
  ].map(([id, name, fact]) => Object.freeze({ id, name, fact })),
);

const each = (make) => ORDER.map(make);
export const PARK_LINES = Object.freeze([
  ...new Set([
    ...Object.values(SAY),
    ...NUMBER.slice(1),
    ...each(arriving),
    ...each(askGround),
    ...Object.keys(GROUND_WORD).map(groundSaid),
    ...Array.from({ length: FENCE - 1 }, (_, i) => askFence(i + 1)),
    ...each(askFood),
    ...each(foodSaid),
    ...Array.from({ length: 10 }, (_, i) => give(i + 3)),
    ...[
      [2, 2],
      [2, 3],
      [2, 4],
      [3, 2],
      [3, 3],
    ].map(([a, b]) => askShare(a, b)),
    ...each(askCount),
    ...each(askWash),
    ...Object.values(FACT).flat(),
    ...NATURE.map(({ fact }) => fact),
  ]),
]);
