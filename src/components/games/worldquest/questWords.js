import { COUNT } from '../../little/games/shop/shopWords.js';

// Everything the crew says. Short, spoken, and true.
export const SAY = Object.freeze({
  hello: 'Welcome aboard, explorers! Somebody needs our help.',
  globe: 'Where shall we go? Tap a picture on the globe!',
  go: 'Explorers, let’s go!',
  passport: 'This is your passport. Every mission gives you a stamp.',
  museum: 'This is your museum. Tap something to learn about it!',
  empty: 'Finish a mission, and it will come to live here.',
  drive: 'Touch where you want to go, and hold your finger there.',
  another: 'Have another look.',
  shiny: 'Try the shiny one!',
  remember: 'Do you remember this one?',
  report: 'Mission complete! Here is what we found out.',
  stamp: 'A new stamp for your passport!',
  quiz: 'Quiz time! Which topic shall we play?',
  leave: 'That one lives here. Let’s leave it in the sea.',
  oldest: 'Which one is the oldest? Tap it first.',
  notOldest: 'Not yet. Something else is older.',
  pip: 'Pip has a question.',
});
export const SEAS = Object.freeze({ indian: 'We are in the Indian Ocean.', southern: 'We are in the Southern Ocean. It is icy cold!', atlantic: 'We are in the Atlantic Ocean.', pacific: 'We are in the Pacific Ocean. It is the biggest ocean!' });
export const LANDS = Object.freeze({ savanna: 'We are in Kenya, in Africa. This is the savanna.', egypt: 'We are in Egypt, in Africa. This is the desert.' });
export const NUMBERS = Object.freeze([...COUNT, 'Six!', 'Seven!', 'Eight!']);

