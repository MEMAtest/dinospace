import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Map as MapIcon, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { getFactFinderEntry } from '../../../data/factFinder.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import { readQuest } from '../worldquest/questStore.js';
import { ANIMALS, FENCE, FOOD_LIST, JOBS, finishDay, livingIn, planDay, readPark, writePark } from './parkPlan.js';
import {
  FACT,
  FOOD_WORD,
  GROUND_WORD,
  NAME,
  NATURE,
  NUMBER,
  PARK_LINES,
  SAY,
  arriving,
  askCount,
  askFence,
  askFood,
  askGround,
  askShare,
  askWash,
  foodSaid,
  give,
  groundSaid,
} from './parkWords.js';
import { FOOD_MODEL, GROUND_PIC } from './parkModels.js';
import { isScene } from './jobs/wildPlan.js';
import { createParkWorld } from './parkWorld.js';
import { luckOf } from '../../../data/luck.js';

const FACE = { penguin: 'emperor', fox: 'redfox' },
  face = (id) => FACE[id] ?? id,
  JOB_PIC = { home: '🔨', feed: '🍎', count: '🔢', wash: '🫧', hide: '👀', photo: '📷', family: '❤️', vet: '🩹' };

const Card = ({ name, word, off, right, ground, image, pick }) => (
  <button
    type="button"
    className="wp-card"
    data-key={name}
    data-ground={ground}
    data-off={off || undefined}
    data-right={right || undefined}
    disabled={off}
    aria-label={word}
    onClick={() => pick(name)}
  >
    {typeof name === 'number' ? <b>{name}</b> : <img src={image} alt="" />}
  </button>
);

