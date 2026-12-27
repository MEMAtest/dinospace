import {
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { bake } from '../../little/games/train/trainModels.js';
import { clamp, lerp, odd, smooth } from '../dinos/stage.js';
import { buildBone } from './parkBones.js';
import { BONES } from './parkList.js';

const SIZE = 2.35;
// The middle of each skeleton, so it lies in the middle of the sand: [along, high].
const MID = { trex: [-0.3, 1.7], trike: [0.05, 1.45], stego: [-0.25, 1.4], brachio: [-0.3, 2.2] };
const TALL = { trex: 3.4, trike: 3, stego: 3, brachio: 4.5 };

// The sand pit where a skeleton is put together, bone by bone.
export function makeDig(stage, [x, z]) {
  const { k, solid, glow, scene, own, burst } = stage,
    pit = new Group();
  k.egg(pit, '#c99a63', [0, -0.1, 0], [25, 0.3, 21]);
  k.egg(pit, '#e9c98d', [0, 0, 0], [23, 0.3, 19]);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    k.rock(pit, 0.6 + odd(i) * 0.5, ['#a8a498', '#9aa39a', '#b7a58a'][i % 3], Math.cos(a) * 12.2, 0.2, Math.sin(a) * 10.2);
  }
  // A spade and a brush, so everybody sees what this place is for.
  k.limb(pit, '#8a5a34', [-9.6, 0.3, 6.6], [-8.6, 2.6, 6.2], 0.12);
  k.box(pit, 0.9, 1.1, 0.12, '#8a94ad', -9.8, 0.2, 6.7, 0.05);
  bake(pit, solid, glow);
  pit.position.set(x, 0, z);
  scene.add(pit);
  const shade = own(new MeshBasicMaterial({ color: '#8a6338', transparent: true, opacity: 0.92 })),
    here = own(new MeshBasicMaterial({ color: '#ff8a1f' })),
    // A soft light under the place that is waiting.
    c = document.createElement('canvas');
  c.width = c.height = 64;
  const g2 = c.getContext('2d'),
    ring = g2.createRadialGradient(32, 32, 4, 32, 32, 32);
  ring.addColorStop(0, 'rgba(255,240,120,.95)');
  ring.addColorStop(1, 'rgba(255,240,120,0)');
  g2.fillStyle = ring;
  g2.fillRect(0, 0, 64, 64);
  const map = own(new CanvasTexture(c));
  map.colorSpace = SRGBColorSpace;
  const lamp = new Mesh(
    own(new CircleGeometry(1, 30)),
    own(new MeshBasicMaterial({ map, transparent: true, depthWrite: false })),
  );
  lamp.rotation.x = -Math.PI / 2;
  lamp.visible = false;
  scene.add(lamp);
  const cream = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  let dino = null,
    whole = null,
    parts = {},
    wanted = null,
    up = 0,
    rise = false;
  const free = (g) => {
    g.traverse((m) => m.userData.baked && m.geometry.dispose());
    g.removeFromParent();
  };
  function clear() {
    Object.values(parts).forEach(({ bone, dark }) => {
      free(bone);
      free(dark);
    });
    whole?.removeFromParent();
    whole = dino = wanted = null;
    parts = {};
    up = 0;
    rise = false;
    lamp.visible = false;
  }
  const spread = () => (dino === 'brachio' ? 0.84 : 1);
  return {
    clear,
    begin(id, placed) {
      clear();
      dino = id;
      whole = new Group();
      const [mx, my] = MID[id],
        s = SIZE * spread();
      whole.scale.setScalar(s);
      whole.position.set(x - mx * s, 0.35, z + my * s);
      whole.rotation.x = -Math.PI / 2;
      scene.add(whole);
      BONES.forEach((name) => {
        const bone = bake(buildBone(k, id, name), solid, glow),
          dark = bake(buildBone(k, id, name), solid, glow),
          there = placed.includes(name);
        bone.traverse((m) => {
          if (m.isMesh) m.material = cream;
        });
        dark.traverse((m) => {
          if (!m.isMesh) return;
          m.material = shade;
          m.castShadow = m.receiveShadow = false;
        });
        dark.scale.z = 0.012;
        dark.position.z = -0.06;
        dark.visible = !there;
        bone.visible = there;
        whole.add(bone, dark);
        parts[name] = { bone, dark, t: there ? 1 : 0, in: there };
      });
    },
    next(name) {
      wanted = name;
      Object.entries(parts).forEach(([id, { dark }]) =>
        dark.traverse((m) => {
          if (m.isMesh) m.material = id === name ? here : shade;
        }),
      );
      lamp.visible = Boolean(name);
      if (!name) return;
      const mid = new Vector3();
      let n = 0;
      parts[name].dark.updateWorldMatrix(true, true);
      parts[name].dark.traverse((m) => {
        if (!m.isMesh) return;
        m.geometry.computeBoundingSphere();
        mid.add(m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld));
        n += 1;
      });
      mid.multiplyScalar(1 / Math.max(1, n));
      lamp.position.set(mid.x, 0.2, mid.z);
    },
    place(name) {
      const one = parts[name];
      one.in = true;
      one.t = 0;
      one.bone.visible = true;
      lamp.visible = false;
    },
    dance() {
      rise = true;
      wanted = null;
      lamp.visible = false;
      Object.values(parts).forEach(({ dark }) => {
        dark.visible = false;
      });
      burst(new Vector3(x, 1, z), 40, { colours: ['#f2dcae', '#fff6df'], speed: 8, size: 2 });
    },
    standing: () => rise,
    mid: () => new Vector3(x, 0, z),
    corners: () =>
      rise
        ? [
            new Vector3(x - 10, 0, z - 6),
            new Vector3(x - 8, 0, z + 5),
            new Vector3(x + 8, 0, z + 5),
            new Vector3(x, TALL[dino] * SIZE * spread() + 1.6, z + 3),
          ]
        : [
            new Vector3(x - 9.8, 0, z - 6),
            new Vector3(x - 8, 3, z - 6),
            new Vector3(x + 8, 0, z - 5.4),
            new Vector3(x - 8, 0, z + 5),
            new Vector3(x + 8, 0, z + 5),
          ],
    tick(dt, clock) {
      if (!whole) return;
      if (wanted && !stage.reduced) lamp.scale.setScalar(4.4 + Math.sin(clock * 4) * 0.7);
      else lamp.scale.setScalar(4.4);
      Object.values(parts).forEach((one) => {
        if (!one.in) return;
        const was = one.t;
        one.t = Math.min(1, one.t + dt / 0.55);
        const e = smooth(one.t);
        one.bone.position.set(0, -(1 - e) * 1.6, (1 - e) * 4.5);
        one.bone.rotation.z = (1 - e) * 0.7;
        if (was < 1 && one.t === 1) {
          one.dark.visible = false;
          burst(lamp.position.clone().setY(0.6), 14, { colours: ['#f2dcae', '#ffffff'], speed: 4 });
        }
      });
      up = clamp(up + (rise ? dt / 1.1 : 0), 0, 1);
      if (up > 0) {
        const e = smooth(up),
          s = SIZE * spread(),
          hop = up === 1 && !stage.reduced ? Math.abs(Math.sin(clock * 5)) * 0.9 : 0;
        whole.rotation.set(lerp(-Math.PI / 2, 0, e), up === 1 && !stage.reduced ? Math.sin(clock * 2.5) * 0.55 : 0, 0, 'YXZ');
        whole.position.set(x - MID[dino][0] * s * (1 - e * 0.4), 0.2 + hop, z + lerp(MID[dino][1] * s, 1, e));
      }
    },
  };
}
