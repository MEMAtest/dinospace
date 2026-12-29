import { PAPER_HEIGHT, PAPER_WIDTH } from '../../data/creativeCanvasState.js';
import { STAMPS, TEXTURES } from '../../data/colouringEffects.js';
import { STICKER_HALF, isSticker } from '../../data/artStickers.js';
import { stickerNow } from './art/stickerArt.js';

export const artworkFrame = (width, height) => {
  const scale = Math.min(width / PAPER_WIDTH, height / PAPER_HEIGHT);
  return { scale, left: (width - PAPER_WIDTH * scale) / 2, top: (height - PAPER_HEIGHT * scale) / 2 };
};

export const makeInkSurface = (width, height, density, picture, frame) => {
  const { scale, left, top } = frame || artworkFrame(width, height);
  const matrix = new DOMMatrix([scale, 0, 0, scale, left, top]);
  const regions = (picture?.regions || []).map(({ id, d }) => {
    const outline = new Path2D();
    outline.addPath(new Path2D(d), matrix);
    const outside = new Path2D();
    outside.rect(-2, -2, width + 4, height + 4);
    outside.addPath(outline);
    return { id, outline, outside };
  });
  return { width, height, density, scale, left, top, regions };
};

const clipToRegion = (context, surface, region) => {
  const index = surface.regions.findIndex(({ id }) => id === region);
  if (index === -1) return;
  context.clip(surface.regions[index].outline);
  // Later SVG parts cover earlier ones. Clip against each overlay separately,
  // since holes from overlapping overlays must not open the earlier colour.
  for (const overlay of surface.regions.slice(index + 1)) context.clip(overlay.outside, 'evenodd');
};

const pixelPoint = (surface, [x, y], artwork) => artwork
  ? [surface.left + x * surface.scale, surface.top + y * surface.scale]
  : [x * surface.width / PAPER_WIDTH, y * surface.height / PAPER_HEIGHT];

const clamp = (value, limit) => Math.max(0, Math.min(Math.round(value), limit));

export const inkPoint = (surface, position, artwork) => artwork
  ? [clamp((position.x * surface.width - surface.left) / surface.scale, PAPER_WIDTH), clamp((position.y * surface.height - surface.top) / surface.scale, PAPER_HEIGHT)]
  : [Math.round(position.x * PAPER_WIDTH), Math.round(position.y * PAPER_HEIGHT)];

// One repeating tile per material and colour, made once.
const TILE = 2;
const tiles = new Map();
const materialTile = (material, colour) => {
  const texture = TEXTURES.find(({ id }) => id === material);
  if (!texture?.width) return null;
  const key = material + colour;
  if (!tiles.has(key)) {
    const tile = document.createElement('canvas');
    tile.width = texture.width * TILE;
    tile.height = texture.height * TILE;
    const context = tile.getContext('2d');
    context.scale(TILE, TILE);
    context.fillStyle = colour;
    context.fillRect(0, 0, texture.width, texture.height);
    context.lineCap = 'round';
    context.lineWidth = texture.line || 2.3;
    for (const [d, style] of [[texture.dark, 'rgba(18,28,52,.5)'], [texture.light, 'rgba(255,250,238,.75)']]) {
      if (!d) continue;
      context.strokeStyle = style;
      context.stroke(new Path2D(d));
    }
    for (const [d, style] of [[texture.blobs, 'rgba(18,28,52,.45)'], [texture.glints, 'rgba(255,255,255,.95)']]) {
      if (!d) continue;
      context.fillStyle = style;
      context.fill(new Path2D(d));
    }
    if (tiles.size > 60) tiles.clear();
    tiles.set(key, tile);
  }
  return tiles.get(key);
};
export const inkStyle = (context, colour, material, zoom = 1) => {
  const tile = materialTile(material, colour);
  if (!tile) return colour;
  const pattern = context.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix([zoom / TILE, 0, 0, zoom / TILE, 0, 0]));
  return pattern;
};

