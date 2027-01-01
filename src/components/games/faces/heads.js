// A head that he wears: its parts hang on one group, and `move` lets it do what his own face does.
import {
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { eyeMaterial, furMaterial, furry, glassMaterial, hideMaterial, lampMaterial, screenMaterial } from './furCoat.js';

const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v)),
  near = (from, to, dt, fast) => from + (to - from) * (1 - Math.exp(-dt * fast));
const ball = new SphereGeometry(1, 40, 28),
  // Half a ball: the lid that comes down over the eye.
  cap = new SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);

const lidMaterial = (light, colour) =>
  new ShaderMaterial({
    uniforms: { ...light, colour: { value: new Color(colour) } },
    vertexShader: `varying vec3 vNormal; varying vec3 vSpot;
      void main() { vSpot = position; vNormal = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 sunWay; uniform vec3 sun; uniform vec3 sky; uniform vec3 ground; uniform vec3 colour; varying vec3 vNormal; varying vec3 vSpot;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 c = mix(vec3(0.012, 0.009, 0.01), colour, smoothstep(0.1, 0.24, vSpot.y)); // a dark edge, like lashes
        float soft = clamp((dot(n, sunWay) + 0.3) / 1.3, 0.0, 1.0);
        gl_FragColor = vec4(c * (sun * soft + mix(ground, sky, n.y * 0.5 + 0.5)) * 0.8, 1.0);
        #include <colorspace_fragment>
      }`,
  });

