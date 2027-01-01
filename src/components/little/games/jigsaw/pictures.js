// Every picture on the jigsaw shelf. All of the artwork is already in the app.
import { PUZZLE_POP_CHAPTERS } from '../../../../data/puzzlePopBatch2.js';
import { DINO_NAMES, JIGSAW_SCENES } from '../../../../data/littleGames.js';

const jungle = new URL('../../../../assets/little/bg-dino.webp', import.meta.url).href;
const lake = new URL('../../../../assets/little/jigsaw-lake-v1.webp', import.meta.url).href;
const forest = new URL('../../../../assets/little/jigsaw-forest-v1.webp', import.meta.url).href;
const canyon = new URL('../../../../assets/little/jigsaw-canyon-v1.webp', import.meta.url).href;
const DINOS = {
  trex: new URL('../../../../assets/little/detective-trex.webp', import.meta.url).href,
  bronto: new URL('../../../../assets/little/detective-bronto.webp', import.meta.url).href,
  trike: new URL('../../../../assets/little/detective-trike.webp', import.meta.url).href,
  stego: new URL('../../../../assets/little/detective-stego.webp', import.meta.url).href,
  ankylo: new URL('../../../../assets/little/detective-ankylo.webp', import.meta.url).href,
  ptero: '/art/shadow-match-v1/ptero.webp',
};
const SCENES = { volcano: jungle, lake, meadow: lake, sky: canyon, forest, eggs: forest };

const dinoPictures = JIGSAW_SCENES.map((scene) => ({
  id: `dino-${scene.id}`, name: DINO_NAMES[scene.dino], background: SCENES[scene.id], character: DINOS[scene.dino],
  prompt: scene.prompt, spoken: DINO_NAMES[scene.dino], roar: true,
}));
const placePictures = PUZZLE_POP_CHAPTERS.flatMap(({ scenes }) => scenes.map((scene) => ({ id: scene.id, name: scene.title, background: scene.image })));
const morePictures = [
  { id: 'cloud-land', name: 'Cloud Land', background: '/art/discovery-v2/environment.webp' },
  { id: 'space-hangar', name: 'Space Hangar', background: '/art/adventures/hangar.webp' },
  { id: 'mountain-lake', name: 'Mountain Lake', background: new URL('../../../../assets/curriculum/geography-world.webp', import.meta.url).href },
  { id: 'forest-table', name: 'Forest Table', background: new URL('../../../../assets/curriculum/nature-world.webp', import.meta.url).href },
];

export const PICTURES = Object.freeze([...dinoPictures, ...placePictures, ...morePictures].map(Object.freeze));
export const pictureById = (id) => PICTURES.find((picture) => picture.id === id) || null;
// Another picture, any one of those not yet finished at this size, or else any at all.
export const nextPicture = (id, finished = () => false, random = Math.random) => {
  const others = PICTURES.filter((picture) => picture.id !== id), fresh = others.filter((picture) => !finished(picture.id)), list = fresh.length ? fresh : others;
  return list[Math.floor(random() * list.length)];
};
