import { CanvasTexture, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { Color, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { painted } from '../../shared/texture.js';
import { odd } from '../dinos/stage.js';
import { TAU } from '../worldquest/questKit.js';
import { LANDS, MEADOW, SHORE, SOFT, WAYS, inLand, landAt } from './parkLands.js';
import { PARK, PRINTS } from './parkList.js';
import { printShape } from './parkTrail.js';

// The picture covers this much of the ground: [x, z, wide, deep].
const BOX = [-164, -140, 364, 230],
  FINE = 3.4; // dots for each step

// Paints all the lands in one picture. They have no hard edges anywhere.
function paintLands(fine) {
  const c = document.createElement('canvas'),
    p = c.getContext('2d'),
    [bx, bz, wide, deep] = BOX;
  c.width = Math.round(wide * fine);
  c.height = Math.round(deep * fine);
  p.scale(fine, fine);
  p.translate(-bx, -bz);
  p.fillStyle = MEADOW.colour;
  p.fillRect(bx, bz, wide, deep);
  const blob = (x, z, w, d, colour, deepIn = 0.6, strong = 1) => {
    p.save();
    p.translate(x, z);
    p.scale(w, d);
    const g = p.createRadialGradient(0, 0, 0, 0, 0, 1),
      { r, g: green, b } = new Color(colour).convertLinearToSRGB(),
      tone = (a) => `rgba(${Math.round(r * 255)},${Math.round(green * 255)},${Math.round(b * 255)},${a})`;
    g.addColorStop(0, tone(strong));
    g.addColorStop(deepIn, tone(strong));
    g.addColorStop(1, tone(0));
    p.fillStyle = g;
    p.beginPath();
    p.arc(0, 0, 1, 0, TAU);
    p.fill();
    p.restore();
  };
  // Lighter and darker places in the meadow.
  for (let i = 0; i < 150; i += 1)
    blob(bx + odd(i) * wide, bz + odd(i + 40) * deep, 8 + odd(i + 3) * 15, 6 + odd(i + 5) * 11, MEADOW.spots[i % 3], 0.1, 0.75);
  for (const [n, land] of LANDS.entries()) {
    const { x, z, w, d, colour, spots } = land;
    // A land has bays and noses, not the edge of a coin.
    blob(x, z, w * 1.12, d * 1.12, colour, 0.8);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * TAU + n,
        r = 0.86 + odd(i + n * 20) * 0.16;
      blob(x + Math.cos(a) * w * r, z + Math.sin(a) * d * r, w * 0.24, d * 0.26, colour, 0.5);
    }
    for (let i = 0; i < 46; i += 1) {
      const a = odd(i + n * 50) * TAU,
        r = Math.sqrt(odd(i + n * 70 + 9)) * 0.92;
      blob(
        x + Math.cos(a) * w * r,
        z + Math.sin(a) * d * r,
        3 + odd(i + 6) * 8,
        2.4 + odd(i + 8) * 6,
        spots[i % spots.length],
        0.15,
        0.8,
      );
    }
  }
  // Home is light green, and sandy ways lead out of it.
  p.lineCap = p.lineJoin = 'round';
  for (const [w, colour] of [
    [6.4, '#d8c98066'],
    [4.4, '#e6cd92aa'],
    [2.8, '#efdcaa'],
  ])
    for (const way of WAYS) {
      p.strokeStyle = colour;
      p.lineWidth = w;
      p.beginPath();
      p.moveTo(...way[0]);
      for (let i = 1; i < way.length - 1; i += 1) {
        const [x, z] = way[i],
          [nx, nz] = way[i + 1];
        p.quadraticCurveTo(x, z, (x + nx) / 2, (z + nz) / 2);
      }
      p.lineTo(...way.at(-1));
      p.stroke();
    }
  blob(0, 0, 21, 14.5, '#b4df84', 0.72);
  blob(0, 1, 13, 8, '#c4e695', 0.3, 0.8);
  // Wet sand along the sea.
  const wet = p.createLinearGradient(0, SHORE - 7, 0, SHORE);
  wet.addColorStop(0, '#d2b27a00');
  wet.addColorStop(1, '#c9a86eff');
  p.fillStyle = wet;
  p.fillRect(-24, SHORE - 7, 144, 30);
  return c;
}

// The ground of the whole park, with the sea at its south side.
export function makeGround(stage) {
  const { scene, own, light, reduced } = stage,
    map = own(new CanvasTexture(paintLands(light ? FINE * 0.6 : FINE)));
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 4;
  const flat = own(new PlaneGeometry(1, 1)),
    lay = (material, x, y, z, w, d) => {
      const m = new Mesh(flat, material);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      m.scale.set(w, d, 1);
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };
  lay(painted(own, map, BOX), 0, -0.06, 0, 660, 660);
  const sea = lay(own(new MeshStandardMaterial({ color: '#35b3e4', roughness: 0.16 })), 48, -0.03, SHORE + 60, 560, 120),
    foam = [0, 1, 2].map((i) =>
      lay(
        own(new MeshBasicMaterial({ color: i ? '#9fe4fa' : '#ffffff', transparent: true, opacity: i ? 0.7 : 0.95 })),
        48,
        -0.02 + i * -0.002,
        SHORE,
        560,
        [0.7, 1.3, 1.1][i],
      ),
    );
  return {
    tick(clock) {
      const at = SHORE + (reduced ? 0 : Math.sin(clock * 0.9) * 0.9);
      sea.position.z = at + 60;
      foam[0].position.z = at;
      foam[1].position.z = at + 1.1;
      foam[2].position.z = at + 4.6 + Math.sin(clock * 0.6) * 0.8 * (reduced ? 0 : 1);
    },
  };
}

// The footprints of the one he rides, on soft ground. Every kind has its own feet.
const MANY = 46;
export function makeSteps(stage) {
  const { scene, own } = stage,
    paint = own(
      new MeshBasicMaterial({
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    ),
    marks = new InstancedMesh(own(printShape([[0, 0, 0.5, 0.6, 0]])), paint, MANY),
    shapes = new Map(),
    m4 = new Matrix4(),
    turn = new Quaternion(),
    up = new Vector3(0, 1, 0),
    at = new Vector3(),
    big = new Vector3(),
    tint = new Color();
  let next = 0,
    last = null,
    side = 1,
    kind = null;
  marks.frustumCulled = false;
  scene.add(marks);
  function clear() {
    m4.makeScale(0, 0, 0);
    for (let i = 0; i < MANY; i += 1) marks.setMatrixAt(i, m4);
    marks.instanceMatrix.needsUpdate = true;
    last = null;
  }
  clear();
  return {
    clear,
    tick(rider, walking) {
      marks.visible = walking;
      if (!walking || rider.id === 'ptero' || rider.y < -0.1) {
        last = null;
        return;
      }
      const { print } = PARK[rider.id];
      if (print !== kind) {
        if (!shapes.has(print)) {
          // Only turned the way that he goes: its toes to +x.
          const g = own(printShapeOf(print));
          g.rotateY(-Math.PI / 2);
          shapes.set(print, g);
        }
        marks.geometry = shapes.get(print);
        kind = print;
        clear();
      }
      last ??= [rider.x, rider.z];
      if (Math.hypot(rider.x - last[0], rider.z - last[1]) < 0.85 * rider.big) return;
      last = [rider.x, rider.z];
      side = -side;
      const soft = SOFT[landAt(rider.x, rider.z).id];
      if (!soft) return;
      const a = rider.turn,
        off = side * 0.42 * rider.big,
        size = 0.62 * rider.big;
      at.set(rider.x + Math.sin(a) * off, 0.02, rider.z + Math.cos(a) * off);
      m4.compose(at, turn.setFromAxisAngle(up, a), big.set(size, 1, size));
      marks.setMatrixAt(next, m4);
      marks.setColorAt(next, tint.set(soft));
      marks.instanceMatrix.needsUpdate = true;
      marks.instanceColor.needsUpdate = true;
      next = (next + 1) % MANY;
    },
    dispose: () => marks.dispose(),
  };
}
const printShapeOf = (print) => printShape(PRINTS[print]);

// What is in the air: snow in the snow, sparks over the ashes, small lights in the swamp.
export function makeAir(stage) {
  const { burst, reduced } = stage,
    AIR = {
      snow: [16, { colours: ['#ffffff', '#e6f4ff'], speed: 0.8, fall: 0.6, up: -1.2, life: 4, size: 0.9 }, 9],
      ash: [5, { colours: ['#ff9a3d', '#ffcf5a'], speed: 1.2, fall: -1.4, life: 2.6, size: 0.7 }, 0.3],
      swamp: [5, { colours: ['#fff6a0', '#d9ff9a'], speed: 0.7, fall: -0.4, life: 2.6, size: 0.8 }, 1],
      wood: [3, { colours: ['#fff0a8', '#ffffff'], speed: 0.6, fall: -0.3, life: 2.6, size: 0.6 }, 1.2],
    },
    p = new Vector3();
  return (dt, rider) => {
    const land = landAt(rider.x, rider.z),
      one = AIR[land.id];
    if (!one || reduced || Math.random() > dt * one[0] * Math.min(1, 2 * inLand(land, rider.x, rider.z))) return;
    p.set(rider.x + (Math.random() - 0.5) * 28, one[2], rider.z - 5 + (Math.random() - 0.5) * 20);
    burst(p, 1, one[1]);
  };
}
