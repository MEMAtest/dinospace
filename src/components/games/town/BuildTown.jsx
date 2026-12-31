import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Map as MapIcon, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useCrew } from '../worldquest/useCrew.js';
import { PLOTS, STEPS, WINDOWS, builtSoFar, finishBuilding, floorsAt, planBuilding, readTown, writeTown } from './townPlan.js';
import {
  KIND_WORD,
  NUMBER,
  ROOF_WORD,
  SAY,
  TOWN_LINES,
  bright,
  floorSaid,
  have,
  liftAt,
  lightUp,
  lives,
  need,
  putOn,
  rows,
  takeOff,
  visit as visitLines,
} from './townWords.js';
import { isScene } from './jobs/jobPlan.js';
import { createTownWorld, floorY } from './townWorld.js';
import { Cards, LiftButtons } from './TownTray.jsx';
import { luckOf } from '../../../data/luck.js';

const STEP_PIC = {
  kind: '🏗️',
  up: '🧱',
  change: '🛗',
  lights: '💡',
  pipes: '🚰',
  homes: '🐾',
  wash: '🧽',
  mirror: '🦋',
  roof: '🏠',
};
// What stands on the plot he has started, for the picture of the town.
const half = (save, little, luck) => {
  if (!save.site) return null;
  const plan = planBuilding(save, little, luck);
  return { k: save.site.k, n: floorsAt(plan, save.site.at), r: null, w: null };
};

