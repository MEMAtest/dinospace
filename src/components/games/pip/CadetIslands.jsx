// Pip's islands: every mission charges a machine, and three batteries wake it up. Here he can see them all.
import { useEffect, useRef, useState } from 'react';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { apart } from './boxes.js';
import { Icon } from './cadetIcons.jsx';
import { Top } from './CadetTop.jsx';
import { EACH, ISLES, nextIsle, runs } from './pipPlan.js';
import { ASLEEP, AWAKE, SAY, TITLES } from './pipWords.js';
import { SPOTS, createPipWorld } from './pipWorld.js';
import './codeCadets.css';

const MAZE = ISLES.length;
const shut = (pip, i) => i < MAZE && pip.won[i] === 0 && i !== nextIsle(pip);

export default function CadetIslands({ pip, wake, talk, playSfx, onHat, onMaze, onDone, onBack, soundOn, onSound }) {
  const host = useRef(null),
    world = useRef(null),
    pipRef = useRef(pip),
    callsRef = useRef({ talk, playSfx });
  const [ready, setReady] = useState(false),
    [spots, setSpots] = useState([]),
    [bot, setBot] = useState(null),
    [awake, setAwake] = useState(wake === null);
  useEffect(() => {
    pipRef.current = pip;
    callsRef.current = { talk, playSfx };
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'pi-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createPipWorld(canvas, { reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) });
    } catch (error) {
      console.warn('The islands need 3D pictures', error);
      canvas.remove();
      return undefined;
    }
    canvas.pip = made;
    world.current = made;
    const now = pipRef.current;
    made.all({
      // A machine that is about to wake still looks one battery short.
      lit: now.won.map((n, i) => Math.min(EACH, i === wake ? n - 1 : n)),
      shut: now.won.map((_, i) => shut(now, i)),
      wait: wake ?? nextIsle(now),
    });
    made.wear(now.hat);
    made.under({ left: 0.02, right: 0.02, top: 0.02, bottom: 0.03 });
    queueMicrotask(() => setReady(true));
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.pip;
      canvas.remove();
    };
  }, [wake]);

  useEffect(() => {
    if (!ready) return undefined;
    const { talk: t, playSfx: sfx } = callsRef.current;
    if (wake === null) {
      t.say(SAY.hello);
      return t.stop;
    }
    // The machine starts once the picture is still.
    t.soon(1400, () => {
      world.current?.lit(wake, EACH);
      world.current?.start(wake);
      world.current?.cheer(3);
      callsRef.current.playSfx?.('levelup-big');
      callsRef.current.talk.say(AWAKE[wake], SAY.hat);
      setAwake(true);
    });
    sfx?.('whoosh');
    return t.stop;
  }, [ready, wake]);

  useEffect(() => {
    if (!ready) return undefined;
    let was = '';
    const timer = setInterval(() => {
      const w = world.current;
      if (!w?.settled()) return;
      const list = apart(SPOTS.map((id, i) => ({ id, i, ...w.where(i) }))),
        at = w.bot(),
        now = [...list, at].map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`).join();
      if (now !== was) {
        setSpots(list);
        setBot(at);
      }
      was = now;
    }, 150);
    return () => clearInterval(timer);
  }, [ready]);

  const touch = (i) => {
    if (i === MAZE) {
      onMaze();
    } else if (shut(pip, i)) {
      playSfx?.('wrong');
      talk.say(SAY.closed);
    } else if (runs(pip, i)) {
      playSfx?.('whee');
      world.current?.party(i);
    } else {
      playSfx?.('tap');
      talk.say(ASLEEP[i]);
    }
  };
  const steady = useSteadyTaps(`islands-${awake}`, 600, true);
  return (
    <div className="cc-islands" {...steady}>
      <Top title="My islands" onBack={onBack} soundOn={soundOn} onSound={onSound} />
      <main ref={host} className="cc-sea" aria-label="Pip’s islands">
        {spots.map(({ id, i, x, y, w, h }) => (
          <button
            key={id}
            type="button"
            className="pi-isle"
            data-shut={shut(pip, i) || undefined}
            style={{ left: x, top: y, width: w, height: h }}
            onClick={() => touch(i)}
            aria-label={TITLES[i]}
          />
        ))}
        {bot && spots.length > 0 && pip.won.some((n) => n >= EACH) && (
          <button
            type="button"
            className="pi-hat"
            style={{ left: bot.x, top: bot.y }}
            aria-label="Another hat for Pip"
            onClick={() => {
              playSfx?.('pop');
              world.current?.wear(onHat());
              world.current?.cheer(0.9);
            }}
          />
        )}
        {wake !== null && awake && (
          <button type="button" className="cc-next-go cc-sea-go" data-keep-going="round" onClick={onDone} aria-label="Go on">
            <Icon name="next" />
          </button>
        )}
      </main>
    </div>
  );
}
