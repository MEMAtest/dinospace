import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2 } from 'lucide-react';
import { keepVoices } from '../../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import HandHint from '../../../little/HandHint.jsx';
import { useTalk } from '../../dinos/useTalk.js';
import { ROUNDS, planTrick, readShow, saveShow, trickDone, trickOf } from './showPlan.js';
import { FACE, SHOW_LINES, TRICK_PIC } from './showWords.js';
import { createShowWorld } from './showWorld.js';
import './memoryShow.css';

const EARLY = 600; // a finger that is still on the cards does not ring the bell

// One trick on the stage. `onNext()`: back to the cards.
export default function MemoryShow({ playerId, little, soundOn, playSfx, onCelebrate, onGameEvent, onRound, onNext }) {
  const host = useRef(null),
    world = useRef(null),
    mark = useRef(null),
    hear = useRef(null),
    finger = useRef(null),
    began = useRef(0),
    misses = useRef(0),
    lost = useRef(0);
  const [plan] = useState(() => {
      const show = readShow(playerId),
        kind = trickOf(show.n);
      return { show, ...planTrick(kind, { little, level: show.level, seed: show.n * 7919 + (little ? 11 : 5) }) };
    }),
    [ready, setReady] = useState(false),
    [done, setDone] = useState(false),
    [hint, setHint] = useState(0),
    [touches, setTouches] = useState(0),
    [phase, setPhase] = useState(''),
    [who, setWho] = useState(null);
  const talk = useTalk(soundOn),
    { say } = talk;
  useEffect(() => keepVoices(SHOW_LINES), []);

  // What the stage has to tell.
  useEffect(() => {
    hear.current = (name, what) => {
      if (name === 'sfx') playSfx?.(what);
      if (name === 'say') say(...what);
      if (name === 'missed') {
        misses.current += 1;
        say(what);
        onGameEvent?.('memory', 'answer_incorrect', { correct: false, masteryEligible: false });
      }
      if (name !== 'finished') return;
      saveShow(playerId, trickDone(plan.show, misses.current));
      setDone(true);
      onRound?.(ROUNDS);
      playSfx?.('levelup-big');
      world.current?.party();
      say(what.line);
      onGameEvent?.('memory', 'answer_correct', {
        correct: true,
        item: `show-${plan.kind}`,
        firstAttempt: !misses.current,
        masteryEligible: false,
      });
      onCelebrate?.('What a memory!', 1, 0, 'memory', {
        quiet: true,
        rewardToken: rewardClaimToken('memory', `show-${plan.show.n}`),
      });
    };
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'ms-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createShowWorld(canvas, {
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        on: (name, what) => hear.current?.(name, what),
        onLost: () => onNext(),
      });
    } catch (error) {
      // Without 3D pictures there are still the cards.
      console.warn('The memory show needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(onNext);
      return undefined;
    }
    canvas.show = made;
    world.current = made;
    began.current = performance.now();
    const [line] = made.begin(plan.kind, plan);
    queueMicrotask(() => {
      setReady(true);
      say(line);
    });
    return () => {
      world.current = null;
      made.dispose();
      delete canvas.show;
      canvas.remove();
    };
    // One stage for one trick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);

  // Where the hand would point, and how far he has come.
  useEffect(() => {
    if (!ready || done) return undefined;
    const timer = setInterval(() => {
      const w = world.current;
      if (!w) return;
      const [one] = w.targets(),
        now = w.state();
      if (mark.current) {
        mark.current.hidden = !one;
        if (one) Object.assign(mark.current.style, { left: `${one.x}px`, top: `${one.y}px` });
      }
      setPhase(`${now.phase}${now.round}`);
      setWho(now.who ?? null);
      onRound?.(now.round);
    }, 100);
    return () => clearInterval(timer);
  }, [done, onRound, ready]);
  // First he hears it once more, and then a hand shows him where. It never does it for him.
  const [was, setWas] = useState('');
  if (was !== phase) {
    setWas(phase);
    // Once he has heard the song again, the hand is next, and not the song for ever.
    if (![phase, was].some((one) => one.startsWith('again'))) setHint(0);
  }
  const again = useCallback(() => {
    const [line] = world.current?.ask() ?? [];
    if (line) say(line);
  }, [say]);
  const waits = ready && !done && /^(bell|ask)/.test(phase);
  useEffect(() => {
    if (!waits || hint > 1) return undefined;
    const timer = setTimeout(
      () => {
        // In the middle of his song it does not start again: then only the hand helps.
        if (hint === 0 && !world.current?.state().done) again();
        setHint((n) => n + 1);
      },
      hint ? (little ? 5000 : 8000) : little ? 7000 : 10000,
    );
    return () => clearTimeout(timer);
  }, [again, hint, little, touches, waits]);

  const used = () => {
    setHint(0);
    setTouches((n) => n + 1);
  };
  const fingers = useMemo(() => {
    const lift = (event) => {
      if (finger.current === event.pointerId) finger.current = null;
    };
    return {
      onPointerDown(event) {
        if (event.button || finger.current !== null || event.target.closest('button')) return;
        if (performance.now() - began.current < EARLY) return;
        finger.current = event.pointerId;
        const box = event.currentTarget.getBoundingClientRect();
        if (world.current?.down(event.clientX - box.left, event.clientY - box.top)) {
          lost.current = 0;
          setHint(0);
          setTouches((n) => n + 1);
          return;
        }
        // He touches something that does nothing: soon the hand shows him the right place.
        if (!/^(bell|ask)/.test(world.current?.state().phase)) return;
        lost.current += 1;
        if (lost.current < 3) return;
        lost.current = 0;
        setHint(2);
      },
      onPointerUp: lift,
      onPointerCancel: lift,
      onPointerLeave: lift,
    };
  }, []);

  return (
    <div
      ref={host}
      className="ms-stage"
      tabIndex={0}
      data-trick={plan.kind}
      data-phase={phase}
      aria-label="The memory show"
      {...fingers}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key) || event.repeat) return;
        event.preventDefault();
        used();
        world.current?.step();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <i ref={mark} className="ms-mark" aria-hidden="true" />
      {!done && (
        <button
          type="button"
          className="ms-hear"
          aria-label="Hear it again"
          disabled={!waits}
          onClick={() => {
            used();
            again();
          }}
        >
          <i aria-hidden="true">{FACE[who] ?? TRICK_PIC[plan.kind]}</i>
          <Volume2 aria-hidden="true" />
        </button>
      )}
      {!soundOn && <p className="ms-words">{talk.words}</p>}
      {done && (
        <div className="mm-end">
          <button type="button" className="ob-next" data-keep-going="" aria-label="Next cards" onClick={onNext}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
      <HandHint show={waits && hint > 1} mode="tap" from={() => (mark.current?.hidden ? null : mark.current)} />
    </div>
  );
}