// `call` is the alarm, `steps` is what to do, `done` is said when it is done,
// and `facts` go in the report. The first fact is the one the museum tells.
export const TALK = Object.freeze({
  turtle: { title: 'Turtle rescue', call: 'A turtle is caught in a net!',
    steps: ['The sonar arrows show the way. Find the turtle!', 'Slide your finger over the net to pull it off.', 'Turtles need air! Lead the turtle up to the top.', 'She is hungry. What does a green turtle eat?', null],
    done: ['There she is! Poor turtle.', 'Hooray! She is free.', 'She takes a big breath of air.', 'Yum! Green turtles eat sea grass.', null],
    facts: ['Turtles live in the sea, but they breathe air like you.', 'Green turtles eat sea grass.', 'Old nets can hurt animals, so we take them away.'] },
  whale: { title: 'Lost baby whale', call: 'A baby whale has lost her mum!',
    steps: ['Follow the arrows to find the baby whale.', 'She is thirsty. What does a baby whale drink?', 'Her mum is singing! Lead her to the song.', null],
    done: ['We found her!', 'Yes! Baby whales drink milk from their mum.', 'Mum and baby are together again!', null],
    facts: ['A whale is a mammal, not a fish.', 'Baby whales drink their mum’s milk.', 'Whales sing, and the song travels a very long way.'] },
  crab: { title: 'A home for a crab', call: 'A crab has grown too big for his shell!',
    steps: ['Follow the arrows down to the crab.', 'He needs a new shell. Collect the empty shells!', 'One is too small and one is too big. Which one is just right?', null],
    done: ['Hello, little crab!', 'We have three shells.', 'It is a perfect fit!', null],
    facts: ['A hermit crab lives inside an empty shell.', 'When he grows, he looks for a bigger one.', 'So we leave empty shells on the beach.'] },
  deep: { title: 'Lights in the deep', call: 'Our deep sea lamp has gone out!',
    steps: ['Dive down deep and find the lamp.', 'Tap the lamp to charge it up!', 'Something is glowing in the dark! Go and take its photo.', null],
    done: ['Here it is. It is very dark down here.', 'The lamp is working!', 'What wonderful photos!', null],
    facts: ['Sunlight cannot reach the deep sea, so it is always dark.', 'Some deep sea animals make their own light.', 'An anglerfish has a little light on her head.'] },
  reef: { title: 'Clean the reef', call: 'There is rubbish on the coral reef!',
    steps: ['Pick up the rubbish, but leave the animals.', 'Somebody is lost. Follow the arrows to the clownfish.', 'Take him home to his anemone. It is pink and wavy!', null],
    done: ['The reef is clean!', 'It is a clownfish!', 'He is safe at home.', null],
    facts: ['Coral is not a rock. It is made by tiny animals.', 'A clownfish hides in an anemone to stay safe.', 'Rubbish hurts the reef, so we put it in the bin.'] },
  elephant: { title: 'Lost baby elephant', call: 'A baby elephant is lost and stuck in mud!',
    steps: ['Elephant feet are big and round. Follow the round footprints!', 'He is covered in mud. Rub it all off!', 'Now lead him back to his mum.', null],
    done: ['We found the baby elephant!', 'All clean!', 'Mum gives him a big trunk hug.', null],
    facts: ['An elephant picks things up with its trunk.', 'Elephants live in families, and they look after each other.', 'An elephant’s footprint is big and round.'] },
  giraffe: { title: 'Hungry giraffe', call: 'The wind blew the leaves away, and a giraffe is hungry!',
    steps: ['Drive over the leafy branches to pick them up.', 'A giraffe’s foot has two long toes. Follow those footprints!', 'What does a giraffe like to eat?', null],
    done: ['That is plenty!', 'Hello up there!', 'Crunch! Giraffes eat leaves from tall trees.', null],
    facts: ['The giraffe is the tallest animal in the world.', 'A long neck helps it reach leaves in tall trees.', 'Animals that only eat plants are called herbivores.'] },
  lion: { title: 'Lion cub’s sore paw', call: 'A lion cub has thorns in his fur!',
    steps: ['A lion’s paw has four toes. Follow the paw prints!', 'Gently pull out all of the thorns.', 'He was very brave! What does a lion eat?', 'Now lead him home to his mum.', null],
    done: ['There is the little cub.', 'All better!', 'Yes! Lions eat meat.', 'Mum is so happy to see him.', null],
    facts: ['Lions eat meat. They are carnivores.', 'A baby lion is called a cub.', 'A lion family is called a pride.'] },
  zebra: { title: 'The dry waterhole', call: 'The waterhole is dry, and the zebras are thirsty!',
    steps: ['Follow the arrows to the waterhole.', 'Rub away the dry earth!', 'Tap the pump to bring up the water!', 'Here they come! How many zebras can you see?', null],
    done: ['Oh dear, it is all dry.', 'I can see wet mud!', 'The waterhole is full!', 'That is right!', null],
    facts: ['Every animal needs water to live.', 'Every zebra has its own pattern of stripes.', 'Animals share the waterhole when it is dry.'] },
  ostrich: { title: 'The missing eggs', call: 'An ostrich has lost her eggs!',
    steps: ['An ostrich has two toes, one big and one small. Follow them!', 'Her eggs have rolled away. Go and collect them!', 'Now bring the eggs back to the nest.', null],
    done: ['There she is!', 'We have all of them!', 'The eggs are safe and warm.', null],
    facts: ['An ostrich is a bird, but it cannot fly.', 'It can run faster than a bicycle.', 'Ostrich eggs are the biggest eggs of any bird.'] },
  lamp: { title: 'The buried lamp', call: 'Something very old is hiding under the sand!',
    steps: ['Our finder is beeping! Follow the arrows.', 'Brush the sand away, very gently.', 'It is an oil lamp! What did people use it for?', 'Put the lights in order. Which one is the oldest?', null],
    done: ['Stop here! It is under this sand.', 'Look what we found!', 'Yes! It gave them light at night.', 'First oil lamps, then candles, then light bulbs.', null],
    facts: ['Long ago, people lit their homes with oil lamps.', 'Old things we dig up help us learn about the past.', 'Explorers brush gently, so nothing breaks.'] },
  camel: { title: 'The sandy camel', call: 'A camel is stuck after a sandstorm!',
    steps: ['A camel has wide feet with two toes. Follow the footprints!', 'He is covered in sand. Brush it off!', 'Lead him to the water, where his friends are.', null],
    done: ['We found him!', 'That feels better!', 'He is having a long drink.', null],
    facts: ['A camel’s hump is full of fat, not water.', 'Long eyelashes keep the sand out of its eyes.', 'Wide feet stop it sinking in the sand.'] },
  pot: { title: 'The broken pot', call: 'We found an old pot! But it is broken.',
    steps: ['Follow the arrows to the digging place.', 'Brush the sand away, very gently.', 'Mend the pot! Which piece fits the hole?', 'What did people keep in a big pot like this?', null],
    done: ['Here is the place!', 'It is a pot, but it is broken.', 'It is as good as new!', 'Yes! They had no taps, so they kept water in pots.', null],
    facts: ['Long ago, people made pots out of clay.', 'They kept water and food in them.', 'A museum mends old things, so we can all see them.'] },
  scroll: { title: 'The secret writing', call: 'We have found some secret writing!',
    steps: ['Follow the arrows to the digging place.', 'Brush the sand away, very gently.', 'It is old paper! What did they make it from?', 'Put them in order. Which one is the oldest?', null],
    done: ['Here is the place!', 'It is a scroll with picture writing!', 'Yes! It was made from reeds that grow by the river.', 'First scrolls, then books, then tablets.', null],
    facts: ['In Egypt long ago, people wrote with little pictures.', 'Their paper was made from reeds.', 'Reading old writing tells us how people lived.'] },
  toy: { title: 'The very old toy', call: 'There is a toy under the sand!',
    steps: ['Follow the arrows to the digging place.', 'Brush the sand away, very gently.', 'Put the toys in order. Which one is the oldest?', null],
    done: ['Here is the place!', 'It is a wooden horse on wheels!', 'First the wooden horse, then the teddy, then the robot.', null],
    facts: ['Children long ago played with toys, just like you.', 'Old toys were often made of wood or clay.', 'The past means the time before now.'] },
});

