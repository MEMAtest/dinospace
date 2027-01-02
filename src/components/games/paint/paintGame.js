import { luckOf } from '../../../data/luck.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { ROUND, fits, jobOf, made, needed, readShop, withToy, writeShop } from './paintPlan.js';
import { AGAIN, STIR, THANKS, THANKS_FREE, askFor, named, paintLine } from './paintWords.js';

const GAME = 'colormix';
export const paintStart = () => ({ phase: 'wait', job: null, drops: [], result: null, slips: 0, places: [] });

// What happens in the paint shop. `show` is given each new state of the screen.
export function paintGame({ playerId, big, world, talk, out, show: tell }) {
  let shop = readShop(playerId),
    state = paintStart(),
    slips = 0,
    helps = 0,
    heardRub = 0,
    heardStir = 0;
  const luck = luckOf(playerId, 'paintshop', shop.n > 0),
    { say, soon, stop: hush } = talk,
    sfx = (name) => out.current.playSfx?.(name),
    event = (name, more) => out.current.onGameEvent?.(GAME, name, { skill: GAME, level: shop.n + 1, ...more }),
    show = (patch) => {
      state = { ...state, ...patch };
      tell(state);
    };
  let job = jobOf(shop.n, big, luck);

  function open() {
    job = jobOf(shop.n, big, luck);
    slips = helps = 0;
    world.open({ job, shelf: shop.shelf });
    world.ask(null);
    show({ ...paintStart(), places: state.places, phase: 'pots', job });
    say(...askFor(job));
  }
  const pot = (name) => {
    if (state.phase !== 'pots' || state.drops.length > 1) return;
    const i = job.pots.indexOf(name);
    if (i < 0) return;
    helps = 0;
    world.ask(null);
    const drops = [...state.drops, name],
      second = drops.length > 1,
      result = second ? made(...drops) : null;
    sfx('pop');
    say(name);
    world.pour(i, second, result?.hex);
    show({ drops, result, phase: 'pouring' });
  };
  // The wrong paint is in the bowl already: he may tip it out and start again.
  const stuck = () => state.phase === 'pots' && state.drops.length === 1 && !needed(job, state.drops);
  const tip = () => {
    if (!stuck()) return;
    sfx('splash');
    world.ask(null);
    world.tip();
    show({ phase: 'oops', drops: [] });
  };
  const right = () => {
    const { result } = state;
    event('answer_correct', { correct: true, firstAttempt: slips < 1, item: result.name });
    sfx('success');
    say(named(result.name), paintLine(job.toy));
    // He sees his new colour first, and then he gets the brush.
    soon(900, () => {
      world.load(result.hex);
      show({ phase: 'paint' });
    });
  };
  const wrong = () => {
    const { result } = state;
    slips += 1;
    if (!job.free) event('answer_wrong', { correct: false, item: result.name, expected: job.want });
    say(named(result.name), AGAIN);
    sfx('pop');
    show({ phase: 'oops', slips });
    soon(1600, () => world.oops()); // long enough to enjoy the colour he found
  };
  const finish = () => {
    const { n } = job,
      last = n % ROUND === ROUND - 1;
    // It is kept at once, whatever he does next.
    shop = withToy(shop, job.toy, state.result.hex);
    writeShop(playerId, shop);
    world.party();
    sfx(last ? 'levelup-big' : 'levelup');
    say(job.free ? THANKS_FREE : THANKS);
    show({ phase: 'party' });
    if (!last) return;
    event('round_completed');
    event('level_completed');
    out.current.onCelebrate?.('What beautiful colours!', 2, 0, GAME, {
      quiet: true,
      rewardToken: rewardClaimToken(GAME, `paint-${n + 1}`),
    });
  };
  let drips = 0;
  const heard = (name, what) => {
    if (name === 'places') show({ places: what });
    else if (name === 'landed') {
      sfx('splash');
      if (!what.second) show({ phase: 'pots' });
      else {
        show({ phase: 'stir' });
        if (heardStir < 2) say(STIR);
        heardStir += 1;
      }
    } else if (name === 'stirred') {
      show({ phase: 'mixed' });
      if (fits(job, state.result.name)) right();
      else wrong();
    } else if (name === 'washed') {
      show({ phase: 'pots', drops: [], result: null });
      if (slips > 1 || !big) world.ask(needed(job, []));
    } else if (name === 'painted') {
      show({ phase: 'done' });
      soon(350, finish);
    } else if (name === 'painting' && what > 0) {
      drips += 1;
      if (drips % 9 === 1) sfx('brush');
    }
  };
  const next = () => {
    if (state.phase !== 'party') return;
    hush();
    sfx('whoosh');
    open();
  };
  const again = () => {
    if (state.phase === 'pots' || state.phase === 'pouring') say(...askFor(job));
    else if (state.phase === 'stir') say(STIR);
    else if (state.result) say(named(state.result.name), state.phase === 'paint' && paintLine(job.toy));
  };
  // After a long wait: first he hears it again, and only then something points.
  const help = () => {
    helps += 1;
    if (state.phase === 'pots') {
      if (helps === 1 && slips < 1) say(...askFor(job));
      else {
        const name = needed(job, state.drops) ?? 'Bowl';
        world.ask(name);
        return { pot: name };
      }
      return null;
    }
    if (state.phase === 'stir' || state.phase === 'paint') {
      if (state.phase === 'paint' && !heardRub) heardRub = 1;
      return world.target();
    }
    return null;
  };
  queueMicrotask(open);
  return { pot, tip, next, again, help, heard, step: () => world.step(), touched: () => (helps = 0) };
}
