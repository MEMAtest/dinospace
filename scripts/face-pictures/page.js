import { createMirror } from '/src/components/games/faces/mirrorWorld.js';
import { findFaces, openTracker } from '/src/components/games/faces/faceTracker.js';
import { Box3, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { bake } from '/src/components/little/games/train/trainModels.js';
import { paintOf } from '/src/components/games/faces/facePaint.js';
import { EXTRAS, NOSES, TOPS } from '/src/components/games/faces/maskParts.js';
import { ANIMAL, COLOURS, PARTS, mixOf } from '/src/components/games/faces/facesPlan.js';

// take.mjs opens this page and asks for pictures one by one.
const mirror = createMirror(document.querySelector('canvas'), { reduced: true });
// `part` cuts out the middle: [left, top, how wide], as parts of the picture.
const small = (sheet, size, [x, y, w] = [0, 0, 1]) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(sheet, x * sheet.width, y * sheet.width, w * sheet.width, w * sheet.width, 0, 0, size, size);
  return c.toDataURL('image/webp', 0.9);
};
window.toy = (mix, mood = {}, size = 200, cut = [0.14, 0.09, 0.72], at = [0, -0.12]) => {
  mirror.setToy(true);
  mirror.wear(0, mix);
  mirror.steer.x = at[0];
  mirror.steer.y = at[1];
  mirror.steer.mood = { smile: 0.5, ...mood };
  for (let i = 0; i < 90; i += 1) mirror.draw(0.033);
  return small(mirror.photo(900), size, cut);
};
window.onFace = async (src, mixes) => {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const tracker = await openTracker();
  mirror.setToy(false);
  mixes.forEach((mix, i) => mirror.wear(i, mix));
  for (let i = 0; i < 12; i += 1) {
    mirror.see(picture, findFaces(tracker, picture), performance.now() + i * 40);
    mirror.draw(0.1);
  }
  return mirror.photo(900).toDataURL('image/jpeg', 0.9);
};
window.food = (id, size = 160) => {
  mirror.setToy(true);
  mirror.wear(0, mixOf('lion'));
  const one = mirror.drop(id);
  mirror.steer.x = 90;
  for (let i = 0; i < 60; i += 1) mirror.draw(0.05);
  one.at(320, 320, 430, 0.35, 0.1);
  const sheet = mirror.photo(900);
  one.gone();
  return small(sheet, size);
};
// One part of the maker by itself, in the colours of its own animal.
window.part = (kind, id, size = 150) => {
  const only = { TOPS, NOSES, EXTRAS }[kind],
    tones = COLOURS[ANIMAL[id]?.colour ?? 'gold'],
    g = new Group();
  const { scene, camera, k, solid, glow, renderer } = mirror.studio;
  mirror.setToy(true);
  only[id](k, g, tones);
  bake(g, solid, glow);
  g.traverse((node) => {
    const { ear, trunk, tongue } = node.userData;
    if (ear) {
      node.rotation.z = -ear.s * ear.lean * (ear.axis === 'y' ? 0 : 1);
    }
    if (trunk !== undefined) node.rotation.x = trunk ? -0.16 : -0.5;
    if (tongue) node.visible = true;
  });
  // Two ears by themselves look like two dots: they sit on a plain head.
  if (kind === 'TOPS') {
    const ball = (x, y, z, r, colour, tall = 1) => {
      const one = new Mesh(new SphereGeometry(r, 40, 30), new MeshStandardMaterial({ color: colour, roughness: 0.6 }));
      one.position.set(x, y, z);
      one.scale.y = tall;
      g.add(one);
    };
    ball(0, 0, -0.12, 0.88, '#f0dcc4', 1.1);
    for (const s of [-1, 1]) ball(s * 0.3, 0.04, 0.7, 0.11, '#24305c', 1.25);
  }
  if (kind === 'NOSES' && id !== 'elephant') g.rotation.y = 0.35;
  const box = new Box3().setFromObject(g),
    mid = box.getCenter(new Vector3()),
    wide = box.getSize(new Vector3()),
    s = 13 / Math.min(kind === 'NOSES' && id !== 'elephant' ? 0.95 : 99, Math.max(wide.x, wide.y)),
    hold = new Group();
  g.position.copy(mid).negate();
  hold.add(g);
  hold.scale.setScalar(s);
  hold.position.z = -15;
  scene.add(hold);
  camera.clearViewOffset();
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  renderer.clear();
  renderer.render(scene, camera);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(document.querySelector('canvas'), 0, 0, size, size);
  hold.removeFromParent();
  return c.toDataURL('image/webp', 0.9);
};
// Face paint, on a round face.
window.paint = (id, size = 150) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const d = c.getContext('2d'),
    s = size / 150;
  d.scale(s, s);
  d.beginPath();
  d.ellipse(75, 75, 60, 71, 0, 0, 7);
  d.fillStyle = '#a86b48';
  d.fill();
  d.clip();
  d.drawImage(paintOf(id, ANIMAL[id].colour).image, 8, 0, 134, 152);
  for (const x of [50, 100]) {
    d.fillStyle = '#fff';
    d.beginPath();
    d.ellipse(x, 53, 12, 8, 0, 0, 7);
    d.fill();
    d.fillStyle = '#24305c';
    d.beginPath();
    d.arc(x, 53, 6.5, 0, 7);
    d.fill();
    d.fillStyle = '#fff';
    d.beginPath();
    d.arc(x + 2, 51, 2, 0, 7);
    d.fill();
  }
  d.strokeStyle = '#7c2338';
  d.lineWidth = 4;
  d.lineCap = 'round';
  d.beginPath();
  d.arc(75, 88, 20, 0.5, Math.PI - 0.5);
  d.stroke();
  return c.toDataURL('image/webp', 0.9);
};
window.PARTS = PARTS;
window.ANIMAL = ANIMAL;
window.mixOf = mixOf;
window.ready = true;
