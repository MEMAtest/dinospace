import { ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Shape } from 'three';
import { TAU } from '../worldquest/questKit.js';

const arrow = (wide, long) => {
  const s = new Shape(),
    neck = wide * 0.42;
  s.moveTo(-neck, -long);
  s.lineTo(neck, -long);
  s.lineTo(neck, 0);
  s.lineTo(wide, 0);
  s.lineTo(0, wide * 1.25);
  s.lineTo(-wide, 0);
  s.lineTo(-neck, 0);
  s.closePath();
  return s;
};

// The golden arrow that lies on the ground in front of him and shows the way. Nobody is ever behind it: it is drawn
// under the dinosaurs, far enough from the one he rides, and it goes away when somebody stands where it would be.
const ROOM = 2.7;
export function makeGuide(stage) {
  const { scene, own, reduced } = stage,
    gold = own(
      new MeshPhysicalMaterial({
        color: '#ffc81a',
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        emissive: '#ff9d00',
        emissiveIntensity: 0.35,
        transparent: true,
      }),
    ),
    white = own(new MeshBasicMaterial({ color: '#ffffff', transparent: true })),
    body = new Mesh(
      own(
        new ExtrudeGeometry(arrow(1.15, 1.25), {
          depth: 0.34,
          bevelEnabled: true,
          bevelSize: 0.16,
          bevelThickness: 0.16,
          bevelSegments: 5,
        }),
      ),
      gold,
    ),
    rim = new Mesh(
      own(new ExtrudeGeometry(arrow(1.3, 1.35), { depth: 0.1, bevelEnabled: true, bevelSize: 0.24, bevelThickness: 0.05 })),
      white,
    ),
    lying = new Group(),
    g = new Group();
  body.castShadow = false;
  rim.position.z = -0.12;
  lying.add(body, rim);
  // Its tip to +z, its face up, and a little towards who is looking.
  lying.rotation.x = Math.PI / 2;
  lying.scale.z = -1;
  g.add(lying);
  scene.add(g);
  let turn = 0,
    shown = 0,
    clear = 1,
    hand = 1;
  return {
    // `others` are the places of everybody else.
    tick(dt, clock, to, from, others = []) {
      shown += ((to ? 1 : 0) - shown) * Math.min(1, dt * 8);
      g.visible = shown > 0.03;
      if (!g.visible) return;
      if (to) {
        const want = Math.atan2(to[0] - from.x, to[1] - from.z);
        let d = want - turn;
        d -= Math.round(d / TAU) * TAU;
        turn += shown < 0.1 ? d : d * Math.min(1, dt * 7);
      }
      if (Math.abs(Math.sin(turn)) > 0.3) hand = Math.sign(Math.sin(turn));
      const push = reduced ? 0 : Math.sin(clock * 5) * 0.35,
        narrow = stage.size.width < stage.size.height * 0.7,
        size = narrow ? 0.72 : 0.92,
        low = stage.size.height < 480,
        // In front of its nose. When it points up the picture his head would hide it, and on a low screen there is no
        // room under him: then it lies beside him.
        r = from.big * 1.75 + size * 1.6 + push,
        up = -Math.cos(turn),
        away = Math.max(0, (low ? Math.abs(up) : up) - 0.4) / 0.6,
        beside = away * (from.big * 1.1 + size * 1.5),
        // On a narrow screen it stays inside the picture.
        side = ((1.05 * stage.size.width) / stage.size.height) * 8.4 - 1.3,
        x = from.x + Math.min(side, Math.max(-side, Math.sin(turn) * r + hand * beside)),
        z = from.z + Math.cos(turn) * r * (1 - away * (up > 0 ? 0.35 : 0.7)),
        free = others.every(([a, b]) => Math.hypot(a - x, b - z) > ROOM && !(Math.abs(a - x) < 1.6 && b > z && b - z < 5));
      clear += ((free ? 1 : 0) - clear) * Math.min(1, dt * 9);
      g.position.set(x, 1, z); // over the flowers
      g.rotation.y = turn;
      g.scale.setScalar(Math.max(0.001, shown * clear * size));
    },
  };
}
