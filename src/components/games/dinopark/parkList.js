// The dinosaurs of Dino Park: what they eat, what their feet look like, and one thing to know about each.
const D = (food, print, fact) => Object.freeze({ food, print, fact });
export const PARK = Object.freeze({
  trike: D('plants', 'stubby', 'I had three horns on my head.'),
  brachio: D('plants', 'round', 'I ate leaves from the tops of the trees.'),
  trex: D('meat', 'claw', 'My teeth were as long as bananas!'),
  para: D('plants', 'blunt', 'I may have honked with my long crest.'),
  spino: D('fish', 'claw', 'I ate lots of fish.'),
  stego: D('plants', 'stubby', 'I had big plates on my back.'),
  ptero: D('fish', 'hand', 'I could fly! I am not really a dinosaur.'),
  raptor: D('meat', 'claw', 'I had feathers, like a bird.'),
  ankylo: D('plants', 'stubby', 'I had a big club on my tail.'),
  pachy: D('plants', 'blunt', 'The top of my head was very thick.'),
  babyrex: D('meat', 'claw', 'Young T-rexes were quick runners.'),
});
export const ORDER = Object.freeze(Object.keys(PARK));
export const FIRST = Object.freeze(['trike', 'brachio']);
export const FOODS = Object.freeze(['plants', 'meat', 'fish']);

// Footprints seen from above, toes to the front (up). Each is a list of ovals:
// [across, forward, half width, half length, turn].
export const PRINTS = Object.freeze({
  claw: [
    [0, -0.28, 0.24, 0.3, 0],
    [0, 0.42, 0.12, 0.5, 0],
    [-0.36, 0.2, 0.11, 0.46, 0.55],
    [0.36, 0.2, 0.11, 0.46, -0.55],
  ],
  blunt: [
    [0, -0.32, 0.34, 0.32, 0],
    [0, 0.36, 0.23, 0.36, 0],
    [-0.43, 0.1, 0.21, 0.32, 0.5],
    [0.43, 0.1, 0.21, 0.32, -0.5],
  ],
  round: [
    [0, -0.05, 0.62, 0.72, 0],
    [-0.36, 0.72, 0.12, 0.15, 0.4],
    [0, 0.82, 0.13, 0.16, 0],
    [0.36, 0.72, 0.12, 0.15, -0.4],
  ],
  stubby: [
    [0, -0.18, 0.48, 0.42, 0],
    [-0.5, 0.24, 0.15, 0.22, 0.6],
    [-0.19, 0.46, 0.15, 0.24, 0.2],
    [0.19, 0.46, 0.15, 0.24, -0.2],
    [0.5, 0.24, 0.15, 0.22, -0.6],
  ],
  hand: [
    [0, -0.5, 0.15, 0.42, 0],
    [-0.27, 0.3, 0.075, 0.46, 0.35],
    [-0.09, 0.42, 0.075, 0.5, 0.1],
    [0.09, 0.42, 0.075, 0.5, -0.1],
    [0.27, 0.3, 0.075, 0.46, -0.35],
  ],
});
export const PRINT_IDS = Object.freeze(Object.keys(PRINTS));

// The skeletons he can dig up, and the bones each one has.
export const BONES = Object.freeze(['body', 'tail', 'legs', 'arms', 'head']);
export const SKELETONS = Object.freeze(['trex', 'trike', 'stego', 'brachio']);
