import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { questKit } from './questKit.js';
import { buildThing } from './questModels.js';
import { PLACES, seaFloor } from './questPlan.js';
import { FAR_BACK, FAR_GROUND, FAR_SCENERY } from './farScenery.js';

const odd = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const painted = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};
const fade = (stops) =>
  painted(8, 512, (g, w, h) => {
    const paint = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([at, colour]) => paint.addColorStop(at, colour));
    g.fillStyle = paint;
    g.fillRect(0, 0, w, h);
  });

// How each hour of the day looks on land.
const HOURS = {
  day: {
    sky: [
      [0, '#58b8f5'],
      [0.55, '#bfe9ff'],
      [0.75, '#fff3d6'],
    ],
    sun: ['#fff1cf', 2.5],
    air: ['#ffffff', '#d9b98a', 1.7],
    fog: '#e6f3f6',
  },
  sunset: {
    sky: [
      [0, '#6a6fd0'],
      [0.45, '#ff9e7a'],
      [0.75, '#ffd98f'],
    ],
    sun: ['#ffc07a', 2.4],
    air: ['#ffe2cf', '#c98a6a', 1.5],
    fog: '#ffcf9f',
  },
  night: {
    sky: [
      [0, '#101a4d'],
      [0.6, '#2c3f8f'],
      [0.8, '#5a64b8'],
    ],
    sun: ['#aebcff', 1.5],
    air: ['#9fb0ff', '#4a5088', 1.5],
    fog: '#3a4794',
  },
};

// The ground of each place, the colours of its sky, and what it is drawn with.
const GROUND = {
  savanna: { paint: ['#d9c063', '#e8d580', '#b5b450'], rise: 0.09, mark: 'grass' },
  egypt: { paint: ['#f0cd8d', '#f8dfab', '#dfb56d'], rise: 0.22, mark: 'wave' },
  antarctica: {
    paint: ['#edf6fd', '#ffffff', '#cfe4f5'],
    rise: 0.07,
    mark: 'wave',
    tint: {
      day: {
        sky: [
          [0, '#4fb0f0'],
          [0.55, '#b9e4fb'],
          [0.75, '#eef9ff'],
        ],
        air: ['#f4fbff', '#cfe6fb', 1.7],
        sun: ['#fff6e0', 1.75],
        fog: '#e2f2fb',
      },
      sunset: {
        sky: [
          [0, '#6f7fd8'],
          [0.5, '#f3a9c9'],
          [0.75, '#ffe0d2'],
        ],
        fog: '#f3cfe0',
        air: ['#f4ecff', '#b7b6ee', 1.6],
        sun: ['#ffc9cf', 1.6],
      },
      night: {
        sky: [
          [0, '#0b1440'],
          [0.55, '#1d3a7a'],
          [0.8, '#4a72b8'],
        ],
        fog: '#31508f',
        air: ['#a9c4ff', '#4a6098', 1.35],
      },
    },
  },
  rainforest: {
    paint: ['#78b552', '#93cb62', '#569a41'],
    rise: 0.09,
    mark: 'grass',
    tint: {
      day: {
        sky: [
          [0, '#6cc7e8'],
          [0.55, '#cdf0dc'],
          [0.78, '#e9f8cf'],
        ],
        air: ['#fbfff0', '#7fae6a', 1.6],
        fog: '#cdebcf',
      },
      sunset: { fog: '#f7cf9a' },
      night: { fog: '#2c4a78', air: ['#a4b8ff', '#3f5c70', 1.5] },
    },
  },
  uk: {
    paint: ['#79bf58', '#92d36b', '#5fa647'],
    rise: 0.13,
    mark: 'grass',
    tint: {
      day: {
        sky: [
          [0, '#5fb6ee'],
          [0.55, '#cbe9fb'],
          [0.78, '#f1f8ee'],
        ],
        air: ['#ffffff', '#93b878', 1.65],
        fog: '#dbeef0',
      },
      night: { fog: '#33497f', air: ['#a9baff', '#47607c', 1.5] },
    },
  },
  japan: {
    paint: ['#a3cf7c', '#bbe093', '#86b963'],
    rise: 0.1,
    mark: 'grass',
    tint: {
      day: {
        sky: [
          [0, '#79c4f0'],
          [0.5, '#d6ecfb'],
          [0.78, '#ffe6ee'],
        ],
        air: ['#fffafc', '#b9b78f', 1.65],
        fog: '#f7e8ee',
      },
      sunset: {
        sky: [
          [0, '#7a72cf'],
          [0.45, '#ff9fae'],
          [0.78, '#ffd9a8'],
        ],
        fog: '#ffc9b8',
      },
      night: { fog: '#40437f', air: ['#b4b8ff', '#5a5a80', 1.5] },
    },
  },
  ...FAR_GROUND,
};
const BACK = new Set([
  'acacia',
  'baobab',
  'palm',
  'kapok',
  'bigtree',
  'iceberg',
  'icepeak',
  'oak',
  'sakura',
  'pine',
  'bamboo',
  ...FAR_BACK,
]);

