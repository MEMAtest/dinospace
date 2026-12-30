// Boards and tables for fine games: a brass frame, a plaster table, lettering and soft shadows.
import { ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, Shape } from 'three';
import { paper, stone, FINE } from './stuff.js';

export const SERIF = '"Fine Serif", "Source Serif 4", "Noto Serif", Georgia, serif';
export function rounded(make, w, h, r) {
  const [x, y] = [w / 2, h / 2],
    s = new make();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// A frame `wide` × `deep` inside, `rim` thick and `high` tall, with its top at `top`.
export function frame(stage, paint, { wide, deep = wide, rim, high, top, corner = 0.05, edge = 0.026 }) {
  const s = rounded(Shape, wide + rim * 2, deep + rim * 2, corner);
  s.holes.push(rounded(Path, wide, deep, 0.012));
  const shape = stage.own(
      new ExtrudeGeometry(s, {
        depth: high - edge * 2,
        bevelEnabled: true,
        bevelThickness: edge,
        bevelSize: edge,
        bevelOffset: -edge,
        bevelSegments: 5,
        curveSegments: 8,
      }).rotateX(-Math.PI / 2),
    ),
    one = new Mesh(shape, paint);
  one.position.y = top - high + edge;
  one.castShadow = one.receiveShadow = true;
  return one;
}
// Writing on something: `draw(g, w, h)` on glass, lying down or standing up.
export function lettering(stage, w, h, dense, draw, { flat = true, opacity = 1 } = {}) {
  const shape = new PlaneGeometry(w, h);
  if (flat) shape.rotateX(-Math.PI / 2);
  const one = new Mesh(
    stage.own(shape),
    stage.own(
      new MeshBasicMaterial({
        map: stage.own(paper(Math.round(w * dense), Math.round(h * dense), draw)),
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    ),
  );
  one.renderOrder = 1;
  // The writing is drawn once more when its letters have come.
  document.fonts?.load?.(`600 40px ${SERIF}`).then(() => {
    const { map } = one.material,
      g = map.image.getContext('2d');
    g.reset?.();
    draw(g, map.image.width, map.image.height);
    map.needsUpdate = true;
  });
  return one;
}
// The table: pale plaster, a little darker far from the light, and the soft shadow of the board.
export function plasterTable(stage, y, { wide, deep = wide }) {
  const { own } = stage,
    group = new Group(),
    size = 44,
    top = new Mesh(
      own(new PlaneGeometry(size, size).rotateX(-Math.PI / 2)),
      own(
        new MeshStandardMaterial({
          roughness: 0.95,
          envMapIntensity: 0,
          map: own(
            paper(2048, 2048, (g, w) => {
              stone(g, 0, 0, w, w, FINE.plaster, 21, { cloud: 0.05, grain: 0.06, scratch: 0.05, size: 1 });
              const soft = g.createRadialGradient(w * 0.42, w * 0.44, w * 0.1, w * 0.5, w * 0.5, w * 0.6);
              soft.addColorStop(0, 'rgba(255,250,244,.35)');
              soft.addColorStop(0.5, 'rgba(255,250,244,0)');
              soft.addColorStop(1, 'rgba(120,92,70,.4)');
              g.fillStyle = soft;
              g.fillRect(0, 0, w, w);
            }),
          ),
        }),
      ),
    ),
    more = 2.4,
    shade = lettering(
      stage,
      wide + more,
      deep + more,
      42,
      (g, w, h) => {
        const edge = (more / 2) * 42;
        g.shadowColor = 'rgba(58,36,20,.95)';
        g.shadowBlur = edge * 0.62;
        g.shadowOffsetX = w + edge * 0.16;
        g.shadowOffsetY = edge * 0.2;
        g.fillStyle = '#000';
        g.fillRect(edge - w, edge, w - edge * 2, h - edge * 2);
      },
      { opacity: 0.62 },
    );
  top.receiveShadow = true;
  shade.position.y = 0.012;
  shade.renderOrder = 0;
  group.add(top, shade);
  group.position.y = y;
  return group;
}
