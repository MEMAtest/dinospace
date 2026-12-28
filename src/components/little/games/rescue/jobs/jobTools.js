import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  BoxGeometry,
  CylinderGeometry,
  Plane,
  Quaternion,
  SpotLight,
  Vector3,
} from 'three';
import { bake } from '../../train/trainModels.js';
import { numberPlate } from '../streetModels.js';

const UP = new Vector3(0, 1, 0),
  STEPS = 9;

// What the street lends to a rescue. Places are measured from the middle of the house.
export function jobTools({ k, solid, glow, scene, project, ray, gentle, engine, ...rest }) {
  const plates = new Map(),
    wall = new Plane(),
    face = new Vector3();
  return {
    forHome(group, x, active, street) {
      const box = new Group(),
        keep = (thing) => {
          street.kept.push(thing);
          return thing;
        };
      box.position.x = x;
      group.add(box);
      return {
        ...rest,
        k,
        x,
        project,
        active,
        gentle: gentle(),
        // Builds a model once and stands it here. Without a model it is an empty place.
        put(model, dx, y, z) {
          const g = new Group();
          if (model) {
            model(k, g);
            bake(g, solid, glow);
          }
          g.position.set(dx, y, z);
          box.add(g);
          return g;
        },
        sign(n, dx, y, z, size) {
          if (!plates.has(n)) plates.set(n, numberPlate(n));
          const m = new Mesh(
            k.shape('sign', () => new CircleGeometry(1, 30)),
            keep(new MeshBasicMaterial({ map: plates.get(n), transparent: true })),
          );
          m.position.set(dx, y, z);
          m.scale.setScalar(size);
          m.rotation.x = -0.16;
          box.add(m);
          return m;
        },
        water([w, h, d]) {
          return new Mesh(
            keep(new BoxGeometry(w, h, d)),
            keep(
              new MeshStandardMaterial({ color: '#3fb2ee', transparent: true, opacity: 0.62, roughness: 0.2, depthWrite: false }),
            ),
          );
        },
        // A rope between two points, which hangs down a little in the middle.
        rope(colour, r) {
          const mesh = new Group(),
            shape = keep(new CylinderGeometry(r, r, 1, 8)),
            paint = keep(new MeshStandardMaterial({ color: colour, roughness: 0.9 })),
            links = Array.from({ length: STEPS }, () => {
              const one = new Mesh(shape, paint);
              mesh.add(one);
              return one;
            }),
            a = new Vector3(),
            b = new Vector3(),
            turn = new Quaternion();
          group.add(mesh);
          const at = (from, to, sag, t, out) => {
            out.lerpVectors(from, to, t);
            out.y = Math.max(0.08, out.y - Math.sin(t * Math.PI) * sag);
            return out;
          };
          return {
            mesh,
            set(from, to, sag) {
              links.forEach((one, i) => {
                at(from, to, sag, i / STEPS, a);
                at(from, to, sag, (i + 1) / STEPS, b);
                one.position.copy(a).add(b).multiplyScalar(0.5);
                b.sub(a);
                one.scale.y = b.length() * 1.06;
                one.quaternion.copy(turn.setFromUnitVectors(UP, b.normalize()));
              });
            },
          };
        },
        // The lamp on the engine: a real light, and a soft round spot where it falls.
        beam() {
          const lamp = new SpotLight('#fff2c4', 0, 40, 0.2, 0.55, 0.6),
            c = document.createElement('canvas');
          c.width = c.height = 128;
          const p = c.getContext('2d'),
            soft = p.createRadialGradient(64, 64, 6, 64, 64, 64);
          soft.addColorStop(0, 'rgba(255,244,200,.4)');
          soft.addColorStop(0.75, 'rgba(255,238,170,.22)');
          soft.addColorStop(1, 'rgba(255,238,170,0)');
          p.fillStyle = soft;
          p.fillRect(0, 0, 128, 128);
          const spot = new Mesh(
            keep(new CircleGeometry(1.7, 36)),
            keep(
              new MeshBasicMaterial({
                map: keep(new CanvasTexture(c)),
                transparent: true,
                depthWrite: false,
                depthTest: false,
                blending: AdditiveBlending,
              }),
            ),
          );
          spot.renderOrder = 5;
          group.add(lamp, lamp.target, spot);
          keep(lamp);
          return {
            set(at, on) {
              lamp.intensity = on ? 8 : 0;
              spot.visible = on;
              lamp.position.set(engine.position.x + 1, 5, 6);
              lamp.target.position.copy(at);
              spot.position.copy(at).setZ(at.z + 1.2);
            },
          };
        },
        onWall(px, py, z) {
          wall.set(face.set(0, 0, 1), -z);
          return ray(px, py).intersectPlane(wall, new Vector3());
        },
        onGround(px, py, y) {
          wall.set(face.set(0, 1, 0), -y);
          return ray(px, py).intersectPlane(wall, new Vector3());
        },
      };
    },
    dispose() {
      plates.forEach((map) => map.dispose());
      plates.clear();
    },
    scene,
  };
}
