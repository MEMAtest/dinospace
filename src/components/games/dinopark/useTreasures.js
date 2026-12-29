import { useCallback, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { CANNOT, DO_IT, SAY, WHO_CAN } from './parkSay.js';
import { TREASURE_IDS, canDo, treasureOf, whoCan } from './treasureList.js';

const GAME = 'dinopark';

// A treasure when he rides about. `step`: who (which dinosaur can?), gone (that one is lost today), do (his turn), chest (tap it), won (what it was).
// Nothing happens by itself: he chooses, he taps, and he may ride away at any time.
export function useTreasures({ little, world, now, store, lost, saddle, say, playSfx, draw, onCelebrate, soon }) {
  const [one, setOne] = useState(null),
    live = useRef(null);
  const put = useCallback((next) => {
    live.current = next;
    setOne(next);
  }, []);
  const clear = useCallback(() => put(null), [put]);
  const meet = useCallback(
    (id) => {
      const { gift } = treasureOf(id);
      if (canDo(gift, now.current.ride)) {
        put({ id, gift, step: 'do', wrong: [] });
        say(DO_IT[gift]);
        return;
      }
      const choices = whoCan(gift, { lost: lost(), little });
      if (!choices) {
        // He sees who it would be: the one that is lost.
        draw([`dino:${lost()}`]);
        put({ id, gift, step: 'gone', choices: [lost()], wrong: [] });
        say(SAY.gone);
        return;
      }
      draw(choices.map((each) => `dino:${each}`));
      put({ id, gift, step: 'who', choices, wrong: [], right: choices.find((each) => canDo(gift, each)) });
      say(WHO_CAN[gift]);
    },
    [draw, little, lost, now, put, say],
  );
  const ask = useCallback(() => {
    const at = live.current;
    if (!at) return false;
    if (at.step === 'who') say(WHO_CAN[at.gift]);
    if (at.step === 'do') say(DO_IT[at.gift]);
    if (at.step === 'chest') say(SAY.chest);
    if (at.step === 'gone') say(SAY.gone);
    return at.step !== 'won';
  }, [say]);
  // One of the pictures: can that dinosaur do it?
  const choose = useCallback(
    (dino) => {
      const at = live.current;
      if (at?.step !== 'who' || at.wrong.includes(dino)) return;
      if (!canDo(at.gift, dino)) {
        playSfx?.('oops');
        put({ ...at, wrong: [...at.wrong, dino] });
        say(CANNOT[at.gift]);
        return;
      }
      saddle(dino);
      playSfx?.('roar');
      put({ ...at, step: 'do', wrong: [] });
      say(DO_IT[at.gift]);
    },
    [playSfx, put, saddle, say],
  );
  const tap = useCallback(() => {
    const at = live.current;
    if (!at || !['do', 'chest'].includes(at.step)) return;
    const did = world.current.work(at.id);
    if (did === 'more') playSfx?.(at.gift === 'smash' ? 'boom' : 'boing');
    if (did === 'chest') playSfx?.('pop');
    if (did !== 'open') return;
    const { treasures } = now.current,
      { prize, line } = treasureOf(at.id),
      all = treasures.includes(at.id) ? treasures : [...treasures, at.id];
    store({ ...now.current, treasures: all });
    draw([`prize:${prize}`]);
    playSfx?.('levelup-big');
    put({ ...at, step: 'won', prize });
    say(line);
    onCelebrate?.('Treasure!', 1, 0, GAME, { quiet: true, rewardToken: rewardClaimToken(GAME, `treasure-${at.id}`) });
    if (all.length === TREASURE_IDS.length) {
      say(line, { wait: 0.6 }, SAY.allChests);
      for (const ms of [2600, 3700, 4800]) soon(ms, () => world.current?.party());
    }
    soon(5200, () => {
      if (live.current?.id === at.id && live.current.step === 'won') put(null);
    });
  }, [draw, now, onCelebrate, playSfx, put, say, soon, store, world]);
  // What the world tells: he is near one, the chest has come out, or he has gone away.
  const event = useCallback(
    (name, id) => {
      if (name === 'treasure') meet(id);
      if (name === 'chest') {
        put({ id, gift: treasureOf(id).gift, step: 'chest', wrong: [] });
        say(SAY.chest);
      }
      if (name === 'left' && live.current?.id === id && live.current.step !== 'won') put(null);
    },
    [meet, put, say],
  );
  // He took another dinosaur from the row of all of them.
  const again = useCallback(() => {
    const at = live.current;
    if (!at || !['who', 'do'].includes(at.step)) return false;
    if (at.step === 'do' && canDo(at.gift, now.current.ride)) return false;
    meet(at.id);
    return true;
  }, [meet, now]);
  return { one, clear, ask, choose, tap, event, again };
}