function Town({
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
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const [save, setSave] = useState(() => readTown(playerId)),
    now = useRef(save),
    [luck] = useState(() => luckOf(playerId, 'town', Boolean(save.site))),
    [plan, setPlan] = useState(() => planBuilding(save, little, luck)),
    [shown, setShown] = useState(save.towns.length - 1);
  const [view, setView] = useState('map'),
    [step, setStep] = useState(null),
    [at, setAt] = useState(0),
    [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false),
    [pictures, setPictures] = useState({});
  const [wrong, setWrong] = useState([]),
    [tally, setTally] = useState(null),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [asked, setAsked] = useState([]),
    [locked, setLocked] = useState(false),
    [seen, setSeen] = useState(null);
  const host = useRef(null),
    world = useRef(null),
    act = useRef({}),
    mark = useRef(null),
    aim = useRef(null),
    misses = useRef(0),
    finger = useRef(null),
    roofPick = useRef(null),
    doorSoon = useRef(false),
    { say, then, left, soon, stop } = useCrew(soundOn),
    job = plan.steps[at];
  const store = useCallback(
    (next) => {
      now.current = next;
      setSave(next);
      writeTown(playerId, next);
    },
    [playerId, setSave],
  );
  const tell = useCallback(
    (lines) => {
      say(lines[0]);
      lines.slice(1).forEach((line) => then(line));
    },
    [say, then],
  );

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(TOWN_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'wp-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null,
      picks = null;
    try {
      made = createTownWorld(canvas, {
        reduced,
        driver: playerId === 'askia' ? 'askia' : 'amari',
        on: (event, detail) => act.current.on?.(event, detail),
        onLost: () => setBroken(true),
      });
      canvas.town = made;
      world.current = made;
      queueMicrotask(() => setReady(true));
      // Pictures are drawn one at a time, the ones he needs first come first.
      const done = new Set(),
        next = () => {
          const id = act.current.pictures?.find((one) => !done.has(one));
          if (id) {
            done.add(id);
            const url = made.snap(id);
            setPictures((all) => ({ ...all, [id]: url }));
          }
          picks = setTimeout(next, id ? 40 : 300);
        };
      picks = setTimeout(next, 60);
    } catch (error) {
      console.warn('Build the Town needs 3D pictures', error);
      made?.dispose();
      canvas.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    return () => {
      clearTimeout(picks);
      world.current = null;
      made.dispose();
      delete canvas.town;
      canvas.remove();
    };
  }, [playerId, reduced]);
  useEffect(() => {
    act.current.pictures = [
      ...plan.kinds.map((id) => `kind:${id}`),
      ...(save.site ? [save.site.k] : plan.kinds).flatMap((kind) => plan.roofs.map((id) => `roof:${id}:${kind}`)),
      `folk:${plan.who}`,
      ...(seen ? [`folk:${seen.w}`] : []),
    ];
  });
  const greeted = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const { towns, site } = now.current;
    world.current.town(towns.length - 1, towns.at(-1), half(now.current, little, luck));
    world.current.map();
    if (greeted.current) return;
    greeted.current = true;
    soon(500, () => {
      say(SAY.hello);
      then(site ? SAY.on : SAY.go);
    });
  }, [little, ready, say, soon, then, luck]);

  // ---- each step of a building ---------------------------------------------------------------------
  const open = useCallback(
    (next, lines) => {
      setWrong([]);
      setHint(0);
      setLocked(false);
      misses.current = 0;
      world.current.unmark();
      setStep(next);
      setAsked(lines);
      tell(lines);
    },
    [tell],
  );
  const bring = useCallback(
    (p, line) => {
      world.current.deliver(p.up.add, true);
      setTally(p.up.have);
      open({ do: 'put' }, [line ?? putOn(p.up.add), SAY.drag]);
    },
    [open],
  );
  const takeAway = useCallback(
    (p) => {
      world.current.lower(p.change.off);
      setTally(p.change.have);
      open({ do: 'take' }, [takeOff(p.change.off), SAY.off]);
    },
    [open],
  );
  const ride = useCallback(
    (p) => {
      setTally(world.current.floor());
      open({ do: 'ride' }, [lives(p.who, p.change.to)[1], SAY.ride]);
    },
    [open],
  );
  const lamps = useCallback(
    (p) => {
      setTally(p.lights.fives ? 0 : p.lights.on);
      open({ do: 'lamps' }, p.lights.fives ? [SAY.dark, SAY.all] : [lightUp(p.lights.add), SAY.dark]);
    },
    [open],
  );
  const enter = useCallback(
    (n, p) => {
      const w = world.current,
        job = p.steps[n],
        scene = isScene(job);
      setAt(n);
      setTally(null);
      if (scene || job === 'lights') w.sweep();
      const asks = scene && w.jobs.begin(job, p.scenes[job], { floors: p.floors, floorY });
      w.look(scene ? 'job' : job === 'change' && p.change.do === 'lift' ? 'lift' : job === 'lights' ? 'windows' : 'site');
      w.night(job === 'lights');
      if (scene) open({ do: 'job', rub: job === 'wash' }, asks);
      if (n === 1) {
        if (p.up.choices) open({ do: 'ask', right: p.up.add }, [need(p.up.need), have(p.up.have), SAY.more]);
        else bring(p, need(p.up.need));
      }
      if (job === 'change' && p.change.do === 'off') {
        if (p.change.choices) open({ do: 'ask', right: p.change.off }, [SAY.tooTall, need(p.change.need), SAY.offAsk]);
        else {
          takeAway(p);
          setAsked([SAY.tooTall, takeOff(p.change.off)]);
          tell([SAY.tooTall, takeOff(p.change.off)]);
        }
      }
      if (job === 'change' && p.change.do === 'lift') {
        const { from, to } = p.change,
          lines = lives(p.who, to);
        w.lift(p.who, from);
        if (p.change.choices) open({ do: 'ask', right: p.change.hops }, [liftAt(from), lines[1], to > from ? SAY.up : SAY.down]);
        else {
          ride(p);
          setAsked([...lines, SAY.ride]);
          tell([...lines, SAY.ride]);
        }
      }
      if (job === 'lights') {
        const { on, all, fives, rows: high, choices } = p.lights,
          lit = Array.from({ length: choices ? on : WINDOWS - all }, (_, i) => (choices ? i : WINDOWS - 1 - i));
        w.windows(high, lit);
        if (fives) open({ do: 'ask', right: all }, [rows(high), SAY.fives, SAY.howMany]);
        else if (choices) open({ do: 'ask', right: all - on }, [SAY.night, bright(on), SAY.more]);
        else {
          setTally(0);
          open({ do: 'lamps' }, [SAY.night, SAY.dark]);
        }
      }
      if (n === 4) {
        w.sweep();
        open({ do: 'roof' }, [SAY.roof]);
      }
    },
    [bring, open, ride, takeAway, tell],
  );
  // A finished step is kept at once, so leaving during the cheering never loses it.
  const next = useCallback(
    (wait = 900) => {
      const n = now.current.site.at;
      store({ ...now.current, site: { ...now.current.site, at: n + 1 } });
      setLocked(true);
      setHint(0);
      onGameEvent?.('buildtown', 'answer_correct', { correct: true, item: `step-${n}`, masteryEligible: false });
      soon(wait, () => {
        playSfx?.('success');
        setStep({ do: 'well' });
        soon(700, () => {
          world.current.noLift();
          enter(n + 1, plan);
        });
      });
    },
    [enter, onGameEvent, plan, playSfx, soon, store],
  );

  // ---- getting about ----------------------------------------------------------------------------------
  const toMap = useCallback(
    (sound = true) => {
      stop();
      if (sound) playSfx?.('tap');
      const { towns } = now.current;
      setSeen(null);
      setStep(null);
      setTally(null);
      setLocked(false);
      setHint(0);
      setShown(towns.length - 1);
      setPlan(planBuilding(now.current, little, luck));
      const w = world.current;
      w?.map();
      w?.town(towns.length - 1, towns.at(-1), half(now.current, little, luck));
      setView('map');
    },
    [little, playSfx, stop, luck],
  );
  const build = () => {
    stop();
    playSfx?.('click');
    const v = now.current,
      last = v.towns.length - 1,
      spot = v.towns[last].length,
      p = planBuilding(v, little, luck),
      w = world.current;
    setPlan(p);
    setSeen(null);
    if (shown !== last || view === 'visit') {
      w.town(last, v.towns[last], half(v, little, luck));
      setShown(last);
    }
    setView('site');
    if (v.site) {
      w.open(spot, v.site.k, floorsAt(p, v.site.at), Math.max(p.up.need, p.floors));
      setLocked(true);
      setStep({ do: 'well' });
      setAt(v.site.at);
      say(SAY.on);
      soon(1500, () => enter(v.site.at, p));
      return;
    }
    w.open(spot, null, 0, p.up.need);
    setAt(0);
    open({ do: 'kind' }, [SAY.choose]);
  };
  const browse = (by) => {
    const to = shown + by,
      list = now.current.towns[to];
    if (!list) return;
    playSfx?.('swish');
    setShown(to);
    world.current.town(to, list, to === now.current.towns.length - 1 ? half(now.current, little, luck) : null);
    world.current.party(2);
  };
  const look = (i) => {
    const one = now.current.towns[shown][i];
    if (!one) {
      if (i === now.current.towns[shown].length) build();
      else {
        playSfx?.('tap');
        say(now.current.towns[shown].length ? SAY.plot : SAY.go);
      }
      return;
    }
    stop();
    playSfx?.('doorbell');
    setSeen({ ...one, i });
    world.current.visit(i);
    setView('visit');
    tell(visitLines(one.w, one.n));
  };

  // Back to the same town he was looking at, old or new.
  const leaveVisit = () => {
    stop();
    setSeen(null);
    setView('map');
    world.current.map();
  };

  // ---- answers --------------------------------------------------------------------------------------------
  const pickKind = (kind) => {
    if (locked) return;
    setLocked(true);
    setHint(0);
    playSfx?.('clack');
    store({ ...now.current, site: { k: kind, at: 1 } });
    world.current.begin(kind, plan.up.have, plan.up.need);
    say(`${KIND_WORD[kind]}!`);
    soon(left() + 500, () => enter(1, plan));
  };
  const pickRoof = (id) => {
    if (locked) return;
    roofPick.current = id;
    playSfx?.('pop');
    world.current.bringRoof(id);
    open({ do: 'top' }, [`${ROOF_WORD[id]}!`, SAY.roofOn]);
  };
  // Count it with him: every floor or window that is being asked about lights up in turn.
  const together = () => {
    const { up, change, lights } = plan,
      w = world.current,
      dark = job === 'lights',
      n = dark && lights.fives ? lights.rows : step.right;
    setLocked(true);
    setTally(null);
    say(SAY.together);
    Array.from({ length: n }, (_, i) =>
      then(NUMBER[dark && lights.fives ? (i + 1) * WINDOWS : i + 1], () => {
        playSfx?.('pop');
        if (at === 1) w.mark(i, up.have + 1 + i);
        else if (!dark)
          w.mark(i, change.do === 'off' ? change.have - i : change.from + (change.to > change.from ? i + 1 : -i - 1));
        else if (lights.fives) w.mark(i, i + 1);
        else w.count(lights.on + i);
        setTally(dark && lights.fives ? (i + 1) * WINDOWS : i + 1);
      }),
    );
    soon(left() + 300, () => {
      setTally(null);
      setLocked(false);
      setHint(2);
    });
  };
  const pickNumber = (n) => {
    if (locked) return;
    if (n !== step.right) {
      misses.current += 1;
      setWrong((all) => [...all, n]);
      playSfx?.('boing');
      store({ ...now.current, wrong: Math.min(9999, now.current.wrong + 1) });
      onGameEvent?.('buildtown', 'answer_incorrect', { correct: false, masteryEligible: false });
      if (misses.current > 1) together();
      else say(SAY.another);
      return;
    }
    playSfx?.('success');
    setLocked(true);
    setHint(0);
    say(SAY.right);
    soon(left() + 250, () =>
      at === 1 ? bring(plan) : job === 'lights' ? lamps(plan) : plan.change.do === 'off' ? takeAway(plan) : ride(plan),
    );
  };
  const lamp = (i) => {
    const w = world.current,
      { fives, add, on } = plan.lights,
      line = fives ? Array.from({ length: WINDOWS }, (_, j) => Math.floor(i / WINDOWS) * WINDOWS + j) : [i];
    line.forEach((one) => w.light(one));
    const n = (tally ?? on) + line.length;
    setTally(n);
    setHint(0);
    playSfx?.('chime');
    say(NUMBER[n]);
    if (n >= (fives ? add : on + add)) next(1300);
  };
  const go = (by) => {
    if (locked) return;
    doorSoon.current = false;
    const f = world.current.floor() + by;
    if (f < 0 || f > plan.floors) {
      playSfx?.('boing');
      return;
    }
    setHint(0);
    playSfx?.('whoosh');
    world.current.ride(f);
    setTally(f);
  };
  // Pressed while the lift is still moving: the door opens when it stops.
  const door = () => {
    if (locked) return;
    const f = world.current.floor();
    if (world.current.state().lift.moving) {
      doorSoon.current = true;
      playSfx?.('tap');
      return;
    }
    if (f !== plan.change.to) {
      playSfx?.('boing');
      tell([floorSaid(f), lives(plan.who, plan.change.to)[1]]);
      setHint(1);
      return;
    }
    setLocked(true);
    playSfx?.('doorbell');
    world.current.goIn();
    say(SAY.here);
    next(left() + 400);
  };
  const finish = () => {
    const p = plan,
      done = finishBuilding(now.current, p, roofPick.current),
      full = done.towns.length > now.current.towns.length,
      n = builtSoFar(done);
    now.current = done;
    setSave(done);
    writeTown(playerId, done);
    onGameEvent?.('buildtown', 'level_completed', { level: n });
    onCelebrate?.('Super builder!', 2, 0, 'buildtown', {
      quiet: true,
      rewardToken: rewardClaimToken('buildtown', `building-${n}`),
    });
    setLocked(true);
    setHint(0);
    setStep({ do: 'well' });
    playSfx?.('levelup-big');
    world.current.party(5);
    say(SAY.done);
    if (full) then(SAY.full);
    soon(1500, () => world.current?.party(4));
    soon(1400, () => setView('done'));
  };
  useEffect(() => {
    act.current.on = (event, detail) => {
      if (event === 'pick') {
        playSfx?.('clank');
        setHint(0);
      } else if (event === 'back') playSfx?.('boing');
      else if (event === 'on' || event === 'off') {
        playSfx?.('clack');
        setTally(detail.floors);
        say(NUMBER[detail.floors]);
        if (!detail.left) next(1200);
      } else if (event === 'roof') {
        playSfx?.('clack');
        finish();
      } else if (event === 'job') {
        const { name, what } = detail;
        if (name === 'sfx') playSfx?.(what);
        else if (name === 'say') say(what[0]);
        else if (name === 'missed') {
          store({ ...now.current, wrong: Math.min(9999, now.current.wrong + 1) });
          onGameEvent?.('buildtown', 'answer_incorrect', { correct: false, masteryEligible: false });
          say(what);
        } else if (name === 'finished') {
          say(what.line);
          next(left() + 300);
        }
      } else if (event === 'lift' && step?.do === 'ride' && !locked) {
        playSfx?.('chime');
        if (doorSoon.current) {
          doorSoon.current = false;
          door();
        } else say(floorSaid(detail));
      }
    };
  });

  // ---- a hand that shows him, and the question again. Nothing here ever plays for him. -----------------------
  const active = ready && !broken && !locked && view === 'site' && step && step.do !== 'well',
    asking = step?.do === 'ask',
    free = ['kind', 'roof'].includes(step?.do);
  useEffect(() => {
    if (!active || hint > 2 || (free && hint > 0)) return undefined;
    const timer = setTimeout(
      () => {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
          setTouches((n) => n + 1);
          return;
        }
        if (hint === 0 ? asking || free : hint === 1) tell(asked);
        setHint((n) => n + 1);
      },
      left() + (little ? 5000 : asking ? 11000 : 7000),
    );
    return () => clearTimeout(timer);
  }, [active, asked, asking, free, hint, left, little, step, tally, tell, touches]);
  const carrying = ['put', 'take', 'top'].includes(step?.do);
  useEffect(() => {
    if (!ready) return undefined;
    const put = () => {
      const w = world.current;
      if (!w || !mark.current) return;
      if (step?.do === 'job') {
        const [one] = w.jobs.targets();
        if (!one) return;
        Object.assign(mark.current.style, { left: `${one.x}px`, top: `${one.y}px` });
        // Rubbing is shown as a hand that goes to and fro.
        Object.assign(aim.current.style, { left: `${one.x + 80}px`, top: `${one.y + 10}px` });
        return;
      }
      const spots = w.spots(),
        from = step?.do === 'lamps' ? spots.dark : step?.do === 'take' ? spots.top : spots.pad,
        to = step?.do === 'take' ? spots.pad : spots.tower;
      if (from) {
        mark.current.style.left = `${from.x}px`;
        mark.current.style.top = `${from.y}px`;
      }
      aim.current.style.left = `${to.x}px`;
      aim.current.style.top = `${to.y}px`;
    };
    put();
    const timer = setInterval(put, 100);
    return () => clearInterval(timer);
  }, [ready, step]);
  const pointing = active && (asking ? hint > 1 : hint > 0) && !free,
    lift = plan.change.do === 'lift' ? plan.change : null,
    rightKey = asking
      ? step.right
      : step?.do === 'ride' && tally !== null
        ? tally < lift?.to
          ? 'up'
          : tally > lift?.to
            ? 'down'
            : 'door'
        : null;

  // ---- touching the picture --------------------------------------------------------------------------------------
  const spotOf = (event) => {
    const box = host.current.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const down = (event) => {
    if (!event.isPrimary || event.target.closest('button') || !world.current) return;
    const [x, y] = spotOf(event),
      w = world.current;
    setTouches((n) => n + 1);
    // The map and a visit answer a whole tap (see `tap`), so nothing new can appear under his finger.
    if (['map', 'visit'].includes(view) || locked) return;
    if (step?.do === 'job') {
      w.jobs.down(x, y);
      finger.current = { id: event.pointerId, job: true };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setHint(0);
    }
    if (carrying) {
      if (w.touch(x, y)) {
        finger.current = { id: event.pointerId, x, y, t: performance.now(), moved: false };
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setHint(0);
      }
    } else if (step?.do === 'lamps') {
      const i = w.windowAt(x, y);
      if (i !== null) lamp(i);
    }
  };
  const tap = (clientX, clientY) => {
    if (!world.current) return;
    const [x, y] = spotOf({ clientX, clientY }),
      w = world.current;
    if (view === 'visit') {
      playSfx?.('pop');
      w.cheer(seen.i);
      tell(visitLines(seen.w, seen.n));
      return;
    }
    if (view !== 'map') return;
    const near = w
      .plots()
      .map((one) => ({ ...one, far: Math.min(Math.hypot(one.x - x, one.y - y), Math.hypot(one.top.x - x, one.top.y - y)) }))
      .sort((a, b) => a.far - b.far)[0];
    if (near && near.far < Math.max(52, host.current.clientWidth / 14)) look(near.i);
  };
  const whole = useWholeTaps(`${view}`, tap);
  const steady = useSteadyTaps(`${view}-${step?.do}-${at}`);
  const move = (event) => {
    const f = finger.current;
    if (!f || f.id !== event.pointerId) return;
    const [x, y] = spotOf(event);
    if (f.job) {
      world.current?.jobs.move(x, y);
      return;
    }
    if (Math.hypot(x - f.x, y - f.y) > 14) f.moved = true;
    world.current?.move(x, y);
  };
  const up = (event) => {
    const f = finger.current;
    if (!f || f.id !== event.pointerId) return;
    finger.current = null;
    if (f.job) world.current?.jobs.up();
    else world.current?.release(!f.moved);
    setTouches((n) => n + 1);
  };
  useEffect(() => {
    const rest = () => {
      const f = finger.current;
      if (!f) return;
      finger.current = null;
      if (f.job) world.current?.jobs.up();
      else world.current?.release(false);
    };
    window.addEventListener('blur', rest);
    return () => window.removeEventListener('blur', rest);
  }, []);
  const keys = (event) => {
    const w = world.current;
    if (!w || event.repeat || event.target.closest('button') || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    setTouches((n) => n + 1);
    if (view === 'map') build();
    else if (locked) return;
    else if (step?.do === 'job') w.jobs.step();
    else if (carrying) {
      if (w.touch(0, 0)) w.release(true);
    } else if (step?.do === 'lamps') {
      const [i] = w.dark();
      if (i !== undefined) lamp(i);
    }
  };

  const cards =
    step?.do === 'kind'
      ? plan.kinds.map((id) => ({ id, word: KIND_WORD[id], image: pictures[`kind:${id}`], run: pickKind }))
      : step?.do === 'roof'
        ? plan.roofs.map((id) => ({ id, word: ROOF_WORD[id], image: pictures[`roof:${id}:${save.site?.k}`], run: pickRoof }))
        : asking
          ? step.right && plan[job]?.choices
            ? plan[job].choices.map((n) => ({
                id: n,
                word: String(n),
                run: pickNumber,
                off: wrong.includes(n),
                right: hint > 1 && n === step.right,
              }))
            : null
          : null;
  const tray = Boolean(cards) || step?.do === 'ride';
  // The 3D picture keeps clear of the buttons along the bottom and the numbers along the top.
  useEffect(() => {
    if (!ready) return undefined;
    const box = host.current,
      size = () => {
        const { width, height } = box.getBoundingClientRect(),
          small = Math.min(width, height + 64),
          tall = width / height < 0.9,
          top = (Math.min(78, small * 0.094) + 34 + (tall ? Math.min(100, Math.max(60, small * 0.13)) + 10 : 0)) / height;
        if (view === 'visit') {
          world.current?.under((Math.min(104, small * 0.13) + 60) / height);
          return;
        }
        if (view === 'map') {
          world.current?.under(tall ? 0.18 : 0.1);
          return;
        }
        if (!tray) {
          world.current?.under(0.03, top);
          return;
        }
        if (tall)
          world.current?.under((Math.min(210, Math.max(92, width * 0.28)) + Math.min(20, small * 0.02) * 2 + 8) / height, top);
        else world.current?.under(0.03, top, (Math.min(180, height / 3.6) + 40) / width);
      },
      eye = new ResizeObserver(size);
    size();
    eye.observe(box);
    return () => eye.disconnect();
  }, [ready, tray, view]);
  const { up: u, change: c, lights: l } = plan,
    solved = step?.do !== 'ask',
    pics = plan.steps.map((id) => (id === 'change' && c.do === 'off' ? '⬇️' : STEP_PIC[id])),
    sum =
      at === 1
        ? [u.have, '+', u.add, u.need]
        : job === 'change' && c.do === 'off'
          ? [c.have, '−', c.off, c.need]
          : job === 'lights' && !l.fives
            ? [l.on, '+', l.add, l.all]
            : null,
    folk = pictures[`folk:${plan.who}`];

  return (
    <div
      className="wp-game bt-game"
      data-board-focus=""
      data-view={view}
      data-step={step?.do}
      data-at={at}
      data-locked={locked || undefined}
      data-level={save.level}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton
          onClick={view === 'map' ? onBack : view === 'visit' ? leaveVisit : () => toMap()}
          label={view === 'map' ? 'Back' : 'Back to the town'}
        />
        <h1 className="sr-only">Build the Town</h1>
        {['site', 'done'].includes(view) ? (
          <ol className="wp-jobs" aria-label={`Step ${at + 1} of ${STEPS}`}>
            {pics.map((pic, i) => (
              <li key={pic} data-state={view === 'done' || i < at ? 'done' : i === at ? 'now' : 'next'}>
                {view === 'done' || i < at ? <Check aria-hidden="true" /> : <em aria-hidden="true">{pic}</em>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="bt-count" aria-label={`${save.towns[shown]?.length ?? 0} of ${PLOTS} buildings`}>
            {Array.from({ length: PLOTS }, (_, i) => (
              <i key={i} data-on={i < (save.towns[shown]?.length ?? 0) || undefined}>
                🏠
              </i>
            ))}
          </p>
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
        aria-label={view === 'map' ? 'Your town' : 'The building site'}
        onKeyDown={keys}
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
            The town cannot be drawn just now. Go back and try again.
          </p>
        )}
        <i ref={mark} className="wp-mark" aria-hidden="true" />
        <i ref={aim} className="wp-mark" aria-hidden="true" />
        {!broken && view === 'map' && (
          <>
            {shown > 0 && (
              <button type="button" className="bt-turn is-left" onClick={() => browse(-1)} aria-label="The town before">
                <ArrowLeft aria-hidden="true" />
              </button>
            )}
            {shown < save.towns.length - 1 && (
              <button type="button" className="bt-turn is-right" onClick={() => browse(1)} aria-label="The next town">
                <ArrowRight aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="wp-go bt-build"
              disabled={!ready}
              onClick={build}
              aria-label={save.site ? 'Finish your building' : 'Build something new'}
            >
              <span aria-hidden="true">🏗️</span>
            </button>
          </>
        )}
        {active && !free && (
          <button
            type="button"
            className="wp-ask"
            onClick={() => {
              setTouches((n) => n + 1);
              tell(step.do === 'job' ? world.current.jobs.ask() : asked);
            }}
            aria-label={`Hear it again: ${asked.join(' ')}`}
          >
            <span className="wp-ear">
              {job === 'change' && lift && folk ? (
                <img src={folk} alt="" />
              ) : (
                <em className="bt-pic" aria-hidden="true">
                  {pics[at]}
                </em>
              )}
              <Volume2 aria-hidden="true" />
            </span>
            {!soundOn && <em>{asked.join(' ')}</em>}
          </button>
        )}
        {view === 'site' && !little && !free && sum && step?.do !== 'well' && (
          <p className="wp-sum bt-sum" aria-hidden="true">
            <b>{sum[0]}</b> {sum[1]} <b className={solved ? 'is-new' : 'is-gap'}>{solved ? sum[2] : '?'}</b> = <b>{sum[3]}</b>
          </p>
        )}
        {view === 'site' && !little && asking && job === 'lights' && l.fives && (
          <p className="wp-sum bt-sum" aria-hidden="true">
            {Array.from({ length: l.rows }, (_, i) => (
              <span key={i} className="bt-five">
                {i > 0 && '+ '}
                <b>{WINDOWS}</b>
              </span>
            ))}{' '}
            = <b className="is-gap">?</b>
          </p>
        )}
        {view === 'site' && job === 'change' && lift && ['ask', 'ride'].includes(step?.do) && (
          <p className="wp-sum bt-sum" aria-hidden="true">
            🛗 <b>{tally !== null && !asking ? tally : lift.from}</b> → {folk && <img src={folk} alt="" />}
            <b className="is-new">{lift.to}</b>
          </p>
        )}
        {view === 'site' && tally !== null && step?.do !== 'ride' && (
          <p className="wp-count" aria-hidden="true">
            <b key={tally}>{tally}</b>
          </p>
        )}
        {view === 'site' && cards && <Cards cards={cards} touch={() => setTouches((n) => n + 1)} />}
        {view === 'site' && step?.do === 'ride' && (
          <LiftButtons
            floor={tally}
            top={plan.floors}
            locked={locked}
            go={go}
            door={door}
            touch={() => setTouches((n) => n + 1)}
          />
        )}
        {view === 'visit' && seen && (
          <>
            <button
              type="button"
              className="wp-fact"
              onClick={() => {
                playSfx?.('pop');
                world.current.cheer(seen.i);
                tell(visitLines(seen.w, seen.n));
              }}
            >
              {pictures[`folk:${seen.w}`] && <img src={pictures[`folk:${seen.w}`]} alt="" />}
              <span role="img" aria-label={visitLines(seen.w, seen.n).join(' ')}>
                🏢 {seen.n}
              </span>
            </button>
            <button type="button" className="wp-map" onClick={leaveVisit} aria-label="Back to the town">
              <MapIcon aria-hidden="true" />
            </button>
          </>
        )}
        {view === 'done' && (
          <button type="button" className="wp-go is-big" data-keep-going="" onClick={() => toMap()} aria-label="See your town">
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        <HandHint
          show={pointing}
          mode={carrying || step?.rub ? 'drag' : 'tap'}
          from={() =>
            carrying || ['lamps', 'job'].includes(step?.do)
              ? mark.current
              : host.current?.querySelector(`[data-key="${rightKey}"]`)
          }
          to={() => aim.current}
        />
      </main>
    </div>
  );
}
export default function BuildTown(props) {
  return <Town key={props.playerId} {...props} />;
}
