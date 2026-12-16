import { mixPaintScoops } from '../../data/paintMix.js';

// One bit per pigment. Passing the brush over its own trail must not keep
// darkening a colour. The lesson mixer supplies the equal-scoop recipes.
export const pigments = ['Red', 'Yellow', 'Blue', 'White', 'Black'];
export const shades = Array.from({length: 32}, (_, mask) => mixPaintScoops(
  Object.fromEntries(pigments.map((name, i) => [name, (mask >> i) & 1]))
));
export const quests = [
  [1, 2, 'Orange'], [4, 2, 'Green'], [4, 1, 'Purple'],
  [1, 8, 'Pink'], [4, 8, 'Sky blue'], [8, 16, 'Grey'], [3, 4, 'Brown'],
].map(([a, b, name]) => ({a, b, name, mask: a | b}));
export const colourName = mask => quests.find(q => q.mask === mask)?.name
  || pigments.find((_, i) => 1 << i === mask) || 'New colour';

export function paintBoard(width, height) {
  let pixels = new Uint8Array(width * height);
  const history = [];
  let lastShade;
  const checkpoint = () => {
    if (history.length >= 12) history.shift();
    history.push({pixels:pixels.slice(),lastShade});
  };
  const sample = (x,y) => pixels[Math.max(0,Math.min(height-1, Math.floor(y))) * width + Math.max(0, Math.min(width-1, Math.floor(x)))];
  function daub(x, y, radius, pigment, hits) {
    const bottom = Math.min(height-1, Math.floor(y+radius));
    for (let row=Math.max(0, Math.ceil(y-radius)); row<=bottom; row++) {
      const w = Math.sqrt(Math.max(0, radius*radius-(row-y)**2));
      const end = Math.min(width-1, Math.floor(x+w));
      for (let col=Math.max(0, Math.ceil(x-w)); col<=end; col++) {
        const index = row*width+col;
        const previous = pixels[index];
        const next = previous | pigment;
        if (next === previous) continue;
        pixels[index] = next;
        if (previous) hits[next] = (hits[next] || 0) + 1;
      }
    }
  }
  return {
    get pixels(){return pixels;},
    get canUndo(){return history.length>0;},
    checkpoint, sample, daub,
    get lastShade(){return lastShade;},
    mark(shade){lastShade=shade;},
    undo(){if(history.length) ({pixels,lastShade}=history.pop());},
    clear(){checkpoint();pixels.fill(0);lastShade=undefined;},
  };
}
