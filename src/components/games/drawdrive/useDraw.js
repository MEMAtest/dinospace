import { useEffect, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { soundClip } from '../../little/games/letters/letterData.js';
import { LANDS, finishDraw, getItem, nextUp, readDraw, writeDraw } from './drawPlan.js';
import { PRAISE, SAY } from './drawWords.js';
import { luckOf } from '../../../data/luck.js';

const GAME = 'bigtrace';
const OWN = Object.freeze({ id: 'own', kind: 'own', end: 'flag', starts: [0] });
// A letter says its sound when there is a recording of it, and then its picture.
const nameOf = (item) => {
  const sound = item.kind === 'letter' && item.letter !== 'x' ? soundClip(item.letter) : null;
  return sound ? [{ sound }, item.line] : [item.line];
};

// What happens in the game: a road is drawn, then driven, and then comes the next one.
export function useDraw({ playerId, little, world, ready, talk, playSfx, onCelebrate, onGameEvent }) {
  const [save, setSave] = useState(() => readDraw(playerId)),
    now = useRef(save),
    [id, setId] = useState(() => save.now?.id ?? nextUp(save, playerId, little)),
    [turn, setTurn] = useState(0),
    [view, setView] = useState(id === 'own' ? 'free' : 'draw'),
    [stars, setStars] = useState(0),
    [own, setOwn] = useState(save.own.length);
  const { say, then, soon, stop } = talk,
    item = id === 'own' ? OWN : getItem(id);
  const store = (next) => {
    now.current = next;
    setSave(next);
    writeDraw(playerId, next);
  };
  // A new picture is laid out whenever he goes on or picks another.
  useEffect(() => {
    if (!ready) return;
    const w = world.current,
      { trips } = now.current,
      luck = luckOf(playerId, 'draw'),
      place = { place: LANDS[(trips + turn + luck) % LANDS.length], seed: (trips + luck) * 7 + turn + 1 };
    w.wear(now.current.car);
    if (id === 'own') {
      w.blank({ ...place, old: now.current.own });
      say(SAY.free);
      return;
    }
    const one = getItem(id),
      begun = now.current.now,
      done = begun?.id === id ? begun.lines : 0;
    w.show(one, { ...place, done });
    // He had drawn all of it before he left: the car is waiting.
    if (done === one.strokes.length) {
      say(SAY.drive);
      soon(650, () => {
        setStars(0);
        setView('drive');
        w.start(one);
      });
      return;
    }
    say(...nameOf(one), trips < 3 ? SAY.draw : null);
  }, [id, playerId, ready, say, soon, turn, world]);

  const open = (next) => {
    stop();
    store({ ...now.current, now: { id: next, lines: 0 } });
    setId(next);
    setTurn((n) => n + 1);
    setStars(0);
    setOwn(now.current.own.length);
    setView(next === 'own' ? 'free' : 'draw');
  };
  const drive = () => {
    setStars(0);
    setView('drive');
    world.current.start(item);
  };
  const on = (event, detail) => {
    if (event === 'grab') playSfx?.('pop');
    if (event === 'line') {
      playSfx?.('chime');
      store({ ...now.current, now: { id, lines: item.strokes.length - detail.left } });
      if (detail.left) return;
      say(SAY.drive);
      soon(650, drive);
    }
    if (event === 'own') {
      playSfx?.('pop');
      setOwn(detail);
      store({ ...now.current, own: world.current.kept() });
    }
    // There is no more room: the green button is next.
    if (event === 'full') say(SAY.free);
    if (event === 'landed') playSfx?.('clank');
    if (event === 'jump') playSfx?.('whee');
    if (event === 'boost') playSfx?.('whoosh');
    if (event === 'star') {
      playSfx?.('chime');
      setStars(detail);
    }
    if (event === 'arrive') {
      const next = finishDraw(now.current, item.id);
      store(next);
      setView('end');
      playSfx?.('levelup-big');
      world.current.party();
      if (item.kind === 'own') say(PRAISE[next.trips % PRAISE.length]);
      else say(...nameOf(item), PRAISE[next.trips % PRAISE.length]);
      onGameEvent?.(GAME, 'answer_correct', { firstAttempt: true, correct: true });
      if (next.trips % 2 === 0) {
        onGameEvent?.(GAME, 'level_completed', { level: next.trips });
        onCelebrate?.('Great driving!', 1, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, `road-${next.trips}`) });
      }
    }
  };
  return {
    save,
    item,
    view,
    stars,
    own,
    scene: `${id}-${turn}-${view}`,
    on,
    open,
    next: () => open(id === 'own' ? 'own' : nextUp(now.current, playerId, little)),
    again() {
      say(SAY.again);
      drive();
    },
    go() {
      if (!own) return;
      stop();
      playSfx?.('success');
      say(SAY.drive);
      drive();
    },
    rub() {
      playSfx?.('whoosh');
      store({ ...now.current, own: [] });
      open('own');
    },
    ask() {
      if (view === 'free') say(SAY.free);
      else if (view === 'drive') say(SAY.drive);
      else say(...nameOf(item), view === 'draw' ? SAY.draw : null);
    },
    wear(car) {
      playSfx?.('success');
      store({ ...now.current, car });
      world.current.wear(car);
    },
    then,
  };
}
