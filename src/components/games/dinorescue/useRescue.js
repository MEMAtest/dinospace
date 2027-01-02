import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { luckOf } from '../../../data/luck.js';
import { soundClip } from '../../little/games/letters/letterData.js';
import { ENTRY, LIKE, phraseOf } from './rescueList.js';
import { STOPS, finishRescue, finishStop, planRescue, readRescue, writeRescue } from './rescuePlan.js';
import { SAY, camper, isFree, phraseLine, rhymes, sameAs, shadowOf, trapped, wordLine } from './rescueWords.js';

const GAME = 'dinorescue';
const isFork = (i) => i === 0 || i === 2;
// A rescue that was only waiting for the drive home is finished.
const opened = (playerId) => {
  const save = readRescue(playerId);
  return save.job && save.at >= STOPS ? finishRescue(save) : save;
};

// What is said when he gets to each stop.
export function askOf(stop) {
  const sound = soundClip(stop.letter ?? stop.right);
  if (stop.do === 'start') return LIKE[stop.letter] ? [sameAs(stop.letter)] : [SAY.start, { sound }];
  if (stop.do === 'track') return [SAY.track];
  if (stop.do === 'shade') return [shadowOf(stop.right)];
  if (stop.do === 'rhyme') return [rhymes(stop.word)];
  if (stop.do === 'read') return [SAY.read, wordLine(stop.right)];
  if (stop.do === 'spell') return [stop.ghosts ? SAY.little : SAY.river, wordLine(stop.word)];
  if (stop.do === 'letter') return [SAY.lockLetter, { sound }];
  return [stop.do === 'word' ? SAY.lockWord : SAY.lockWords];
}
const nameOf = (stop, id) => {
  if (stop.do === 'track') return id === stop.right ? SAY.yes : null;
  if (stop.do === 'shade') return camper(id);
  if (stop.do === 'words') return phraseLine(id);
  if (stop.do === 'letter') return { sound: soundClip(id) };
  return wordLine(id);
};

// Footprints and dinosaurs are drawn under names of their own.
const pictureName = (stop, id) => ({ track: `print:${id}`, shade: `dino:${id}` })[stop.do] ?? id;

