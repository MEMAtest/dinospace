// The two ways to play. Both use the same world, rides and animals.
import { FAR_HERO } from './farPlan.js';
import { FINDS, KEEP, MISSIONS, missionsIn, plan } from './questPlan.js';
import { alarmAt, finishMission, nextIn, readQuest, reviewFor, writeQuest } from './questStore.js';
import { LANDS, QUEST_LINES, SAY, SEAS, TALK } from './questWords.js';
import { LITTLE, STICKER, littleIn, littlePlan } from './littlePlan.js';
import { bellAt, finishLittle, nextLittle, readLittle, writeLittle } from './littleStore.js';
import { LITTLE_LANDS, LITTLE_LINES, LITTLE_SAY, LITTLE_TALK } from './littleWords.js';

// Who dances at the end, when it is not simply whoever needed help.
const HERO = { crab: 'hermit', deep: 'angler', dino: 'cryo', seeds: 'bigtree', clock: 'clockgoing', castle: 'castle', light: 'lighthouseon', kites: 'kitesup', ...FAR_HERO };

export const BIG = Object.freeze({
  little: false, missions: MISSIONS, inPlace: missionsIn, talk: TALK, keep: KEEP, finds: FINDS, say: SAY, lines: QUEST_LINES, hero: (id) => HERO[id] ?? MISSIONS[id].who,
  arrive: (id) => (MISSIONS[id].place === 'ocean' ? SEAS[MISSIONS[id].sea] : LANDS[MISSIONS[id].place]), token: (id, n) => `quest-${id}-${n}`,
  read: readQuest, write: writeQuest, next: nextIn, alarm: alarmAt, finish: finishMission,
  plan: (id, save, luck = 0) => plan(id, { level: save.level[MISSIONS[id].place], visit: (save.done[id] ?? 0) + luck, review: reviewFor(save, id) }),
});
export const SMALL = Object.freeze({
  little: true, missions: LITTLE, inPlace: littleIn, talk: LITTLE_TALK, keep: STICKER, finds: Object.fromEntries(Object.entries(STICKER).map(([id, pic]) => [id, [pic]])), say: LITTLE_SAY, lines: LITTLE_LINES, hero: (id) => STICKER[id],
  arrive: (id) => LITTLE_LANDS[LITTLE[id].place], token: (id, n) => `little-${id}-${n}`,
  read: readLittle, write: writeLittle, next: nextLittle, alarm: bellAt, finish: finishLittle,
  plan: (id, save, luck = 0) => littlePlan(id, (save.done[id] ?? 0) + luck),
});
export const doneHere = (kind, save, place) => kind.inPlace(place).filter(({ id }) => save.done[id]).length;
