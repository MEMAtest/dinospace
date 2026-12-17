import { ODD_ONE_OUT_CHAPTERS, seededOddOneOutRun } from './oddOneOutAdventure.js';

// The record of earned stars stays authoritative. This only remembers where to play.
export const oddTrailKey = (player) => (player || 'default') + '_odd_path_v1';

export function resumeOddTrail(saved, progress) {
  if (!saved) return null;
  const { chapterId, seed, recent, index, picked, clue, mistake } = saved;
  const level = ODD_ONE_OUT_CHAPTERS.findIndex((c) => c.id === chapterId);
  if (
    level < 0 ||
    level > ODD_ONE_OUT_CHAPTERS.findIndex((c) => c.id === progress.unlockedChapter) ||
    !Number.isSafeInteger(seed) ||
    seed < 1 ||
    seed > 0xffffffff ||
    !Number.isInteger(index) ||
    index < 0 ||
    !Array.isArray(recent) ||
    recent.length > 3 ||
    recent.some((id) => typeof id !== 'string') ||
    [picked, clue, mistake].some((flag) => typeof flag !== 'boolean')
  )
    return null;
  const run = seededOddOneOutRun(chapterId, seed, recent);
  if (
    !run[index] ||
    run[index].id !== saved.roundId ||
    !run.slice(0, index).every((r) => progress.completedRoundIds.includes(r.id))
  )
    return null;
  return { chapterId, seed, recent, index, picked, clue, mistake, run };
}

// The first label describes the group of three. The prompts on the tiles
// correspond to the original reasons, even as the choices are shuffled.
export const sortingLabels = {
  'semantic-fruit': ['Fruit', 'A vegetable root', 'Grows on a tree', 'Red inside'],
  'semantic-vehicles': ['Transport', 'A flower', 'Carries people', 'Has wheels'],
  'semantic-clothing': ['Clothes', 'Holds food', 'Worn on a foot', 'Warm fabric'],
  'semantic-weather': ['Weather', 'Food', 'Shows the weather', 'Falls from clouds'],
  'semantic-tools': ['Tools', 'A toy', 'Cuts wood', 'Tightens a bolt'],
  'semantic-habitat': ['Sea animals', 'Lives on land', 'Breathes underwater', 'Has fins'],
  'visual-sides': ['Four sides', 'Three sides', 'Four sides', 'A curved edge'],
  'visual-colour': ['Blue', 'Red', 'Blue', 'A fish'],
  'visual-parts': ['Wheels', 'No wheels', 'Has wheels', 'Rolls along'],
  'visual-markings': ['Stripes', 'Spots', 'Stripes', 'Long bands'],
  'visual-sky': ['In the sky', 'Goes on a foot', 'Floats in the sky', 'Shines like the sun'],
  'visual-shape': ['Straight sides', 'No straight sides', 'Four straight sides', 'Blue'],
  'rule-dots': ['Pairs', 'One dot left', 'Even number', 'All in pairs'],
  'rule-letters': ['Starts with B', 'Starts with C', 'Starts with B', 'First letter at the end'],
  'rule-shapes': ['4+ corners', 'Three corners', 'Six corners', 'Over six corners'],
  'rule-pattern': ['Circle or square', 'A triangle', 'A circle', 'A square'],
  'rule-size': ['Big', 'Smaller', 'Bigger', 'All small'],
  'rule-even': ['Even', 'One left over', 'All in pairs', 'Even number'],
};

export const reasonIndex = (id) =>
  ['because-correct', 'because-alternative-1', 'because-alternative-2'].indexOf(id) + 1;
