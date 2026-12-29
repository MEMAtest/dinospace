// The marbles he can win. `need` is how many walls
// have to be done first. The first three are there from the start.
export const SKINS = Object.freeze(
  [['swirl', 0], ['sea', 0], ['leaf', 0], ['ladybird', 1], ['football', 2], ['beach', 4], ['melon', 6], ['tiger', 8], ['earth', 11], ['egg', 14], ['galaxy', 18], ['gold', 22]].map(([id, need]) => Object.freeze({ id, need })), // prettier-ignore
);
export const SKIN_IDS = Object.freeze(SKINS.map(({ id }) => id));
export const skinsFor = (walls) => SKINS.filter(({ need }) => need <= walls).map(({ id }) => id);
export const newSkin = (walls) => SKINS.find(({ need }) => need && need === walls)?.id ?? null;
