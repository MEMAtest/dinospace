import assert from 'node:assert/strict';
import test from 'node:test';
import { changeSheet, clearSheet, MAX_UNDO, oldKey, openStudio, paintRegion, PICTURE_IDS, saveStudio, studioKey, undoSheet } from '../src/data/studioPaper.js';
import { newSheet, packCanvas, readCanvas } from '../src/data/creativeCanvasState.js';
import { getMap, JOURNEYS, tileFor } from '../src/data/journeys.js';
import { parentRoute } from '../src/navigation.js';
import { STUDIO_LINES } from '../src/components/games/studioWords.js';

const memory = (seed = {}) => {
  const data = new Map(Object.entries(seed));
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
};
const scribble = { colour: '#e45152', erasing: false, size: 16, points: [[10, 10], [200, 200]] };
const drawn = () => ({ ...newSheet(), strokes: [scribble] });

test('a first visit opens a picture, and keys stay per child', () => {
  assert.equal(openStudio('amari', memory()).template, PICTURE_IDS[1]);
  assert.equal(studioKey('amari'), 'amari_mixing_canvas_v1');
  assert.equal(studioKey('askia'), 'askia_mixing_canvas_v1');
  assert.equal(oldKey('askia'), 'askia_shape_canvas_v1');
});

test('old drafts from both canvases open, and the older key is never changed', () => {
  const older = JSON.stringify(packCanvas({ template: 'tiger', sheets: { blank: drawn(), tiger: { ...newSheet(), colours: { coat: '#4386cf' } } } }));
  const paint = JSON.stringify(packCanvas({ template: 'owl', sheets: { blank: newSheet(), owl: { ...newSheet(), colours: { body: '#3b9e64' } } } }));
  const storage = memory({ amari_shape_canvas_v1: older, amari_mixing_canvas_v1: paint });
  const art = openStudio('amari', storage);
  assert.equal(art.template, 'owl');
  assert.equal(art.sheets.tiger.colours.coat, '#4386cf');
  assert.equal(art.sheets.owl.colours.body, '#3b9e64');
  assert.equal(art.sheets.blank.strokes.length, 1);
  assert.ok(saveStudio('amari', art, storage));
  assert.equal(storage.data.get('amari_shape_canvas_v1'), older);

  // A sheet cleared in the studio must not come back from the older canvas.
  const cleared = clearSheet({ ...art, template: 'tiger' }, {}).art;
  saveStudio('amari', cleared, storage);
  assert.deepEqual(openStudio('amari', storage).sheets.tiger.colours, {});
});

test('clear is one step that undo takes back, and a second clear changes nothing', () => {
  const art = { template: 'tiger', sheets: { blank: newSheet(), tiger: drawn(), owl: drawn() } };
  const once = clearSheet(art, {});
  assert.equal(once.art.sheets.tiger.strokes.length, 0);
  assert.equal(once.art.sheets.owl, art.sheets.owl);
  const twice = clearSheet(once.art, once.history);
  assert.equal(twice.art, once.art);
  assert.deepEqual(undoSheet(twice.art, twice.history).art.sheets.tiger, art.sheets.tiger);
});

test('undo memory is bounded', () => {
  let state = { art: { template: 'blank', sheets: { blank: newSheet() } }, history: {} };
  for (let i = 0; i < MAX_UNDO + 15; i += 1) state = changeSheet(state.art, state.history, drawn());
  assert.equal(state.history.blank.length, MAX_UNDO);
});

test('materials and whole stamps survive a reload, and bad values do not', () => {
  const sheet = {
    ...paintRegion(newSheet(), 'coat', { colour: '#e45152', material: 'shiny' }),
    strokes: [{ ...scribble, material: 'fur', artSpace: true }, { ...scribble, material: 'slime' }],
    stamps: [{ kind: 'foot', colour: '#4386cf', point: [500, 100], artSpace: true, material: 'scales', scale: 99 },
      { kind: 'star', colour: '#4386cf', point: [1, 1] }],
  };
  const storage = memory();
  saveStudio('askia', { template: 'tiger', sheets: { blank: newSheet(), tiger: sheet } }, storage);
  const back = readCanvas('askia_mixing_canvas_v1', storage).sheets.tiger;
  assert.equal(back.textures.coat, 'shiny');
  assert.deepEqual(back.strokes.map((stroke) => stroke.material), ['fur', undefined]);
  assert.equal(back.stamps.length, 1);
  assert.deepEqual([back.stamps[0].material, back.stamps[0].scale, back.stamps[0].artSpace], ['scales', 2, true]);
});

test('painting an area sets colour and texture together and the rubber empties it', () => {
  const painted = paintRegion(newSheet(), 'coat', { colour: '#e45152', material: 'scales' });
  assert.equal(paintRegion(painted, 'coat', { colour: '#e45152', material: 'scales' }), painted);
  assert.deepEqual(paintRegion(painted, 'coat', { colour: '#e45152', material: 'smooth' }).textures, {});
  assert.deepEqual(paintRegion(painted, 'coat', { erase: true }).colours, {});
});

test('the Art Studio tile opens the paper, and mixing leads back to it', () => {
  assert.equal(getMap('artstudio'), null);
  assert.equal(tileFor('colormix', true), 'artstudio');
  assert.deepEqual(parentRoute({ name: 'game', id: 'colormix' }), { name: 'game', id: 'artstudio' });
  // The jet drew its shapes there once; Draw and Drive has them now.
  assert.deepEqual(parentRoute({ name: 'game', id: 'jet' }), { name: 'world', id: 'read-write' });
  assert.deepEqual(parentRoute({ name: 'game', id: 'artstudio' }), { name: 'world', id: 'creative' });
  assert.equal(JOURNEYS.filter((journey) => journey.direct).length, 1);
});

test('the studio says little, and never the same thing in two ways', () => {
  assert.ok(STUDIO_LINES.every((line) => line.length <= 62), STUDIO_LINES.find((line) => line.length > 62));
  assert.equal(new Set(STUDIO_LINES).size, STUDIO_LINES.length);
});