export const ASK = Object.freeze({
  air: ['Which one swims up to breathe air?', 'The turtle breathes air.'], mammal: ['Which one is a mammal?', 'The whale is a mammal.'], shell: ['Where does a hermit crab live?', 'He lives in an empty shell.'],
  dark: ['What do we need in the deep, dark sea?', 'We need a light.'], coral: ['Which one is alive?', 'The coral is alive!'], trunk: ['Who picks things up with a trunk?', 'The elephant does!'],
  tall: ['Who is the tallest animal in the world?', 'The giraffe is the tallest.'], meat: ['Who eats meat?', 'The lion eats meat.'], water: ['What does every animal need?', 'Every animal needs water.'],
  bird: ['Which one is a bird?', 'The ostrich is a bird.'], brush: ['What do we use to dig up old things gently?', 'We use a soft brush.'], desert: ['Who lives in the hot, dry desert?', 'The camel lives in the desert.'],
  clay: ['Which one is made of clay?', 'People made pots from clay.'], writing: ['Which one is the oldest?', 'The scroll is the oldest.'], past: ['Which toy is from long, long ago?', 'The wooden horse is from long ago.'],
});
// Said when he drives up to somebody else first.
export const MEET = Object.freeze({
  zebra: 'That is a zebra! A zebra’s foot is one hard hoof.', ostrich: 'That is an ostrich! An ostrich has two toes.', elephant: 'That is an elephant! Its feet are big and round.', giraffe: 'That is a giraffe! It has two long toes.',
  lion: 'That is a lion! A lion’s paw has four toes.', fennec: 'That is a fennec fox! Big ears help it stay cool.',
});
export const PHOTO = Object.freeze({ jelly: 'A glowing jellyfish!', angler: 'An anglerfish! She has her own little light.', squid: 'A firefly squid! It sparkles blue.' });

