import { Box3, CanvasTexture, Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector3 } from 'three';
import globeMap from '../../../assets/curriculum/globe-map.webp';
import { bake } from '../../little/games/train/trainModels.js';
import { buildThing } from './questModels.js';

export const RADIUS = 5;
const odd = (n) => { const x = Math.sin(n * 91.7 + 3.3) * 43758.5453; return x - Math.floor(x); };
// Latitude and longitude to a direction, matching how the map is wrapped.
export const dirOf = ([lat, lon]) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)); };
const UP = new Vector3(0, 1, 0), FRONT = new Vector3(0, 0.12, 1).normalize();

export function makeGlobe(scene, k, { solid, glow, reduced }) {
  const group = new Group(), ball = new Group(), own = [], hold = (thing) => { own.push(thing); return thing; };
  scene.add(group); group.add(ball);
  const map = hold(new TextureLoader().load(globeMap)); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const earth = new Mesh(hold(new SphereGeometry(RADIUS, 64, 44)), hold(new MeshStandardMaterial({ map, roughness: 0.6 }))); ball.add(earth);
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d'), paint = g.createLinearGradient(0, 0, 0, 1024); paint.addColorStop(0, '#141b5c'); paint.addColorStop(0.55, '#3b2f94'); paint.addColorStop(1, '#6a49b8'); g.fillStyle = paint; g.fillRect(0, 0, 512, 1024);
  const sky = hold(new CanvasTexture(c)); sky.colorSpace = SRGBColorSpace;
  const stars = new Group(); for (let i = 0; i < 120; i += 1) k.ball(stars, 0.06 + (i % 4) * 0.035, i % 6 ? '#ffffff' : '#ffe08a', (odd(i) - 0.5) * 74, (odd(i + 200) - 0.5) * 52, -16 - odd(i + 90) * 10, true); bake(stars, solid, glow); group.add(stars);
  const clouds = new Group(); for (let i = 0; i < 9; i += 1) { const d = dirOf([(odd(i) - 0.5) * 100, i * 40]), one = new Group(); for (const [x, y, s] of [[0, 0, 0.5], [0.4, -0.04, 0.36], [-0.4, -0.05, 0.34], [0.12, 0.2, 0.34]]) k.egg(one, '#ffffff', [x, y, 0], [s * 1.7, s, s * 0.6]); one.position.copy(d).multiplyScalar(RADIUS * 1.13); one.lookAt(0, 0, 0); clouds.add(one); } bake(clouds, solid, glow); ball.add(clouds);
  const pins = {}, ringShape = hold(new TorusGeometry(0.62, 0.07, 8, 30));
  const rocket = bake(buildThing(k, 'rocket'), solid, glow), flame = rocket.userData.wheels[0]; rocket.scale.setScalar(0.72); ball.add(rocket);
  let at = dirOf([20, 5]), turn = null, trip = null, spin = 0, held = false, alarm = null;
  // Sits on the ground, pointing away from the middle of the Earth.
  const stand = (thing, dir, high = 0) => { thing.position.copy(dir).multiplyScalar(RADIUS + high); thing.quaternion.setFromUnitVectors(UP, dir); };
  const facing = (dir) => { const flat = Math.atan2(dir.x, dir.z), tilt = Math.asin(Math.max(-1, Math.min(1, dir.y))) * 0.72; return new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt).multiply(new Quaternion().setFromAxisAngle(UP, -flat)); };
  stand(rocket, at, 0.62);
  return {
    group, ball, sky, pins,
    setPins(list, where) {
      for (const pin of Object.values(pins)) { pin.group.traverse((node) => { if (node.userData.baked) node.geometry.dispose(); }); pin.group.removeFromParent(); }
      for (const { place, pin, done, who } of list) {
        const one = new Group(), model = bake(buildThing(k, who), solid, glow), ring = new Mesh(ringShape, k.paint(done ? '#ffd23c' : '#ffffff', true)), box = new Box3().setFromObject(model), span = box.getSize(new Vector3()), size = 1.75 / Math.max(span.x, span.y, span.z), low = -box.min.y * size + 0.08;
        model.scale.setScalar(size); model.position.y = low; ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; one.add(model, ring); stand(one, dirOf(pin)); one.rotateY(0.6); ball.add(one); pins[place] = { group: one, ring, model, low, dir: dirOf(pin) };
      }
      if (where) { at = dirOf(where); stand(rocket, at.clone().applyAxisAngle(UP, 0.24).normalize(), 0.62); }
    },
    look(dir, now = false) { const to = facing(dir); if (now) { ball.quaternion.copy(to); turn = null; } else turn = { from: ball.quaternion.clone(), to, t: 0 }; spin = 0; },
    setAlarm(place) { alarm = place; },
    grab(on) { held = on; if (on) { turn = null; spin = 0; } },
    drag(dx, dy) { ball.quaternion.premultiply(new Quaternion().setFromAxisAngle(UP, dx)); const pole = UP.clone().applyQuaternion(ball.quaternion); if (!((pole.z > 0.72 && dy > 0) || (pole.z < -0.72 && dy < 0))) ball.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), dy)); spin = dx; },
    fly(place, done) { const { dir } = pins[place]; turn = { from: ball.quaternion.clone(), to: facing(dir), t: 0 }; trip = { from: rocket.position.clone().normalize(), to: dir.clone(), t: 0, done, seconds: reduced ? 0.4 : 2.3 }; },
    tick(now, dt) {
      if (turn) { turn.t = Math.min(1, turn.t + dt / (reduced ? 0.1 : 1.2)); const e = turn.t * turn.t * (3 - 2 * turn.t); ball.quaternion.slerpQuaternions(turn.from, turn.to, e); if (turn.t === 1) turn = null; } else if (!held && !trip) { if (Math.abs(spin) > 0.0002) { ball.quaternion.premultiply(new Quaternion().setFromAxisAngle(UP, spin)); spin *= 0.94; } }
      clouds.rotation.y = now / 60000;
      for (const [place, pin] of Object.entries(pins)) { const loud = place === alarm && !trip; pin.ring.scale.setScalar(loud && !reduced ? 1 + (Math.sin(now / 160) + 1) * 0.24 : 1); pin.model.position.y = pin.low + (loud && !reduced ? Math.abs(Math.sin(now / 260)) * 0.24 : 0); }
      if (trip) {
        trip.t = Math.min(1, trip.t + dt / trip.seconds); const e = trip.t * trip.t * (3 - 2 * trip.t), turnBy = trip.from.angleTo(trip.to), axis = trip.from.clone().cross(trip.to), way = axis.lengthSq() > 1e-6 ? axis.normalize() : UP, dir = trip.from.clone().applyAxisAngle(way, turnBy * e), high = 0.62 + Math.sin(e * Math.PI) * 1.9, was = rocket.position.clone();
        rocket.position.copy(dir).multiplyScalar(RADIUS + high); const go = rocket.position.clone().sub(was); if (go.lengthSq() > 1e-7 && trip.t < 0.97) rocket.quaternion.slerp(new Quaternion().setFromUnitVectors(UP, go.normalize()), Math.min(1, dt * 9));
        flame.visible = true; flame.scale.y = 1.1 + Math.sin(now / 40) * 0.3; if (trip.t === 1) { const { done } = trip; trip = null; done?.(); }
      } else flame.visible = false;
    },
    front: FRONT, flying: () => Boolean(trip),
    drop() { group.traverse((node) => { if (node.userData.baked) node.geometry.dispose(); }); group.removeFromParent(); own.forEach((thing) => thing.dispose()); },
  };
}
