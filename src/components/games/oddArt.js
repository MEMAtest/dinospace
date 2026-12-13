// Pixel boundaries in the original 1254px illustrated sheet. Rows have different
// gutters, so equal sixths would clip the wheels, steam train and some shadows.
const rows = [
  ['apple pear plum carrot bus train', 0, 225, [0, 220, 425, 636, 825, 1047, 1254]],
  ['boat tulip hat sock coat plate', 226, 451, [0, 219, 417, 625, 823, 1038, 1254]],
  ['sun rain snow sandwich hammer saw', 452, 663, [0, 211, 419, 625, 832, 1038, 1254]],
  ['spanner balloon dolphin octopus turtle rabbit', 664, 875, [0, 207, 398, 613, 823, 1041, 1254]],
  ['bird fish kite ball bicycle car', 889, 1066, [0, 211, 415, 614, 787, 1027, 1254]],
  ['pushchair tiger zebra bee ladybird boot', 1067, 1254, [0, 211, 410, 619, 830, 1030, 1254]],
];
export const toyFrames = Object.fromEntries(
  rows.flatMap(([names, top, bottom, xs]) =>
    names.split(' ').map((name, i) => {
      const y = name === 'kite' ? 877 : name === 'zebra' ? 1070 : top;
      const end = name === 'balloon' ? 889 : name === 'kite' ? 1070 : bottom;
      return [name, [xs[i], y, xs[i + 1] - xs[i], end - y]];
    }),
  ),
);
