// The missions in Australia, China and the North Pole. The steps are the same
// as in questPlan.js.
export const FAR_PLACES = {
  australia: { id: 'australia', ride: 'rover', name: 'Australia', half: [27, 13], start: [-17, 5] },
  china: { id: 'china', ride: 'dragoncar', name: 'China', half: [27, 13], start: [-17, 5] },
  arctic: { id: 'arctic', ride: 'snowdasher', name: 'North Pole', half: [27, 13], start: [-17, 5] },
};
export const FAR_MISSIONS = [
  // ---- Australia ----------------------------------------------------------------
  {
    id: 'roo',
    place: 'australia',
    who: 'joey',
    pin: [-24, 121],
    steps: [
      {
        do: 'find',
        who: 'joey',
        tracks: 'roo',
        at: [
          [9, -6],
          [8, 7],
          [4, 8],
        ],
        others: [
          ['wombat', [10, 6], [5, -8], [11, -4]],
          ['koala', [-1, 9], [-3, -8], [-3, -9]],
        ],
      },
      { do: 'rub', who: 'joey', kind: 'dust', n: [7, 9, 11] },
      { do: 'pick', who: 'joey', right: 'grass', wrong: ['meat', 'cupcake'] },
      {
        do: 'lead',
        who: 'joey',
        to: [
          [18, 1],
          [18, -3],
          [18, 3],
        ],
        family: 'bigroo',
        becomes: 'kangaroo',
      },
      { do: 'ask', q: 'pouch' },
    ],
  },
  {
    id: 'koala',
    place: 'australia',
    who: 'koala',
    pin: [-31, 148],
    steps: [
      { do: 'gather', what: ['gumleaves', 'gumleaves', 'gumleaves', 'gumleaves', 'gumleaves'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'koala',
        at: [
          [10, -5],
          [9, 5],
          [6, 7],
        ],
      },
      { do: 'pick', who: 'koala', right: 'gumleaves', wrong: ['bluefish', 'cupcake'] },
      {
        do: 'lead',
        who: 'koala',
        to: [
          [18, 2],
          [18, -2],
          [18, 4],
        ],
        family: 'gumtree',
        becomes: 'koalahome',
      },
      { do: 'ask', q: 'gum' },
    ],
  },
  {
    id: 'wombat',
    place: 'australia',
    who: 'wombat',
    pin: [-36, 144],
    steps: [
      {
        do: 'find',
        who: 'wombat',
        at: [
          [4, -6],
          [3, 7],
          [5, 6],
        ],
      },
      { do: 'rub', who: 'wombat', kind: 'mud', n: [7, 9, 11] },
      {
        do: 'lead',
        who: 'wombat',
        to: [
          [14, -1],
          [14, 1],
          [14, 0],
        ],
        family: 'burrow',
      },
      {
        do: 'count',
        who: 'wombat',
        near: 'family',
        n: [
          [3, 4],
          [4, 5, 3],
          [6, 5, 7],
        ],
      },
      { do: 'ask', q: 'burrow' },
    ],
  },
  {
    id: 'platypus',
    place: 'australia',
    who: 'platypus',
    pin: [-38, 146.5],
    steps: [
      {
        do: 'find',
        who: 'platypus',
        at: [
          [5, -6],
          [4, 7],
          [6, 5],
        ],
      },
      { do: 'rub', who: 'platypus', kind: 'weed', n: [7, 9, 11] },
      { do: 'pick', who: 'platypus', right: 'shrimp', wrong: ['gumleaves', 'cupcake'] },
      {
        do: 'lead',
        who: 'platypus',
        to: [
          [15, -1],
          [15, 1],
          [15, 0],
        ],
        family: 'creek',
        becomes: 'platyswim',
      },
      { do: 'ask', q: 'bill' },
    ],
  },
  {
    id: 'desert',
    place: 'australia',
    who: 'dryland',
    pin: [-25, 133],
    steps: [
      {
        do: 'find',
        who: 'dryland',
        at: [
          [7, -4],
          [6, 4],
          [7, 0],
        ],
      },
      { do: 'pump', who: 'dryland', kind: 'rain', n: [5, 6, 8], becomes: 'desertbloom' },
      { do: 'order', items: ['rain', 'sprout', 'flowers'], first: true },
      {
        do: 'photo',
        who: ['kangaroo', 'koala', 'wombat'],
        at: [
          [
            [1, 8],
            [-6, -7],
            [18, 6],
          ],
          [
            [-4, -8],
            [18, -6],
            [-2, 9],
          ],
          [
            [2, -8],
            [-7, 7],
            [19, -6],
          ],
        ],
      },
      { do: 'ask', q: 'bloom' },
    ],
  },
  // ---- China --------------------------------------------------------------------
  {
    id: 'panda',
    place: 'china',
    who: 'pandacub',
    pin: [31, 103],
    steps: [
      { do: 'gather', what: ['bamboostick', 'bamboostick', 'bamboostick', 'bamboostick', 'bamboostick'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'pandacub',
        tracks: 'panda',
        at: [
          [9, -6],
          [8, 7],
          [4, 8],
        ],
        others: [
          ['deer', [10, 6], [5, -8], [11, -4]],
          ['crane', [-1, 9], [-3, -8], [-3, -9]],
        ],
      },
      { do: 'pick', who: 'pandacub', right: 'bamboostick', wrong: ['bluefish', 'cupcake'] },
      {
        do: 'lead',
        who: 'pandacub',
        to: [
          [18, 1],
          [18, -3],
          [18, 3],
        ],
        family: 'panda',
      },
      { do: 'ask', q: 'panda' },
    ],
  },
  {
    id: 'wall',
    place: 'china',
    who: 'brokenwall',
    pin: [40.5, 116.5],
    steps: [
      { do: 'gather', what: ['wallbrick', 'wallbrick', 'wallbrick', 'wallbrick', 'wallbrick'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'brokenwall',
        at: [
          [12, -2],
          [11, 2],
          [12, 0],
        ],
      },
      { do: 'fit', who: 'brokenwall', whole: 'greatwall', shapes: ['square', 'round', 'three', 'moon'], n: [2, 3, 4] },
      { do: 'pick', who: 'pip', right: 'beacon', wrong: ['robot', 'bus'] },
      { do: 'ask', q: 'wall' },
    ],
  },
  {
    id: 'silk',
    place: 'china',
    who: 'silkworm',
    pin: [30.5, 120],
    steps: [
      { do: 'gather', what: ['leaves', 'leaves', 'leaves', 'leaves', 'leaves'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'silkworm',
        at: [
          [10, -4],
          [9, 4],
          [11, 0],
        ],
      },
      { do: 'pick', who: 'silkworm', right: 'leaves', wrong: ['bluefish', 'stone'] },
      { do: 'order', items: ['silkworm', 'cocoon', 'silk'], first: true },
      { do: 'ask', q: 'silk' },
    ],
  },
  {
    id: 'soldier',
    place: 'china',
    who: 'brokensoldier',
    pin: [34.4, 109],
    steps: [
      {
        do: 'find',
        who: 'mound',
        at: [
          [9, -4],
          [8, 5],
          [10, 1],
        ],
      },
      { do: 'rub', who: 'brokensoldier', kind: 'soil', n: [8, 10, 12] },
      { do: 'fit', who: 'brokensoldier', whole: 'soldier', shapes: ['round', 'square', 'moon', 'three'], n: [2, 3, 4] },
      { do: 'order', items: ['soldier', 'steamtrain', 'robot'] },
      { do: 'ask', q: 'army' },
    ],
  },
  {
    id: 'newyear',
    place: 'china',
    who: 'dragonrest',
    pin: [23, 113],
    steps: [
      { do: 'gather', what: ['redlantern', 'redlantern', 'redlantern', 'redlantern', 'redlantern'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'dragonrest',
        at: [
          [10, -3],
          [9, 4],
          [11, 1],
        ],
      },
      { do: 'pump', who: 'dragonrest', kind: 'drum', n: [5, 6, 8], becomes: 'dragondance' },
      { do: 'pick', who: 'pip', right: 'dumplings', wrong: ['stone', 'shoes'] },
      { do: 'ask', q: 'newyear' },
    ],
  },
  // ---- North Pole ----------------------------------------------------------------
  {
    id: 'bear',
    place: 'arctic',
    who: 'polarcub',
    pin: [80, 20],
    steps: [
      {
        do: 'find',
        who: 'polarcub',
        tracks: 'bear',
        at: [
          [9, -6],
          [8, 7],
          [4, 8],
        ],
        others: [
          ['reindeer', [10, 6], [5, -8], [11, -4]],
          ['arcticfox', [-1, 9], [-3, -8], [-3, -9]],
        ],
      },
      { do: 'rub', who: 'polarcub', kind: 'snow', n: [7, 9, 11] },
      {
        do: 'lead',
        who: 'polarcub',
        to: [
          [18, 1],
          [18, -3],
          [18, 3],
        ],
        family: 'polarbear',
      },
      { do: 'pick', who: 'pip', right: 'jumper', wrong: ['swimring', 'armour'] },
      { do: 'ask', q: 'fur' },
    ],
  },
  {
    id: 'reindeer',
    place: 'arctic',
    who: 'reindeer',
    pin: [69, 25],
    steps: [
      {
        do: 'find',
        who: 'reindeer',
        at: [
          [4, -6],
          [3, 7],
          [5, 6],
        ],
      },
      { do: 'pick', who: 'reindeer', right: 'moss', wrong: ['bluefish', 'cupcake'] },
      {
        do: 'lead',
        who: 'reindeer',
        to: [
          [13, -1],
          [13, 1],
          [13, 0],
        ],
        family: 'reindeer',
      },
      {
        do: 'count',
        who: 'reindeer',
        near: 'family',
        n: [
          [3, 4],
          [4, 5, 3],
          [6, 5, 7],
        ],
      },
      { do: 'ask', q: 'antlers' },
    ],
  },
  {
    id: 'walrus',
    place: 'arctic',
    who: 'walrus',
    pin: [76, 60],
    steps: [
      { do: 'gather', what: ['clam', 'clam', 'clam', 'clam', 'clam'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'walrus',
        at: [
          [9, -5],
          [8, 5],
          [6, 7],
        ],
      },
      { do: 'rub', who: 'walrus', kind: 'ice', n: [7, 9, 11] },
      {
        do: 'lead',
        who: 'walrus',
        to: [
          [18, 2],
          [17, -3],
          [18, 3],
        ],
        family: 'walrus',
      },
      { do: 'ask', q: 'tusks' },
    ],
  },
  {
    id: 'igloo',
    place: 'arctic',
    who: 'brokenigloo',
    pin: [73, -85],
    steps: [
      { do: 'gather', what: ['snowblock', 'snowblock', 'snowblock', 'snowblock', 'snowblock'], n: [3, 4, 5], near: 12 },
      {
        do: 'find',
        who: 'brokenigloo',
        at: [
          [12, -2],
          [11, 2],
          [12, 0],
        ],
      },
      { do: 'fit', who: 'brokenigloo', whole: 'igloo', shapes: ['three', 'square', 'round', 'moon'], n: [2, 3, 4] },
      { do: 'pump', who: 'brokenigloo', kind: 'shine', n: [5, 6, 8], becomes: 'iglooglow' },
      { do: 'ask', q: 'igloo' },
    ],
  },
  {
    id: 'aurora',
    place: 'arctic',
    who: 'snowscope',
    pin: [66, -150],
    time: 'night',
    steps: [
      {
        do: 'find',
        who: 'snowscope',
        at: [
          [9, -4],
          [8, 4],
          [10, 1],
        ],
      },
      { do: 'rub', who: 'snowscope', kind: 'snow', n: [7, 9, 11] },
      { do: 'pump', who: 'snowscope', kind: 'power', n: [5, 6, 8], becomes: 'scopeup' },
      {
        do: 'photo',
        who: ['arcticfox', 'walrus', 'reindeer'],
        at: [
          [
            [2, 8],
            [-6, -7],
            [19, 7],
          ],
          [
            [-4, -8],
            [18, -6],
            [-2, 9],
          ],
          [
            [3, -8],
            [-7, 7],
            [20, -7],
          ],
        ],
      },
      { do: 'ask', q: 'aurora' },
    ],
  },
];
// Questions: the right picture first.
export const FAR_QUESTIONS = {
  pouch: ['kangaroo', 'zebra', 'sheep'],
  gum: ['gumleaves', 'bluefish', 'meat'],
  burrow: ['wombat', 'giraffe', 'macaw'],
  bill: ['platypus', 'koala', 'lion'],
  bloom: ['rain', 'candle', 'stone'],
  panda: ['bamboostick', 'meat', 'cupcake'],
  wall: ['greatwall', 'igloo', 'lighthouse'],
  silk: ['silkworm', 'sheep', 'crab'],
  army: ['soldier', 'bus', 'lighthouse'],
  newyear: ['redlantern', 'icecube', 'stone'],
  fur: ['polarbear', 'clownfish', 'treefrog'],
  antlers: ['reindeer', 'polarbear', 'walrus'],
  tusks: ['walrus', 'arcticfox', 'reindeer'],
  igloo: ['snowblock', 'castlestone', 'leaves'],
  aurora: ['aurora', 'bulb', 'candle'],
};
// Three pictures for the report, one for each fact.
export const FAR_FINDS = {
  roo: ['kangaroo', 'print-roo', 'joey'],
  koala: ['koala', 'gumleaves', 'koalahome'],
  wombat: ['wombat', 'burrow', 'grass'],
  platypus: ['platypus', 'egg', 'shrimp'],
  desert: ['uluru', 'flowers', 'rain'],
  panda: ['panda', 'bamboostick', 'pandacub'],
  wall: ['greatwall', 'beacon', 'wallbrick'],
  silk: ['silkworm', 'cocoon', 'silk'],
  soldier: ['soldier', 'mound', 'brokensoldier'],
  newyear: ['dragondance', 'redlantern', 'dumplings'],
  bear: ['polarbear', 'polarcub', 'print-bear'],
  reindeer: ['reindeer', 'moss', 'reindeer'],
  walrus: ['walrus', 'clam', 'walrus'],
  igloo: ['iglooglow', 'snowblock', 'igloo'],
  aurora: ['aurora', 'scopeup', 'arcticfox'],
};
// What stands in his museum afterwards.
export const FAR_KEEP = {
  roo: 'kangaroo',
  koala: 'koala',
  wombat: 'wombat',
  platypus: 'platypus',
  desert: 'flowers',
  panda: 'panda',
  wall: 'greatwall',
  silk: 'silkworm',
  soldier: 'soldier',
  newyear: 'dragondance',
  bear: 'polarbear',
  reindeer: 'reindeer',
  walrus: 'walrus',
  igloo: 'igloo',
  aurora: 'scopeup',
};
// Who dances at the end, when it is not simply whoever needed help.
export const FAR_HERO = {
  roo: 'kangaroo',
  desert: 'flowers',
  wall: 'greatwall',
  soldier: 'soldier',
  newyear: 'dragondance',
  igloo: 'iglooglow',
  aurora: 'scopeup',
};

// ---- The youngest explorer --------------------------------------------------------
export const FAR_LITTLE = [
  {
    id: 'roo',
    place: 'australia',
    who: 'joey',
    pin: [-24, 121],
    steps: [
      {
        do: 'find',
        who: 'joey',
        at: [
          [0, -4],
          [1, 5],
          [0, 6],
        ],
      },
      { do: 'rub', who: 'joey', kind: 'dust', n: 8, light: true },
      {
        do: 'lead',
        who: 'joey',
        to: [
          [12, 1],
          [13, -3],
          [12, 3],
        ],
        family: 'bigroo',
        becomes: 'kangaroo',
      },
    ],
  },
  {
    id: 'koala',
    place: 'australia',
    who: 'koala',
    pin: [-31, 148],
    steps: [
      {
        do: 'find',
        who: 'koala',
        at: [
          [1, 5],
          [0, -4],
          [2, 6],
        ],
      },
      { do: 'pick', who: 'koala', right: 'gumleaves' },
      {
        do: 'lead',
        who: 'koala',
        to: [
          [12, 1],
          [12, -2],
          [13, 3],
        ],
        family: 'gumtree',
        becomes: 'koalahome',
      },
    ],
  },
  {
    id: 'wombat',
    place: 'australia',
    who: 'wombat',
    pin: [-36, 144],
    steps: [
      { do: 'gather', what: ['grass', 'grass', 'grass'], near: 9 },
      {
        do: 'find',
        who: 'wombat',
        at: [
          [5, 3],
          [4, -5],
          [6, 4],
        ],
      },
      { do: 'tap', who: 'wombat', near: 'wombat' },
    ],
  },
  {
    id: 'panda',
    place: 'china',
    who: 'pandacub',
    pin: [31, 103],
    steps: [
      {
        do: 'find',
        who: 'pandacub',
        at: [
          [0, -4],
          [2, 5],
          [1, 6],
        ],
      },
      { do: 'pick', who: 'pandacub', right: 'bamboostick' },
      {
        do: 'lead',
        who: 'pandacub',
        to: [
          [13, 1],
          [13, -4],
          [13, 3],
        ],
        family: 'panda',
      },
    ],
  },
  {
    id: 'soldier',
    place: 'china',
    who: 'soldier',
    pin: [34.4, 109],
    steps: [
      {
        do: 'find',
        who: 'mound',
        at: [
          [3, -4],
          [2, 6],
          [4, -5],
        ],
      },
      { do: 'rub', who: 'soldier', kind: 'soil', n: 9 },
    ],
  },
  {
    id: 'newyear',
    place: 'china',
    who: 'dragonrest',
    sticker: 'dragondance',
    pin: [23, 113],
    steps: [
      { do: 'gather', what: ['redlantern', 'redlantern', 'redlantern'], near: 9 },
      {
        do: 'find',
        who: 'dragonrest',
        at: [
          [6, -2],
          [5, 3],
          [7, 0],
        ],
      },
      { do: 'pump', who: 'dragonrest', kind: 'drum', n: 3, becomes: 'dragondance' },
    ],
  },
  {
    id: 'bear',
    place: 'arctic',
    who: 'polarcub',
    pin: [80, 20],
    steps: [
      {
        do: 'find',
        who: 'polarcub',
        at: [
          [0, -4],
          [2, 5],
          [1, 6],
        ],
      },
      { do: 'rub', who: 'polarcub', kind: 'snow', n: 9 },
      {
        do: 'lead',
        who: 'polarcub',
        to: [
          [13, 1],
          [13, -4],
          [13, 3],
        ],
        family: 'polarbear',
      },
    ],
  },
  {
    id: 'reindeer',
    place: 'arctic',
    who: 'reindeer',
    pin: [69, 25],
    steps: [
      {
        do: 'find',
        who: 'reindeer',
        at: [
          [0, -4],
          [1, 5],
          [0, 6],
        ],
      },
      { do: 'pick', who: 'reindeer', right: 'moss' },
      {
        do: 'lead',
        who: 'reindeer',
        to: [
          [12, 1],
          [12, -2],
          [12, 3],
        ],
        family: 'reindeer',
      },
    ],
  },
  {
    id: 'fox',
    place: 'arctic',
    who: 'arcticfox',
    pin: [73, -60],
    steps: [
      {
        do: 'find',
        who: 'arcticfox',
        at: [
          [2, 4],
          [3, -4],
          [4, 5],
        ],
      },
      { do: 'rub', who: 'arcticfox', kind: 'snow', n: 7 },
      { do: 'tap', who: 'arcticfox', near: 'arcticfox' },
    ],
  },
];
