import { dice } from './dice.js';
// What comes next, when it need not be the first in the line: one of the next few, so that it
// still gets harder bit by bit, but nobody can say what it will be. The same `turn` always gives
// the same one, so nothing changes under his fingers. The very first time it is the first.
export const oneSoon = (list, turn, near = 3) => (turn > 0 ? dice(turn * 97 + list.length).one(list.slice(0, near)) : list[0]);
