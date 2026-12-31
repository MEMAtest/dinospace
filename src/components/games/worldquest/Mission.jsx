import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HandHint from '../../little/HandHint.jsx';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { QUESTIONS, scatter, seaFloor, skeleton } from './questPlan.js';
import { ASK, MEET, NUMBERS, PHOTO, PICTURE, SAY as BIG_SAY, WORD } from './questWords.js';
import { Hole, Icon } from './QuestIcons.jsx';
import { Report } from './QuestBooks.jsx';
import { LittleReport } from './LittleBook.jsx';
import { FAR_FAMILY, FAR_WIDE } from './farLooks.js';
import { newSeed } from '../../../data/luck.js';

const pic = (id) => PICTURE[id] ?? id;
const TRAY = new Set(['pick', 'fit', 'count', 'pump']);
const FAMILY = {
  whale: { size: 2.5, off: [3.4, 0.6] },
  elephant: { size: 1.35, off: [2.6, -0.6] },
  lioness: { size: 1.3, off: [2.2, -0.4] },
  camel: { size: 1.05, off: [2.4, -0.8] },
  anemone: { size: 2.3, off: [0.2, 0], floor: true },
  nest: { size: 1.5, off: [0, 0] },
  emperor: { size: 1.2, off: [2, -0.5] },
  slothtree: { size: 1.2, off: [1.2, -1.2], big: 3 },
  bromeliad: { size: 1.6, off: [1.6, -0.6] },
  macaw: { size: 1.25, off: [2.1, -0.4] },
  jaguar: { size: 1.25, off: [3, -0.5] },
  logpile: { size: 1.1, off: [1.8, -1.4], still: true },
  hotspring: { size: 1.1, off: [0, -0.4], still: true, wide: true },
  crane: { size: 1.2, off: [2.3, -0.4] },
  teahouse: { size: 1.25, off: [2.2, -2.2], still: true, wide: true, big: 2.9 },
  oak: { size: 0.95, off: [2, -1.8], still: true, big: 2.9 },
  ...FAR_FAMILY,
};
// Wide things are reached from further away, and buried things come out of a mound.
const WIDE = new Set([
    'waterhole',
    'icehole',
    'iceship',
    'patch',
    'turbine',
    'brokencastle',
    'bullettrain',
    'lighthouse',
    'clocktower',
    'sheep',
    ...FAR_WIDE,
  ]),
  MOUNDS = new Set(['mound', 'snowmound']);
// What tapping does, and the picture on the button.
const PUMPS = {
  water: { pic: 'water', sound: 'splash', word: 'Pump the water', name: 'pump' },
  lamp: { pic: 'sealamp', sound: 'whirr', word: 'Charge the lamp', name: 'sealamp' },
  wind: { pic: 'wind', sound: 'whoosh', word: 'Make the wind blow', name: 'turbine' },
  rain: { pic: 'rain', sound: 'splash', word: 'Make it rain', name: 'raincloud' },
  windup: { pic: 'key', sound: 'whirr', word: 'Wind the clock up' },
  shine: { pic: 'bulb', sound: 'whirr', word: 'Turn on the light' },
  power: { pic: 'bolt', sound: 'whirr', word: 'Give it power' },
  breeze: { pic: 'wind', sound: 'whoosh', word: 'Make the wind blow' },
  drum: { pic: 'bigdrum', sound: 'boom', word: 'Bang the drum', name: 'bigdrum' },
};
const GARDEN = [
  [-1.1, 0.5],
  [0.2, -0.5],
  [1, 0.7],
];

