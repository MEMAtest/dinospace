import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { readRescue } from '../dinorescue/rescuePlan.js';
import { isScene } from './jobs/dinoPlan.js';
import { FORKS, JOBS, dayKinds, finishJob, keepPart, livesHere, readPark, serve, startDay, writePark } from './parkDays.js';
import { BONES, ORDER, PARK } from './parkList.js';
import { TREASURE_IDS, prizesOf } from './treasureList.js';
import { useTreasures } from './useTreasures.js';
import { WONDER_IDS, wonderOf } from './wonderList.js';
import {
  JOB_SAY,
  SAY,
  bring,
  count,
  digFor,
  factOf,
  found,
  hello,
  hungry,
  iWant,
  lost,
  rideOn,
  shadowOf,
  wants,
} from './parkSay.js';
import { luckOf } from '../../../data/luck.js';

const GAME = 'dinopark';
// Who is lost just now? Nobody can ride that one before it is found.
const lostNow = ({ jobs, at }) => (jobs?.[at]?.do === 'find' ? jobs[at].dino : null),
  mountOf = (save, all) => (save.ride === lostNow(save) ? all.find((id) => id !== save.ride) : save.ride);

// A day in the park: which job he is on, what he has chosen, and what happens next.
export function usePark({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [rescued] = useState(() => readRescue(playerId)),
    [luck] = useState(() => luckOf(playerId, 'dinopark')),
    [save, setSave] = useState(() => readPark(playerId)),
    now = useRef(save),
    [view, setView] = useState('home'),
    [locked, setLocked] = useState(false),
    [wrong, setWrong] = useState([]),
    [slips, setSlips] = useState(0),
    missedSoFar = useRef(0),
    [meal, setMeal] = useState({ have: 0, held: 0, told: false }),
    eaten = useRef(0),
    told = useRef(false),
    [step, setStep] = useState(0),
    [way, setWay] = useState(0),
    [pictures, setPictures] = useState({}),
    drawn = useRef({}),
    live = useRef(0),
    roaming = useRef(false);
  const { say, then, soon, stop: hush } = talk;
  const store = useCallback(
    (next) => {
      now.current = next;
      setSave(next);
      writePark(playerId, next);
    },
    [playerId],
  );
  // What he is doing now. It stays the same until he is home again, also when the save has gone on to the next job.
  const [doing, setDoing] = useState(null),
    out = view === 'home' || view === 'roam' ? null : doing,
    job = out?.job ?? null;
  const draw = useCallback(
    (ids) => {
      if (!world.current) return; // he has left already
      const fresh = ids.filter((id) => !drawn.current[id]);
      fresh.forEach((id) => {
        drawn.current[id] = world.current.snap(id);
      });
      if (fresh.length) setPictures({ ...drawn.current });
    },
    [world],
  );
  const everybody = useCallback(() => livesHere(now.current, rescued.saved), [rescued]);
  // Everybody at home, but not the one who is lost just now.
  const gather = useCallback(() => {
    const { day, wonders, treasures } = now.current,
      gone = lostNow(now.current),
      ride = mountOf(now.current, everybody());
    world.current?.home(
      everybody().filter((id) => id !== gone),
      rescued.eggs,
      ride,
      day - 1,
      luck,
    );
    world.current?.wonders(wonders);
    world.current?.treasures(treasures, prizesOf(treasures), gone);
  }, [everybody, luck, rescued, world]);
  const chests = useTreasures({
      little,
      world,
      now,
      store,
      lost: useCallback(() => lostNow(now.current), []),
      saddle: useCallback(
        (id) => {
          store({ ...now.current, ride: id });
          world.current.saddle(id);
        },
        [store, world],
      ),
      say,
      playSfx,
      draw,
      onCelebrate,
      soon,
    }),
    { clear: noChest, ask: askChest, event: chestEvent, again: chestAgain } = chests;
  const reset = useCallback(() => {
    noChest();
    live.current += 1;
    roaming.current = false;
    missedSoFar.current = 0;
    setLocked(false);
    setWrong([]);
    setSlips(0);
    setStep(0);
    setWay(0);
  }, [noChest]);
  const toHome = useCallback(() => {
    hush();
    reset();
    gather();
    setView('home');
  }, [gather, hush, reset]);

  const miss = useCallback(
    (key) => {
      missedSoFar.current += 1;
      setSlips((n) => n + 1);
      if (key) setWrong((all) => [...all, key]);
      onGameEvent?.(GAME, 'answer_incorrect', { correct: false, masteryEligible: false });
    },
    [onGameEvent],
  );
  // The job counts from this moment, even if he leaves before the party.
  const finish = useCallback(
    (...lines) => {
      const { day, at, jobs } = now.current,
        one = jobs[at],
        mine = live.current,
        fresh = one.do === 'find' && !everybody().includes(one.dino);
      setLocked(true);
      onGameEvent?.(GAME, 'answer_correct', {
        correct: true,
        item: `${one.do}-${one.dino}`,
        firstAttempt: !missedSoFar.current,
        masteryEligible: false,
      });
      store(finishJob(now.current, missedSoFar.current));
      const over = at + 1 >= JOBS;
      onCelebrate?.(over ? 'Park ranger!' : 'Well done!', 1, 0, GAME, {
        quiet: true,
        rewardToken: rewardClaimToken(GAME, `day-${day}-${at}`),
      });
      say(
        ...lines,
        { wait: 0.7 },
        {
          run: () => {
            if (mine !== live.current) return;
            toHome();
            if (fresh) world.current.welcome(one.dino);
            if (!over) return;
            playSfx?.('levelup-big');
            say(SAY.day);
            for (const ms of [400, 1400, 2500]) soon(ms, () => world.current?.party());
            world.current.cheer(3);
            onGameEvent?.(GAME, 'level_completed');
          },
        },
      );
    },
    [everybody, onCelebrate, onGameEvent, playSfx, say, soon, store, toHome, world],
  );

  // ---- setting off --------------------------------------------------------------------------------
  const asking = useCallback(
    (one, have = eaten.current) => {
      if (one.do === 'find') return [lost(one.dino)];
      if (one.do === 'dig') return [digFor(one.dino)];
      if (one.do === 'babies') {
        if (have >= one.want) return [JOB_SAY.babiesAll];
        return have ? [one.tags ? JOB_SAY.babiesOrder : JOB_SAY.babiesGo] : [JOB_SAY.babiesGo, one.tags && JOB_SAY.babiesOrder];
      }
      if (isScene(one.do)) return [JOB_SAY[`${one.do}Go`]];
      const { food } = PARK[one.dino],
        more = one.want - have;
      if (little || told.current) return [hungry(one.dino), bring(food, more)];
      if (one.have && have === one.have) return [hungry(one.dino), wants(have, one.want)];
      return [hungry(one.dino), iWant(more)];
    },
    [little],
  );
  const start = useCallback(() => {
    hush();
    reset();
    if (!now.current.jobs) store(startDay(now.current, everybody(), { little, luck }));
    const { jobs, at, day, ride } = now.current,
      one = jobs[at],
      w = world.current;
    setDoing({ job: one, at, level: now.current.level, kinds: jobs.map((each) => each.do) });
    gather();
    // He never rides the one that is hungry or lost.
    if (one.dino === ride && one.do !== 'dig')
      w.home(
        [],
        [],
        everybody().find((id) => id !== ride),
        day - 1,
        luck,
      );
    draw([`dino:${one.dino}`]);
    // Where he was when he left.
    const part = one.part ?? 0,
      dark = one.do === 'find' && part === FORKS;
    if (one.do === 'find') w.find({ forks: one.forks, right: PARK[one.dino].print, way: part });
    if (one.do === 'find') setWay(part);
    if (one.do === 'feed') {
      const have = Math.max(one.have, part);
      eaten.current = have;
      told.current = false;
      setMeal({ have, held: 0, told: little });
      draw([`food:${PARK[one.dino].food}`]);
      w.feed({ ...one, have }, little ? one.want - have : 99);
    }
    if (one.do === 'babies') {
      eaten.current = part;
      setMeal({ have: 0, held: part, told: true });
      w.babies(one, little, part);
    }
    if (isScene(one.do)) w.scene(one, one.part);
    if (one.do === 'dig') {
      const names = one.steps.slice(part).map(({ bone }) => bone);
      setStep(part);
      w.bones(
        one,
        BONES.filter((bone) => !names.includes(bone)),
      );
      draw([...new Set(one.steps.flatMap(({ cards }) => cards))].map((id) => `bone:${id.replace('-', ':')}`));
    }
    playSfx?.('launch');
    if (dark) {
      w.shadows(one.shadows);
      setView('shadows');
      say(shadowOf(one.dino));
      return;
    }
    setView('ride');
    say(...asking(one));
    if (day === 1) then(SAY.touch);
  }, [asking, draw, everybody, gather, hush, little, playSfx, reset, say, store, then, world, luck]);

  // Off without a job, to look about.
  const roam = useCallback(() => {
    hush();
    reset();
    gather();
    roaming.current = true;
    world.current.roam();
    playSfx?.('launch');
    setView('roam');
    const { wonders, treasures } = now.current;
    say(wonders.length + treasures.length < WONDER_IDS.length + TREASURE_IDS.length ? SAY.roam : SAY.roamAll);
  }, [gather, hush, playSfx, reset, say, world]);

  const ask = useCallback(() => {
    if (view === 'roam' && !askChest()) say(SAY.touch);
    if (!job || locked) return;
    if (view === 'shadows') say(shadowOf(job.dino));
    else if (view === 'dig') say(SAY.bones);
    else if (view === 'scene') say(...world.current.job.ask());
    else if (job.do === 'find' && way > 0) say(SAY.which);
    else say(...asking(job));
  }, [askChest, asking, job, locked, say, view, way, world]);

  // ---- what happens out in the park -----------------------------------------------------------------
  const event = useCallback(
    async (name, detail) => {
      if (name === 'sound') {
        playSfx?.(detail);
        return;
      }
      const { jobs, at } = now.current,
        one = jobs?.[at],
        w = world.current,
        mine = live.current;
      if (roaming.current) chestEvent(name, detail);
      if (name === 'wonder') {
        const { wonders } = now.current,
          fresh = !wonders.includes(detail);
        playSfx?.(fresh ? 'success' : 'sparkle');
        if (fresh) store({ ...now.current, wonders: [...wonders, detail] });
        // On a job he hears about it only the first time.
        if (fresh || roaming.current) say(wonderOf(detail).line);
        if (!fresh || now.current.wonders.length < WONDER_IDS.length) return;
        then({ wait: 0.6 }, SAY.allFound);
        for (const ms of [3200, 4300, 5400]) soon(ms, () => mine === live.current && w.party());
        onCelebrate?.('Great explorer!', 1, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, 'wonders') });
        return;
      }
      if (!one) return;
      if (name === 'astray') say(SAY.astray);
      if (name === 'wrong') {
        miss();
        playSfx?.('boing');
        say(SAY.frog);
      }
      if (name === 'way') {
        setWay(detail);
        setSlips(0);
        store(keepPart(now.current, detail));
        playSfx?.('success');
        if (detail < FORKS) say(SAY.which);
        else {
          w.shadows(one.shadows);
          setView('shadows');
          say(shadowOf(one.dino));
        }
      }
      if (name === 'pick') {
        setMeal((m) => ({ ...m, held: detail }));
        playSfx?.(`bell${Math.min(7, detail - 1)}`);
        say(count(detail));
      }
      if (name === 'eat') {
        eaten.current += 1;
        setMeal((m) => ({ ...m, have: m.have + 1, held: Math.max(0, m.held - 1) }));
        playSfx?.('pop');
      }
      if (name === 'give') {
        const result = serve(detail, { want: one.want, have: eaten.current, dino: one.dino });
        await w.serve(result, detail.food);
        if (mine !== live.current) return;
        setMeal((m) => ({ ...m, held: 0 }));
        if (result.yuck) {
          miss();
          told.current = true;
          setMeal((m) => ({ ...m, told: true }));
          playSfx?.('oops');
          say(SAY.yuck, bring(PARK[one.dino].food, one.want - eaten.current));
        } else if (result.done) {
          if (result.left) miss();
          playSfx?.('success');
          finish(result.left ? SAY.over : SAY.full);
        } else {
          store(keepPart(now.current, eaten.current));
          say(SAY.more);
        }
      }
      if (name === 'follow') {
        eaten.current = detail;
        store(keepPart(now.current, detail));
        setSlips(0);
        setMeal((m) => ({ ...m, held: detail }));
        playSfx?.(`bell${detail}`);
        if (detail >= one.want) say(count(detail), JOB_SAY.babiesAll);
        else say(count(detail));
      }
      if (name === 'notyet') {
        miss();
        playSfx?.('boing');
        say(JOB_SAY.babiesNo);
      }
      if (name === 'home') {
        setMeal((m) => ({ ...m, have: one.want, held: 0 }));
        playSfx?.('levelup-big');
        finish(JOB_SAY.babiesDone, { wait: 1 });
      }
      if (name === 'scene') {
        setView('scene');
        say(...w.job.ask());
      }
      if (name === 'job') {
        const { name: what, what: more } = detail;
        // What he has done so far is kept, once the job itself has counted it.
        queueMicrotask(() => {
          const part = mine === live.current && now.current.at === at ? w.job.keep() : null;
          if (part && JSON.stringify(part) !== JSON.stringify(now.current.jobs?.[at]?.part)) store(keepPart(now.current, part));
        });
        if (what === 'sfx') playSfx?.(more);
        if (what === 'say') {
          setSlips(0);
          say(...more);
        }
        if (what === 'tell') say(...more);
        if (what === 'missed') {
          miss();
          say(more);
        }
        if (what === 'finished') {
          playSfx?.('levelup-big');
          finish(more.line, { wait: 1 });
        }
      }
      if (name === 'dig') {
        setView('dig');
        w.nextBone(one.steps[one.part ?? 0].bone);
        say(SAY.bones);
      }
    },
    [chestEvent, finish, miss, onCelebrate, playSfx, say, soon, store, then, world],
  );
  const choose = useCallback(
    (id) => {
      if (locked || !job || wrong.includes(id)) return;
      const w = world.current,
        mine = live.current;
      if (view === 'shadows') {
        const right = id === job.dino;
        w.reveal(id, right);
        playSfx?.(right ? 'roar' : 'oops');
        if (right) finish(found(id), factOf(id));
        else {
          miss(id);
          say(hello(id), shadowOf(job.dino));
        }
        return;
      }
      const { bone } = job.steps[step];
      if (id !== `${job.dino}-${bone}`) {
        miss(id);
        playSfx?.('oops');
        say(SAY.notit);
        return;
      }
      w.place(bone);
      playSfx?.(`bell${step + 1}`);
      setWrong([]);
      setSlips(0);
      const next = job.steps[step + 1];
      if (next) {
        store(keepPart(now.current, step + 1));
        setLocked(true);
        soon(620, () => {
          if (mine !== live.current) return;
          setStep(step + 1);
          setLocked(false);
          w.nextBone(next.bone);
        });
        return;
      }
      setLocked(true);
      soon(900, () => {
        if (mine !== live.current) return;
        w.dance();
        playSfx?.('levelup-big');
        finish(SAY.dance, { wait: 1.6 });
      });
    },
    [finish, job, locked, miss, playSfx, say, soon, step, store, view, world, wrong],
  );
  // With the arrow keys at home: the next one to ride.
  const turn = useCallback(
    (by) => {
      const all = everybody(),
        next = all[(all.indexOf(now.current.ride) + by + all.length) % all.length];
      store({ ...now.current, ride: next });
      gather();
      say(rideOn(next));
    },
    [everybody, gather, say, store],
  );
  // At home: whoever he taps is the one he rides.
  const pick = useCallback(
    (key) => {
      if (key.startsWith('egg-')) {
        say(hello(key.slice(4)));
        return;
      }
      store({ ...now.current, ride: key });
      gather();
      say(rideOn(key));
    },
    [gather, say, store],
  );

  // The row of pictures: any dinosaur, at home or while he looks about.
  const showAll = useCallback(() => {
    hush();
    say(SAY.whoRide);
    draw(ORDER.map((id) => `dino:${id}`));
  }, [draw, hush, say]);
  const take = useCallback(
    (id) => {
      store({ ...now.current, ride: id });
      if (roaming.current) world.current.saddle(id);
      else gather();
      playSfx?.('roar');
      if (!chestAgain()) say(rideOn(id));
    },
    [chestAgain, gather, playSfx, say, store, world],
  );
  // His own dinosaur is on the button.
  const riding = mountOf(save, livesHere(save, rescued.saved));
  useEffect(() => {
    if (ready) queueMicrotask(() => draw([`dino:${riding}`]));
  }, [draw, ready, riding]);

  const greeted = useRef(false);
  useEffect(() => {
    if (!ready || greeted.current) return;
    greeted.current = true;
    gather();
    soon(500, () => say(now.current.day === 1 && now.current.at === 0 ? SAY.hello : SAY.back));
  }, [gather, ready, say, soon]);

  const rightKey = useMemo(() => {
    if (!job) return null;
    if (view === 'shadows') return job.dino;
    return view === 'dig' ? `${job.dino}-${job.steps[step].bone}` : null;
  }, [job, step, view]);
  return {
    save,
    view,
    job,
    locked,
    wrong,
    slips,
    meal,
    step,
    way,
    pictures,
    rightKey,
    kinds: out?.kinds ?? dayKinds(save, livesHere(save, rescued.saved), luck),
    at: out?.at ?? save.at,
    level: out?.level ?? save.level,
    riding,
    lost: lostNow(save),
    here: livesHere(save, rescued.saved).length + rescued.eggs.length,
    start,
    roam,
    toHome,
    ask,
    event,
    choose,
    pick,
    turn,
    showAll,
    take,
    chest: chests.one,
    chooseFor: chests.choose,
    tapChest: chests.tap,
  };
}
