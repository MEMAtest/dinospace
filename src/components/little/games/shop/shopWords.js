import { JOB_LINES } from './jobs/jobWords.js';
import { GOODS } from './shopPlan.js';

// What every button and every part of the shop is called, what it does and
// why. The word shows under the picture; the line is read aloud, and is shown
// only when somebody asks for help with the question mark.
export const TELL = Object.freeze({
  order: { word: 'Order', line: 'This shows what your customer wants. Tap it to hear it again.' },
  goods: { word: 'Shelf', line: 'These are the things you sell. Drag one to the bag, or just tap it.' },
  bag: { word: 'Bag', line: 'The shopping goes in this bag, so your customer can take it home.' },
  till: { word: 'Till', line: 'This is the till. It keeps the money safe.' },
  match: { word: 'Match', line: 'Fill every shape with its coin, so everything is paid for.' },
  count: { word: 'Count', line: 'This counts your coins. Fill it up to the very end.' },
  coins: { word: 'Coins', line: 'These are the coins. Tap one, or drag it up to pay.' },
  undo: { word: 'Undo', line: 'This takes the last coin back, if you change your mind.' },
  day: { word: 'Today', line: 'This is your day in the shop. Do it all to choose something new!' },
  shops: { word: 'Shops', line: 'This opens your shops, so you can play in a different one.' },
  job: { word: 'Job', line: 'This is a job for you. Tap it to hear it again.' },
  help: { word: 'Help', line: 'What does everything do? Tap a picture and I will tell you.' },
  sound: { word: 'Sound', line: 'This turns the sound on, or off when you want quiet.' },
});

// What the shopkeeper is asked to do. Each is said the first few times only.
export const SAY = Object.freeze({
  open: 'Your shop is open! Look in the bubble and find what your customer wants.',
  coin: 'Now the money! One coin for each thing.',
  shape: 'Which coin fits the shape?',
  pay: 'Read the price. Which coins make it?',
  add: 'Two things! How much is that altogether?',
  cheaper: 'I would like the one that costs less.',
  afford: 'This is all my money. What can I buy?',
  change: 'I gave you too much! Count up to find my change.',
  notThat: 'Not that one. Look in the bubble!',
  notFit: 'That coin does not fit. Look at the shape.',
  tooMuch: 'That is a bit too much. Look what is still needed.',
  tooDear: 'I do not have enough money for that one.',
  costsMore: 'That one costs more. Look at the price.',
  shiny: 'Try the shiny one!',
  bigger: 'You can use bigger coins too!',
  treat: 'The till is full! What shall we get for our shop?',
  arrive: 'Here comes the train with something new!',
  newDay: 'It is a new day. Your shop is open!',
  shops: 'Which shop shall we open?',
  locked: 'Serve more customers, and you can open this shop too.',
});
export const THANKS = Object.freeze(['Thank you!', 'That is just right!', 'Lovely, thank you!', 'Hooray! See you soon!']);
export const COUNT = Object.freeze(['One!', 'Two!', 'Three!', 'Four!', 'Five!']);
// Whole pounds and halves are said out loud as the coins go down, up to ten
// pounds. Anything between is shown only.
const NUMBERS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const poundsLine = (pence) => {
  if (pence === 50) return 'Fifty pence!';
  const pounds = Math.floor(pence / 100), left = pence % 100;
  if (!pounds || pounds > 10 || (left && left !== 50) || pence > 1000) return null;
  // On its own, "One pound!" is too short for the recorded voice to say cleanly.
  if (pence === 100) return 'That is one pound!';
  return left ? `${NUMBERS[pounds]} pounds fifty!`.replace('One pounds', 'One pound') : `${NUMBERS[pounds]} pound${pounds > 1 ? 's' : ''}!`;
};
export const POUNDS = Object.freeze(Array.from({ length: 20 }, (_, i) => poundsLine((i + 1) * 50)));

