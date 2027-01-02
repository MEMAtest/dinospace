// The rules of the film studio: which page he is on, what he picks and writes,
// and how the finished film is played. No layout in this file.
import { useCallback, useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import {
  finish,
  hasRoom,
  isPageDone,
  isWhole,
  keysFor,
  knows,
  newStory,
  newTry,
  ownWords,
  pageOf,
  pressLetter,
  readStories,
  reel,
  showsLetters,
  stepsFor,
  throwAway,
  typeInto,
  writeStories,
} from './storyPlan.js';
import { ASK, SAY, pickLine, spellLine } from './storyWords.js';

const GAME = 'storymaker';
const gapIn = (pageId, story) => pageOf(pageId)?.slots.find((slot) => !story[slot]) ?? null;
const begin = (playerId, big) => {
  const save = readStories(playerId);
  if (!big && save.draft.page === 'own') save.draft.page = 'end';
  return {
    save,
    mode: 'write',
    slot: gapIn(save.draft.page, save.draft),
    spell: null,
    wrong: null,
    film: null,
    scene: null,
    shelf: false,
    crammed: false,
  };
};

// mode: write (making a page), act (that page is playing), ready (the film waits for its button), film.
export function useStory({ playerId, big, world, crew, narrator, playSfx, letterSound, onCelebrate, onGameEvent, watch }) {
  const [game, setGame] = useState(() => begin(playerId, big)),
    now = useRef(game),
    { say, then, soon, stop } = crew,
    { read, hush } = narrator;
  const put = useCallback((patch) => {
    now.current = { ...now.current, ...patch };
    setGame(now.current);
  }, []);
  const store = useCallback(
    (save) => {
      put({ save });
      writeStories(playerId, save);
    },
    [playerId, put],
  );
  const quiet = useCallback(() => {
    stop();
    hush();
  }, [hush, stop]);
  const draftOf = () => now.current.save.draft;
  const setDraft = (draft) => store({ ...now.current.save, draft });

  // ---- making a page ---------------------------------------------------------------------------
  const greet = useCallback(
    (pageId, story, speak = say) => {
      const gap = gapIn(pageId, story);
      if (pageId === 'own') speak(SAY.own);
      else if (gap) speak(ASK[gap]);
    },
    [say],
  );
  const open = (pageId) => {
    quiet();
    const draft = { ...draftOf(), page: pageId };
    setDraft(draft);
    put({ mode: 'write', film: null, scene: null, shelf: false, spell: null, slot: gapIn(pageId, draft) });
    world.current?.ready(pageId, draft);
    greet(pageId, draft);
  };
  const next = () => {
    const { page, ...story } = draftOf(),
      slot = gapIn(page, story);
    put({ slot, spell: null });
    if (slot) then(ASK[slot]);
    else if (now.current.save.made < 2) then(SAY.action);
  };
  const pick = (id) => {
    const { mode, slot } = now.current;
    if (mode !== 'write' || !slot) return;
    const draft = { ...draftOf(), [slot]: id };
    if (slot === 'hero' && draft.friend === id) delete draft.friend;
    setDraft(draft);
    world.current?.choose(slot, id, draft);
    playSfx?.('pop');
    say(pickLine(slot, id));
    if (big && pageOf(draft.page).spell === slot) {
      put({ spell: { id, slot, keys: keysFor(id), show: showsLetters(now.current.save, id), ...newTry() } });
      then(spellLine(id));
    } else next();
  };
  const tapSlot = (slot) => {
    const { mode, spell } = now.current;
    if (mode !== 'write') return;
    playSfx?.('tap');
    // A word that he has begun is written first. Tapping that word itself chooses another one.
    if (spell && !spell.done && spell.slot !== slot) {
      say(spellLine(spell.id));
      return;
    }
    put({ slot, spell: null });
    if (ASK[slot]) say(ASK[slot]);
  };
  const spellLetter = (letter) => {
    const { spell, save } = now.current;
    if (!spell || spell.done) return;
    const { ok, done, ...tried } = pressLetter(spell, letter, spell.id);
    put({ spell: { ...spell, ...tried, done } });
    if (!ok) {
      playSfx?.('boing');
      put({ wrong: { letter, id: (now.current.wrong?.id ?? 0) + 1 } });
      return;
    }
    letterSound(letter);
    if (!done) return;
    store({ ...save, known: { ...save.known, [spell.id]: (save.known[spell.id] ?? 0) + 1 } });
    onGameEvent?.(GAME, 'answer_correct', { correct: true, firstAttempt: tried.missed === 0 });
    soon(450, () => {
      playSfx?.('sparkle');
      world.current?.cheer();
      say(pickLine(spell.slot, spell.id));
      next();
    });
  };
  // His own page: any words at all, and the ones the film set knows come alive as he ends them.
  const ownLetter = (mark) => {
    const draft = draftOf(),
      before = draft.own ?? '',
      own = typeInto(before, mark);
    if (own === before) {
      playSfx?.('boing');
      return;
    }
    setDraft({ ...draft, own });
    if (/^[a-z]$/i.test(mark)) {
      letterSound(mark);
      return;
    }
    playSfx?.('tap');
    const hit = mark !== 'back' && knows(before.split(' ').at(-1));
    if (hit) {
      playSfx?.('sparkle');
      world.current?.word(hit);
    }
  };
  const type = (letter) => {
    if (now.current.mode !== 'write' || now.current.shelf) return;
    if (draftOf().page === 'own') ownLetter(letter);
    else if (/^[a-z]$/i.test(letter)) spellLetter(letter.toLowerCase());
  };

  // ---- action! -----------------------------------------------------------------------------------
  const perform = (pageId, story, after) => {
    let waiting = 2;
    const done = () => {
      waiting -= 1;
      if (!waiting) after();
    };
    world.current?.ready(pageId, story);
    const hits = pageId === 'own' ? ownWords(story.own) : null,
      long = hits ? 2 : (world.current?.play(pageId, story) ?? 2);
    read(pageId, story, {
      onWord: (i) => hits?.[i]?.hit && world.current?.word(hits[i].hit),
      // His own words get a moment to finish what they are doing.
      onEnd: () => (hits ? soon(2400, done) : done()),
    });
    soon(long * 1000, done);
  };
  const premiere = () => {
    const { save, id } = finish(now.current.save);
    if (!id) return;
    store(save);
    put({ mode: 'ready', film: id, scene: 'title', slot: null });
    playSfx?.('levelup');
    world.current?.party();
    onGameEvent?.(GAME, 'level_completed');
    onCelebrate?.('You made a film!', 3, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, id) });
    say(SAY.premiere);
  };
  const action = () => {
    const { mode, save, spell } = now.current,
      { page, ...story } = save.draft,
      typed = page !== 'own' || /[a-z]/i.test(story.own ?? '');
    if (mode !== 'write' || spell || !typed || !isPageDone(page, story)) return;
    if (page === 'end' && !hasRoom(save)) {
      put({ shelf: true, crammed: true });
      say(SAY.shelf);
      return;
    }
    quiet();
    playSfx?.('tap');
    put({ mode: 'act', slot: null });
    const steps = stepsFor(big, story),
      following = steps[steps.indexOf(page) + 1];
    perform(page, story, () => (following ? open(following) : premiere()));
  };
  const skipOwn = () => {
    const { own: _, ...draft } = draftOf();
    setDraft(draft);
    open('end');
  };

  // ---- the film ------------------------------------------------------------------------------------
  const play = (id) => {
    const story = now.current.save.stories[id];
    if (!story) return;
    quiet();
    put({ mode: 'film', film: id, scene: 'title', shelf: false, slot: null });
    world.current?.ready('who', story);
    playSfx?.('whoosh');
    const pages = reel(story);
    const show = (i) => {
      if (i === pages.length) {
        put({ scene: 'over' });
        world.current?.party();
        playSfx?.('levelup');
        say(SAY.end);
        soon(4200, () => put({ mode: 'ready' }));
        return;
      }
      put({ scene: pages[i] });
      perform(pages[i], story, () => show(i + 1));
    };
    read('title', story, { onEnd: () => soon(700, () => show(0)) });
  };
  const cut = useCallback(() => {
    quiet();
    put({ mode: 'ready', scene: 'title' });
  }, [put, quiet]);

  // Something else needs him: a film stops, and a page waits to be played again.
  const rest = () => {
    const { mode, save } = now.current;
    if (mode === 'film') cut();
    if (mode !== 'act') return;
    quiet();
    const { page, ...story } = save.draft;
    put({ mode: 'write', slot: null });
    world.current?.ready(page, story);
  };

  // ---- the shelf -----------------------------------------------------------------------------------
  const shelf = (shown) => {
    playSfx?.('tap');
    if (shown) rest();
    put({ shelf: shown, crammed: false });
  };
  const newFilm = () => {
    if (!hasRoom(now.current.save)) {
      put({ shelf: true, crammed: true });
      playSfx?.('boing');
      say(SAY.shelf);
      return;
    }
    setDraft(newStory(now.current.save.made));
    open('who');
  };
  const bin = (id) => {
    store(throwAway(now.current.save, id));
    put({ crammed: false });
    playSfx?.('whoosh');
    if (now.current.film !== id) return;
    open(draftOf().page);
    put({ shelf: true });
  };

  // When he comes in: the page he was on, and one question.
  const begun = useRef(false),
    playing = useRef(play);
  useEffect(() => {
    playing.current = play;
  });
  useEffect(() => {
    const { page, ...story } = now.current.save.draft;
    world.current?.ready(page, story);
    if (begun.current) return undefined;
    // He may have come here by pressing one of his films.
    const film = watch && now.current.save.stories[watch];
    const job = soon(film ? 700 : 400, () => {
      begun.current = true;
      if (film) {
        playing.current(watch);
        return;
      }
      if (!story.hero) say(SAY.hello);
      greet(page, story, story.hero ? say : then);
    });
    return () => clearTimeout(job);
  }, [greet, say, soon, then, watch, world]);
  // Nothing plays to an empty room.
  const resting = useRef(rest);
  useEffect(() => {
    resting.current = rest;
  });
  useEffect(() => {
    const away = () => {
      if (document.visibilityState === 'hidden') resting.current();
    };
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }, []);

  const { draft } = game.save,
    own = draft.own ?? '';
  return {
    ...game,
    pageId: draft.page,
    story: game.film ? game.save.stories[game.film] : draft,
    full: game.mode === 'write' && !game.spell && (draft.page === 'own' ? /[a-z]/i.test(own) : isPageDone(draft.page, draft)),
    whole: isWhole(draft),
    open,
    pick,
    tapSlot,
    type,
    action,
    skipOwn,
    play,
    cut,
    rest,
    started: Boolean(draft.hero),
    shelf: game.shelf,
    showShelf: shelf,
    newFilm,
    bin,
  };
}
