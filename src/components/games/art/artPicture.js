// Turns a sheet of paper into what the 3D world needs: the painted picture, cut out round its edge.
import { drawMarks, drawStamps, inkStyle, makeInkSurface } from '../creativeInk.js';
import { isSticker, STICKER_HALF } from '../../../data/artStickers.js';
import { PAPER_HEIGHT as H, PAPER_WIDTH as W } from '../../../data/creativeCanvasState.js';
import { loadStickers, stickerNow } from './stickerArt.js';

const canvasOf = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const INK = '#263044',
  // How rough and how much like metal each paint is: [rough, metal], 0 to 255.
  FINISH = {
    smooth: [92, 0],
    fur: [225, 0],
    scales: [120, 10],
    shiny: [14, 40],
    spots: [100, 0],
    grain: [200, 0],
    metal: [58, 236],
  };

// The corners of a grid that lie inside a mask.
export function gridOf(mask, step) {
  const w = Math.floor(mask.width / step) + 1,
    h = Math.floor(mask.height / step) + 1,
    small = canvasOf(w, h),
    c = small.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(mask, 0, 0, mask.width, mask.height, 0, 0, mask.width / step, mask.height / step);
  const data = c.getImageData(0, 0, w, h).data,
    inside = new Uint8Array(w * h);
  for (let i = 0; i < inside.length; i += 1) inside[i] = data[i * 4 + 3] > 110 ? 1 : 0;
  // A free edge all round, so that the shape is closed.
  for (let x = 0; x < w; x += 1) inside[x] = inside[(h - 1) * w + x] = 0;
  for (let y = 0; y < h; y += 1) inside[y * w] = inside[y * w + w - 1] = 0;
  return { inside, w, h };
}
// Whatever is closed in by lines belongs to the drawing: a circle is a ball, not a ring.
function fillHoles(ink) {
  const step = 2,
    { inside, w, h } = gridOf(ink, step),
    out = new Uint8Array(w * h),
    todo = [0];
  out[0] = 1;
  while (todo.length) {
    const i = todo.pop(),
      x = i % w;
    for (const n of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
      if (n >= 0 && n < out.length && !out[n] && !inside[n]) {
        out[n] = 1;
        todo.push(n);
      }
  }
  const small = canvasOf(w, h),
    c = small.getContext('2d'),
    image = c.createImageData(w, h);
  for (let i = 0; i < out.length; i += 1) if (!out[i]) image.data.set([255, 253, 247, 255], i * 4);
  c.putImageData(image, 0, 0);
  return { small, step };
}
const spotOf = ({ point, artSpace }) => (artSpace ? point : [point[0], point[1]]);

export async function cutOut(picture, sheet, { leave = [], light = false } = {}) {
  await loadStickers(sheet.stamps);
  const size = light ? 0.75 : 1,
    w = W * size,
    h = H * size,
    surface = makeInkSurface(w, h, 1, picture),
    art = canvasOf(w, h),
    c = art.getContext('2d'),
    shine = canvasOf(w / 2, h / 2),
    s = shine.getContext('2d'),
    mask = canvasOf(w, h),
    m = mask.getContext('2d'),
    ink = canvasOf(w, h),
    // Only the parts of the picture that come along.
    parts = (picture?.regions ?? []).filter(({ id }) => !leave.includes(id)).map((one) => ({ ...one, path: new Path2D(one.d) })),
    strokes = sheet.strokes.filter(({ region }) => !leave.includes(region)),
    paint = (material) => `rgb(0,${(FINISH[material] ?? FINISH.smooth).join(',')})`;
  drawMarks(
    ink.getContext('2d'),
    surface,
    strokes.map((one) => ({ ...one, size: one.size * (picture ? 1.25 : 1.6) * size })),
  );
  s.fillStyle = paint('smooth');
  s.fillRect(0, 0, shine.width, shine.height);
  c.lineJoin = c.lineCap = m.lineJoin = m.lineCap = 'round';
  const stickers = sheet.stamps.filter(({ kind }) => isSticker(kind)),
    stamps = sheet.stamps.filter(({ kind, region }) => !isSticker(kind) && !leave.includes(region));
  let loose = stickers;
  if (picture) {
    for (const ctx of [c, m]) {
      ctx.save();
      ctx.scale(size, size);
    }
    s.scale(size / 2, size / 2);
    for (const { id, path } of parts) {
      const material = sheet.textures[id];
      c.fillStyle = sheet.colours[id] ? inkStyle(c, sheet.colours[id], material, 1.5) : '#fffdf7';
      c.fill(path);
      c.strokeStyle = INK;
      c.lineWidth = 5.5;
      c.stroke(path);
      s.fillStyle = paint(material);
      s.fill(path);
      m.fillStyle = m.strokeStyle = '#fff';
      m.lineWidth = 1;
      m.fill(path);
      m.stroke(path);
    }
    for (const { region, d, fill, width = 3, string } of picture.details) {
      if (leave.includes(region)) continue;
      const path = new Path2D(d);
      if (string) {
        // A string hangs outside the picture: thick enough to become a real one.
        c.strokeStyle = INK;
        m.lineWidth = c.lineWidth = 19;
        c.stroke(path);
        m.stroke(path);
        c.strokeStyle = '#ffd56b';
        c.lineWidth = 11;
        c.stroke(path);
      } else if (fill) {
        c.fillStyle = fill;
        c.fill(path);
      } else {
        c.strokeStyle = sheet.colours[region] ? '#30304299' : '#56627a';
        c.lineWidth = width;
        c.stroke(path);
      }
    }
    c.restore();
    m.restore();
    drawStamps(c, surface, stamps);
    c.resetTransform();
    c.drawImage(ink, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    // Stickers on the picture go with it. The others wake up by themselves.
    const look = m.getImageData(0, 0, w, h).data,
      on = (one) => {
        const [x, y] = spotOf(one).map((v) => Math.round(v * size));
        return look[(Math.min(h - 1, y) * w + Math.min(w - 1, x)) * 4 + 3] > 100;
      };
    const stuck = stickers.filter(on);
    loose = stickers.filter((one) => !stuck.includes(one));
    drawStamps(c, surface, stuck);
    drawStamps(m, surface, stuck);
  } else {
    // His own drawing.
    drawStamps(c, surface, stamps);
    c.resetTransform();
    c.drawImage(ink, 0, 0);
    const { small, step } = fillHoles(art);
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(small, 0, 0, small.width * step, small.height * step);
    c.globalCompositeOperation = 'source-over';
    m.drawImage(art, 0, 0);
  }
  return {
    art,
    shine,
    mask,
    size,
    loose: loose.map((one) => ({ kind: one.kind, scale: one.scale ?? 1, at: spotOf(one) })),
    // The grid of one part, for its own little hill.
    partGrids: (step) =>
      parts.map(({ path }) => {
        const one = canvasOf(w, h),
          p = one.getContext('2d');
        p.scale(size, size);
        p.fill(path);
        return gridOf(one, step).inside;
      }),
  };
}
export function stickerCut(kind) {
  const image = stickerNow(kind);
  if (!image) return null;
  const most = 300,
    k = most / Math.max(image.naturalWidth, image.naturalHeight),
    art = canvasOf(Math.round(image.naturalWidth * k) + 12, Math.round(image.naturalHeight * k) + 12);
  art.getContext('2d').drawImage(image, 6, 6, art.width - 12, art.height - 12);
  return { art, mask: art, shine: null, size: 1, partGrids: () => [] };
}
export const HALF = STICKER_HALF;
