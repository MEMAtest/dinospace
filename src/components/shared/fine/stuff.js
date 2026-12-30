// What fine games are made of: ivory, dark wood, limestone, slate and brass, and the studio whose windows show in them.
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PMREMGenerator,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
} from 'three';
import { letGo } from '../polish.js';

export const FINE = Object.freeze({
  ivory: '#efe5d4',
  wood: '#4a2f20',
  lime: '#dfcfc0',
  slate: '#75604f',
  brass: '#d3ae70',
  plaster: '#d5ccc6',
  ink: '#2b2119',
});
// The light in the room where the good table stands.
export const ROOM = Object.freeze({
  top: '#d9cec5',
  low: '#d9cec5',
  fog: '#cfc3b8',
  air: ['#fbf6f2', '#c9b9ab', 2.3],
  sun: ['#fff3e6', 1.4],
});
export const odd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export function paper(w, h, draw, { sharp = 8, repeat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = sharp;
  if (repeat) map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}
// Stone: soft clouds, fine grains and a few short scratches, on a colour.
export function stone(g, x, y, w, h, colour, seed, { cloud = 0.1, grain = 0.05, scratch = 0.12, size = 1 } = {}) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
  const much = Math.max(w, h);
  for (let i = 0; i < 16; i += 1) {
    const cx = x + odd(seed + i) * w,
      cy = y + odd(seed + i * 3.3 + 7) * h,
      r = much * (0.12 + odd(seed + i * 5.1) * 0.34),
      soft = g.createRadialGradient(cx, cy, 0, cx, cy, r),
      tone = i % 2 ? '255,246,232' : '60,38,22';
    soft.addColorStop(0, `rgba(${tone},${cloud * (0.4 + odd(seed + i * 9) * 0.6)})`);
    soft.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = soft;
    g.fillRect(x, y, w, h);
  }
  const grains = Math.min(9000, (w * h) / (26 * size));
  for (let i = 0; i < grains; i += 1) {
    const a = odd(seed * 3 + i * 1.7),
      b = odd(seed * 5 + i * 2.3 + 1),
      c = odd(seed + i * 0.77);
    g.fillStyle = c > 0.5 ? `rgba(255,248,236,${grain * c})` : `rgba(48,30,18,${grain * (1 - c)})`;
    g.fillRect(x + a * w, y + b * h, (0.8 + c * 1.6) * size, (0.8 + (1 - c) * 1.6) * size);
  }
  g.lineWidth = 0.9 * size;
  for (let i = 0; i < (w * h) / (1500 * size); i += 1) {
    const cx = x + odd(seed * 11 + i) * w,
      cy = y + odd(seed * 13 + i * 1.9) * h,
      way = odd(seed + i * 4.7) * Math.PI,
      long = (4 + odd(i + seed * 2) * 13) * size;
    g.strokeStyle = i % 3 ? `rgba(255,244,226,${scratch * odd(i * 7 + seed)})` : `rgba(40,24,14,${scratch * odd(i * 5 + seed)})`;
    g.beginPath();
    g.moveTo(cx, cy);
    g.quadraticCurveTo(
      cx + Math.cos(way + 0.4) * long * 0.5,
      cy + Math.sin(way + 0.4) * long * 0.5,
      cx + Math.cos(way) * long,
      cy + Math.sin(way) * long,
    );
    g.stroke();
  }
  g.restore();
}
// A photographer's room: a big soft window on the left, a smaller one on the right, a lamp above, and a warm floor.
export function studio(renderer) {
  const room = new Scene(),
    box = new BoxGeometry(),
    paints = [],
    put = (colour, much, [w, h, d], [x, y, z], side) => {
      const paint = new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(much), ...(side && { side }) }),
        one = new Mesh(box, paint);
      one.scale.set(w, h, d);
      one.position.set(x, y, z);
      paints.push(paint);
      room.add(one);
    };
  put('#cdbfb2', 0.62, [20, 12, 20], [0, 4, 0], BackSide);
  put('#c0a890', 0.6, [19, 0.2, 19], [0, -1.8, 0]);
  put('#fff0dc', 1.1, [12, 2.4, 0.2], [0, 0.4, 9.7]);
  put('#fff6ea', 7, [0.2, 5.5, 8], [-9, 5, 1]);
  put('#fff1e0', 2.4, [0.2, 4, 3], [9, 4.5, 3]);
  put('#ffffff', 4.2, [7, 0.2, 4], [-1, 9.6, 2]);
  put('#fff4e6', 1.8, [5, 3, 0.2], [2, 5, 9.6]);
  put('#2c221b', 1, [3, 7, 0.2], [6.5, 3, -9.5]);
  const maker = new PMREMGenerator(renderer),
    made = maker.fromScene(room, 0.025);
  letGo(renderer, room, made);
  maker.dispose();
  box.dispose();
  paints.forEach((one) => one.dispose());
  return made;
}
export function fineStuff(stage) {
  const { own, renderer } = stage,
    windows = own(studio(renderer)).texture,
    of = (more) => own(new MeshPhysicalMaterial({ envMap: windows, vertexColors: true, ...more })),
    grain = own(
      paper(
        512,
        512,
        (g, w, h) => {
          g.fillStyle = '#fff';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 260; i += 1) {
            g.strokeStyle = `rgba(20,8,2,${0.03 + odd(i) * 0.1})`;
            g.lineWidth = 0.6 + odd(i * 3) * 2.2;
            const x = odd(i * 7.7) * w,
              bend = (odd(i * 2.1) - 0.5) * 26;
            g.beginPath();
            g.moveTo(x, 0);
            g.bezierCurveTo(x + bend, h * 0.3, x - bend, h * 0.7, x, h);
            g.stroke();
          }
        },
        { repeat: true },
      ),
    );
  grain.repeat.set(2, 1);
  return {
    windows,
    ivory: of({ color: FINE.ivory, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.62 }),
    wood: of({ color: '#4b2f22', map: grain, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.26, envMapIntensity: 0.8 }),
    brass: of({ color: FINE.brass, metalness: 1, roughness: 0.36, envMapIntensity: 1.5, vertexColors: false }),
    // Polished, for the things that he moves.
    gold: of({ color: '#d6aa5c', metalness: 1, roughness: 0.24, envMapIntensity: 1.7, vertexColors: false }),
  };
}
