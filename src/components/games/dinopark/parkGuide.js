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

// The big golden arrow that goes in front of him and shows the way.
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
  body.castShadow = true;
  // It is drawn last and in front of everything, so that no tent and no dinosaur ever hides it.
  rim.renderOrder = 98;
  body.renderOrder = 99;
  rim.onBeforeRender = (renderer) => renderer.clearDepth();
  rim.position.z = -0.12;
  lying.add(body, rim);
  // Its tip to +z, its face up, and a little towards who is looking.
  lying.rotation.x = Math.PI / 2;
  lying.scale.z = -1;
  g.add(lying);
  scene.add(g);
  let turn = 0,
    shown = 0;
  return {
    tick(dt, clock, to, from) {
      shown += ((to ? 1 : 0) - shown) * Math.min(1, dt * 8);
      g.visible = shown > 0.03;
      if (!g.visible) return;
      if (to) {
        const want = Math.atan2(to[0] - from.x, to[1] - from.z);
        let d = want - turn;
        d -= Math.round(d / TAU) * TAU;
        turn += shown < 0.1 ? d : d * Math.min(1, dt * 7);
      }
      const push = reduced ? 0 : Math.sin(clock * 5) * 0.45,
        // On a narrow screen it stays closer, or it would be out of the picture.
        r = (stage.size.width < stage.size.height * 0.7 ? 3.4 : 4.9) + push;
      g.position.set(from.x + Math.sin(turn) * r, 1.3, from.z + Math.cos(turn) * r);
      g.rotation.y = turn;
      g.scale.setScalar(shown * 1.12);
    },
  };
}