// Everything that stands still is melted into one piece, so it is quick to draw.
function melted(k, things, solid, glow) {
  const all = new Group(),
    made = new Map();
  for (const [id, x, y, z, size = 1, turn = 0, tall = 1] of things) {
    if (!made.has(id)) {
      const one = buildThing(k, id);
      one.userData.wheels = undefined;
      made.set(id, one);
    }
    const copy = made.get(id).clone();
    copy.position.set(x, y, z);
    copy.rotation.y = turn;
    copy.scale.set(size, size * tall, size);
    all.add(copy);
  }
  bake(all, solid, glow);
  all.children.forEach((mesh) => {
    mesh.castShadow = false;
  });
  return all;
}

// Curtains of green and purple light in the night sky, at both ends of the world.
function northernLights({ group, hold, moving }) {
  for (const [i, [a, b]] of [
    ['#5dffb0', '#7be8ff'],
    ['#7dffa0', '#b48bff'],
  ].entries()) {
    const shape = hold(new PlaneGeometry(110, 11, 60, 1)),
      veil = new Mesh(
        shape,
        hold(
          new MeshBasicMaterial({
            map: hold(
              fade([
                [0, `${b}00`],
                [0.35, `${b}88`],
                [0.75, `${a}cc`],
                [1, `${a}00`],
              ]),
            ),
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
            fog: false,
            side: 2,
          }),
        ),
      ),
      p = shape.attributes.position,
      own0 = Float32Array.from(p.array);
    veil.position.set(i * 12 - 6, 9.5 + i * 2.5, -58 - i * 4);
    group.add(veil);
    moving.push((now) => {
      for (let j = 0; j < p.count; j += 1) {
        const x = own0[j * 3];
        p.setY(j, own0[j * 3 + 1] + Math.sin(x * 0.13 + now / (1500 + i * 500)) * 2.4 + Math.sin(x * 0.31 - now / 2100) * 1.1);
      }
      p.needsUpdate = true;
    });
  }
}

