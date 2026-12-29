// The face of the friend who wishes, and the picture as they would like it.
export const faceOf = (who) => `/art/story/hero-${who}.webp`;

const samples = new Map();
export function sampleOf(wish) {
  if (!samples.has(wish.id)) samples.set(wish.id, { fill: '#ffffff', strokes: [], stamps: [], textures: {}, colours: wish.want });
  return samples.get(wish.id);
}