export function buildHead(file, light, { skins = 16 } = {}) {
  const group = new Group(),
    by = {},
    own = [],
    sway = { value: new Vector3() },
    bend = { value: new Vector3() },
    feel = { value: new Vector2() }, // how far his mouth is open, and how much he smiles
    mouth = {
      hinge: { value: new Vector3().fromArray(file.hinge ?? [0, 0, 0]) },
      corner: { value: file.corner ? new Vector3(...file.corner, 1) : new Vector3() },
      face: feel,
    },
    fur = furMaterial(light, { sway, mouth }),
    hides = new Map();
  own.push(fur);
  const hide = (kind, bends) => {
    const id = `${kind}${bends ? '-bends' : ''}`;
    if (!hides.has(id)) {
      const made = hideMaterial(light, kind, mouth, bends ? bend : null);
      hides.set(id, made);
      own.push(made);
    }
    return hides.get(id);
  };
  const coats = [];
  for (const { name, kind, at, shape } of file.parts) {
    const node = new Group(),
      thick = kind === 'fur' ? furry(shape, skins) : shape,
      mesh = new Mesh(thick, kind === 'fur' ? fur : hide(kind, name === 'trunk'));
    node.position.fromArray(at);
    mesh.frustumCulled = false;
    // Bumps are felt in the head's own space, and lit in the room's.
    if (kind !== 'fur')
      mesh.onBeforeRender = () => {
        const { turned, grown } = mesh.material.uniforms;
        if (!turned) return;
        // Only how it is turned; how big it has grown is a number of its own, so that bumps stay as high as they are.
        turned.value.setFromMatrix4(mesh.matrixWorld);
        grown.value = Math.cbrt(Math.abs(turned.value.determinant())) || 1;
        turned.value.multiplyScalar(1 / grown.value);
        mesh.material.uniformsNeedUpdate = true;
      };
    if (kind === 'fur') coats.push(thick);
    own.push(thick);
    node.add(mesh);
    by[name] = node;
    group.add(node);
  }
  // The eyes look where his own eyes look.
  const eyes = [];
  if (file.eye) {
    const { at, r, lid = '#886644', wide = 1, ...look } = file.eye,
      paint = eyeMaterial(light, look),
      skin = lidMaterial(light, lid);
    own.push(paint, skin);
    for (const s of at[0] ? [-1, 1] : [1]) {
      const eye = new Group(),
        globe = new Mesh(ball, paint),
        upper = new Mesh(cap, skin),
        lower = new Mesh(cap, skin);
      eye.position.set(at[0] * s, at[1], at[2]);
      // They look a little outwards, the way the head is round there.
      eye.rotation.y = (file.eye.out ?? 0.16) * s;
      globe.scale.setScalar(r);
      upper.scale.setScalar(r * 1.045);
      lower.scale.setScalar(r * 1.04);
      eye.add(globe, upper, lower);
      group.add(eye);
      eyes.push({ s, globe, upper, lower, wide, paint });
    }
  }
  // The glass of a space helmet, the face of a robot and the lamp on top of it.
  if (file.glass) {
    const clear = glassMaterial(light),
      dome = new Mesh(ball, clear);
    own.push(clear);
    dome.position.fromArray(file.glass.at);
    dome.scale.setScalar(file.glass.r);
    dome.renderOrder = 5;
    group.add(dome);
  }
  let screen = null;
  if (file.screen) {
    const flat = new PlaneGeometry(...file.screen.size);
    screen = screenMaterial();
    own.push(flat, screen);
    const glass = new Mesh(flat, screen);
    glass.position.fromArray(file.screen.at);
    group.add(glass);
  }
  let lamp = null;
  if (file.lamp) {
    lamp = lampMaterial();
    own.push(lamp);
    const bulb = new Mesh(ball, lamp);
    bulb.position.fromArray(file.lamp);
    bulb.scale.setScalar(0.12);
    group.add(bulb);
  }
  if (file.whiskers) {
    const thin = new ShaderMaterial({
      uniforms: { ...light, colour: { value: new Color(file.whisker ?? '#ffffff') } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform vec3 sun; uniform vec3 sky; uniform vec3 colour; void main() { gl_FragColor = vec4(colour * (sun * 0.45 + sky * 0.6), 1.0);\n#include <colorspace_fragment>\n}',
    });
    own.push(thin);
    by.whiskers = [-1, 1].map((s) => {
      const side = new Group();
      file.whiskers.forEach(([x, y, z], i) => {
        const hair = new TubeGeometry(
            new CatmullRomCurve3([
              new Vector3(0, 0, 0),
              new Vector3(s * 0.32, 0.05 - i * 0.05, -0.02),
              new Vector3(s * (0.72 - i * 0.04), -0.02 - i * 0.11, -0.16),
            ]),
            14,
            0.0062,
            5,
          ),
          one = new Mesh(hair, thin);
        // Thinner towards the end.
        const { position } = hair.attributes;
        for (let n = 0; n < position.count; n += 1) {
          const ring = Math.floor(n / 6),
            t = 1 - (ring / 14) * 0.85,
            c = hair.parameters.path.getPointAt(ring / 14);
          position.setXYZ(
            n,
            c.x + (position.getX(n) - c.x) * t,
            c.y + (position.getY(n) - c.y) * t,
            c.z + (position.getZ(n) - c.z) * t,
          );
        }
        one.position.set(x * s, y, z);
        own.push(hair);
        side.add(one);
      });
      group.add(side);
      return side;
    });
  }

  const now = {
      mouth: 0,
      brow: 0,
      smile: 0,
      shut: 0,
      lookX: 0,
      lookY: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      swing: 0,
      speed: 0,
      nod: 0,
      nodSpeed: 0,
      t: Math.random() * 9,
    },
    jawOpen = file.jawOpen ?? 0.36;
  function move(mood, dt, still = false) {
    now.t += dt;
    now.mouth = near(now.mouth, mood.mouth, dt, 22);
    now.shut = near(now.shut, mood.shut, dt, 30);
    for (const key of ['brow', 'smile']) now[key] = near(now[key], mood[key], dt, 14);
    now.lookX = near(now.lookX, mood.lookX ?? 0, dt, 18);
    now.lookY = near(now.lookY, mood.lookY ?? 0, dt, 18);
    // Ears, mane and trunk are a little late when he moves, and swing once more when he stops.
    const time = Math.max(dt, 0.008),
      turn = clamp((mood.yaw - now.yaw + (mood.roll - now.roll) * 1.4) / time, -9, 9),
      nod = clamp((mood.pitch - now.pitch) / time, -9, 9);
    Object.assign(now, { yaw: mood.yaw, roll: mood.roll, pitch: mood.pitch });
    now.speed += (-now.swing * 120 - now.speed * 13 - turn * 13) * dt;
    now.nodSpeed += (-now.nod * 120 - now.nodSpeed * 13 - nod * 13) * dt;
    now.swing = clamp(now.swing + now.speed * dt, -0.7, 0.7);
    now.nod = clamp(now.nod + now.nodSpeed * dt, -0.7, 0.7);
    const breath = still ? 0 : Math.sin(now.t * 1.7) * 0.02;
    sway.value.set(now.swing * 1.1, now.nod * 0.9 + breath, 0);
    feel.value.set(now.mouth * jawOpen, now.smile);
    for (const name of ['jaw', 'teethlow', 'tongue']) if (by[name]) by[name].rotation.x = now.mouth * jawOpen;
    if (by.tongue) by.tongue.visible = now.mouth > 0.06;
    const ear = file.ear ?? {};
    for (const [s, one] of [
      [-1, by.earL],
      [1, by.earR],
    ])
      if (one) {
        const flick = still ? 0 : Math.max(0, Math.sin(now.t * 0.9 + s * 1.3) - 0.97) * 9;
        one.rotation.z =
          -s * (ear.rest ?? 0) + s * now.brow * (ear.lift ?? 0.16) + now.swing * (ear.loose ?? 0.35) - s * flick * 0.12;
        one.rotation.x = now.nod * (ear.loose ?? 0.35) + now.brow * (ear.fore ?? 0.1);
        one.rotation.y = s * (ear.flap ?? 0) * (Math.sin(now.t * 2.1) * 0.12 + now.mouth * 0.5);
      }
    // The trunk hangs in a bow; with an open mouth it curls up and trumpets.
    if (by.trunk)
      bend.value.set(
        0.42 + now.mouth * 1.75 + (still ? 0 : Math.sin(now.t * 1.3) * 0.07) + now.nod * 0.5,
        now.swing * 0.8 + (still ? 0 : Math.sin(now.t * 0.9) * 0.05),
        0,
      );
    if (by.mane) by.mane.rotation.z = now.swing * 0.06;
    by.whiskers?.forEach((side, i) => {
      side.rotation.z = (i ? 1 : -1) * (now.smile * 0.1 + now.mouth * 0.06) + now.swing * 0.05;
    });
    for (const { s, globe, upper, lower, wide, paint } of eyes) {
      globe.rotation.set(-now.lookY * 0.45 + 0.02, now.lookX * 0.38 - s * (file.eye.out ?? 0.16) * 0.38, 0);
      // 0 is wide open, 1 is shut.
      const close = clamp((now.shut - 0.22) * 1.9 + now.smile * 0.08 - now.brow * 0.1, -0.1);
      upper.rotation.set(-0.6 * wide + close * (0.6 * wide + 0.86), 0, -s * (file.eye.slant ?? 0) * (1 - close));
      lower.rotation.set(Math.PI + 1.02 - close * 0.62 - now.smile * 0.2, 0, 0);
      paint.uniforms.wide.value = clamp(0.45 + now.brow * 0.6);
    }
    if (screen) {
      const { uniforms: u } = screen;
      u.mouth.value = now.mouth;
      u.smile.value = now.smile;
      u.shut.value = clamp((now.shut - 0.22) * 1.9);
      u.brow.value = now.brow;
      u.look.value.set(now.lookX, now.lookY);
      u.time.value = still ? 0 : now.t;
    }
    if (lamp) lamp.uniforms.on.value = 0.35 + now.mouth * 0.9 + (still ? 0 : Math.sin(now.t * 3) * 0.12);
    // The knight: up with his eyebrows, and clang, down it comes when he opens his mouth.
    if (by.visor) {
      now.visor = near(now.visor ?? 1, now.mouth > 0.45 ? 0 : 1, dt, now.mouth > 0.45 ? 16 : 7);
      by.visor.rotation.x = -now.visor * (1.02 + now.brow * 0.2);
    }
    if (by.ring) by.ring.rotation.z = now.swing * 1.1;
    if (by.plume) by.plume.rotation.x = now.nod * 0.1;
  }
  const rest = { mouth: 0, brow: 0, smile: 0, shut: 0, yaw: 0, pitch: 0, roll: 0 };
  move(rest, 0.016, true);
  return {
    group,
    by,
    move,
    // A slow tablet gets fewer skins of fur.
    setSkins(n) {
      coats.forEach((one) => {
        const { layer } = one.attributes;
        one.instanceCount = n;
        for (let i = 0; i < layer.count; i += 1) layer.array[i] = Math.min(1, i / n);
        layer.needsUpdate = true;
      });
    },
    dispose() {
      own.forEach((thing) => thing.dispose());
      coats.length = 0;
    },
  };
}
export const shared = [ball, cap];
