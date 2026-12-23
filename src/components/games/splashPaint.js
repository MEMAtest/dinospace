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
  // Retain the unscaled sheet between edits. Repeated rotations then never
  // shrink the art or introduce extra pigment combinations at the edges.
  let original;
  function fit(source) {
    if (width === source.width && height === source.height) return source.pixels;
    const scale = Math.min(width/source.width, height/source.height);
    const left = (width - source.width*scale)/2;
    const top = (height - source.height*scale)/2;
    const fitted = new Uint8Array(width * height);
    for (let y=0; y<height; y++) {
      const row = Math.floor((y + .5 - top)/scale);
      if (row<0 || row>=source.height) continue;
      for (let x=0; x<width; x++) {
        const col = Math.floor((x + .5 - left)/scale);
        if (col>=0 && col<source.width) fitted[y*width+x] = source.pixels[row*source.width+col];
      }
    }
    return fitted;
  }
  function resize(w,h) {
    if (w===width && h===height) return;
    original ??= {pixels,width,height};
    width=w; height=h;
    pixels=fit(original);
  }
  const checkpoint = () => {
    if (history.length >= 12) history.shift();
    history.push({source:original ?? {pixels,width,height},lastShade});
    pixels=pixels.slice();
    original=undefined;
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
    checkpoint, sample, daub, resize,
    get lastShade(){return lastShade;},
    mark(shade){lastShade=shade;},
    undo(){
      if (!history.length) return;
      ({source:original,lastShade}=history.pop());
      pixels=fit(original);
    },
    clear(){checkpoint();pixels.fill(0);lastShade=undefined;},
  };
}

// One bounded draft per player. Store flat runs of pigment, not RGB, so
// painting over a restored stroke still combines the same pigments.
export function packSheet(pixels) {
  const runs=[];
  for(let i=0;i<pixels.length;){
    const mask=pixels[i],start=i++;
    while(i<pixels.length && pixels[i]===mask)i++;
    runs.push(((i-start)*32+mask).toString(36));
    if(runs.length>45000)throw new Error('Sheet too detailed');
  }
  return runs.join('.');
}
export function unpackSheet({width,height,shade,runs}) {
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=2000) ||
     width*height>1510000 || !Number.isInteger(shade)||!shades[shade] ||
     typeof runs!=='string'||runs.length>320000)return;
  const pixels=new Uint8Array(width*height);
  let start=0;
  for(const run of runs.split('.')){
    const value=parseInt(run,36);
    if(!Number.isSafeInteger(value)||value<32||value.toString(36)!==run)return;
    const end=start+Math.floor(value/32);
    if(end>pixels.length)return;
    pixels.fill(value%32,start,end);
    start=end;
  }
  if(start===pixels.length)return {width,height,shade,pixels};
}
