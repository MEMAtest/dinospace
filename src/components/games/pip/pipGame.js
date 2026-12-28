import { rewardClaimToken } from '../../../data/playerRewards.js';
import {
  EACH,
  ISLES,
  emptyPip,
  endPuzzle,
  ideaOf,
  isOpen,
  keepWork,
  makePuzzle,
  mazePuzzle,
  newMaze,
  nextHat,
  nextIsle,
  paintMaze,
  readPip,
  runs,
  startPuzzle,
  writePip,
} from './pipPlan.js';
import { nextCard, readCard, runCards, runSigns, withCount } from './pipRules.js';
import { ASLEEP, AWAKE, IDEA, SAY, TURN, WON } from './pipWords.js';

const GAME = 'codecadets',
  MAZE_ISLE = ISLES.length,
  NOTE = ['bell5', 'bell4', 'bell2', 'bell3'],
  REST = {
    open: null,
    kit: null,
    slots: 0,
    cards: [],
    pick: null, // the card that the next arrow replaces
    bad: null, // the card or sign where it went wrong
    lit: null, // the card that Pip is doing now
    running: false,
    busy: false, // he has done it: nothing can be changed any more
    spring: false,
    end: false,
    edit: false,
    brush: 'tree',
    theirs: false,
  };

// What happens next: the islands, the cards on the strip, and what Pip makes of them.
export const pipStart = () => ({ ...REST, round: 0, save: emptyPip(), mate: false });
// `show` is given each new state of the buttons; `out` holds what the app wants to hear.
export function pipGame({ playerId, little, world, talk, out, show: tell }) {
  const save = { current: readPip(playerId, little) },
    game = { current: null }, // { p, kit, slots, way, cards, signs, slips }
    state = { current: pipStart() },
    { say, then, soon, stop } = talk,
    other = playerId === 'askia' ? 'amari' : 'askia',
    sfx = (name) => out.current.playSfx?.(name),
    show = (patch) => {
      state.current = { ...state.current, ...patch };
      tell(state.current);
    },
    store = (next) => {
      save.current = next;
      writePip(playerId, next);
      show({ save: next });
    };

  // The maze that his brother made, if it works and is not too long for him.
  const hisMaze = () => {
    const { maze, mazeOk } = readPip(other, !little);
    return mazeOk ? mazePuzzle(maze, little) : null;
  };

  // ---- all the islands ------------------------------------------------------------------------------------
  const all = () => {
    const now = save.current;
    game.current = null;
    world.all({
      lit: now.won.map((n) => (n >= EACH ? EACH : n)),
      shut: now.won.map((_, i) => !isOpen(now, i)),
      wait: nextIsle(now),
    });
    world.wear(now.hat);
    show({ ...REST, round: state.current.round + 1, save: now, mate: hisMaze() !== null });
  };

  // ---- one puzzle --------------------------------------------------------------------------------------------
  const begin = (puzzle, more) => {
    const facing = puzzle.kit === 'signs' || puzzle.kit === 'turns';
    game.current = { ...puzzle, slips: 0 };
    world.lay(puzzle.p, { signs: puzzle.signs, show: facing });
    const { save: kept, mate, round } = state.current;
    show({
      ...REST,
      save: kept,
      mate,
      round: round + 1,
      kit: puzzle.kit,
      slots: puzzle.slots,
      cards: puzzle.cards,
      signs: puzzle.signs,
      ...more,
    });
  };
  const play = (isle, came) => {
    store(startPuzzle(save.current, isle));
    const { now, won } = save.current,
      puzzle = makePuzzle(now, little),
      first = won[isle] === 0 && came;
    if (now.cards) puzzle.cards = now.cards;
    if (now.signs) puzzle.signs = puzzle.signs.map(({ c }, i) => ({ c, dir: now.signs[i] }));
    if (came) {
      world.go(isle, now);
      world.lit(isle, won[isle] >= EACH ? now.n || EACH : now.n);
    }
    begin(puzzle, { open: isle });
    const idea = ideaOf(isle, little),
      // A battery to fetch and a mistake to find turn up on other islands too.
      extra =
        puzzle.kit !== 'signs' && puzzle.cards.length && !now.cards
          ? IDEA.fix
          : puzzle.p.battery !== null
            ? little
              ? IDEA.cardfetch
              : IDEA.fetch
            : null;
    if (first) say(ASLEEP[isle], IDEA[idea]);
    else if (idea === 'fix' || !extra || puzzle.kit === 'signs') say(IDEA[idea]);
    else say(extra);
  };
  const edit = (quick) => {
    const maze = save.current.maze ?? newMaze();
    game.current = { p: maze, kit: 'edit', slips: 0 };
    world.go(MAZE_ISLE);
    world.lay(maze, { quick, show: false });
    const { save: kept, mate, round, brush } = state.current;
    show({ ...REST, save: kept, mate, round: round + 1, open: MAZE_ISLE, edit: true, brush: brush ?? 'tree' });
  };
  const open = (isle) => {
    stop();
    if (isle < MAZE_ISLE && !isOpen(save.current, isle)) {
      sfx('wrong');
      say(SAY.closed);
      return;
    }
    sfx('whoosh');
    if (isle === MAZE_ISLE) {
      edit(false);
      say(SAY.maze);
    } else play(isle, true);
  };
  const close = () => {
    stop();
    sfx('tap');
    all();
    say(SAY.hello);
  };

  // ---- the cards ------------------------------------------------------------------------------------------------
  const keep = (cards) => {
    game.current.cards = cards;
    if (save.current.now && state.current.open === save.current.now.isle) store(keepWork(save.current, cards, null));
  };
  // Whatever he touches first after something went wrong, Pip is back at the beginning.
  const settle = () => {
    if (!state.current.running) return;
    stop();
    world.board.home();
    show({ running: false, lit: null });
  };
  const put = (name, where) => {
    const { kit, slots, spring, end, busy, pick, edit: making } = state.current;
    if (!game.current || end || busy || making) return false;
    settle();
    const cards = [...state.current.cards],
      card = kit === 'jump' && spring ? `hop${name}` : kit === 'count' ? `${name}1` : name;
    let at = cards.length;
    if (where?.on != null) cards[(at = where.on)] = kit === 'count' ? withCount(card, readCard(cards[at]).n) : card;
    else if (where?.at == null && pick !== null && cards[pick])
      cards[(at = pick)] = kit === 'count' ? withCount(card, readCard(cards[pick]).n) : card;
    else if (cards.length >= slots) {
      sfx('wrong');
      say(SAY.full);
      return false;
    } else cards.splice((at = where?.at ?? cards.length), 0, card);
    sfx(NOTE[Math.max(0, readCard(card).way)] ?? 'pop');
    if (TURN[name]) say(TURN[name]);
    show({ cards, pick: null, bad: null, spring: false, last: at });
    keep(cards);
    return true;
  };
  const count = (n) => {
    const { cards: old, pick, last, end, busy } = state.current,
      at = pick ?? Math.min(last ?? old.length - 1, old.length - 1);
    if (end || busy || at < 0) return;
    settle();
    const cards = old.map((card, i) => (i === at ? withCount(card, n) : card));
    sfx(`bell${n}`);
    show({ cards, pick: null, bad: null, last: at });
    keep(cards);
  };
  // Once picks a card, twice takes it away.
  const card = (i) => {
    const { cards: old, pick, end, busy } = state.current;
    if (end || busy) return;
    settle();
    if (pick !== i) {
      sfx('tap');
      show({ pick: i, bad: null });
      return;
    }
    const cards = old.filter((_, j) => j !== i);
    sfx('swish');
    show({ cards, pick: null, bad: null, last: null });
    keep(cards);
  };
  const spring = () => {
    if (state.current.busy || state.current.end) return;
    settle();
    sfx('boing');
    show({ spring: !state.current.spring });
  };
  const turn = (i) => {
    const { signs: old, end, busy } = state.current;
    if (end || busy || !old?.[i]) return;
    settle();
    const signs = old.map((one, j) => (j === i ? { ...one, dir: (one.dir + 1) % 4 } : one));
    sfx('clack');
    world.board.turnSign(i, signs[i].dir);
    game.current.signs = signs;
    show({ signs, bad: null });
    store(
      keepWork(
        save.current,
        null,
        signs.map(({ dir }) => dir),
      ),
    );
  };

  // ---- go! ----------------------------------------------------------------------------------------------------------
  const won = () => {
    const { open: isle, theirs } = state.current,
      { slips } = game.current,
      w = world;
    sfx('success');
    show({ busy: true });
    w.cheer(1.4);
    out.current.onGameEvent?.(GAME, 'answer_correct', { firstAttempt: slips === 0, correct: true });
    if (isle === MAZE_ISLE) {
      w.board.empty();
      if (!theirs) store({ ...save.current, mazeOk: true });
      say(theirs ? SAY.mazeWon : SAY.mazeDone);
      show({ end: true, lit: null });
      return;
    }
    // Kept at once, and his reward too: if he leaves now, it still counts.
    const { round } = save.current.now,
      next = endPuzzle(save.current, slips),
      total = next.won[isle],
      full = total % EACH === 0,
      woke = total === EACH;
    if (woke) next.hat = isle + 1;
    store(next);
    out.current.onGameEvent?.(GAME, 'round_completed', { level: next.games });
    if (full) {
      out.current.onGameEvent?.(GAME, 'level_completed', { level: isle + 1 });
      out.current.onCelebrate?.('The machine is running!', 1, 0, GAME, {
        quiet: true,
        rewardToken: rewardClaimToken(GAME, `isle-${isle}-${round}`),
      });
    }
    w.deliver(() => {
      sfx('clank');
      const show2 = () => show({ end: true, lit: null });
      if (!full) {
        say(WON[next.games % WON.length], runs(next, isle) ? null : total % EACH === 2 ? SAY.more1 : SAY.more2, { run: show2 });
        return;
      }
      soon(600, () => {
        w.start(isle);
        w.cheer(3);
        w.wear(next.hat);
        sfx('levelup-big');
        say(AWAKE[isle], woke ? SAY.hat : null, { run: show2 });
      });
    });
  };
  let since = 0; // when Pip set off
  const go = () => {
    const now = state.current;
    if (now.end || now.busy) return;
    if (now.edit) {
      const puzzle = mazePuzzle(game.current.p);
      if (!puzzle) {
        sfx('wrong');
        say(SAY.mazeBad);
        return;
      }
      sfx('launch');
      begin(puzzle, { open: MAZE_ISLE });
      say(SAY.mazeTry);
      return;
    }
    if (now.running) {
      // A second press right after the first is not a wish to stop. Little ones press many times.
      if (little || performance.now() - since < 1200) return;
      settle();
      return;
    }
    const { p, kit } = game.current,
      signs = kit === 'signs';
    if (!signs && !now.cards.length) {
      sfx('wrong');
      say(SAY.first);
      return;
    }
    stop();
    sfx('launch');
    const film = signs ? runSigns(p, now.signs) : runCards(p, now.cards, { loop: kit === 'loop' });
    since = performance.now();
    show({ running: true, pick: null, bad: null, spring: false });
    world.board.run(film.list, {
      step(ev) {
        show({ lit: ev.card });
        if (ev.how === 'jump') sfx('boing');
        else if (ev.how !== 'bonk' && ev.how !== 'splash') sfx(NOTE[ev.dir]);
        if (ev.took) soon(420, () => sfx('sparkle'));
      },
      hit: (how) => sfx(how === 'splash' ? 'splash' : 'clank'),
      end() {
        if (film.end === 'home') {
          won();
          return;
        }
        game.current.slips += 1;
        out.current.onGameEvent?.(GAME, 'answer_wrong', { correct: false });
        const last = film.list.at(-1),
          bump = film.end === 'splash' || film.end === 'bonk',
          // He was at the plug, but with nothing to put in it.
          bare = !last?.got && film.list.some(({ at }) => at === p.goal),
          line = bump ? SAY[film.end] : bare ? SAY.empty : SAY[film.end];
        say(line, signs ? SAY.sign : bump ? SAY.card : null);
        show({ bad: bump || signs ? film.card : null, pick: bump && !signs ? film.card : null, slips: game.current.slips });
        // Back to the beginning, so that he can try again.
        soon(1500, () => {
          world.board.home();
          show({ running: false, lit: null });
        });
      },
    });
  };

  const next = () => {
    stop();
    const { open: isle, save: now, theirs } = state.current;
    sfx('pop');
    if (isle === MAZE_ISLE) {
      edit(!theirs);
      if (theirs) say(SAY.maze);
      return;
    }
    if (now.won[isle] % EACH === 0) {
      all();
      say(SAY.hello);
    } else play(isle, false);
  };

  // ---- his own maze ---------------------------------------------------------------------------------------------------
  const paint = (c) => {
    const { edit: making, brush } = state.current;
    if (!making || c === null) return;
    const p = paintMaze(game.current.p, brush, c);
    if (p === game.current.p) {
      sfx('wrong');
      return;
    }
    sfx('pop');
    game.current.p = p;
    world.lay(p, { quick: true });
    store({ ...save.current, maze: p, mazeOk: false });
  };
  const back = () => {
    stop();
    sfx('tap');
    edit(true);
  };
  const brush = (id) => {
    sfx('tap');
    show({ brush: id });
  };
  const visit = () => {
    const puzzle = hisMaze();
    if (!puzzle) return;
    stop();
    sfx('whoosh');
    begin(puzzle, { open: MAZE_ISLE, theirs: true });
    say(SAY.mazeOther);
  };

  const hat = () => {
    sfx('pop');
    store(nextHat(save.current));
    world.wear(save.current.hat);
    world.cheer(0.9);
  };
  const poke = (what) => {
    sfx(what === 'machine' ? 'whee' : 'pop');
    if (what === 'machine') world.party(state.current.open);
    else world.cheer(0.8);
  };

  // What a pointing hand would show. It never does it for him.
  const help = () => {
    const { end, busy, running, edit: making, cards, pick, spring: up, signs } = state.current,
      one = game.current;
    if (!one || end || busy || running || making) return null;
    if (one.kit === 'signs') {
      const i = signs.findIndex(({ dir }, j) => dir !== one.way[j].dir);
      return i < 0 || runSigns(one.p, signs).end === 'home' ? { go: true } : { sign: i };
    }
    const step = nextCard(one.p, one.kit, cards, one.slots);
    if (!step) return { go: true };
    const press = (name) => {
      const { hop, way, name: plain } = readCard(name);
      if (hop && !up) return { key: 'spring' };
      return { key: hop ? ['up', 'right', 'down', 'left'][way] : plain };
    };
    if (step.take !== undefined) {
      const was = readCard(cards[step.take]),
        to = step.card && readCard(step.card);
      // Only the number is wrong.
      if (
        to &&
        one.kit === 'count' &&
        was.name === to.name &&
        (pick === step.take || (pick === null && step.take === cards.length - 1))
      )
        return { key: `n${to.n}` };
      if (pick !== step.take) return { card: step.take };
      return step.card ? press(step.card) : { card: step.take };
    }
    if (pick !== null) return { card: pick };
    return press(step.put);
  };
  const ask = () => {
    const { open: isle, edit: making, kit, theirs } = state.current;
    if (isle === null) say(SAY.hello);
    else if (making) say(SAY.maze);
    else if (isle === MAZE_ISLE) say(theirs ? SAY.mazeOther : SAY.mazeTry);
    else {
      const idea = ideaOf(isle, little);
      say(IDEA[idea]);
      if (game.current.p.battery !== null && kit !== 'signs' && !idea.endsWith('fetch'))
        then(little ? IDEA.cardfetch : IDEA.fetch);
    }
  };
  all();
  say(SAY.hello);
  return { open, close, put, count, card, spring, turn, go, next, paint, back, brush, visit, hat, poke, help, ask };
}