// Half the width of a sticker on the screen. On white paper it goes by the shorter side.
export const stickerHalf = (surface, { artSpace, scale = 1 }) => STICKER_HALF * scale * (artSpace ? surface.scale : Math.min(surface.width / PAPER_WIDTH, surface.height / PAPER_HEIGHT) * 1.15);

export const drawStamps = (context, surface, stamps) => {
  context.setTransform(surface.density, 0, 0, surface.density, 0, 0);
  for (const { kind, colour, material, point, region, artSpace, scale: size = 1 } of stamps) {
    if (isSticker(kind)) {
      // A painted sticker, with a soft shade under it. It is drawn as soon as its picture has arrived.
      const image = stickerNow(kind);
      if (!image) continue;
      const half = stickerHalf(surface, { artSpace, scale: size }), k = (half * 2) / Math.max(image.naturalWidth, image.naturalHeight);
      const [x, y] = pixelPoint(surface, point, artSpace), w = image.naturalWidth * k, h = image.naturalHeight * k;
      context.drawImage(image, x - w / 2, y - h / 2, w, h);
      continue;
    }
    const stamp = STAMPS.find(({ id }) => id === kind);
    if (!stamp) continue;
    context.save();
    if (region) clipToRegion(context, surface, region);
    const inArt = Boolean(region || artSpace);
    context.translate(...pixelPoint(surface, point, inArt));
    const scale = (inArt ? surface.scale * 1.7 : Math.max(0.8, surface.scale * 1.7)) * size;
    context.scale(scale, scale);
    const path = new Path2D(stamp.path);
    context.fillStyle = inkStyle(context, colour, material, 0.8);
    context.strokeStyle = '#263044';
    context.lineWidth = 2.5;
    context.lineJoin = 'round';
    context.fill(path);
    context.stroke(path);
    context.restore();
  }
};

export const drawMarks = (context, surface, strokes) => {
  context.setTransform(surface.density, 0, 0, surface.density, 0, 0);
  for (const { colour, material, points, erasing, size, region, artSpace } of strokes) {
    if (!points.length) continue;
    context.save();
    if (region) clipToRegion(context, surface, region);
    const toPixel = (point) => pixelPoint(surface, point, Boolean(region || artSpace));
    context.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    const style = erasing ? '#000' : inkStyle(context, colour, material);
    context.strokeStyle = style;
    context.fillStyle = style;
    context.lineWidth = size;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    const start = toPixel(points[0]);
    context.beginPath();
    if (points.length === 1) {
      context.arc(...start, size / 2, 0, 2 * Math.PI);
      context.fill();
    } else {
      context.moveTo(...start);
      for (let i = 1; i < points.length - 1; i += 1) {
        const [x, y] = toPixel(points[i]);
        const [nextX, nextY] = toPixel(points[i + 1]);
        context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
      }
      context.lineTo(...toPixel(points.at(-1)));
      context.stroke();
    }
    context.restore();
  }
};

// Match the drawing and hit-test coordinates to the visible SVG artwork.
export function pictureFrame(width,height,bounds) {
  const scale = .94 * Math.min(width / bounds.width, height / bounds.height);
  return {scale, left: width/2 - (bounds.x+bounds.width/2)*scale,
    top: height/2 - (bounds.y+bounds.height/2)*scale};
}

export function stampAt(surface,stamps,position,region) {
  return stamps.findLastIndex(stamp=>{
    if (stamp.region && stamp.region!==region) return false;
    const [x,y]=pixelPoint(surface,stamp.point,Boolean(stamp.region||stamp.artSpace));
    return Math.hypot(x-position.x*surface.width,y-position.y*surface.height)
      <= (isSticker(stamp.kind)?stickerHalf(surface,stamp)*.85:Math.max(22,stamp.region||stamp.artSpace?surface.scale*48:24));
  });
}
