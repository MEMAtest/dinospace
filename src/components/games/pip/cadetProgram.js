// A programme: a list of cards. A card is { c: 'right' } or a repeat box { n: 3, body: ['right'] }.
// Every change returns a new programme. A place in it is [card] or [card, inside the box].
export const ARROWS = Object.freeze(['up', 'right', 'down', 'left']);
export const DRIVE = Object.freeze(['fwd', 'tl', 'tr']);
export const COMMANDS = Object.freeze([...ARROWS, ...DRIVE, 'light', 'scan', 'work']);
export const WORDS = Object.freeze({
  up: 'Up',
  right: 'Right',
  down: 'Down',
  left: 'Left',
  fwd: 'Forward',
  tl: 'Turn left',
  tr: 'Turn right',
  light: 'Lights',
  scan: 'Sensor',
  work: 'Turn on',
  repeat: 'Repeat',
});
export const TIMES = 5; // the most a box can repeat
const EXTRA = new Set(['light', 'scan', 'work']),
  MOVES = new Set([...ARROWS, ...DRIVE]);
export const isBox = (card) => Array.isArray(card?.body);
export const samePlace = (a, b) => Boolean(a && b) && a.length === b.length && a.every((v, i) => v === b[i]);
export const cardAt = (program, place) =>
  !place ? undefined : place.length === 1 ? program[place[0]] : program[place[0]]?.body?.[place[1]];

// Every command that will be done, in order, with the card it comes from.
export function unroll(program) {
  const list = [];
  program.forEach((card, i) => {
    if (!isBox(card)) {
      list.push({ c: card.c, place: [i] });
      return;
    }
    for (let lap = 0; lap < card.n; lap += 1) card.body.forEach((c, j) => list.push({ c, place: [i, j], lap }));
  });
  return list;
}
export const moveCount = (program) => unroll(program).length;

const withCard = (program, i, card) => program.map((one, j) => (j === i ? card : one));

// A command goes: on to the chosen card, into the open box, or at the end.
// Returns null when there is no room. `open` is the box that is waiting, `cap` how many it holds, `before` a hole
// between the cards that is to be filled.
export function put(program, command, { pick = null, open = null, before = null, slots, cap = 1 }) {
  const room = program.length < slots,
    into = (i) => ({ program: [...program.slice(0, i), { c: command }, ...program.slice(i)], open: null, at: [i] });
  if (before !== null) return room ? into(before) : null;
  // Lights, the sensor and the start button come before the move that he chose: it is still needed.
  if (pick?.length === 1 && room && EXTRA.has(command) && MOVES.has(program[pick[0]]?.c)) return into(pick[0]);
  if (pick) {
    const card = program[pick[0]];
    if (!card) return null;
    if (pick.length === 2) {
      const body = card.body.map((c, j) => (j === pick[1] ? command : c));
      return { program: withCard(program, pick[0], { ...card, body }), open: null, at: pick };
    }
    if (!isBox(card)) return { program: withCard(program, pick[0], { c: command }), open: null, at: pick };
    // A command on a chosen box goes inside it.
    const body = card.body.length < cap ? [...card.body, command] : [...card.body.slice(0, -1), command];
    return { program: withCard(program, pick[0], { ...card, body }), open: null, at: [pick[0], body.length - 1] };
  }
  const box = open === null ? null : program[open];
  if (isBox(box) && box.body.length < cap) {
    const body = [...box.body, command];
    return {
      program: withCard(program, open, { ...box, body }),
      open: body.length < cap ? open : null,
      at: [open, body.length - 1],
    };
  }
  if (program.length >= slots) return null;
  return { program: [...program, { c: command }], open: null, at: [program.length] };
}
export function putBox(program, slots) {
  if (program.length >= slots) return null;
  return { program: [...program, { n: 2, body: [] }], open: program.length, at: [program.length] };
}
// The first box with nothing in it: the next arrow goes there.
export function emptyBox(program) {
  const i = program.findIndex((card) => isBox(card) && !card.body.length);
  return i < 0 ? null : i;
}
export function times(program, i, by) {
  const box = program[i];
  if (!isBox(box)) return program;
  const n = Math.max(1, Math.min(TIMES, box.n + by));
  return n === box.n ? program : withCard(program, i, { ...box, n });
}
export function take(program, place) {
  if (!cardAt(program, place)) return program;
  if (place.length === 2) {
    const box = program[place[0]];
    return withCard(program, place[0], { ...box, body: box.body.filter((_, j) => j !== place[1]) });
  }
  return program.filter((_, i) => i !== place[0]);
}

// Anything damaged is thrown away whole: a programme is short.
export function mendProgram(value, slots, cap = 1, commands = COMMANDS) {
  if (!Array.isArray(value) || value.length > slots) return null;
  const good = (c) => commands.includes(c);
  const fits = (card) =>
    isBox(card)
      ? Number.isInteger(card.n) && card.n >= 1 && card.n <= TIMES && card.body.length <= cap && card.body.every(good)
      : good(card?.c);
  return value.every(fits) ? value.map((card) => (isBox(card) ? { n: card.n, body: [...card.body] } : { c: card.c })) : null;
}