function Park({
  playerId,
  bigKid,
  soundOn,
  onToggleSound,
  playSfx,
  cancelNarration,
  onBack,
  onCelebrate,
  onGameEvent,
  onPhaseChange,
}) {
  const little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []),
    helped = useMemo(() => (little ? {} : readQuest(playerId).done), [little, playerId]);
  const [save, setSave] = useState(() => readPark(playerId)),
    now = useRef(save),
    [luck] = useState(() => luckOf(playerId, 'wildpark', save.at > 0)),
    jobs = useMemo(() => planDay(save, helped, little, luck), [helped, little, luck, save]),
    job = jobs[save.at];
  const [view, setView] = useState('park'),
    [step, setStep] = useState(null),
    [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [pictures, setPictures] = useState({}),
    [stars, setStars] = useState(0);
  const [wrong, setWrong] = useState([]),
    [tally, setTally] = useState(0),
    [fact, setFact] = useState(null),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [hut, setHut] = useState(null),
    [asked, setAsked] = useState(''),
    [photos, setPhotos] = useState([]),
    [locked, setLocked] = useState(false);
  const host = useRef(null),
    world = useRef(null),
    act = useRef({}),
    mark = useRef(null),
    bubble = useRef(null),
    misses = useRef(0),
    banked = useRef(null),
    finger = useRef(null),
    { say, then, left, soon, stop } = useCrew(soundOn);
  const store = useCallback(
    (next) => {
      now.current = next;
      setSave(next);
      writePark(playerId, next);
    },
    [playerId],
  );

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(PARK_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null,
      picks = null;
    try {
      made = createParkWorld(canvas, {
        reduced,
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.park = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
      // Pictures are drawn one at a time, so the screen never freezes. The ones he needs first come first.
      let list = null;
      const wanted = () => [
        ...new Set([
          ...act.current.first,
          ...FOOD_LIST.map((id) => FOOD_MODEL[id]),
          ...Object.values(GROUND_PIC),
          ...Object.keys(ANIMALS).map(face),
        ]),
      ];
      const next = () => {
        list ??= wanted();
        const id = list.shift();
        if (!id) return;
        const url = made.snap(id);
        setPictures((all) => ({ ...all, [id]: url }));
        picks = setTimeout(next, 40);
      };
      picks = setTimeout(next, 60);
    } catch (error) {
      console.warn('The Wildlife Park needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      clearTimeout(picks);
      world.current = null;
      made.dispose();
      delete canvas.park;
      canvas.remove();
    };
  }, [reduced]);
  useEffect(() => {
    if (!ready) return;
    const v = now.current,
      today = planDay(v, helped, little, luck);
    world.current.fill(livingIn(v, today));
    if (view === 'park') world.current.park(today[v.at].id);
  }, [helped, little, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const greeted = useRef(false);
  useEffect(() => {
    if (!ready || greeted.current) return;
    greeted.current = true;
    soon(500, () => {
      say(SAY.hello);
      then(SAY.tap);
    });
  }, [ready, say, soon, then]);

  // ---- getting about ---------------------------------------------------------------------------
  const toPark = useCallback(() => {
    stop();
    setStep(null);
    setFact(null);
    setHut(null);
    setLocked(false);
    setHint(0);
    setView('park');
    setSave(now.current);
    const w = world.current,
      v = now.current,
      today = planDay(v, helped, little, luck);
    w?.regroup();
    w?.fill(livingIn(v, today));
    w?.park(today[v.at].id);
  }, [helped, little, stop, luck]);
  const depart = useCallback(
    (the) => {
      const w = world.current;
      if (the.kind === 'home') w.claim(the.id);
      setFact(null);
      setStep(null);
      setLocked(false);
      setHint(0);
      setStars(0);
      setView('drive');
      w.drive(the.id);
      playSfx?.('launch');
    },
    [playSfx],
  );
  const start = () => {
    stop();
    playSfx?.('click');
    depart(job);
    say(now.current.day === 1 && now.current.at === 0 ? SAY.go : SAY.next);
  };
  const visit = (id) => {
    if (id === 'hut') {
      stop();
      playSfx?.('tap');
      say(SAY.hut);
      setHut('');
      return;
    }
    if (!ANIMALS[id]) {
      playSfx?.('tap');
      say(now.current.homes.length >= Object.keys(ANIMALS).length ? SAY.full : SAY.soon);
      return;
    }
    if (job.id === id && job.kind === 'home') {
      start();
      return;
    }
    stop();
    playSfx?.('pop');
    world.current.visit(id);
    setView('visit');
    setFact({ id, at: 0 });
    say(FACT[id][0]);
  };
  const another = () => {
    const at = (fact.at + 1) % FACT[fact.id].length;
    setFact({ ...fact, at });
    playSfx?.('pop');
    world.current.cheer(1.4);
    say(FACT[fact.id][at]);
  };

  // ---- each job, a step at a time ------------------------------------------------------------------
  const open = useCallback(
    (next, line) => {
      setWrong([]);
      setHint(0);
      setLocked(false);
      misses.current = 0;
      setStep(next);
      if (line) {
        setAsked(line);
        say(line);
      }
    },
    [say],
  );
  const building = useCallback(
    (the, line) => {
      world.current.gaps(FENCE - the.gaps);
      setTally(the.choices ? 0 : FENCE - the.gaps);
      open({ do: 'mend' }, line ?? SAY.gaps);
    },
    [open],
  );
  const begin = useCallback(() => {
    const the = planDay(now.current, helped, little, luck)[now.current.at],
      w = world.current;
    setView('job');
    setTally(0);
    if (the.kind === 'home') {
      setHint(0);
      setAsked(askGround(the.id));
      say(arriving(the.id));
      if (ANIMALS[the.id].helped.some((m) => helped[m])) then(SAY.helped);
      setLocked(true);
      setStep({ do: 'ground' });
      then(askGround(the.id), () => setLocked(false));
      setWrong([]);
      misses.current = 0;
    }
    setPhotos([]);
    if (isScene(the.kind)) {
      const lines = w.scene.begin(the.kind, the);
      open({ do: 'scene' }, lines[0]);
      setAsked(lines.join(' '));
      lines.slice(1).forEach((line) => then(line));
    }
    if (the.kind === 'feed') open({ do: 'food' }, askFood(the.id));
    if (the.kind === 'count') {
      w.count(the.id, the.n);
      open({ do: 'count' }, askCount(the.id));
    }
    if (the.kind === 'wash') {
      w.muddy(the.spots);
      open({ do: 'wash' }, askWash(the.id));
    }
  }, [helped, little, open, say, then, luck]);
  // A finished job is kept at once, so leaving during the cheering never loses it.
  const bank = useCallback(() => {
    const v = now.current,
      today = planDay(v, helped, little, luck),
      the = today[v.at],
      end = v.at + 1 >= JOBS,
      next = end ? finishDay(v, today) : { ...v, at: v.at + 1 };
    now.current = next;
    writePark(playerId, next);
    banked.current = { the, end };
    onGameEvent?.('wildpark', 'answer_correct', { correct: true, item: `${the.kind}-${the.id}`, masteryEligible: false });
    if (end) {
      onCelebrate?.('Super ranger!', 2, 0, 'wildpark', {
        quiet: true,
        rewardToken: rewardClaimToken('wildpark', `day-${v.day}`),
      });
      onGameEvent?.('wildpark', 'level_completed');
    }
  }, [helped, little, onCelebrate, onGameEvent, playerId, luck]);
  const finish = useCallback(
    (line) => {
      const { the, end } = banked.current,
        w = world.current;
      setStep({ do: 'well' });
      setHint(0);
      playSfx?.('complete');
      w.cheer(3);
      say(line);
      const at = (now.current.day + now.current.at) % FACT[the.id].length;
      then(FACT[the.id][at], () => setFact({ id: the.id, at }));
      soon(left() + 700, () => {
        setFact(null);
        w.regroup();
        setSave(now.current);
        if (!end) {
          depart(planDay(now.current, helped, little, luck)[now.current.at]);
          say(SAY.next);
          return;
        }
        w.park(the.id);
        setStep(null);
        setView('done');
        soon(900, () => w.party());
        soon(2200, () => w.party());
        playSfx?.('levelup-big');
        say(SAY.done);
      });
    },
    [depart, helped, left, little, playSfx, say, soon, then, luck],
  );
  // The question once more. A scene knows itself what it is asking now.
  const tell = useCallback(() => {
    const [first, ...rest] = step?.do === 'scene' ? world.current.scene.ask() : [asked];
    if (first) say(first);
    rest.forEach((line) => then(line));
  }, [asked, say, step, then]);
  const miss = (key, line) => {
    misses.current += 1;
    if (key !== null) setWrong((all) => [...all, key]);
    playSfx?.('boing');
    store({ ...now.current, wrong: Math.min(9999, now.current.wrong + 1) });
    say(line);
    if (misses.current > 1) setHint(1);
    onGameEvent?.('wildpark', 'answer_incorrect', { correct: false, masteryEligible: false });
  };
  const pickGround = (kind) => {
    if (locked) return;
    if (kind !== ANIMALS[job.id].ground) {
      miss(kind, SAY.another);
      return;
    }
    setLocked(true);
    playSfx?.('success');
    world.current.ground(kind);
    say(groundSaid(kind));
    setHint(0);
    soon(1500, () => {
      if (job.choices) {
        world.current.gaps(FENCE - job.gaps);
        open({ do: 'fence' }, askFence(FENCE - job.gaps));
      } else building(job);
    });
  };
  const pickNumber = (n) => {
    if (locked) return;
    const right = step.do === 'fence' ? job.gaps : job.n;
    if (n !== right) {
      if (step.do === 'count' && misses.current >= 1) {
        misses.current += 1;
        setLocked(true);
        playSfx?.('boing');
        say(SAY.together);
        Array.from({ length: job.n }, (_, i) =>
          then(NUMBER[i + 1], () => {
            setTally(i + 1);
            world.current.point(i);
          }),
        );
        soon(left(), () => {
          setTally(0);
          setLocked(false);
          setHint(1);
        });
        return;
      }
      miss(n, SAY.another);
      return;
    }
    playSfx?.('success');
    setLocked(true);
    say(SAY.right);
    setHint(0);
    if (step.do === 'count') {
      bank();
      soon(700, () => finish(SAY.right));
    } else soon(1000, () => (step.do === 'fence' ? building(job, SAY.gaps) : open({ do: 'give' }, give(job.n))));
  };
  const pickFood = (id) => {
    if (locked) return;
    if (id !== ANIMALS[job.id].food) {
      miss(id, SAY.another);
      return;
    }
    playSfx?.('success');
    setLocked(true);
    say(foodSaid(job.id));
    soon(left() + 100, () =>
      job.each ? open({ do: 'share' }, askShare(ANIMALS[job.id].herd.length, job.each)) : open({ do: 'give' }, give(job.n)),
    );
  };
  const throwOne = () => {
    if (locked || tally >= job.n) return;
    const n = tally + 1;
    setTally(n);
    setHint(0);
    playSfx?.('whoosh');
    world.current.throwFood(ANIMALS[job.id].food, tally);
    say(NUMBER[n]);
    if (n === job.n) {
      bank();
      setLocked(true);
      soon(1100, () => {
        world.current.eat();
        playSfx?.('chime');
      });
      soon(2100, () => finish(SAY.yum));
    }
  };
  const mend = (i) => {
    const rest = world.current.mend(i);
    if (rest < 0) return;
    const n = job.choices ? job.gaps - rest : FENCE - rest;
    setTally(n);
    setHint(0);
    playSfx?.('pop');
    say(NUMBER[n]);
    if (!rest) {
      bank();
      setLocked(true);
      soon(700, () => {
        world.current.arrive();
        playSfx?.('levelup');
      });
      soon(1500, () => finish(SAY.built));
    }
  };
  useEffect(() => {
    act.current.first = [
      face(job.id),
      ...(job.foods ?? []).map((id) => FOOD_MODEL[id]),
      ...(job.grounds ?? []).map((id) => GROUND_PIC[id]),
    ];
    act.current.on = (event, detail) => {
      if (event === 'star') {
        setStars((n) => n + 1);
        playSfx?.('chime');
      } else if (event === 'arrive') {
        playSfx?.('success');
        begin();
      } else if (event === 'sound') playSfx?.(detail);
      else if (event === 'photo') setPhotos((all) => [...all, detail]);
      else if (event === 'scene') {
        const { name, what } = detail;
        if (name === 'sfx') playSfx?.(what);
        else if (name === 'say') {
          say(what[0]);
          what.slice(1).forEach((line) => then(line));
          setAsked(world.current.scene.ask().join(' '));
        } else if (name === 'missed') miss(null, what);
        else if (name === 'finished') {
          bank();
          setLocked(true);
          finish(what.line);
        }
      } else if (event === 'spot') {
        playSfx?.('pop');
        if (!detail) {
          bank();
          setLocked(true);
          playSfx?.('splash');
          soon(500, () => finish(SAY.clean));
        }
      }
    };
  });

  // ---- a hand that shows him, and the question again. Nothing here ever plays for him. -------------------
  const active =
    ready && !broken && !locked && hut === null && (view === 'drive' || (view === 'job' && step && step.do !== 'well'));
  useEffect(() => {
    if (!active || hint > 2) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 1 && view === 'job') tell();
        setHint((n) => n + 1);
      },
      hint ? (little ? 5000 : 9000) : view === 'drive' ? 3000 : 7000,
    );
    return () => clearTimeout(timer);
  }, [active, hint, little, step, tally, tell, touches, view]);
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      const w = world.current;
      if (!w) return;
      const spot = view === 'park' ? (w.marker(job.id) ?? w.targets().find(({ id }) => String(id).startsWith('empty'))) : null;
      if (bubble.current) {
        bubble.current.style.opacity = spot && w.state().settled ? 1 : 0;
        if (spot) {
          const { width, height } = host.current.getBoundingClientRect();
          bubble.current.style.left = `${Math.min(width - 60, Math.max(60, spot.x))}px`;
          bubble.current.style.top = `${Math.min(height - 60, Math.max(bubble.current.offsetHeight + 8, spot.y))}px`;
        }
      }
      const [one] = w.targets();
      if (mark.current && one) {
        mark.current.style.left = `${one.x}px`;
        mark.current.style.top = `${one.y}px`;
      }
    };
    put();
    const timer = setInterval(put, 60);
    return () => clearInterval(timer);
  }, [job.id, ready, view]);
  const pointing = active && hint > 0,
    onCanvas = view === 'drive' || ['mend', 'wash', 'scene'].includes(step?.do),
    rightKey =
      step?.do === 'ground'
        ? ANIMALS[job.id].ground
        : step?.do === 'food'
          ? ANIMALS[job.id].food
          : step?.do === 'fence'
            ? job.gaps
            : step?.do === 'give'
              ? 'give'
              : job.n;

  // ---- touching the park -----------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (!event.isPrimary || event.target.closest('button') || !world.current || hut !== null) return;
    const [x, y] = spotOf(event),
      w = world.current;
    finger.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setTouches((n) => n + 1);
    setHint(0);
    if (view === 'drive') w.hold(true, x);
    else if (step?.do === 'mend' && !locked) {
      const i = w.gapAt(x, y);
      if (i !== null) mend(i);
    } else if (step?.do === 'wash') {
      if (w.rub(x, y)) playSfx?.('swish');
    } else if (step?.do === 'scene' && !locked) w.scene.down(x, y);
    else if (step?.do === 'give') throwOne();
  };
  // The park and a visit answer a whole tap, so nothing new can appear under a finger that is still down.
  const tap = (clientX, clientY) => {
    if (!world.current || hut !== null) return;
    const [x, y] = spotOf({ clientX, clientY }),
      w = world.current;
    if (view === 'park') {
      const near = w
        .targets()
        .map((one) => ({ ...one, far: Math.hypot(one.x - x, one.y - y) }))
        .sort((a, b) => a.far - b.far)[0];
      if (near && near.far < Math.max(56, host.current.clientWidth / 13)) visit(near.id);
    } else if (view === 'visit') another();
  };
  const whole = useWholeTaps(`${view}-${hut === null}`, tap);
  const steady = useSteadyTaps(`${view}-${step?.do}-${hut === null}`);
  const move = (event) => {
    if (!event.isPrimary || !event.buttons || !world.current) return;
    const [x, y] = spotOf(event);
    if (view === 'drive') world.current.hold(true, x);
    else if (step?.do === 'scene') world.current.scene.move(x, y);
    else if (step?.do === 'wash') {
      if (hint) setHint(0);
      world.current.rub(x, y);
    }
  };
  const up = (event) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    world.current?.hold(false);
    world.current?.scene.up();
    setTouches((n) => n + 1);
  };
  useEffect(() => {
    const rest = () => world.current?.hold(false);
    window.addEventListener('blur', rest);
    return () => window.removeEventListener('blur', rest);
  }, []);
  const keys = (event) => {
    const w = world.current;
    if (!w || event.target.closest('button') || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (view === 'drive') {
      w.hold(true);
      setHint(0);
    } else if (step?.do === 'mend' && !locked && !event.repeat) {
      const [one] = w.targets();
      if (one) mend(one.id);
    } else if (step?.do === 'scene' && !locked && !event.repeat) w.scene.step();
    else if (step?.do === 'give' && !event.repeat) throwOne();
    else if (step?.do === 'wash') {
      const [one] = w.targets();
      if (one) w.rub(one.x, one.y);
    }
  };

  const choice = (key, word, extra = {}) => ({
    key,
    name: key,
    word,
    off: wrong.includes(key),
    right: hint > 1 && key === rightKey,
    ...extra,
  });
  const cards =
    step?.do === 'ground'
      ? job.grounds.map((id) => choice(id, GROUND_WORD[id], { ground: id, image: pictures[GROUND_PIC[id]] }))
      : step?.do === 'food'
        ? job.foods.map((id) => choice(id, FOOD_WORD[id], { image: pictures[FOOD_MODEL[id]] }))
        : ['fence', 'share', 'count'].includes(step?.do)
          ? job.choices.map((n) => choice(n, String(n)))
          : null;
  const pick = useCallback((name) => {
    setTouches((n) => n + 1);
    act.current.pick(name);
  }, []);
  useEffect(() => {
    act.current.pick = { ground: pickGround, food: pickFood }[step?.do] ?? pickNumber;
  });
  // The 3D picture keeps clear of the buttons along the bottom.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      size = () => {
        const { width, height } = box.getBoundingClientRect(),
          small = Math.min(width, height + 64),
          card = width / height < 0.9 ? Math.min(210, Math.max(92, width * 0.28)) : Math.min(180, Math.max(84, small * 0.23));
        world.current?.under((card + Math.min(20, small * 0.02) * 2 + 8) / height);
      },
      eye = new ResizeObserver(size);
    size();
    eye.observe(box);
    return () => eye.disconnect();
  }, [ready]);
  const page = NATURE.find(({ id }) => id === hut);

  return (
    <div
      className="wp-game"
      data-board-focus=""
      data-view={view}
      data-step={step?.do}
      data-job={job.kind}
      data-day={save.day}
      data-at={save.at}
      data-locked={locked || undefined}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton
          onClick={
            hut !== null
              ? () => {
                  stop();
                  setHut(null);
                }
              : view === 'park' || view === 'done'
                ? onBack
                : toPark
          }
          label={hut !== null || !['park', 'done'].includes(view) ? 'Back to the park' : 'Back'}
        />
        <h1 className="sr-only">Wildlife Park</h1>
        <ol className="wp-jobs" aria-label={`Job ${save.at + 1} of ${JOBS}`}>
          {jobs.map(({ kind, id }, i) => (
            <li key={i} data-state={view === 'done' || i < save.at ? 'done' : i === save.at ? 'now' : 'next'}>
              {view === 'done' || i < save.at ? (
                <Check aria-hidden="true" />
              ) : (
                <>
                  {pictures[face(id)] && <img src={pictures[face(id)]} alt="" />}
                  <i aria-hidden="true">{JOB_PIC[kind]}</i>
                </>
              )}
            </li>
          ))}
        </ol>
        {view === 'drive' && (
          <span className="wp-stars" role="img" aria-label={`${stars} stars`}>
            ⭐<b>{stars}</b>
          </span>
        )}
        <button
          type="button"
          className="wp-sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <main
        ref={host}
        className="wp-stage"
        tabIndex={0}
        aria-label={view === 'drive' ? 'Hold to drive' : 'The Wildlife Park'}
        onKeyDown={keys}
        onKeyUp={() => world.current?.hold(false)}
        {...steady}
        onPointerDown={(event) => {
          whole.onPointerDown(event);
          down(event);
        }}
        onPointerMove={move}
        onPointerUp={(event) => {
          whole.onPointerUp(event);
          up(event);
        }}
        onPointerCancel={(event) => {
          whole.onPointerCancel(event);
          up(event);
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="wp-broken" role="alert">
            The park cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="wp-mark" aria-hidden="true" />
        {!broken && view === 'park' && hut === null && (
          <>
            <button
              ref={bubble}
              type="button"
              className="wp-bubble"
              style={{ opacity: 0 }}
              onClick={start}
              aria-label={`Go to the ${NAME[job.id][1]}`}
            >
              {pictures[face(job.id)] && <img src={pictures[face(job.id)]} alt="" />}
              <i aria-hidden="true">{JOB_PIC[job.kind]}</i>
            </button>
            <button type="button" className="wp-go" disabled={!ready} onClick={start} aria-label="Start the next job">
              <ArrowRight aria-hidden="true" />
            </button>
          </>
        )}
        {view === 'job' && step && step.do !== 'well' && (
          <button
            type="button"
            className="wp-ask"
            disabled={locked}
            onClick={() => {
              setTouches((n) => n + 1);
              tell();
            }}
            aria-label={`Hear it again: ${asked}`}
          >
            <span className="wp-ear">
              {pictures[face(job.id)] && <img src={pictures[face(job.id)]} alt="" />}
              <Volume2 aria-hidden="true" />
            </span>
            {!soundOn && <em>{asked}</em>}
          </button>
        )}
        {view === 'job' && photos.length > 0 && (
          <p className="wp-photos" aria-hidden="true">
            {photos.map((src, i) => (
              <img key={i} src={src} alt="" />
            ))}
          </p>
        )}
        {view === 'job' && cards && (
          <div className="wp-tray" role="group" aria-label="Choose one" data-numbers={typeof rightKey === 'number' || undefined}>
            {cards.map(({ key, ...one }) => (
              <Card key={key} {...one} pick={pick} />
            ))}
          </div>
        )}
        {view === 'job' && step?.do === 'share' && (
          <p className="wp-sum" aria-hidden="true" style={{ '--n': job.n }}>
            {ANIMALS[job.id].herd.map((_, i) => (
              <span key={i}>
                {Array.from({ length: job.each }, (__, j) => (
                  <img key={j} src={pictures[FOOD_MODEL[ANIMALS[job.id].food]]} alt="" />
                ))}
              </span>
            ))}
          </p>
        )}
        {view === 'job' && step?.do === 'fence' && (
          <p className="wp-sum is-fence" aria-hidden="true">
            <b>{FENCE - job.gaps}</b> + <b className="is-gap">?</b> = <b>{FENCE}</b>
          </p>
        )}
        {view === 'job' && step?.do === 'give' && (
          <>
            <button
              type="button"
              className="wp-give"
              data-key="give"
              onClick={() => {
                setTouches((n) => n + 1);
                throwOne();
              }}
              aria-label={`Give one. ${tally} of ${job.n}`}
            >
              <img src={pictures[FOOD_MODEL[ANIMALS[job.id].food]]} alt="" />
            </button>
          </>
        )}
        {view === 'job' && step?.do === 'give' && (
          <p className="wp-count" aria-hidden="true">
            <b>{tally}</b>
            <span>
              {Array.from({ length: job.n }, (_, i) => (
                <i key={i} data-on={i < tally || undefined} />
              ))}
            </span>
          </p>
        )}
        {view === 'job' && ((step?.do === 'mend' && tally > 0) || (step?.do === 'count' && tally > 0)) && (
          <p className="wp-count" aria-hidden="true">
            <b key={tally}>{tally}</b>
          </p>
        )}
        {fact && (
          <button
            type="button"
            className="wp-fact"
            onClick={view === 'visit' ? another : () => say(FACT[fact.id][fact.at])}
            aria-live="polite"
          >
            <img src={pictures[face(fact.id)]} alt="" />
            <span>{FACT[fact.id][fact.at]}</span>
          </button>
        )}
        {view === 'visit' && (
          <button type="button" className="wp-map" onClick={toPark} aria-label="Back to the park">
            <MapIcon aria-hidden="true" />
          </button>
        )}
        {view === 'done' && (
          <button
            type="button"
            className="wp-go is-big"
            data-keep-going=""
            onClick={() => {
              setView('park');
              start();
            }}
            aria-label="Start a new day"
          >
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        {hut !== null && (
          <section className="wp-hut" role="dialog" aria-label="The nature hut">
            {page && (
              <button type="button" className="wp-page" onClick={() => say(page.fact)}>
                <img src={getFactFinderEntry(page.id).image.src} alt="" />
                <span aria-live="polite">{page.fact}</span>
              </button>
            )}
            <div className="wp-shelf">
              {NATURE.map(({ id, name, fact: line }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={hut === id}
                  aria-label={name}
                  onClick={() => {
                    setHut(id);
                    playSfx?.('pop');
                    say(line);
                  }}
                >
                  <img src={getFactFinderEntry(id).image.src} alt="" />
                </button>
              ))}
            </div>
          </section>
        )}
        <HandHint
          show={pointing}
          mode={view === 'drive' ? 'hold' : 'tap'}
          from={() => (onCanvas ? mark.current : host.current?.querySelector(`[data-key="${rightKey}"]`))}
        />
      </main>
    </div>
  );
}
export default function WildPark(props) {
  return <Park key={props.playerId} {...props} />;
}
