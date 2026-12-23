// Canvas work. The picture is drawn once at board size and every piece is cut
// into its own small bitmap once; after that pieces are only copied and moved.
import { piecePath, sideOf, tabDepth } from './jigsawShape.js';

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image();
  image.decoding = 'async';
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = src;
});
const sheet = (w, h, scale) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const context = canvas.getContext('2d');
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return [canvas, context];
};

export async function composePicture(picture, w, h, scale) {
  const background = await loadImage(picture.background);
  const character = picture.character ? await loadImage(picture.character).catch(() => null) : null;
  const [canvas, context] = sheet(w, h, scale);
  const cover = Math.max(w / background.naturalWidth, h / background.naturalHeight);
  const bw = background.naturalWidth * cover, bh = background.naturalHeight * cover;
  context.drawImage(background, (w - bw) / 2, (h - bh) / 2, bw, bh);
  if (character) {
    const contain = Math.min((w * 0.7) / character.naturalWidth, (h * 0.92) / character.naturalHeight);
    const cw = character.naturalWidth * contain, ch = character.naturalHeight * contain;
    context.shadowColor = '#193a28aa';
    context.shadowBlur = 12 * scale;
    context.shadowOffsetY = 8 * scale;
    context.drawImage(character, (w - cw) / 2, h * 1.02 - ch, cw, ch);
  }
  return canvas;
}

export function cutPieces(source, count, w, h, signs, scale) {
  const n = sideOf(count), pw = w / n, ph = h / n, margin = Math.ceil(tabDepth(pw, ph)) + 2;
  const pieces = Array.from({ length: count }, (_, index) => {
    const [canvas, context] = sheet(pw + margin * 2, ph + margin * 2, scale);
    const path = new Path2D(piecePath(index, count, pw, ph, signs));
    context.translate(margin - (index % n) * pw, margin - Math.floor(index / n) * ph);
    context.save();
    context.translate((index % n) * pw, Math.floor(index / n) * ph);
    context.clip(path);
    context.translate(-(index % n) * pw, -Math.floor(index / n) * ph);
    context.drawImage(source, 0, 0, w, h);
    context.restore();
    context.translate((index % n) * pw, Math.floor(index / n) * ph);
    const edge = Math.max(1, Math.min(pw, ph) / 60);
    context.lineWidth = edge * 2.2;
    context.strokeStyle = '#3b2a1acc';
    context.stroke(path);
    context.lineWidth = edge;
    context.strokeStyle = '#fffc';
    context.stroke(path);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.objectFit = 'contain';
    return canvas;
  });
  return { pieces, margin, pw, ph, outerW: pw + margin * 2, outerH: ph + margin * 2 };
}

// The empty board: the picture very faintly, with the shape of every space.
export function drawGuide(canvas, source, count, w, h, signs, scale) {
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const context = canvas.getContext('2d');
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalAlpha = 0.28;
  context.drawImage(source, 0, 0, w, h);
  context.globalAlpha = 1;
  const n = sideOf(count), pw = w / n, ph = h / n;
  context.strokeStyle = '#7a5a3a66';
  context.lineWidth = 1.25;
  for (let index = 0; index < count; index += 1) {
    context.save();
    context.translate((index % n) * pw, Math.floor(index / n) * ph);
    context.stroke(new Path2D(piecePath(index, count, pw, ph, signs)));
    context.restore();
  }
}

export function drawPlaced(canvas, art, placed, count, w, h, scale) {
  if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
  if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
  const context = canvas.getContext('2d');
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, w, h);
  const n = sideOf(count);
  for (const index of placed) {
    context.drawImage(art.pieces[index], (index % n) * art.pw - art.margin, Math.floor(index / n) * art.ph - art.margin, art.outerW, art.outerH);
  }
}
export function copyCanvas(target, source) {
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d').drawImage(source, 0, 0);
}