export function makeScenery(scene, place, time, { solid, glow, keep, low }) {
  const k = questKit({ low: true }),
    group = new Group(),
    own = [],
    hold = (thing) => {
      own.push(thing);
      return thing;
    },
    moving = [];
  scene.add(group);
  let look,
    blocks = [];
  if (place === 'ocean') {
    // The sea bed.
    const wide = 110,
      deep = 46,
      shape = hold(new PlaneGeometry(wide, deep, 110, 16)),
      at = shape.attributes.position,
      colour = new Float32Array(at.count * 3),
      near = new Color('#f7dfa0'),
      far = new Color('#59639a'),
      tint = new Color();
    shape.rotateX(-Math.PI / 2);
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i),
        z = at.getZ(i) - 2,
        wave = Math.sin(x * 0.55 + z * 0.3) * 0.16 + Math.sin(x * 0.21 - z * 0.62) * 0.24,
        rise = Math.max(0, -z - 4) * 0.3;
      at.setZ(i, z);
      at.setY(i, seaFloor(x) - 0.2 + wave * Math.min(1, Math.abs(z) / 2.5) + rise);
      tint.lerpColors(near, far, Math.min(1, Math.max(0, (-seaFloor(x) - 9.5) / 15)));
      tint.multiplyScalar(0.94 + odd(i) * 0.1).toArray(colour, i * 3);
    }
    shape.setAttribute('color', new BufferAttribute(colour, 3));
    shape.computeVertexNormals();
    const bed = new Mesh(shape, hold(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
    bed.receiveShadow = true;
    group.add(bed);
    // The water behind: sunny at the top, black at the bottom.
    const back = new Mesh(
      hold(new PlaneGeometry(150, 58)),
      hold(
        new MeshBasicMaterial({
          map: hold(
            fade([
              [0, '#d9f6ff'],
              [0.14, '#8fe3ff'],
              [0.2, '#3fb9f0'],
              [0.38, '#1f86d6'],
              [0.56, '#154f9f'],
              [0.72, '#0c2a63'],
              [1, '#050f2c'],
            ]),
          ),
          fog: false,
        }),
      ),
    );
    back.position.set(0, -17, -23);
    group.add(back);
    const top = new Mesh(
      hold(new PlaneGeometry(110, 26, 70, 8)),
      hold(
        new MeshStandardMaterial({
          color: '#c9f3ff',
          emissive: '#5cc6ee',
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.62,
          roughness: 0.2,
          side: 2,
        }),
      ),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.set(0, 0, -8);
    group.add(top);
    const surf = top.geometry.attributes.position,
      base = Float32Array.from(surf.array);
    moving.push((now) => {
      for (let i = 0; i < surf.count; i += 1)
        surf.setZ(i, Math.sin(base[i * 3] * 0.6 + now / 700) * 0.16 + Math.sin(base[i * 3 + 1] * 0.8 + now / 900) * 0.12);
      surf.needsUpdate = true;
    });
    // Sunbeams.
    const beam = hold(
        new MeshBasicMaterial({
          map: hold(
            fade([
              [0, '#ffffff00'],
              [0.16, '#ffffff22'],
              [0.4, '#ffffff99'],
              [0.75, '#ffffff22'],
              [1, '#ffffff00'],
            ]),
          ),
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          fog: false,
        }),
      ),
      ray = hold(new PlaneGeometry(1.7, 17));
    for (let i = 0; i < 8; i += 1) {
      const m = new Mesh(ray, beam);
      m.position.set(-30 + i * 7.4, -6.6, -6 - odd(i) * 5);
      m.rotation.z = -0.22;
      m.scale.x = 0.6 + odd(i + 4) * 1.3;
      m.renderOrder = 2;
      group.add(m);
    }
    moving.push((now) => {
      beam.opacity = 0.24 + Math.sin(now / 1700) * 0.07;
    });
    const things = [];
    for (let i = 0; i < (low ? 46 : 66); i += 1) {
      const x = -31 + odd(i) * 62,
        z = -1.8 - odd(i + 200) * 8.5,
        y = seaFloor(x) - 0.25 + Math.max(0, -z - 4) * 0.3,
        size = 0.75 + odd(i + 90) * 0.75,
        turn = odd(i + 31) * 6;
      const id =
        x < 1
          ? ['coral', 'fancoral', 'braincoral', 'seagrass', 'anemone', 'coral', 'seagrass', 'stone'][i % 8]
          : x < 10
            ? ['seagrass', 'stone', 'seagrass', 'stone'][i % 4]
            : ['stone', 'stone', 'fancoral'][i % 3];
      things.push([
        id,
        x,
        y,
        z,
        size * (id === 'stone' ? 1.5 : id === 'seagrass' ? 1.6 : 1.15),
        id === 'fancoral' ? odd(i) - 0.5 : turn,
      ]);
    }
    for (let i = 0; i < 12; i += 1) {
      const x = -27 + i * 4.6 + odd(i) * 2;
      things.push([
        x < 4 ? ['starfish', 'seagrass', 'shellM'][i % 3] : 'stone',
        x,
        seaFloor(x) - 0.12,
        2 + odd(i) * 1.6,
        0.5 + odd(i + 9) * 0.4,
        odd(i + 2) * 6,
      ]);
    }
    group.add(melted(k, things, solid, glow));
    // Little lights in the deep.
    const stars = new Group();
    for (let i = 0; i < 34; i += 1) {
      const x = 3 + odd(i) * 28;
      k.ball(
        stars,
        0.06 + (i % 3) * 0.03,
        ['#8ff6ff', '#c9a2ff', '#a8ffb0'][i % 3],
        x,
        seaFloor(x) + 0.2 + odd(i + 50) * 5,
        -2 - odd(i + 8) * 7,
        true,
      );
    }
    bake(stars, solid, glow);
    group.add(stars);
    look = { fog: ['#2a7fc0', 26, 62], air: ['#e4f8ff', '#8fb4c8', 2.3], sun: ['#fffbe6', 2] };
  } else {
    const { paint, rise, mark, tint } = GROUND[place],
      hour = { ...HOURS[time], ...tint?.[time] },
      {
        half: [w, h],
      } = PLACES[place];
    const [base, light, dark] = paint;
    const map = hold(
      painted(1024, 1024, (g, S) => {
        g.fillStyle = base;
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 240; i += 1) {
          g.globalAlpha = 0.16;
          g.fillStyle = i % 2 ? light : dark;
          g.beginPath();
          g.ellipse(odd(i) * S, odd(i + 300) * S, 30 + odd(i + 7) * 90, 14 + odd(i + 70) * 34, 0, 0, 7);
          g.fill();
        }
        g.globalAlpha = 0.5;
        g.lineWidth = 3;
        g.lineCap = 'round';
        for (let i = 0; i < 520; i += 1) {
          const x = odd(i + 600) * S,
            y = odd(i + 900) * S;
          g.strokeStyle = i % 2 ? light : dark;
          g.beginPath();
          if (mark === 'wave') {
            g.moveTo(x, y);
            g.quadraticCurveTo(x + 24, y - 8, x + 52, y);
          } else {
            g.moveTo(x, y);
            g.lineTo(x + 5, y - 13);
            g.moveTo(x, y);
            g.lineTo(x - 4, y - 11);
          }
          g.stroke();
        }
      }),
    );
    map.wrapS = map.wrapT = RepeatWrapping;
    map.repeat.set(7, 4);
    const ground = new Mesh(hold(new PlaneGeometry(170, 96, 60, 36)), hold(new MeshStandardMaterial({ map, roughness: 1 }))),
      at = ground.geometry.attributes.position;
    ground.geometry.rotateX(-Math.PI / 2);
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i),
        z = at.getZ(i),
        out = Math.max(0, place === 'rainforest' ? 0 : Math.abs(x) - w - 3, -z - h - 2);
      at.setY(i, Math.min(5, out * rise) * (0.65 + Math.sin(x * 0.3 + z * 0.24) * 0.35));
    }
    ground.geometry.computeVertexNormals();
    ground.receiveShadow = true;
    group.add(ground);
    const sky = hold(fade(hour.sky));
    scene.background = sky;
    const things = [],
      put = (id, n, from, size, grow = 0.4) => {
        for (let i = 0; i < n; i += 1) {
          const x = -34 + odd(i + from) * 68,
            back = BACK.has(id) || i % 5 < 3,
            z = back ? -h - 1 - odd(i + from + 40) * 9 : h + 1.4 + odd(i + from + 40) * 1.6;
          things.push([id, x, 0, z, size + odd(i + from + 80) * grow, odd(i + from) * 6]);
        }
      };
    if (place === 'antarctica') {
      put('iceberg', low ? 8 : 12, 3, 1, 1.1);
      put('stone', 7, 60, 0.6, 0.6);
      for (const [x, z, s] of [
        [-34, -34, 11],
        [-17, -39, 15],
        [3, -42, 19],
        [21, -38, 13],
        [37, -33, 10],
      ])
        things.push(['icepeak', x, -0.4, z, s, x, 0.3]);
      for (let i = 0; i < 9; i += 1)
        things.push(['icecube', -26 + odd(i + 20) * 52, -0.2, h + 1.2 + odd(i + 40) * 1.4, 0.6 + odd(i) * 0.6, i]);
      for (const [x, z, s] of [
        [-9, -9.6, 1.1],
        [24.4, -9.4, 1.3],
        [-22, -4, 1.2],
      ]) {
        things.push(['iceberg', x, 0, z, s, x]);
        blocks.push([x, z, 1.5 * s]);
      }
      // The southern lights, at night.
      if (time === 'night') northernLights({ group, hold, moving });
    } else if (FAR_SCENERY[place]) {
      FAR_SCENERY[place]({
        k,
        group,
        things,
        blocks,
        put,
        hold,
        moving,
        odd,
        h,
        low,
        time,
        lights: () => northernLights({ group, hold, moving }),
      });
    } else if (place === 'rainforest') {
      put('kapok', low ? 13 : 20, 3, 1.35, 0.7);
      put('bigtree', low ? 6 : 10, 30, 1.6, 0.8);
      put('fern', low ? 16 : 26, 90, 1.1, 0.7);
      put('bigleaf', 14, 130, 1, 0.6);
      put('bloom', 12, 170, 0.9, 0.5);
      for (let i = 0; i < (low ? 16 : 28); i += 1)
        things.push([
          ['fern', 'grass', 'bloom', 'grass'][i % 4],
          -26 + odd(i + 500) * 52,
          0,
          -11 + odd(i + 540) * 22,
          0.45 + odd(i) * 0.3,
          i,
        ]);
      for (const [x, z, s] of [
        [-9, -6.4, 1.05],
        [-21, -6, 1.1],
        [24.2, -9.6, 1.1],
      ]) {
        things.push(['kapok', x, 0, z, s, x]);
        blocks.push([x, z, 1]);
      }
      const river = new Mesh(
        hold(new PlaneGeometry(150, 2.6)),
        hold(new MeshStandardMaterial({ color: '#3fa9dc', roughness: 0.12, metalness: 0.1 })),
      );
      river.rotation.x = -Math.PI / 2;
      river.position.set(0, 0.06, -h - 0.2);
      river.receiveShadow = true;
      group.add(river);
    } else if (place === 'uk') {
      put('oak', low ? 10 : 16, 3, 1.3, 0.7);
      put('hedge', 9, 41, 1, 0.4);
      put('stone', 7, 60, 0.6, 0.6);
      put('grass', low ? 18 : 30, 90, 0.8, 0.5);
      for (let i = 0; i < (low ? 18 : 32); i += 1)
        things.push([
          i % 3 ? 'grass' : 'bloom',
          -26 + odd(i + 500) * 52,
          0,
          -11 + odd(i + 540) * 22,
          i % 3 ? 0.4 + odd(i) * 0.25 : 0.55,
          i,
        ]);
      // White cliffs with the sea behind them, and a village.
      for (let i = 0; i < 4; i += 1) things.push(['cliff', 14 + i * 7.6, 0, -h - 9 - (i % 2), 1.7, 0.06 * i]);
      for (const [x, z, s, t] of [
        [-24, -15.4, 1.5, 0.3],
        [-18.6, -17.6, 1.6, -0.1],
        [-12.6, -16, 1.45, 0.2],
        [2, -18.4, 1.6, 0],
      ])
        things.push(['cottage', x, 0.1, z, s, t]);
      things.push(
        ['windmill', -4.6, 1.2, -25, 2.5, 0.15],
        ['windmill', 8.4, 2, -34, 2.3, -0.2],
        ['phonebox', -21.4, 0, -9.6, 1.25, 0.3],
        ['postbox', -13.4, 0, -10.4, 1.3, 0.2],
      );
      blocks.push([-21.4, -9.6, 0.7], [-13.4, -10.4, 0.5]);
      for (const [x, z, s] of [
        [-8, -6, 1.15],
        [24, -9, 1.2],
        [-23, 9.4, 1],
      ]) {
        things.push(['oak', x, 0, z, s, x]);
        blocks.push([x, z, 0.9]);
      }
      const water = new Mesh(
        hold(new PlaneGeometry(70, 26)),
        hold(new MeshStandardMaterial({ color: '#3f9fd8', roughness: 0.2, metalness: 0.1 })),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(38, 1.2, -38);
      group.add(water);
    } else if (place === 'japan') {
      put('sakura', low ? 9 : 14, 3, 1.35, 0.6);
      put('pine', 6, 41, 1.4, 0.6);
      put('bamboo', low ? 6 : 10, 130, 1.2, 0.5);
      put('stone', 8, 60, 0.6, 0.6);
      put('grass', low ? 16 : 26, 90, 0.8, 0.4);
      for (let i = 0; i < (low ? 14 : 26); i += 1)
        things.push([
          i % 3 ? 'grass' : 'bloom',
          -26 + odd(i + 500) * 52,
          0,
          -11 + odd(i + 540) * 22,
          i % 3 ? 0.4 + odd(i) * 0.25 : 0.5,
          i,
        ]);
      things.push(
        ['fuji', 7, -0.6, -60, 17, 0.4],
        ['pagoda', -22, 0.2, -18.4, 1.9, 0.3],
        ['gate', -12.4, 0, -13.6, 1.9, 0],
        ['bridge', 4, 0, -14.6, 1.5, 0],
        ['lantern', -15.8, 0, -10.6, 1.3, 0],
        ['lantern', -9, 0, -10.6, 1.3, 0],
        ['teahouse', 24, 0.1, -17, 1.4, -0.2],
      );
      blocks.push([-15.8, -10.6, 0.5], [-9, -10.6, 0.5]);
      for (const [x, z, s] of [
        [-7.6, -5.4, 1.2],
        [24.4, -9, 1.25],
        [-23, -5, 1.2],
        [-22, 9.6, 1],
      ]) {
        things.push(['sakura', x, 0, z, s, x]);
        blocks.push([x, z, 0.8]);
      }
      const stream = new Mesh(
        hold(new PlaneGeometry(150, 2.4)),
        hold(new MeshStandardMaterial({ color: '#58b9e6', roughness: 0.14, metalness: 0.1 })),
      );
      stream.rotation.x = -Math.PI / 2;
      stream.position.set(0, 0.06, -h - 1.6);
      stream.receiveShadow = true;
      group.add(stream);
      // Petals that drift down all day.
      const n = low ? 40 : 70,
        petals = new InstancedMesh(
          hold(new PlaneGeometry(0.17, 0.12)),
          hold(new MeshBasicMaterial({ color: time === 'night' ? '#c58fb4' : '#ffb3d0', side: DoubleSide })),
          n,
        ),
        m = new Matrix4(),
        p = new Vector3(),
        q = new Quaternion(),
        one = new Vector3(1, 1, 1),
        axis = new Vector3();
      let eye = null;
      petals.frustumCulled = false;
      petals.onBeforeRender = (_, __, camera) => {
        eye = camera.position;
      };
      group.add(petals);
      moving.push((now) => {
        for (let i = 0; i < n; i += 1) {
          const t = (now / 9000 + odd(i)) % 1;
          p.set(-28 + odd(i + 9) * 56 + Math.sin(now / 1300 + i) * 0.8 + t * 3, 8 * (1 - t), -11 + odd(i + 40) * 22);
          axis.set(odd(i + 3), odd(i + 5), 0.3).normalize();
          m.compose(p, q.setFromAxisAngle(axis, now / 700 + i), one.setScalar(eye && p.distanceTo(eye) < 7 ? 0 : 1));
          petals.setMatrixAt(i, m);
        }
        petals.instanceMatrix.needsUpdate = true;
      });
    } else if (place === 'egypt') {
      put('palm', low ? 10 : 15, 3, 1.5, 0.7);
      put('stone', 18, 60, 0.7, 0.9);
      put('grass', 14, 90, 0.8, 0.4);
      things.push(['pyramid', -20, -0.4, -33, 13, 0], ['pyramid', 1, -0.4, -39, 16.5, 0], ['pyramid', 21, -0.4, -33, 9.5, 0]);
      for (let i = 0; i < 6; i += 1) things.push(['column', -12 + i * 2.7, 0, -13.6, 1.5, 0, i === 2 ? 0.45 : i === 4 ? 0.7 : 1]);
      things.push(['tent', -23, 0, 1.5, 2.4, 0.5], ['tent', -21, 0, -5, 1.9, -0.2]);
      for (const [x, z, s] of [
        [24, -6, 1.8],
        [16.5, -7.6, 1.6],
        [25.2, -1, 1.5],
        [22, -7.8, 2],
      ])
        things.push(['palm', x, 0, z, s, x]);
      for (let i = 0; i < 9; i += 1) things.push(['reeds', 17 + odd(i) * 7, 0, -6 + odd(i + 4) * 0.7, 1.3, i]);
      const pool = new Mesh(
        hold(roundPlane(3.6, 2)),
        hold(new MeshStandardMaterial({ color: '#41b9ee', roughness: 0.12, metalness: 0.1 })),
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(20.5, 0.05, -4.2);
      pool.receiveShadow = true;
      group.add(pool);
      blocks = [
        [20.5, -4.6, 2.3],
        [-23, 1.5, 2.6],
        [-21, -5, 2],
      ];
    } else {
      put('acacia', low ? 13 : 19, 3, 1.35, 0.7);
      put('baobab', 5, 41, 1.4, 0.5);
      put('stone', 12, 60, 0.7, 1.1);
      put('grass', low ? 26 : 40, 90, 1, 0.7);
      for (let i = 0; i < (low ? 24 : 40); i += 1)
        things.push(['grass', -26 + odd(i + 500) * 52, 0, -11 + odd(i + 540) * 22, 0.55 + odd(i) * 0.35, i]);
      for (const [x, z, s] of [
        [-9, -5.4, 1.3],
        [4, -9.6, 1.25],
        [-20, -7, 1.2],
      ]) {
        things.push(['acacia', x, 0, z, s, x]);
        blocks.push([x, z, 0.9]);
      }
      for (const [x, z, s] of [
        [-2.5, 3.2, 1.2],
        [15.4, -8.6, 1.4],
      ]) {
        things.push(['stone', x, 0, z, s, x]);
        blocks.push([x, z, 1]);
      }
      const peak = k.cone(group, 24, 12, time === 'night' ? '#4a5aa8' : '#8fa6cf', 8, 4, -62, 26);
      peak.castShadow = false;
      const cap = k.cone(group, 8.2, 4.1, '#ffffff', 8, 8.05, -61.8, 26);
      cap.castShadow = false;
    }
    group.add(melted(k, things, solid, glow));
    const disc = k.ball(group, 3, time === 'night' ? '#f4f1d0' : '#fff6c9', -18, time === 'sunset' ? 6.5 : 9.5, -64, true);
    disc.material.fog = false;
    look = { fog: [hour.fog, 40, 105], air: hour.air, sun: hour.sun };
  }
  keep?.(k);
  return {
    look,
    blocks,
    move: (now) => moving.forEach((run) => run(now)),
    drop() {
      group.traverse((node) => {
        if (node.userData.baked) node.geometry.dispose();
      });
      group.removeFromParent();
      own.forEach((thing) => thing.dispose());
      k.dispose();
      scene.background = null;
    },
  };
}
function roundPlane(rx, rz) {
  const g = new PlaneGeometry(2, 2, 24, 24),
    at = g.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i),
      y = at.getY(i),
      r = Math.max(Math.abs(x), Math.abs(y)),
      l = Math.hypot(x, y) || 1;
    at.setXY(i, (x / l) * r * rx, (y / l) * r * rz);
  }
  return g;
}
