// The painted stickers of the Art Studio: [picture, how it moves when it wakes up, which way it looks].
// Ways of moving are explained in components/games/art/artLands.js.
const LIST = [
  ['star', 'hop', 0], ['dog', 'hop', 0], ['fox', 'hop', 0], ['isolated-monkey', 'hop', 0], ['isolated-frog', 'hop', 0], ['duck', 'walk', 1],
  ['garden-butterfly', 'flutter', 0], ['garden-bee', 'fly', 1], ['garden-ladybird', 'walk', 1], ['garden-snail', 'walk', 1], ['garden-caterpillar', 'walk', 1],
  ['dolphin', 'swim', 1], ['shark', 'swim', -1], ['whale', 'swim', -1], ['ocean-fish', 'swim', -1], ['turtle', 'swim', 1], ['jellyfish', 'float', 0], ['crab', 'hop', 0],
  ['racing-car', 'drive', 1], ['tractor', 'drive', 1], ['steam-train', 'drive', 1], ['bus', 'drive', 1], ['bicycle', 'drive', 1],
  ['aeroplane', 'fly', 1], ['helicopter', 'fly', -1], ['flying-saucer', 'float', 0], ['astronaut-amari', 'float', 0], ['alien', 'float', 0],
  ['shooting-star', 'fly', -1], ['ringed-planet', 'float', 0], ['party-balloon', 'float', 0], ['sun-face', 'float', 0],
  ['tree', 'sway', 0], ['tulip', 'sway', 0], ['mushroom', 'hop', 0], ['volcano', 'sway', 0],
  ['party-cake', 'hop', 0], ['cupcake', 'hop', 0], ['doughnut', 'hop', 0], ['lolly', 'sway', 0], ['strawberry', 'hop', 0], ['watermelon', 'hop', 0], ['apple', 'hop', 0], ['pizza', 'hop', 0],
];
export const PIC = 'pic-';
export const STICKERS = Object.freeze(LIST.map(([name, move, looks]) => Object.freeze({ id: PIC + name, name, move, looks })));
const BY_ID = new Map(STICKERS.map((one) => [one.id, one]));
export const stickerOf = (id) => BY_ID.get(id) ?? null;
export const isSticker = (id) => BY_ID.has(id);
// Half the width of a sticker on the paper, in the units of the paper.
export const STICKER_HALF = 72;