export default function Mission({
  kind,
  id,
  world,
  ready,
  save,
  crew,
  pictures,
  picture,
  playSfx,
  onSave,
  onCelebrate,
  onGameEvent,
  onDone,
}) {
  const [made] = useState(() => kind.plan(id, save, newSeed() % 900)),
    { little, missions: MISSIONS } = kind,
    SAY = little ? kind.say : BIG_SAY;
  const [at, setAt] = useState(-1),
    [open, setOpen] = useState(false),
    [state, setState] = useState({}),
    [help, setHelp] = useState(0),
    [touches, setTouches] = useState(0),
    [flash, setFlash] = useState(null),
    [ending, setEnding] = useState(null),
    [stop, setStop] = useState(false);
  const score = useRef({ wrong: 0, helped: false, answers: [] }),
    live = useRef({}),
    flow = useRef({}),
    spots = useRef({}),
    hintA = useRef(null),
    hintB = useRef(null),
    buttons = useRef({}),
    hole = useRef(null);
  const step = made.steps[at],
    talk = kind.talk[id],
    { place } = made,
    { say, then, left, soon } = crew;
  const words = step?.do === 'ask' ? ASK[step.q] : null,
    line = step ? (words ? words[0] : talk.steps[at]) : '';

  const touched = useCallback(() => {
    setTouches((n) => n + 1);
    setHelp(0);
  }, []);
  const next = useCallback(() => {
    setOpen(false);
    setStop(false);
    setHelp(0);
    setState({});
    setAt((n) => n + 1);
  }, []);
  // The step is finished: say so, then move on when the talking stops.
  const done = useCallback(
    (text, pause = 500) => {
      setOpen(false);
      setHelp(0);
      playSfx?.('success');
      if (text) say(text);
      soon(left() + pause, next);
    },
    [left, next, playSfx, say, soon],
  );

  // ---- what happens in each step --------------------------------------------------
  const goTo = useCallback(
    (name, r) => {
      const w = world();
      w.goal(name);
      w.watch(typeof name === 'string' ? name : 'goal', () => flow.current.there?.(), {
        r,
        at: typeof name === 'string' ? null : name,
      });
    },
    [world],
  );
  const begin = useCallback(
    (now, index) => {
      const w = world(),
        L = (live.current = { n: 0 }),
        own = MISSIONS[id].who,
        ended = talk.done[index];
      if (!w || !now) return;
      w.goal(null);
      w.unwatch();
      w.guide(true);
      if (now.again) then(SAY.remember);
      if (now.do !== 'ask') then(talk.steps[index]);
      else {
        then(ASK[now.q][0]);
      }
      const free = () => {
        w.closeUp(null);
        w.steer(true);
      };
      if (now.do === 'find') {
        free();
        const model = now.who,
          start = w.where('ride');
        if (!w.where(model)) w.put(model, model, now.at, { face: place === 'ocean' ? 0 : -0.5 });
        if (MOUNDS.has(model)) spots.current.dig = now.at;
        if (now.beside) w.put('beside', now.beside, [now.at[0] + 4.4, now.at[1] - 1.6], { face: -0.35 });
        if (now.tracks) {
          w.guide(false);
          w.trail(now.tracks, start, now.at, 1.6);
          now.others.forEach(({ who, at: spot }, i) => {
            w.put(`other${i}`, who, spot, { face: -0.6 });
            w.trail(who, start, spot, i ? 1.4 : -1.4);
            w.watch(
              `other${i}`,
              () => {
                playSfx?.('chime');
                w.cheer(`other${i}`);
                say(MEET[who], { keep: false });
                then(talk.steps[index]);
              },
              { r: 3.2 },
            );
          });
        }
        if (index === 0 && save.visits < 3) then(SAY.drive);
        flow.current.there = () => {
          w.steer(false);
          w.unwatch();
          w.goal(null);
          w.clearTrails();
          w.park(model);
          w.closeUp(model);
          w.cheer(model);
          done(ended);
        };
        goTo(model, (WIDE.has(model) ? 4.6 : 3.3) + (little ? 0.7 : 0));
      }
      if (now.do === 'gather') {
        free();
        w.unwatch();
        const all = [...now.what, ...now.leave],
          start = w.where('ride'),
          where = scatter(place, all.length, now.near, made.seed, [start, ...(own && w.where(own) ? [w.where(own)] : [])]);
        L.todo = [];
        all.forEach((model, i) => {
          const good = i < now.what.length,
            name = `${good ? 'take' : 'leave'}${i}`,
            spot = model.startsWith('shell') ? [where[i][0], seaFloor(where[i][0]) + 0.1] : where[i];
          w.put(name, model, spot, { face: place === 'ocean' ? 0 : i, size: little ? 1.9 : undefined });
          if (good) {
            L.todo.push(name);
            w.watch(
              name,
              () => {
                L.todo = L.todo.filter((one) => one !== name);
                L.n += 1;
                touched();
                playSfx?.('coin');
                w.collect(name);
                say(NUMBERS[L.n - 1], { keep: false });
                setState((s) => ({ ...s, got: L.n }));
                if (L.todo.length) w.goal(nearest(w, L.todo));
                else {
                  w.goal(null);
                  w.steer(false);
                  done(ended);
                }
              },
              { r: little ? 3 : 2.2 },
            );
          } else
            w.watch(
              name,
              () => {
                playSfx?.('oops');
                w.shake(name);
                say(SAY.leave, { keep: false });
              },
              { r: 1.9 },
            );
        });
        L.aim = () => w.goal(nearest(w, L.todo));
        L.aim();
        setState({ got: 0, of: now.what.length, what: now.what });
      }
      if (now.do === 'photo') {
        free();
        L.todo = [];
        now.spots.forEach(({ who, at: spot }) => {
          w.put(who, who, spot, { face: -0.4 });
          L.todo.push(who);
          w.watch(
            who,
            () => {
              L.todo = L.todo.filter((one) => one !== who);
              L.n += 1;
              touched();
              w.cheer(who);
              playSfx?.('chime');
              setFlash({ who, n: L.n });
              say(PHOTO[who]);
              setState((s) => ({ ...s, got: L.n, seen: [...(s.seen ?? []), who] }));
              if (L.todo.length) w.goal(nearest(w, L.todo));
              else {
                w.goal(null);
                w.steer(false);
                soon(left(), () => done(ended));
              }
            },
            { r: 3.4 },
          );
        });
        L.aim = () => w.goal(nearest(w, L.todo));
        L.aim();
        setState({ got: 0, of: 3 });
      }
      if (now.do === 'rub') {
        w.steer(false);
        const spot = spots.current.dig;
        if (!w.where(now.who)) {
          w.take('mound');
          w.take('snowmound');
          w.put(now.who, now.model ?? now.who, spot, { face: -0.55 });
        }
        if (now.kind === 'dig') {
          w.dry(w.where('waterhole'));
        }
        w.closeUp(now.who);
        L.total = now.n;
        w.cover(now.who, now.kind, now.n, (rest, total) => {
          L.n = total - rest;
          touched();
          playSfx?.(L.n % 2 ? 'swish' : 'pop');
          setState((s) => ({ ...s, got: L.n }));
          if (!rest) {
            w.uncover();
            if (now.becomes) w.swap(now.who, now.becomes);
            w.cheer(now.who, true);
            done(ended);
          }
        });
        setState({ got: 0, of: now.n, rub: true });
      }
      if (now.do === 'pump') {
        w.steer(false);
        if (now.kind === 'water') {
          const [x, y] = w.where('waterhole');
          w.put('pump', 'pump', [x - 3.7, y + 1.3], { face: -0.2 });
          w.closeUp('waterhole', 2.5);
        } else if (now.kind === 'rain') {
          const [x, y] = w.where(now.who);
          w.put('raincloud', 'raincloud', [x, y - (now.grow ? 2 : 1)]);
          w.closeUp('raincloud', now.grow ? 3.5 : 3);
          if (now.grow) GARDEN.forEach(([dx, dy], i) => w.put(`plant${i}`, 'seed', [x + dx, y + dy], { size: 0.7, face: i }));
        } else w.closeUp(now.who);
        if (now.kind === 'drum') {
          const [x, y] = w.where(now.who);
          w.put('bigdrum', 'bigdrum', [x - 1.2, y + 2.3], { face: -0.5 });
        }
        setState({ got: 0, of: now.n });
      }
      if (now.do === 'count') {
        const near = now.near ?? 'waterhole',
          [x, y] = w.where(near);
        w.steer(false);
        w.closeUp(near, now.bath ? 2.5 : 2.9);
        // One is in the bath already, and his friends come to join him.
        if (now.bath) {
          w.swap(near, now.bath);
          for (let i = 0; i < now.n; i += 1) {
            const row = i % 2,
              back = Math.ceil(now.n / 2),
              spot = [x + (Math.floor(i / 2) - ((row ? now.n - back : back) - 1) / 2) * 1.05, y + (row ? 0.62 : -0.62)];
            w.put(`herd${i}`, now.who, i ? [x + 11 + i * 1.3, y + (row ? 1 : -1)] : spot, {
              size: 1.12,
              face: -1.5 + (i - now.n / 2) * 0.12,
            });
            if (i)
              w.walk(
                `herd${i}`,
                spot,
                () => {
                  w.sink(`herd${i}`, 0.3);
                  w.cheer(`herd${i}`);
                  playSfx?.('splash');
                },
                8,
              );
            else w.sink('herd0', 0.3);
          }
        } else
          for (let i = 0; i < now.n; i += 1) {
            const back = i % 2,
              gap = now.n > 6 ? 1.75 : 2,
              spread =
                (Math.floor(i / 2) - (Math.ceil(now.n / 2) - 1) / 2 + back / 2 - 0.25) * gap + (now.who === 'lamb' ? 1.9 : 0);
            w.put(`herd${i}`, now.who, [x + 13 + i * 1.7, y - 3], {
              size: now.who === 'lamb' ? 0.95 : 0.72,
              face: back ? -1.2 : -1.9,
            });
            w.walk(`herd${i}`, [x + spread, y - 2.6 - back * 1.5], () => w.cheer(`herd${i}`), 7);
          }
        setState({ ready: false });
        soon(3600, () => setState((s) => ({ ...s, ready: true })));
      }
      if (now.do === 'tap') {
        // His friends come and stand in a row, clear of the ride. If they are the
        // same kind of animal, the one he helped is counted too.
        const [x, y] = w.where(now.near),
          { width: wide, height: high } = w.box(),
          same = now.who === now.near,
          row = now.near === 'icehole' ? { x: x - 0.4, y: y - 2.2, gap: 2.5 } : { x: x + 3, y: y + 0.6, gap: 2.1 };
        w.steer(false);
        L.left = same ? [now.near] : [];
        const from = same ? 1 : 0,
          mid = same ? x + (row.gap * (now.n - 1)) / 2 : row.x + (row.gap * (now.n - 1)) / 2;
        if (now.near === 'icehole') row.x -= (row.gap * (now.n - 1)) / 2 - 0.4;
        w.closeUp(now.near, wide < high ? 2.9 : 2.15, now.near === 'icehole' ? [x, y - 0.8] : [mid - (same ? 0.6 : 1.2), y]);
        for (let i = from; i < now.n; i += 1) {
          const name = `herd${i}`;
          L.left.push(name);
          w.put(name, now.who, [x + 13 + i * 2.4, y - 1.5], { size: now.who === 'lamb' ? 0.85 : 1.2, face: -0.6 });
          w.walk(
            name,
            same ? [x + row.gap * i, y] : [row.x + i * row.gap, row.y],
            () => {
              w.cheer(name);
              w.face(name, -0.6);
            },
            7,
          );
        }
        setState({ ready: false, tags: [] });
        soon(3400, () => setState((s) => ({ ...s, ready: true })));
      }
      if (now.do === 'pick' || now.do === 'fit') {
        w.steer(false);
        if (now.who === 'pip' && !w.where('pip')) {
          const base = w.where(own) ?? spots.current.dig;
          // In front of the wall, not behind it.
          w.put('pip', 'pip', [base[0] + 2.5, base[1] + (id === 'wall' ? 2.7 : 0.5)], { face: -2.1 });
          w.closeUp(own, 1.9);
        } else if (now.who !== 'pip') {
          w.park(now.who);
          w.closeUp(now.who);
        }
        if (now.do === 'fit') setState({ got: 0, of: now.shapes.length });
      }
      if (now.do === 'lead') {
        const { to, who, family } = now,
          kin = FAMILY[family];
        if (kin) {
          const spot = kin.floor ? [to[0] + kin.off[0], seaFloor(to[0]) + 0.05] : [to[0] + kin.off[0], to[1] + kin.off[1]];
          if (family === 'nest') {
            w.take('ostrich');
            w.put('ostrich', 'ostrich', [spot[0] + 2.6, spot[1] - 0.6], { face: -2.4 });
          }
          w.put('family', family, spot, {
            size: kin.size,
            face:
              family === 'whale'
                ? Math.PI
                : family === 'nest' || family === 'anemone' || family === 'slothtree' || family === 'bromeliad' || kin.still
                  ? 0
                  : -2.3,
          });
        }
        free();
        if (who) w.follow(who, who === 'clownfish' || who === 'treefrog' ? 2.9 : 3.8);
        flow.current.there = () => {
          w.steer(false);
          w.unwatch();
          w.goal(null);
          touched();
          if (kin?.wide) w.park('family');
          const cheer = () => {
            playSfx?.('sparkle');
            if (family === 'slothtree') {
              w.take('sloth');
              w.swap('family', 'slothhome');
            } else if (now.becomes) {
              w.take(who);
              w.swap('family', now.becomes);
            } else if (who) w.cheer(who, true);
            if (kin) w.cheer(family === 'nest' ? 'ostrich' : 'family', true);
            if (family === 'nest')
              for (let i = 0; i < made.steps.find((one) => one.do === 'gather').what.length; i += 1) {
                const a = i * 2.4;
                w.put(`laid${i}`, 'egg', [to[0] + Math.cos(a) * 0.6, to[1] + Math.sin(a) * 0.5], { size: 0.72 });
              }
          };
          w.closeUp(kin ? 'family' : who, kin ? (kin.big ?? (family === 'whale' ? 3 : family === 'elephant' ? 2.4 : 2.1)) : 1.9);
          if (who) {
            const spot = kin
              ? family === 'anemone'
                ? [to[0] + 0.2, seaFloor(to[0]) + 2]
                : family === 'bromeliad'
                  ? [to[0] + 3.2, to[1] + 0.5]
                  : family === 'whale'
                    ? [to[0] - 0.4, to[1] - 0.9]
                    : [to[0] - 0.4, to[1] + 0.7]
              : [to[0], -0.75];
            w.walk(who, spot, () => {
              w.face(who, family === 'whale' || !kin ? 0 : -0.5);
              cheer();
            });
          } else cheer();
          soon(900, () => done(ended));
        };
        goTo(to, kin?.wide ? 4.4 : who ? 3 : 2.8);
      }
      if (now.do === 'order') {
        w.steer(false);
        setState({ placed: [] });
      }
      if (now.do === 'ask') w.steer(false);
      setOpen(true);
    },
    [MISSIONS, SAY, done, goTo, id, left, little, made, place, playSfx, save.visits, say, soon, talk, then, touched, world],
  );

  // ---- arriving, and the end ----------------------------------------------------------
  const finish = useCallback(() => {
    const w = world(),
      after = kind.finish(save, id, score.current),
      n = after.done[id];
    setEnding({ told: -1, stamped: false });
    onSave(after);
    w.party(kind.hero(id));
    playSfx?.('levelup-big');
    say(talk.end ?? SAY.report);
    onCelebrate?.('Mission complete!', 8, 0, 'worldmap', {
      quiet: true,
      rewardToken: rewardClaimToken('worldmap', kind.token(id, n)),
    });
    onGameEvent?.('worldmap', 'level_completed');
    talk.facts.forEach((fact, i) =>
      then(fact, () => {
        playSfx?.('chime');
        setEnding((e) => ({ ...e, told: i }));
      }),
    );
    then(SAY.stamp, () => {
      playSfx?.('levelup');
      world()?.confetti();
      setEnding((e) => ({ ...e, told: 2, stamped: true }));
    });
  }, [SAY, id, kind, onCelebrate, onGameEvent, onSave, playSfx, save, say, talk, then, world]);
  const first = useRef(false);
  useEffect(() => {
    if (!ready || first.current) return;
    first.current = true;
    const w = world();
    w.visit({ to: place, time: made.time });
    w.gentle(little ? 1 : 0);
    w.arrive(() => {
      playSfx?.(place === 'ocean' ? 'splash' : 'boing');
    });
    say(kind.arrive(id));
    soon(left() + 200, next);
  }, [id, kind, left, little, made.time, next, place, playSfx, ready, say, soon, world]);
  const begun = useRef(-1);
  useEffect(() => {
    if (at < 0 || begun.current === at) return;
    begun.current = at;
    queueMicrotask(() => {
      if (at >= made.steps.length) finish();
      else begin(made.steps[at], at);
    });
  }, [at, begin, finish, made]);

  // ---- answers --------------------------------------------------------------------------
  const wrongs = state.wrong ?? 0;
  const oops = useCallback(
    (who, text = BIG_SAY.another) => {
      score.current.wrong += 1;
      playSfx?.('oops');
      if (who) world().shake(who);
      setState((s) => ({ ...s, wrong: (s.wrong ?? 0) + 1 }));
      say(wrongs >= 1 ? BIG_SAY.shiny : text, { keep: false });
    },
    [playSfx, say, world, wrongs],
  );
  const choose = useCallback(
    (option, from) => {
      if (!open || stop) return;
      const w = world();
      touched();
      if (step.do === 'pick') {
        if (option !== step.right) {
          oops(step.who);
          return;
        }
        setStop(true);
        playSfx?.('swish');
        w.give(pic(option), step.who, from, () => {
          playSfx?.('pop');
          if (option === 'shellM') w.swap('crab', 'hermit');
          w.cheer(step.who, true);
          done(talk.done[at]);
        });
      } else if (step.do === 'fit') {
        const want = step.shapes[state.got];
        if (option !== want) {
          oops(step.who);
          return;
        }
        setStop(true);
        playSfx?.('clack');
        w.give(option, step.who, from, () => {
          const got = state.got + 1;
          setState((s) => ({ ...s, got, wrong: 0 }));
          if (got === step.shapes.length) {
            w.swap(step.who, step.whole);
            w.cheer(step.who, true);
            done(talk.done[at]);
          } else {
            if (step.model) w.swap(step.who, skeleton(step.shapes.slice(got)));
            setStop(false);
            say(NUMBERS[got - 1], { keep: false });
          }
        });
      } else if (step.do === 'count') {
        if (option === step.n) {
          setStop(true);
          for (let i = 0; i < step.n; i += 1) w.cheer(`herd${i}`);
          done(talk.done[at]);
          return;
        }
        // Count them together, one hop each.
        score.current.wrong += 1;
        playSfx?.('oops');
        setStop(true);
        setState((s) => ({ ...s, wrong: (s.wrong ?? 0) + 1 }));
        for (let i = 0; i < step.n; i += 1)
          soon(500 + i * 950, () => {
            w.cheer(`herd${i}`);
            playSfx?.('pop');
            say(NUMBERS[i], { keep: false });
          });
        soon(700 + step.n * 950, () => {
          setStop(false);
          say(talk.steps[at]);
        });
      } else if (step.do === 'ask') {
        const ok = option === step.right;
        if (!wrongs) {
          score.current.answers.push({ q: step.q, ok });
          onGameEvent?.('worldmap', ok ? 'answer_correct' : 'answer_wrong', { correct: ok, firstAttempt: true, amount: 1 });
        }
        if (!ok) {
          oops(null);
          return;
        }
        setStop(true);
        setState((s) => ({ ...s, picked: option }));
        done(ASK[step.q][1], 700);
      } else if (step.do === 'order') {
        const placed = state.placed ?? [];
        if (placed.includes(option)) return;
        if (option !== step.items[placed.length]) {
          oops(null, step.big ? BIG_SAY.notBiggest : step.first ? BIG_SAY.notFirst : BIG_SAY.notOldest);
          return;
        }
        const all = [...placed, option];
        playSfx?.('pop');
        setState((s) => ({ ...s, placed: all, wrong: 0 }));
        if (all.length === step.items.length) {
          if (step.becomes) world().swap(step.who, step.becomes);
          setStop(true);
          done(talk.done[at], 1100);
        }
      }
    },
    [at, done, onGameEvent, oops, open, playSfx, say, soon, state.got, state.placed, step, stop, talk, touched, world, wrongs],
  );
  const pump = useCallback(() => {
    if (!open || step?.do !== 'pump' || stop) return;
    const got = (live.current.n += 1),
      w = world();
    touched();
    if (got > step.n) return;
    const { sound, name = step.who } = PUMPS[step.kind];
    playSfx?.(sound);
    w.pumped(name, got / step.n);
    setState((s) => ({ ...s, got }));
    if (step.grow && (got === Math.ceil(step.n / 2) || got === step.n))
      GARDEN.forEach((_, i) => {
        w.swap(`plant${i}`, got === step.n ? 'bigtree' : 'sprout');
      });
    if (got === step.n) {
      if (step.becomes) {
        w.swap(step.who, step.becomes);
        w.cheer(step.who, true);
      }
      if (step.kind === 'wind') w.swap('beside', 'icebase');
      if (step.kind === 'rain') {
        w.cheer(step.who);
        if (!step.grow) w.cheer('treefrog', true);
      }
      setStop(true);
      done(talk.done[at]);
    }
  }, [at, done, open, playSfx, step, stop, talk, touched, world]);
  // He taps each one, and a big number stays on it.
  const tapOne = useCallback(
    (name) => {
      const L = live.current,
        w = world();
      if (!L.left?.includes(name)) return;
      L.left = L.left.filter((one) => one !== name);
      L.n += 1;
      const n = L.n;
      touched();
      w.cheer(name);
      playSfx?.('pop');
      say(NUMBERS[n - 1], { keep: false });
      setState((s) => ({ ...s, tags: [...s.tags, { name, n }] }));
      if (!L.left.length) {
        setStop(true);
        soon(left() + 250, () => {
          w.cheer(made.steps[at].near);
          [...Array(n).keys()].forEach((i) => w.cheer(`herd${i}`));
          done(n === 2 ? SAY.two : SAY.three);
        });
      }
    },
    [SAY, at, done, left, made, playSfx, say, soon, touched, world],
  );
  const tapNear = useCallback(
    (x, y) => {
      const w = world(),
        box = w.box(),
        best = (live.current.left ?? [])
          .map((name) => {
            const p = w.spot(name);
            return { name, far: Math.hypot(p.x + box.left - x, p.y + box.top - y) };
          })
          .sort((a, b) => a.far - b.far)[0];
      if (best && best.far < 130) tapOne(best.name);
    },
    [tapOne, world],
  );
  useEffect(() => {
    flow.current.poke = (kind, x, y) => {
      if (kind === 'touch') {
        if (little) touched();
        else setTouches((n) => n + 1);
        if (step?.do === 'tap' && state.ready && !stop) tapNear(x, y);
      }
      if (kind === 'actor') {
        if (step?.do === 'pump') pump();
        else playSfx?.('chime');
      }
    };
  });
  useEffect(() => {
    const w = world();
    w?.listen((...a) => flow.current.poke?.(...a));
    return () => w?.listen(null);
  }, [world, ready]);

  // ---- help that grows: say it again, then show him ------------------------------------------
  const driving = step && ['find', 'gather', 'photo', 'lead'].includes(step.do);
  useEffect(() => {
    if (!open || stop || ending || !step || help >= 2 || (step.do === 'tap' && !state.ready)) return undefined;
    const fresh = save.visits < 2,
      wait = little ? 5600 : (fresh ? 6500 : 9500) + (help ? 4500 : 0);
    const timer = setTimeout(() => {
      if (left() > 0) {
        setTouches((n) => n + 1);
        return;
      }
      if (help < 2) {
        setHelp(help + 1);
        if (driving) {
          world()?.guide(true);
          live.current.aim?.();
        }
        if (help === 0) say(line, { keep: false });
        else if (!driving && step.do !== 'rub' && step.do !== 'pump') score.current.helped = true;
      }
    }, wait);
    return () => clearTimeout(timer);
  }, [driving, ending, help, left, line, little, open, save.visits, say, state.ready, step, stop, touches, world]);
  const lit = little || wrongs >= 2 || help >= 2,
    answer =
      step?.do === 'fit'
        ? step.shapes[state.got ?? 0]
        : step?.do === 'count'
          ? step.n
          : step?.do === 'order'
            ? step.items[state.placed?.length ?? 0]
            : step?.right;
  const hand =
    open &&
    !stop &&
    (help >= 1
      ? driving || step.do === 'rub' || step.do === 'tap'
        ? 'world'
        : step.do === 'pump'
          ? 'pump'
          : help >= 2 || little
            ? 'button'
            : null
      : null);

  // However he pokes at it, he still gets there: after a while any touch drives
  // the right way. Nothing moves until he touches it.
  useEffect(() => {
    if (!little || !driving || !open || stop || ending) return undefined;
    const w = world(),
      timer = setTimeout(() => w?.gentle(2), 12000);
    return () => {
      clearTimeout(timer);
      w?.gentle(1);
    };
  }, [driving, ending, little, open, step, stop, world]);

  // Two invisible marks follow things in the 3D picture, for the hand to use.
  useEffect(() => {
    if (hand !== 'world') return undefined;
    const put = (el, p) => {
      if (el && p) {
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y}px`;
      }
    };
    const track = () => {
      const w = world();
      if (!w) return;
      if (step.do === 'tap') {
        const [name] = live.current.left ?? [];
        if (name) put(hintA.current, w.spot(name));
        return;
      }
      if (step.do === 'rub') {
        const all = w.bits(),
          a = all[0],
          b = all[Math.min(all.length - 1, 2)];
        put(hintA.current, a && { x: a.x - 24, y: a.y });
        put(hintB.current, b && { x: b.x + 24, y: b.y });
        return;
      }
      const a = w.spot('ride'),
        { goal, ride } = w.state();
      if (!a || !goal || !ride) return;
      const t = w.spotAt(goal),
        dx = t.x - a.x,
        dy = t.y - a.y,
        far = Math.hypot(dx, dy) || 1,
        reach = Math.min(190, far);
      put(hintA.current, a);
      put(hintB.current, { x: a.x + (dx / far) * reach, y: a.y + (dy / far) * reach });
    };
    track();
    const timer = setInterval(track, 200);
    return () => clearInterval(timer);
  }, [hand, place, step, world]);

  // ---- pictures this mission needs ----------------------------------------------------------------
  const need = useMemo(() => {
    const all = new Set([...kind.finds[id], kind.keep[id], 'pip']);
    for (const one of made.steps) {
      for (const list of [one.options, one.what, one.items, one.shapes])
        list?.forEach((x) => typeof x === 'string' && all.add(pic(x)));
      if (one.do === 'photo') one.who.forEach((x) => all.add(x));
      if (one.do === 'pump') all.add(PUMPS[one.kind].pic);
      if (one.do === 'ask') QUESTIONS[one.q].forEach((x) => all.add(x));
    }
    return [...all];
  }, [id, kind, made]);
  useEffect(() => {
    if (ready) picture(need);
  }, [need, picture, ready]);

  // ---- dragging from the tray ------------------------------------------------------------------------
  const drag = useRef(null),
    skip = useRef(false),
    [ghost, setGhost] = useState(null);
  const hold = (option) => ({
    onPointerDown: (event) => {
      if (event.button || !open || stop) return;
      skip.current = false;
      drag.current = { option, pointer: event.pointerId, x: event.clientX, y: event.clientY, on: false };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* the finger already left */
      }
    },
    onPointerMove: (event) => {
      const d = drag.current;
      if (!d || d.pointer !== event.pointerId) return;
      if (!d.on && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 9) return;
      d.on = true;
      setGhost({ option, x: event.clientX, y: event.clientY, w: event.currentTarget.offsetWidth });
    },
    onPointerUp: (event) => {
      const d = drag.current;
      drag.current = null;
      setGhost(null);
      if (!d?.on) return;
      skip.current = true;
      if (d.y - event.clientY > 60) choose(option, { x: event.clientX, y: event.clientY });
    },
    onPointerCancel: () => {
      drag.current = null;
      setGhost(null);
    },
    onClick: (event) => {
      if (skip.current) {
        skip.current = false;
        return;
      }
      const r = event.currentTarget.getBoundingClientRect();
      choose(option, { x: r.left + r.width / 2, y: r.top });
    },
  });
  const Choice = (option, drags) => {
    const word = typeof option === 'number' ? String(option) : WORD[option],
      gone = step.do === 'order' && state.placed?.includes(option);
    return (
      <button
        key={option}
        ref={(el) => {
          if (el) buttons.current[option] = el;
          else delete buttons.current[option];
        }}
        type="button"
        className="wq-choice"
        data-option={option}
        data-shine={(lit && option === answer) || undefined}
        data-picked={state.picked === option || undefined}
        data-held={ghost?.option === option || undefined}
        disabled={gone}
        aria-label={word}
        {...(drags ? hold(option) : { onClick: () => choose(option, {}) })}
      >
        {typeof option === 'number' ? (
          <strong aria-hidden="true">{option}</strong>
        ) : (
          <img src={pictures[pic(option)]} alt="" draggable={false} />
        )}
        {typeof option !== 'number' && step.do !== 'fit' && !little && <b aria-hidden="true">{word}</b>}
      </button>
    );
  };

  if (ending && little) return <LittleReport picture={pictures[kind.keep[id]]} place={place} {...ending} onNext={onDone} />;
  if (ending)
    return (
      <Report
        id={id}
        pictures={pictures}
        {...ending}
        onHear={(i) => {
          playSfx?.('tap');
          say(talk.facts[i]);
        }}
        onNext={onDone}
      />
    );
  const cards = step && open && (step.do === 'ask' || step.do === 'order'),
    tray = step && open && TRAY.has(step.do) && (step.do !== 'count' || state.ready);
  return (
    <>
      <div
        className="wq-steps"
        data-tell="steps"
        role="img"
        aria-label={`Step ${Math.min(at + 1, made.steps.length)} of ${made.steps.length}`}
      >
        {made.steps.map((one, i) => (
          <i key={i} data-on={i < at || undefined} data-now={i === at || undefined} />
        ))}
        <img src={pictures[kind.keep[id]]} alt="" />
      </div>
      {[0, 1].map((n) => (
        <i key={n} ref={n ? hintB : hintA} className="wq-mark" aria-hidden="true" />
      ))}
      {step && ['gather', 'photo', 'rub', 'pump'].includes(step.do) && state.of && (
        <div className="wq-count" role="img" aria-label={`${state.got ?? 0} of ${state.of}`}>
          {step.do === 'gather' ? (
            step.what.map((what, i) => <img key={i} src={pictures[what]} alt="" data-on={i < state.got || undefined} />)
          ) : step.do === 'photo' ? (
            step.who.map((who) => <img key={who} src={pictures[who]} alt="" data-on={state.seen?.includes(who) || undefined} />)
          ) : (
            <span>
              <i style={{ width: `${((state.got ?? 0) / state.of) * 100}%` }} />
            </span>
          )}
        </div>
      )}
      {step?.do === 'find' && step.tracks && open && (
        <div className="wq-clue" aria-label={`Look for ${step.tracks} footprints`} role="img">
          <img src={pictures[`print-${step.tracks}`]} alt="" />
        </div>
      )}
      {step?.do === 'tap' && state.tags?.map(({ name, n }) => <Tag key={name} n={n} name={name} world={world} />)}
      {flash && (
        <div
          key={flash.n}
          className="wq-photo"
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setFlash(null);
          }}
        >
          <img src={pictures[flash.who]} alt="" />
        </div>
      )}
      {step?.do === 'fit' && open && state.got < step.shapes.length && (
        <div className="wq-hole" ref={hole} key={state.got}>
          {step.model ? <img src={pictures[step.shapes[state.got]]} alt="" /> : <Hole shape={step.shapes[state.got]} />}
        </div>
      )}
      {tray && (
        <div className="wq-tray" data-tell="tray" data-do={step.do} data-wait={stop || undefined}>
          {step.do === 'pump' ? (
            <button
              type="button"
              className="wq-pump"
              data-kind={step.kind}
              ref={(el) => {
                buttons.current.pump = el;
              }}
              onClick={pump}
              aria-label={PUMPS[step.kind].word}
            >
              <img src={pictures[PUMPS[step.kind].pic]} alt="" />
            </button>
          ) : (
            step.options.map((option) => Choice(option, step.do !== 'count'))
          )}
        </div>
      )}
      {cards && (
        <div className="wq-cards" data-do={step.do} data-wait={stop || undefined}>
          {step.do === 'order' && (
            <div className="wq-line">
              {step.items.map((item, i) => (
                <span key={i} data-on={i < state.placed.length || undefined}>
                  {i < state.placed.length ? <img src={pictures[item]} alt={WORD[item]} /> : <b aria-hidden="true">{i + 1}</b>}
                </span>
              ))}
            </div>
          )}
          <div className="wq-row">{step.options.map((option) => Choice(option, false))}</div>
        </div>
      )}
      {ghost && (
        <img
          className="wq-ghost"
          src={pictures[pic(ghost.option)]}
          alt=""
          style={{ left: ghost.x, top: ghost.y, width: ghost.w }}
        />
      )}
      <HandHint
        key={`${at}-${hand}-${touches}`}
        show={Boolean(hand)}
        mode={
          (hand === 'world' && step.do !== 'tap') || (hand === 'button' && TRAY.has(step.do) && step.do !== 'count')
            ? 'drag'
            : 'tap'
        }
        from={() => (hand === 'world' ? hintA.current : hand === 'pump' ? buttons.current.pump : buttons.current[answer])}
        to={() => (hand === 'world' ? hintB.current : (hole.current ?? document.querySelector('.wq-stage')))}
      />
    </>
  );
}
// A big number that stays on whoever was counted.
function Tag({ name, n, world }) {
  const box = useRef(null);
  useEffect(() => {
    const put = () => {
      const p = world()?.spot(name);
      if (p && box.current) {
        box.current.style.left = `${p.x}px`;
        box.current.style.top = `${p.y}px`;
      }
    };
    put();
    const timer = setInterval(put, 60);
    return () => clearInterval(timer);
  }, [name, world]);
  return (
    <b ref={box} className="wq-tag" aria-hidden="true">
      {n}
    </b>
  );
}
const nearest = (w, names) => {
  const [x, y] = w.where('ride');
  return [...names].sort((a, b) => {
    const p = w.where(a),
      q = w.where(b);
    return Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y);
  })[0];
};