const NAMES = Object.freeze({
  apple: ['apple', 'apples'], banana: ['banana', 'bananas'], strawberry: ['strawberry', 'strawberries'], orange: ['orange', 'oranges'], grapes: ['bunch of grapes', 'bunches of grapes'], melon: ['melon', 'melons'],
  ball: ['ball', 'balls'], teddy: ['teddy', 'teddies'], car: ['car', 'cars'], duck: ['duck', 'ducks'], drum: ['drum', 'drums'], robot: ['robot', 'robots'],
  cupcake: ['cupcake', 'cupcakes'], loaf: ['loaf of bread', 'loaves of bread'], doughnut: ['doughnut', 'doughnuts'], biscuit: ['biscuit', 'biscuits'], pretzel: ['pretzel', 'pretzels'], cake: ['cake', 'cakes'],
  rocket: ['rocket', 'rockets'], planet: ['planet', 'planets'], star: ['star', 'stars'], saucer: ['flying saucer', 'flying saucers'], helmet: ['space helmet', 'space helmets'], alien: ['alien', 'aliens'],
  egg: ['dinosaur egg', 'dinosaur eggs'], bone: ['bone', 'bones'], dinosaur: ['toy dinosaur', 'toy dinosaurs'], fossil: ['fossil', 'fossils'], leaf: ['leaf', 'leaves'], volcano: ['volcano', 'volcanoes'],
  cone: ['ice cream', 'ice creams'], lolly: ['ice lolly', 'ice lollies'], shake: ['milkshake', 'milkshakes'], jelly: ['wobbly jelly', 'wobbly jellies'], waffle: ['waffle', 'waffles'], sundae: ['big sundae', 'big sundaes'],
  sunflower: ['sunflower', 'sunflowers'], cactus: ['cactus', 'cactus plants'], can: ['watering can', 'watering cans'], tulip: ['tulip', 'tulips'], windmill: ['toy windmill', 'toy windmills'], gnome: ['garden gnome', 'garden gnomes'],
});
const big = (text) => text[0].toUpperCase() + text.slice(1);
export const goodName = (id) => big(NAMES[id][0]);
export const oneOf = (id) => `One ${NAMES[id][0]}, please!`;
export const someOf = (id) => `${big(NAMES[id][1])}, please!`;
export const SHOP_NAMES = Object.freeze({ fruit: 'Fruit shop', toys: 'Toy shop', bakery: 'Bakery', space: 'Space shop', dino: 'Dinosaur shop', ices: 'Ice cream shop', garden: 'Garden shop' });
export const DECOR_NAMES = Object.freeze({ bunting: 'Flags', plant: 'Plant', lamps: 'Lights', balloons: 'Balloons', clock: 'Clock', fish: 'Fish' });

// Pots of paint, in the order of PAINT_POTS. Seen on their cards, not spoken.
export const PAINT_NAMES = Object.freeze(['First', 'Blue', 'Lilac', 'Peach', 'Mint', 'Pink']);

// What a customer says. Two short sentences play as two recordings, so three
// apples needs "Three!" and "Apples, please!" rather than a line of its own.
export function asks(customer) {
  const { kind, wants } = customer;
  if (kind === 'match') return wants.length === 1 ? oneOf(wants[0]) : `${COUNT[wants.length - 1]} ${someOf(wants[0])}`;
  if (kind === 'cheaper' || kind === 'afford') return SAY[kind];
  return wants.map(oneOf).join(' ');
}

const goods = Object.values(GOODS).flat();
export const SHOP_LINES = Object.freeze([...new Set([
  ...Object.values(TELL).map(({ line }) => line), ...Object.values(SAY), ...THANKS, ...COUNT, ...POUNDS,
  ...goods.map(oneOf), ...goods.map(someOf), ...Object.values(SHOP_NAMES).map((name) => `${name}!`), ...JOB_LINES,
])]);
// Long enough to hear a line before moving on.
export const sayTime = (line) => 900 + line.split(/\s+/).length * 285;
