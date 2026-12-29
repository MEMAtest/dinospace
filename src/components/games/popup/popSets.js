// The places in the pop-up books. `cut` is the card in the middle, `back` is painted on the sky, `props` stand on the page:
// [model, x, z, height, turn, height above the page]. The middle stays clear for the story.
import { withPens } from './popPaint.js';

const light = (q, mood) => {
  if (mood === 'night') q.crescent();
  else if (mood === 'day' || mood === 'sunset') q.sun();
};
const dim = (q, day, dark) => (q.night ? dark : day);
export const SETS = Object.freeze({
  castle: {
    land: {
      base: '#86d162',
      spots: ['#9bdd76', '#74c354'],
      ways: [
        [
          '#f3dfae',
          1.5,
          [
            [0.6, 4.6],
            [0.2, 2.4],
            [1, 0.4],
            [2.6, -2.2],
          ],
        ],
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      q.hills(1.9, 0.35, dim(q, '#8fd6a0', '#4e58b0'), 2);
    }),
    cut(q) {
      q.hills(1.15, 0.2, dim(q, '#66bd62', '#35528f'), 4);
      for (const [x, s] of [
        [-6, 1.2],
        [-4.9, 0.9],
        [-0.9, 0.9],
        [5.9, 1.3],
      ])
        q.tree(x, 0.9, s, dim(q, '#3fa65a', '#2c4f86'));
    },
    props: [
      ['castle', 3.4, -2.5, 3.9, -0.25],
      ['oak', -5.5, -2.3, 2.6],
      ['bush', -3.4, -2.6, 0.9],
      ['bush', -6, 1.9, 0.8],
      ['oak', 6.1, 0.2, 2],
    ],
  },
  meadow: {
    land: { base: '#8bd964', spots: ['#a2e47c', '#79cb55'], ponds: [[-4.6, 3, 1.3, 0.55, '#5fc4f2']] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.hills(1.9, 0.4, dim(q, '#a4e39a', '#4b56b4'), 1);
    }),
    cut(q) {
      q.hills(1.1, 0.25, dim(q, '#6fca62', '#33559a'), 3);
      q.house(4.4, 1.1, 1.3, 0.8, dim(q, '#fff0d2', '#7f86c9'), dim(q, '#ff7a59', '#54408f'));
      for (const [x, s] of [
        [-5.8, 1.2],
        [-3.9, 0.9],
        [2.6, 0.8],
        [6.1, 1],
      ])
        q.tree(x, 0.95, s, dim(q, '#45ad58', '#2b5088'));
    },
    props: [
      ['oak', -5.6, -2.2, 2.9],
      ['toadhouse', 5.5, -2.1, 2],
      ['bush', -2.6, -2.8, 0.9],
      ['bush', 2.4, -2.9, 1],
      ['toad', 6.2, 1.8, 0.8],
    ],
  },
  jungle: {
    land: {
      base: '#57b84f',
      spots: ['#6bc85c', '#48a545'],
      ways: [
        [
          '#e2c98d',
          1.3,
          [
            [-1, 4.6],
            [-0.4, 2.2],
            [0.6, 0],
            [0.2, -4.4],
          ],
        ],
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      q.peak(-3.4, 2.4, 3.1, dim(q, '#8fa3b8', '#4b4f9c'), dim(q, '#ff9d5c', '#d0704c'));
      q.hills(2, 0.4, dim(q, '#7fd08a', '#3f5aa6'), 2);
    }),
    cut(q) {
      q.hills(1.2, 0.3, dim(q, '#2f9a55', '#25497f'), 5);
      for (const [x, s] of [
        [-6, 1.4],
        [-4.6, 1],
        [-2, 0.8],
        [2.6, 1],
        [4.6, 1.3],
        [6.1, 1.1],
      ])
        q.tree(x, 1, s, dim(q, x > 0 ? '#28864a' : '#39a95c', '#214776'), '#6b4a34');
    },
    props: [
      ['kapok', -5.6, -2.3, 3.6],
      ['bigleaf', 5.6, -2.1, 2.1],
      ['fern', -6.2, 1.8, 1.1],
      ['palm', 3.5, -2.8, 3.1],
      ['bloom', -2.9, -2.9, 1.1],
      ['fern', 6.2, 2.1, 1.1],
    ],
  },
  pond: {
    land: {
      base: '#7fd06a',
      spots: ['#97de80', '#6cc059'],
      ponds: [
        [0.3, 1.2, 5.6, 1.9, '#4fbdf0'],
        [-0.7, 1.6, 0.8, 0.32, '#4fae5a'],
        [1.3, 0.9, 0.8, 0.32, '#4fae5a'],
        [3.3, 1.6, 0.8, 0.32, '#4fae5a'],
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      q.hills(1.8, 0.35, dim(q, '#9fdfa6', '#4653ae'), 4);
    }),
    cut(q) {
      q.hills(1, 0.22, dim(q, '#5dbd69', '#305393'), 6);
      for (const [x, s] of [
        [-6, 1.3],
        [-4.4, 0.9],
        [0.2, 0.7],
        [4.4, 1],
        [6, 1.2],
      ])
        q.tree(x, 0.8, s, dim(q, '#3aa260', '#294d85'));
    },
    props: [
      ['willow', -5.5, -2.3, 3.2],
      ['reeds', 5.8, -0.9, 1.5],
      ['toad', 2.6, -2.8, 1],
      ['reeds', -6, 2.6, 1.2],
    ],
  },
  farm: {
    land: {
      base: '#97d95f',
      spots: ['#aae678', '#85ca50'],
      ways: [
        [
          '#edd6a0',
          1.4,
          [
            [-2, 4.6],
            [-1.6, 2],
            [-3.4, -1.2],
          ],
        ],
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      q.hills(1.9, 0.3, dim(q, '#ffe08a', '#5a59ab'), 3);
    }),
    cut(q) {
      q.hills(1.1, 0.2, dim(q, '#7bcb5c', '#345790'), 2);
      for (let i = 0; i < 5; i += 1) q.disc(0.4 + i * 0.75, 1.1, 0.24, dim(q, '#f2c14b', '#7c6a8f'));
      for (const [x, s] of [
        [-6.1, 1.1],
        [-1.5, 0.8],
        [5.9, 1.2],
      ])
        q.tree(x, 0.9, s, dim(q, '#45ad58', '#2b5088'));
    },
    props: [
      ['barn', -4.7, -2.4, 3, 0.3],
      ['windmill', 5.4, -2.4, 3.6, -0.3],
      ['bush', 2.4, -2.9, 0.9],
      ['bush', -6.2, 2.5, 0.8],
    ],
  },
  sea: {
    land: { base: '#ffe2a2', spots: ['#ffedbf', '#f7d48b'], ponds: [[0, -3.6, 8, 1.5, '#45c3ec']] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.sea(2.2, dim(q, ['#5fd0f2', '#37b4e4', '#1f97d3'], ['#3a55b5', '#2f449e', '#263989']));
      q.p.fillStyle = '#ffffff';
      q.p.beginPath();
      q.p.moveTo(-1.7, 2.1);
      q.p.lineTo(-1.7, 3.2);
      q.p.lineTo(-0.9, 2.1);
      q.p.fill();
      q.p.fillStyle = '#ff5d6c';
      q.p.fillRect(-2.2, 1.9, 1.5, 0.22);
    }),
    cut(q) {
      q.sea(0.9, dim(q, ['#8fe4fb', '#45c3ec'], ['#4b66c4', '#35499f']));
      q.palm(-5.6, 0.5, 1.4, 0.3);
      q.palm(-6.2, 0.4, 1.1, -0.2);
    },
    props: [
      ['palm', -5.6, -1.6, 3.2],
      ['lighthouse', 5.4, -2.4, 3.9],
      ['shell', -6, 2.6, 0.7],
      ['starfish', 5.9, 2.9, 0.4],
    ],
  },
  ocean: {
    land: { base: '#3fb8ea', spots: ['#62cbf2', '#2fa4da', '#8adcf8'] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.sea(2, dim(q, ['#6fd6f5', '#3fbce8'], ['#3a55b5', '#2f449e']));
    }),
    cut(q) {
      q.sea(1.15, dim(q, ['#7adcf7', '#38b3e2', '#1f97d3'], ['#4b66c4', '#35499f', '#263989']));
    },
    props: [
      ['coral', -5.7, -1.6, 1.4],
      ['fancoral', 5.7, -1.8, 1.5],
      ['clownfish', -5.6, 2.4, 0.7, 0, 0.3],
      ['bluefish', 5.6, 2.2, 0.7, 2.6, 0.3],
    ],
  },
  island: {
    land: {
      base: '#45c3ec',
      spots: ['#6ad3f3'],
      ponds: [
        [0, 0.4, 6.3, 3.4, '#ffe2a2'],
        [0, 0, 3, 1.2, '#ffeec4'],
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      q.sea(2, dim(q, ['#6fd6f5', '#3fbce8'], ['#3a55b5', '#2f449e']));
      q.peak(-3.6, 1.8, 3.1, dim(q, '#6bbf74', '#3f5a9c'), null);
    }),
    cut(q) {
      q.sea(0.9, dim(q, ['#8fe4fb', '#45c3ec'], ['#4b66c4', '#35499f']));
      q.hills(1, 0.16, dim(q, '#59bd62', '#34588e'), 3, 4.4);
      for (const [x, s, l] of [
        [-3.6, 1.3, 0.4],
        [-2.4, 1, -0.3],
        [2.6, 1.2, -0.4],
        [3.8, 1.4, 0.3],
      ])
        q.palm(x, 0.8, s, l);
    },
    props: [
      ['palm', -4.6, -1.4, 3.4],
      ['palm', 4.7, -1.7, 3],
      ['shell', -4.7, 2.5, 0.7],
      ['bush', 1.9, -2.3, 0.9],
    ],
  },
  snow: {
    snowy: true,
    land: { base: '#f3f9ff', spots: ['#ffffff', '#dfeefc'], ponds: [[4.4, 3.2, 1.6, 0.6, '#b9e4fb']] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.peak(-4.4, 2.4, 3.9, dim(q, '#9fb9dc', '#5562b2'));
      q.peak(-1.6, 2, 3.1, dim(q, '#b3c9e6', '#4a57a6'));
      q.peak(3.4, 2.6, 3.7, dim(q, '#a8c0e0', '#505db0'));
    }),
    cut(q) {
      q.hills(1.1, 0.22, dim(q, '#ffffff', '#93a5e0'), 2);
      for (const [x, s] of [
        [-6, 1.2],
        [-4.8, 0.9],
        [-0.6, 0.8],
        [2.2, 1],
        [5.9, 1.3],
      ])
        q.pine(x, 1, s, dim(q, '#3f9d78', '#2f5a8c'), true);
    },
    props: [
      ['pine', -5.7, -2.2, 3],
      ['igloo', 4.9, -2.1, 1.7],
      ['snowheap', -3.2, -2.8, 0.8],
      ['pine', 6.3, 0.9, 2],
      ['snowrock', -6.1, 2.3, 0.7],
    ],
  },
  ice: {
    snowy: true,
    land: { base: '#8fd6f7', spots: ['#aee4fb'], ponds: [[0, 0.6, 6.4, 3.3, '#f6fbff']] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.sea(1.9, ['#8ad8f8', '#5cc0ee']);
      q.peak(-4.4, 1.7, 3, '#e4f3ff');
      q.peak(3.2, 2, 3.4, '#d3eafd');
    }),
    cut(q) {
      q.sea(0.8, ['#a5e4fb', '#66c8f0']);
      q.peak(-5.4, 1.2, 2.2, '#f2faff', null);
      q.peak(-4.1, 0.9, 1.5, '#dff0fd', null);
      q.peak(5.3, 1.3, 2.4, '#eaf6ff', null);
    },
    props: [
      ['igloo', 4.9, -1.8, 2],
      ['iceberg', -5.2, -2, 2],
      ['iceship', 1.2, -2.9, 2.2],
      ['snowheap', -5.9, 2.4, 0.6],
    ],
  },
  moon: {
    land: {
      base: '#c9cce2',
      spots: ['#dadded', '#b8bcd6'],
      ponds: [
        [-4.4, 2.8, 1.1, 0.45, '#a3a8c8'],
        [2, 3.2, 0.8, 0.32, '#a3a8c8'],
        [5.2, 2.2, 1, 0.4, '#a3a8c8'],
        [-0.6, -0.8, 1.3, 0.4, '#b3b8d3'],
      ],
      plain: true,
    },
    back: withPens((q) => {
      q.disc(-3.7, 4.2, 1.15, '#3f93f0');
      q.disc(-4, 4.6, 0.5, '#58c264');
      q.disc(-3.2, 3.8, 0.42, '#58c264');
      q.p.strokeStyle = '#ffcf7a';
      q.p.lineWidth = 0.16;
      q.p.beginPath();
      q.p.ellipse(3.9, 4.4, 1.3, 0.35, 0.3, 0, Math.PI * 2);
      q.p.stroke();
      q.disc(3.9, 4.4, 0.72, '#ff9d6b');
    }),
    cut(q) {
      q.hills(1.1, 0.3, '#a9aecb', 2);
      q.hills(0.7, 0.2, '#bfc3db', 5);
      for (const [x, y, r] of [
        [-4.6, 0.5, 0.34],
        [-1.4, 0.4, 0.24],
        [2.8, 0.5, 0.36],
        [5.2, 0.4, 0.24],
      ])
        q.disc(x, y, r, '#9298bb');
    },
    props: [
      ['rocket', 5.6, -2, 3.2],
      ['moonrock', -5.5, -2, 1.3],
      ['moonrock', -2.6, -2.8, 0.9],
      ['moonrock', 6.1, 1.6, 0.7],
    ],
  },
  sky: {
    land: { base: '#7fa8ee', spots: ['#a9c6f7', '#93b7f3', '#c6daff'] },
    back: withPens((q, mood) => {
      light(q, mood);
      q.disc(-4, 2.6, 1, dim(q, '#ffffffc0', '#8f93e0'));
      q.disc(-2.8, 2.4, 1.2, dim(q, '#ffffffc0', '#8f93e0'));
      q.disc(2.6, 2.4, 1.1, dim(q, '#ffffffc0', '#8f93e0'));
      q.disc(4, 2.7, 1.2, dim(q, '#ffffffc0', '#8f93e0'));
    }),
    cut(q) {
      const c = dim(q, '#ffffff', '#b9bdf5');
      for (let i = 0; i < 11; i += 1) q.disc(-6 + i * 1.2, 0.55 + (i % 3) * 0.2, 0.95, c);
    },
    props: [
      ['cloud', -5.4, -2.2, 1.3],
      ['cloud', 5.3, -2, 1.5],
      ['cloud', 6, 2.4, 0.9],
      ['cloud', -5.7, 2.6, 0.9],
    ],
  },
  city: {
    land: {
      base: '#c3cad9',
      spots: ['#d0d6e2', '#b6bed0'],
      ways: [
        [
          '#6b7490',
          2.3,
          [
            [-8, 0.5],
            [8, 0.5],
          ],
        ],
        ...[-6, -4, -2, 0, 2, 4, 6].map((x) => [
          '#ffffff',
          0.12,
          [
            [x - 0.4, 0.5],
            [x + 0.4, 0.5],
          ],
        ]),
      ],
    },
    back: withPens((q, mood) => {
      light(q, mood);
      ['#a9b7e8', '#c3b4ea', '#9fc7ea', '#b7c1ee', '#c9b8e6', '#a4c4ea'].forEach((c, i) =>
        q.house(-5.3 + i * 2.1, 0, 1.6, 2.7 + (i % 3) * 0.6, dim(q, c, '#4a529f'), null),
      );
    }),
    cut(q) {
      ['#ff9f6b', '#6fb7ff', '#ffd15c', '#a78bfa', '#7ddb9a', '#ff8fb3', '#6fb7ff'].forEach((c, i) =>
        q.house(-5.9 + i * 1.95, 0, 1.7, 1.5 + ((i * 2) % 3) * 0.45, dim(q, c, '#5a5fae'), i % 2 ? '#e4574f' : null),
      );
    },
    props: [
      ['clocktower', -5.5, -2.3, 3.9],
      ['phonebox', 5.9, -1.7, 1.9],
      ['stall', 3, -2.5, 1.9],
      ['bush', -2.9, -2.6, 0.9],
    ],
  },
});
