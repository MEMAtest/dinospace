import { PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
import { cameraPicture, lumpsOf } from '/src/components/games/faces/cameraPicture.js';
import { findFaces, openTracker } from '/src/components/games/faces/faceTracker.js';
import { createMirror } from '/src/components/games/faces/mirrorWorld.js';
import { WHO } from '/src/components/games/faces/facesPlan.js';

// take.mjs opens this page and asks for pictures one by one.
const mirror = createMirror(document.querySelector('canvas'), { reduced: true });
const sheetOf = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function crop(sheet, size) {
  // Cuts to what is there, with a little air round it.
  const c = sheet.getContext('2d', { willReadFrequently: true }),
    { data } = c.getImageData(0, 0, sheet.width, sheet.height);
  let [l, t, r, b] = [sheet.width, sheet.height, 0, 0];
  for (let y = 0; y < sheet.height; y += 2)
    for (let x = 0; x < sheet.width; x += 2)
      if (data[(y * sheet.width + x) * 4 + 3] > 40) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  const w = Math.max(r - l, b - t) * 1.05,
    out = sheetOf(size);
  out.getContext('2d').drawImage(sheet, (l + r - w) / 2, (t + b - w) / 2, w, w, 0, 0, size, size);
  return out;
}
const link = (sheet) => sheet.toDataURL('image/webp', 0.9);
// The toy, without anything behind it.
async function toy(who, mood = {}) {
  mirror.setToy(true);
  await mirror.wear(0, who);
  mirror.steer.mood = { smile: 0.35, ...mood };
  for (let i = 0; i < 90; i += 1) mirror.draw(0.033);
  const from = document.querySelector('canvas'),
    sheet = sheetOf(from.width, from.height),
    c = sheet.getContext('2d');
  mirror.draw(0);
  c.translate(sheet.width, 0);
  c.scale(-1, 1);
  c.drawImage(from, 0, 0);
  return sheet;
}
window.toy = async (who, mood, size = 200) => link(crop(await toy(who, mood), size));
// A funny shape: the doll is pulled as his own face is in the game.
window.silly = async (shape, size = 200) => {
  const open = shape === 'mouth' ? 0.8 : 0,
    doll = crop(await toy('eyes', { mouth: open, smile: 0.7 }), 700),
    flat = sheetOf(900),
    c = flat.getContext('2d');
  c.drawImage(doll, 100, 100);
  const all = [],
    film = cameraPicture((thing) => (all.push(thing), thing)),
    renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    scene = new Scene(),
    marks = {},
    put = (i, x, y) => {
      marks[i] = { x: (100 + x * 700) / 900, y: (100 + y * 700) / 900 };
    };
  renderer.setSize(900, 900, false);
  renderer.outputColorSpace = SRGBColorSpace;
  // The places on the doll that the lumps want to know.
  put(1, 0.5, 0.58);
  put(13, 0.5, 0.76);
  put(14, 0.5, 0.78);
  put(234, 0.1, 0.5);
  put(454, 0.9, 0.5);
  put(159, 0.32, 0.45);
  put(145, 0.32, 0.45);
  put(386, 0.68, 0.45);
  put(374, 0.68, 0.45);
  film.show(flat, 900, 900);
  scene.add(film.wall);
  // The picture of the camera has no holes; here they are needed, so the shape is drawn once more in white.
  const shot = (sheet) => {
    film.frame.image = sheet;
    film.frame.needsUpdate = true;
    film.pull(lumpsOf(shape, marks, 1, 1, open));
    renderer.render(scene, new PerspectiveCamera());
    const out = sheetOf(900);
    out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    return out;
  };
  const colour = shot(flat),
    white = sheetOf(900),
    w = white.getContext('2d');
  w.drawImage(flat, 0, 0);
  w.globalCompositeOperation = 'source-in';
  w.fillStyle = '#fff';
  w.fillRect(0, 0, 900, 900);
  w.globalCompositeOperation = 'destination-over';
  w.fillStyle = '#000';
  w.fillRect(0, 0, 900, 900);
  const mask = shot(white).getContext('2d').getImageData(0, 0, 900, 900),
    cc = colour.getContext('2d'),
    now = cc.getImageData(0, 0, 900, 900);
  for (let i = 0; i < now.data.length; i += 4) now.data[i + 3] = mask.data[i];
  cc.putImageData(now, 0, 0);
  all.forEach((thing) => thing.dispose());
  renderer.dispose();
  const cut = crop(colour, size);
  if (shape !== 'tiny') return link(cut);
  // Here the joke is how small it is.
  const out = sheetOf(size);
  out.getContext('2d').drawImage(cut, size * 0.22, size * 0.22, size * 0.56, size * 0.56);
  return link(out);
};
window.onFace = async (src, who, dim = 1, times = 14) => {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
  const sheet = sheetOf(picture.naturalWidth, picture.naturalHeight),
    c = sheet.getContext('2d');
  c.filter = `brightness(${dim})`;
  c.drawImage(picture, 0, 0);
  const tracker = await openTracker();
  mirror.setToy(false);
  await Promise.all(who.map((id, i) => mirror.wear(i, id)));
  for (let i = 0; i < times; i += 1) {
    mirror.see(sheet, findFaces(tracker, sheet), performance.now() + i * 300);
    mirror.draw(0.1);
  }
  return mirror.photo(900).toDataURL('image/jpeg', 0.9);
};
window.food = async (id, size = 160) => {
  mirror.setToy(true);
  const one = mirror.drop(id);
  mirror.steer.x = 90;
  for (let i = 0; i < 60; i += 1) mirror.draw(0.05);
  one.at(320, 320, 430, 0.35, 0.1);
  const sheet = mirror.photo(900);
  one.gone();
  const c = sheetOf(size);
  c.getContext('2d').drawImage(sheet, 0, 0, size, size);
  return link(c);
};
window.WHO = Object.fromEntries(Object.entries(WHO).map(([id, one]) => [id, { ...one }]));
window.ready = true;
