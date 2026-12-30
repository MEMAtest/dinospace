// Reading a pop-up book: one page at a time. Hear it, do its little job, then turn the page or choose.
import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { bookOf, endsOf, foundMouse, lastChoice, newJob, press, rubOn, targetsOf, visit, writeShelf } from './popPlan.js';
import { COUNT, SAY } from './popWords.js';

const GAME = 'storybooks';
// `way` is the list of pages he has read so far; the last one is open.
export function usePopUp({ tale, playerId, shelf, setShelf, world, narrator, playSfx, onCelebrate, onGameEvent }) {
  const [way, setWay] = useState(() => (shelf.open?.id === tale.id ? shelf.open.way : [tale.first])),
    id = way.at(-1),
    page = tale.pages[id],
    // What is being said: the story, the job, what happened then, or the choice.
    [part, setPart] = useState('words'),
    [job, setJob] = useState(() => newJob(page.job)),
    [ready, setReady] = useState(false), // he may go on
    [lit, setLit] = useState(-1), // which picture is being named
    [follow, setFollow] = useState(true), // is what he hears also what he sees written?
    [turned, setTurned] = useState(0), // counts the pages, so that the same page can open twice
    state = useRef(null),
    timers = useRef(new Set()),
    held = useRef(null), // while the help is open, everything that wants to happen waits in this list
    due = useRef(null), // what comes after the words of this page
    met = useRef(new Set(bookOf(shelf, tale.id).ends.length ? Object.keys(tale.pages) : []));
  useEffect(() => {
    state.current = { id, page, part, job, ready, shelf, way };
  });
  const later = useCallback((seconds, run) => {
    const one = setTimeout(() => {
      timers.current.delete(one);
      if (held.current) held.current.push(run);
      else run();
    }, seconds * 1000);
    timers.current.add(one);
  }, []);
  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    if (held.current) held.current = [];
  }, []);
  useEffect(() => stop, [stop]);
  const { hush } = narrator,
    // `shown`: these words stand on the screen, so they light up as they are read.
    // Something else may be said in between (the mouse, or the same words again): the page still goes on after it.
    read = (list, { onEnd, onWord } = {}, shown = true) => {
      setFollow(shown);
      if (onEnd) due.current = onEnd;
      narrator.read(
        list,
        {},
        {
          onWord,
          onEnd: () => {
            const go = due.current;
            due.current = null;
            go?.();
          },
        },
      );
    };
  const keep = (next) => {
    state.current.shelf = next;
    setShelf(next);
    writeShelf(playerId, next);
  };

  // ---- the words of a page ---------------------------------------------------------------------
  const nameThem = (now) => {
    setPart('ask');
    setReady(true);
    if (!now.ask) return;
    read(
      now.ask.map(({ word }) => word),
      {
        onWord: (n) => {
          // Which picture does this word belong to?
          let from = 0;
          now.ask.some(({ word }, i) => {
            from += word.split(' ').length;
            if (n < from) setLit(i);
            return n < from;
          });
        },
        onEnd: () => setLit(-1),
      },
    );
  };
  const startJob = (now) => {
    setPart('job');
    world.current?.aim(targetsOf(now.job, state.current.job));
    read([now.job.line]);
  };
  const goOn = (now, pageId) => {
    // Without 3D pictures there is nothing to touch: then it is a book to listen to.
    if (now.job && !state.current.job?.done && world.current) startJob(now);
    else if (now.ask) nameThem(now);
    else {
      setReady(true);
      if (now.end) finish(now, pageId);
    }
  };
  const finish = (now, pageId) => {
    const all = endsOf(tale).every((one) => bookOf(state.current.shelf, tale.id).ends.includes(one));
    read([SAY.end, ...(all ? [SAY.all] : [])], {}, false);
    world.current?.run([['party', 4]]);
    onGameEvent?.(GAME, 'level_completed');
    onCelebrate?.(now.end, 3, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, `popup-${tale.id}-${pageId}`) });
  };
  const tell = (now, pageId) => {
    setPart('words');
    read(now.words, { onEnd: () => goOn(now, pageId) });
  };
  const show = (nextWay, back = false) => {
    const pageId = nextWay.at(-1),
      now = tale.pages[pageId],
      seen = met.current.has(pageId);
    stop();
    hush();
    due.current = null;
    met.current.add(pageId);
    const fresh = newJob(now.job);
    Object.assign(state.current, { id: pageId, page: now, job: fresh, way: nextWay });
    setWay(nextWay);
    setJob(fresh);
    setPart('words');
    setLit(-1);
    // A page he knows already never makes him wait.
    setReady(seen && !now.job && !now.end);
    setTurned((n) => n + 1);
    keep(visit(state.current.shelf, tale.id, nextWay));
    world.current?.open(pageId, now, { back, found: bookOf(state.current.shelf, tale.id).mice.includes(pageId) });
    later(world.current?.settled() === false ? 1.9 : 0.6, () => tell(now, pageId));
  };

  // ---- his fingers -------------------------------------------------------------------------------
  const progress = (next, key) => {
    const { page: now } = state.current;
    state.current.job = next;
    setJob(next);
    world.current?.hit(now.job, key, { n: next.n, part: next.rub });
    if (!next.done) {
      world.current?.aim(targetsOf(now.job, next));
      if (now.job.count) read([COUNT[next.hit.length - 1]], {}, false);
      else if (now.job.among) read([SAY.peep], {}, false);
      return;
    }
    world.current?.aim([]);
    hush();
    onGameEvent?.(GAME, 'answer_correct', { correct: true, firstAttempt: true });
    // Things need a moment to land before the page answers.
    later(0.75, () => {
      const wait = world.current?.run(now.won) ?? 0;
      playSfx?.('success');
      setPart('then');
      const after = () =>
        read([now.then], { onEnd: () => later(Math.max(0, wait - 2), () => (now.ask ? nameThem(now) : setReady(true))) });
      if (now.job.count) read([COUNT[now.job.each.length - 1]], { onEnd: after }, false);
      else after();
    });
  };
  const mouse = () => {
    keep(foundMouse(state.current.shelf, tale.id, state.current.id));
    playSfx?.('sparkle');
    if (state.current.part !== 'words') read([SAY.mouse], {}, false);
  };
  const tap = (key) => {
    const { part: now, job: at, page: here } = state.current;
    if (now === 'job' && at && !at.done && targetsOf(here.job, at).includes(key)) {
      const next = press(here.job, at, key);
      if (next.ok) progress(next, key);
      return;
    }
    if (world.current?.poke(key) === 'mouse') mouse();
  };
  const rub = (key, far) => {
    const { part: now, job: at, page: here } = state.current;
    if (now !== 'job' || at?.done || here.job?.rub !== key) return false;
    const next = rubOn(here.job, at, far);
    if (next.ok) progress({ ...next, n: at.n + 1 }, key);
    return true;
  };
  const hear = () => {
    const { page: now, part: at } = state.current;
    if (at === 'job') read([now.job.line]);
    else if (at === 'then') read([now.then]);
    else read(now.words);
  };
  return {
    way,
    id,
    page,
    part,
    job,
    ready,
    lit,
    follow,
    turned,
    show,
    tap,
    rub,
    stop,
    next: () => {
      playSfx?.('click');
      show([...state.current.way, state.current.page.next]);
    },
    pick: (to) => {
      playSfx?.('click');
      onGameEvent?.(GAME, 'answer_correct', { correct: true, firstAttempt: true });
      show([...state.current.way, to]);
    },
    back: () => {
      playSfx?.('click');
      show(state.current.way.slice(0, -1), true);
    },
    // Another ending: back to the page where he chose.
    again: () => {
      playSfx?.('click');
      show(lastChoice(tale, state.current.way), true);
    },
    // Hears the page once more.
    hear,
    // The help is open: the whole story stands still, and goes on afterwards where it was.
    wait: () => {
      held.current = [];
      hush();
    },
    wake: () => {
      const todo = held.current ?? [];
      held.current = null;
      if (todo.length) todo.forEach((run) => run());
      else hear();
    },
  };
}