// One word under each picture. `use…` is what a thing was for.
export const WORD = Object.freeze({
  turtle: 'Turtle', whale: 'Whale', crab: 'Crab', hermit: 'Hermit crab', angler: 'Anglerfish', squid: 'Squid', jelly: 'Jellyfish', clownfish: 'Clownfish', bluefish: 'Fish', shell: 'Shell', shellS: 'Small', shellM: 'Medium', shellL: 'Big', seagrass: 'Sea grass', anemone: 'Anemone', coral: 'Coral',
  bottle: 'Bottle', can: 'Can', bag: 'Bag', milk: 'Milk', sealamp: 'Lamp', elephant: 'Elephant', calf: 'Baby elephant', giraffe: 'Giraffe', lion: 'Lion', cub: 'Lion cub', lioness: 'Lioness', zebra: 'Zebra', ostrich: 'Ostrich', camel: 'Camel', fennec: 'Fennec fox', leaves: 'Leaves', grass: 'Grass', meat: 'Meat', egg: 'Egg', nest: 'Nest', water: 'Water',
  oillamp: 'Oil lamp', candle: 'Candle', bulb: 'Light bulb', scroll: 'Scroll', book: 'Book', tablet: 'Tablet', toyhorse: 'Toy horse', teddy: 'Teddy', robot: 'Robot', pot: 'Pot', reeds: 'Reeds', brush: 'Brush', hammer: 'Hammer', digger: 'Digger', stone: 'Stone', hat: 'Hat', cupcake: 'Cake', ball: 'Ball',
  uselight: 'Light', useeat: 'Food', usewear: 'A hat', usewater: 'Water', usekick: 'A ball', round: 'Round piece', square: 'Square piece', three: 'Triangle piece', moon: 'Curved piece',
});
export const PICTURE = Object.freeze({ uselight: 'bulb', useeat: 'cupcake', usewear: 'hat', usewater: 'water', usekick: 'ball' });

// What each button is, for the question mark.
export const TELL = Object.freeze({
  crew: { word: 'Listen', line: 'This is the crew. Tap them to hear it again.' },
  steps: { word: 'Mission', line: 'This shows how much of the mission is done.' },
  drive: { word: 'Drive', line: 'Touch where you want to go, and hold your finger there.' },
  tray: { word: 'Choose', line: 'Drag a picture over, or just tap it.' },
  alarm: { word: 'Alarm', line: 'Somebody needs help! Tap here to go.' },
  passport: { word: 'Passport', line: 'Your passport keeps every stamp. Tap a stamp to do it again.' },
  museum: { word: 'Museum', line: 'Your museum keeps everything you found.' },
  quiz: { word: 'Quiz', line: 'This is a quick quiz about the world.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  sound: { word: 'Sound', line: 'This turns the sound on, or off when you want quiet.' },
});
export const PLACE_WORDS = Object.freeze({ ocean: { word: 'Ocean', line: 'The ocean! We will go in the submarine.' }, savanna: { word: 'Safari', line: 'The savanna! We will go in the safari truck.' }, egypt: { word: 'Egypt', line: 'Egypt! We will dig for things from long ago.' } });

const lines = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
export const QUEST_LINES = Object.freeze([...new Set([
  ...Object.values(SAY), ...Object.values(SEAS), ...Object.values(LANDS), ...NUMBERS,
  ...Object.values(TALK).flatMap(({ call, steps, done, facts }) => [call, ...lines(steps), ...lines(done), ...facts]),
  ...Object.values(ASK).flat(), ...Object.values(MEET), ...Object.values(PHOTO), ...Object.values(TELL).map(({ line }) => line), ...Object.values(PLACE_WORDS).map(({ line }) => line),
])]);
export const sayTime = (line) => 900 + line.split(/\s+/).length * 285;
