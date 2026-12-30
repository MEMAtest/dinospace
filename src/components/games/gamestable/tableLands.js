// The five lands of Sudoku and Tic-Tac-Toe: what stands on the board there, who plays against him, and the rules. No pictures here.
export const LANDS = Object.freeze([
  {
    id: 'clouds',
    name: 'Cloud land',
    icon: '/art/things/cloud.webp',
    row: { size: 3, need: 3, mine: 'rocket', other: 'dino', rival: 'dinosaur', name: 'Dino' },
    toys: ['duck', 'rocket', 'frog', 'heart', 'ball', 'bus'],
    cover: 'hid-cloud',
  },
  {
    id: 'jungle',
    name: 'Jungle',
    icon: '/art/story/place-jungle.webp',
    row: { size: 3, need: 3, mine: 'frog', other: 'bananas', rival: 'munkiboy', name: 'Monkey' },
    toys: ['frog', 'parrot', 'bananas', 'elly', 'daisy', 'munki'],
    cover: 'hid-bush',
  },
  {
    // A bigger board. There is a good answer to everything if he begins, so here he always does.
    id: 'beach',
    name: 'Beach',
    icon: '/art/story/place-sea.webp',
    row: { size: 4, need: 3, mine: 'bucket', other: 'seastar', rival: 'crabby', name: 'Crab', begins: true },
    toys: ['seastar', 'bucket', 'bluewhale', 'scallop', 'stripefish', 'crabby'],
    cover: 'hid-sand',
  },
  {
    // Everybody has three pieces. When the fourth comes, the oldest one melts.
    id: 'snow',
    name: 'Snow land',
    icon: '/art/story/place-snow.webp',
    row: { size: 3, need: 3, keep: 3, mine: 'present', other: 'emperor', rival: 'emperor', name: 'Penguin' },
    toys: ['emperor', 'present', 'snowman', 'foxy', 'bell', 'mitten'],
    cover: 'hid-snow',
  },
  {
    id: 'moon',
    name: 'Moon',
    icon: '/art/story/place-moon.webp',
    row: { size: 5, need: 4, mine: 'star', other: 'ringplanet', rival: 'alien', name: 'Alien' },
    toys: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'],
    cover: 'hid-rock',
  },
]);
export const STARS = 3; // so many stars open the next land
export const MISSIONS = Object.freeze(['fill', 'hide', 'wrong']);
