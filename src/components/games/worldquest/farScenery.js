import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';

// The scenery of Australia, China and the North Pole.
export const FAR_GROUND = {
  australia: {
    paint: ['#d9774a', '#e89262', '#bf5c34'],
    rise: 0.06,
    mark: 'wave',
    tint: {
      day: {
        sky: [
          [0, '#3f9fe6'],
          [0.5, '#a9dcf8'],
          [0.78, '#ffe9cf'],
        ],
        air: ['#fffaf0', '#d08a5e', 1.6],
        fog: '#ffdfc4',
      },
      sunset: { fog: '#ffb98a' },
      night: { fog: '#4a3f7c', air: ['#b4b4ff', '#7a5668', 1.5] },
    },
  },
  china: {
    paint: ['#9ccb6a', '#b4dd80', '#7fb554'],
    rise: 0.12,
    mark: 'grass',
    tint: {
      day: {
        sky: [
          [0, '#7cc6ea'],
          [0.5, '#d3ecee'],
          [0.78, '#f6f3dc'],
        ],
        air: ['#fffdf2', '#a8b986', 1.65],
        fog: '#dcefe2',
      },
      sunset: { fog: '#f9cf9c' },
      night: { fog: '#33487a', air: ['#b0baff', '#4c6470', 1.5] },
    },
  },
  arctic: {
    paint: ['#eaf3fd', '#ffffff', '#c9dcf5'],
    rise: 0.1,
    mark: 'wave',
    tint: {
      day: {
        sky: [
          [0, '#7f9fe6'],
          [0.5, '#c6d8fa'],
          [0.78, '#ffeef0'],
        ],
        air: ['#f6f8ff', '#c8d4f2', 1.65],
        sun: ['#fff1e0', 1.7],
        fog: '#e6e9fa',
      },
      sunset: { fog: '#f6c9d4', air: ['#fff0ee', '#b9a8d8', 1.6] },
      night: { fog: '#27376c', air: ['#b4c4ff', '#5a6aa8', 1.6] },
    },
  },
};
// These belong at the back, where they hide nothing.
export const FAR_BACK = ['gum', 'karst', 'bamboogrove', 'snowpine'];

const water = ({ group, hold }, colour, [w, d], [x, y, z]) => {
  const m = new Mesh(
    hold(new PlaneGeometry(w, d)),
    hold(new MeshStandardMaterial({ color: colour, roughness: 0.16, metalness: 0.1 })),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  group.add(m);
};
const sprinkle = ({ things, odd }, ids, n, size) => {
  for (let i = 0; i < n; i += 1)
    things.push([ids[i % ids.length], -26 + odd(i + 500) * 52, 0, -11 + odd(i + 540) * 22, size + odd(i) * 0.3, i]);
};
const stand = ({ things, blocks }, id, r, spots) => {
  for (const [x, z, s] of spots) {
    things.push([id, x, 0, z, s, x]);
    blocks.push([x, z, r]);
  }
};

export const FAR_SCENERY = {
  australia(at) {
    const { put, things, low } = at;
    put('gum', low ? 9 : 14, 3, 1.3, 0.6);
    put('redrock', 12, 60, 0.8, 0.9);
    put('spinifex', low ? 18 : 30, 90, 1.1, 0.7);
    sprinkle(at, ['spinifex', 'spinifex', 'redrock', 'spinifex', 'flowers'], low ? 20 : 34, 0.42);
    things.push(['uluru', 9, 0.4, -58, 5, 0.06], ['redrock', -26, 0, -46, 5, 0.4], ['redrock', -14, 0, -56, 4, 1.4]);
    stand(at, 'gum', 0.9, [
      [-8, -6, 1.2],
      [24.4, -9, 1.25],
      [-23, -5.4, 1.15],
    ]);
    stand(at, 'redrock', 1, [
      [-2.4, 3, 1.1],
      [15.8, -9, 1.3],
    ]);
  },
  china(at) {
    const { put, things, blocks, low, h } = at;
    put('bamboogrove', low ? 12 : 18, 3, 1.15, 0.5);
    put('stone', 8, 60, 0.6, 0.6);
    put('grass', low ? 16 : 26, 90, 0.8, 0.4);
    sprinkle(at, ['grass', 'bloom', 'grass', 'stone', 'bloom', 'grass'], low ? 30 : 46, 0.45);
    // Mountains like green fingers, with the Great Wall running along in front.
    for (const [x, z, s, t] of [
      [-34, -50, 7.6, 0.2],
      [-19, -58, 9.4, 0],
      [0, -62, 10.5, 0.5],
      [18, -57, 8.6, -0.3],
      [34, -50, 7.4, 0.1],
    ])
      things.push(['karst', x, -1, z, s, t]);
    for (const [x, y, z, t] of [
      [-13.5, 2.4, -33, 0.1],
      [0.4, 3.2, -35, -0.06],
      [14.4, 4.1, -35, 0.08],
    ])
      things.push(['greatwall', x, y, z, 2.45, t]);
    things.push(['archway', -14, 0, -13.8, 1.8, 0], ['pagoda', 24.4, 0.2, -18.6, 1.8, -0.3]);
    blocks.push([-16.4, -13.2, 0.7], [-11.6, -13.2, 0.7]);
    stand(at, 'bamboogrove', 0.9, [
      [-7.8, -6, 1.1],
      [24.6, -9, 1.15],
      [-23, -5, 1.1],
      [-22.4, 9.6, 0.9],
    ]);
    water(at, '#5fc0d0', [150, 2.6], [0, 0.06, -h - 2.4]);
  },
  arctic(at) {
    const { put, things, blocks, low, time, lights, odd, h } = at;
    put('snowpine', low ? 12 : 18, 3, 1, 0.6);
    put('stone', 6, 60, 0.6, 0.5);
    sprinkle(at, ['drift', 'berries', 'drift', 'snowpine', 'drift', 'berries'], low ? 22 : 34, 0.5);
    for (const [x, z, s] of [
      [-32, -38, 11],
      [-14, -44, 15],
      [7, -46, 17],
      [27, -40, 12],
    ])
      things.push(['icepeak', x, -0.4, z, s, x, 0.34]);
    for (let i = 0; i < 9; i += 1)
      things.push(['icecube', -26 + odd(i + 20) * 52, -0.2, h + 1.2 + odd(i + 40) * 1.4, 0.6 + odd(i) * 0.6, i]);
    things.push(['cabin', -19.4, 0.1, -15.6, 1.9, 0.4], ['cabin', 13.4, 0.1, -17.4, 1.7, -0.3]);
    stand(at, 'snowpine', 0.9, [
      [-8.4, -6.4, 1.1],
      [24.4, -9, 1.2],
      [-23, -4.6, 1.15],
      [-22, 9.8, 0.95],
    ]);
    blocks.push([-19.4, -13.4, 2.4]);
    water(at, '#6fb4e6', [16, 5], [2, 0.05, -h - 3.4]);
    if (time === 'night') lights();
  },
};