// The rescue itself: where he is, what he has chosen, and what happens next.
export function useRescue({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [save, setSave] = useState(() => opened(playerId)),
    now = useRef(save),
    [luck] = useState(() => luckOf(playerId, 'dinorescue')),
    [view, setView] = useState('camp'),
    [at, setAt] = useState(-1),
    [locked, setLocked] = useState(false),
    [wrong, setWrong] = useState([]),
    [typed, setTyped] = useState([]),
    [slips, setSlips] = useState(0),
    [stars, setStars] = useState(0),
    [pictures, setPictures] = useState({}),
    [cheering, setCheering] = useState(false);
  const live = useRef(0),
    { say, then, soon, stop: hush } = talk;
  const store = useCallback(
    (next) => {
      now.current = next;
      setSave(next);
      writeRescue(playerId, next);
    },
    [playerId],
  );
  const job = save.job,
    stop = useMemo(() => {
      const one = job && at >= 0 && at < STOPS ? job.stops[at] : null;
      return one && { ...one, ghosts: little };
    }, [at, job, little]);

  // Pictures are drawn from the models when they are first needed.
  const drawn = useRef({});
  const draw = useCallback(
    (ids) => {
      const fresh = ids.filter((id) => !drawn.current[id]);
      fresh.forEach((id) => {
        drawn.current[id] = world.current.snap(id);
      });
      if (fresh.length) setPictures({ ...drawn.current });
    },
    [world],
  );
  // Gets the next stop ready before he can see it.
  const prepare = useCallback(
    (i) => {
      const one = now.current.job.stops[i],
        w = world.current;
      if (!one) return;
      if (one.do === 'spell') {
        draw([one.word]);
        w.word(one.word, ENTRY[one.word].sounds, { ghosts: little });
        w.next(0);
      } else if (isFork(i)) {
        if (one.do !== 'read') draw(one.cards.map((id) => pictureName(one, id)));
        if (one.word) draw([one.word]);
        else if (LIKE[one.letter]) draw([LIKE[one.letter]]);
        w.signs(
          i,
          one.cards.map((id) =>
            one.do === 'read' ? { id, word: id } : { id, url: drawn.current[pictureName(one, id)], dark: one.do === 'shade' },
          ),
        );
      } else if (one.do !== 'letter') draw(one.cards);
    },
    [draw, little, world],
  );
  const depart = useCallback(
    (i) => {
      const { job: now_ } = now.current;
      setLocked(true);
      setWrong([]);
      setTyped([]);
      setSlips(0);
      setAt(i);
      setView('drive');
      if (i < STOPS) prepare(i);
      world.current.drive(i, now_);
      playSfx?.('launch');
    },
    [playSfx, prepare, world],
  );
  const home = useCallback(() => {
    const { job: done } = now.current,
      next = finishRescue(now.current),
      w = world.current,
      key = `${done.egg ? 'egg-' : ''}${done.dino}`;
    store(next);
    live.current += 1;
    setView('camp');
    setAt(-1);
    setLocked(false);
    setCheering(true);
    w.camp(next.saved, next.eggs, next.done, luck);
    w.welcome(key);
    playSfx?.('levelup-big');
    say(done.egg ? SAY.hatch : SAY.done);
    if (done.egg) then(SAY.done);
    for (const ms of [500, 1500, 2700]) soon(ms, () => w.party());
    soon(1800, () => w.cheer(2.6));
  }, [luck, playSfx, say, soon, store, then, world]);

  // ---- the camp ---------------------------------------------------------------------------------
  const toCamp = useCallback(() => {
    live.current += 1;
    hush();
    if (now.current.job && now.current.at >= STOPS) store(finishRescue(now.current));
    const { saved, eggs, done } = now.current;
    world.current?.camp(saved, eggs, done, luck);
    setView('camp');
    setAt(-1);
    setLocked(false);
    setCheering(false);
  }, [hush, luck, store, world]);
  const start = useCallback(() => {
    hush();
    live.current += 1;
    setCheering(false);
    setStars(0);
    if (!now.current.job) store({ ...now.current, at: 0, wrong: 0, job: planRescue(now.current, little) });
    const { job: next, at: first } = now.current;
    world.current.camp(now.current.saved, now.current.eggs, now.current.done, luck);
    depart(first);
    say(next.egg ? SAY.egg : trapped(next.dino));
    if (now.current.done === 0 && first === 0) then(SAY.drive);
  }, [depart, hush, little, luck, say, store, then, world]);

  // ---- at a stop --------------------------------------------------------------------------------
  const ask = useCallback(() => {
    if (stop) say(...askOf(stop));
  }, [say, stop]);
  const arrive = useCallback(
    (i) => {
      if (i === STOPS) {
        home();
        return;
      }
      setView('stop');
      setLocked(false);
      playSfx?.('chime');
      say(...askOf({ ...now.current.job.stops[i], ghosts: little }));
    },
    [home, little, playSfx, say],
  );
  const bank = useCallback(
    (missed) => {
      const item = now.current.job.stops[now.current.at];
      onGameEvent?.(GAME, 'answer_correct', {
        correct: true,
        item: `${item.do}-${item.right}`,
        firstAttempt: !missed,
        masteryEligible: false,
      });
      store(finishStop(now.current, missed));
    },
    [onGameEvent, store],
  );
  const missed = useCallback(
    (key) => {
      setSlips((n) => n + 1);
      setWrong((all) => [...all, key]);
      onGameEvent?.(GAME, 'answer_incorrect', { correct: false, masteryEligible: false });
    },
    [onGameEvent],
  );
  const choose = useCallback(
    async (id) => {
      if (locked || !stop || wrong.includes(id)) return;
      const mine = live.current,
        w = world.current,
        here = at;
      setLocked(true);
      if (id !== stop.right) {
        missed(id);
        if (isFork(here)) {
          const name = nameOf(stop, id);
          if (name) say(name);
          await w.wrongWay(here, id);
          if (mine !== live.current) return;
          then(SAY.again);
        } else {
          w.rattle();
          playSfx?.('oops');
          say(nameOf(stop, id), SAY.again);
        }
        setLocked(false);
        return;
      }
      bank(slips);
      playSfx?.('success');
      say(nameOf(stop, id));
      if (isFork(here)) {
        await w.rightWay(here, id);
        if (mine === live.current) depart(here + 1);
        return;
      }
      // The rescue counts from the moment the cage opens, even if he leaves before the party.
      onCelebrate?.('Dino hero!', 2, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, `rescue-${now.current.done}`) });
      onGameEvent?.(GAME, 'level_completed');
      await w.free();
      if (mine !== live.current) return;
      playSfx?.('roar');
      then(isFree(now.current.job.dino), SAY.home, {
        run: () => {
          if (mine !== live.current) return;
          w.follow();
          depart(STOPS);
        },
      });
    },
    [at, bank, depart, locked, missed, onCelebrate, onGameEvent, playSfx, say, slips, stop, then, world, wrong],
  );
  const press = useCallback(
    (index) => {
      if (locked || stop?.do !== 'spell' || typed.includes(index)) return;
      const text = stop.keys[index],
        { sounds } = ENTRY[stop.word],
        n = typed.length,
        w = world.current,
        mine = live.current;
      if (text !== sounds[n]) {
        missed(`${n}-${index}`);
        w.drop(n, text);
        soon(480, () => playSfx?.('splash'));
        say(SAY.splash);
        return;
      }
      setTyped([...typed, index]);
      setWrong([]);
      w.lay(n, text);
      w.next(n + 1);
      playSfx?.(`bell${Math.min(7, n)}`);
      const sound = soundClip(text);
      if (sound) say({ sound });
      if (n + 1 < sounds.length) return;
      setLocked(true);
      bank(slips);
      soon(sound ? 900 : 650, () => {
        playSfx?.('success');
        say(wordLine(stop.word), SAY.mended, {
          run: async () => {
            await w.cross();
            if (mine === live.current) depart(at + 1);
          },
        });
      });
    },
    [at, bank, depart, locked, missed, playSfx, say, slips, soon, stop, typed, world],
  );

  // ---- the first look -----------------------------------------------------------------------------
  const greeted = useRef(false);
  useEffect(() => {
    if (!ready || greeted.current) return;
    greeted.current = true;
    const { saved, eggs, done } = now.current;
    world.current.camp(saved, eggs, done, luck);
    soon(500, () => say(done ? SAY.back : SAY.hello));
  }, [luck, ready, say, soon, world]);

  const rightKey = !stop
    ? null
    : stop.do === 'spell'
      ? stop.keys.findIndex((text, i) => !typed.includes(i) && text === ENTRY[stop.word].sounds[typed.length])
      : stop.right;
  // What there is to read or look at while he thinks.
  const show = !stop
    ? null
    : stop.do === 'start' || stop.do === 'letter'
      ? { letter: stop.letter ?? stop.right, picture: stop.do === 'start' ? LIKE[stop.letter] : null }
      : stop.do === 'track' || stop.do === 'shade'
        ? { picture: pictureName(stop, stop.right) }
        : stop.do === 'rhyme' || stop.do === 'spell'
          ? { picture: stop.word }
          : stop.do === 'word'
            ? { text: stop.right }
            : stop.do === 'words'
              ? { text: phraseOf(stop.right).text }
              : { ear: true };
  return {
    save,
    view,
    at,
    stop,
    show,
    locked,
    wrong,
    typed,
    slips,
    stars,
    pictures,
    cheering,
    rightKey,
    start,
    toCamp,
    ask,
    arrive,
    choose,
    press,
    star: () => setStars((n) => n + 1),
  };
}
