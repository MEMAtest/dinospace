// One mission: the robot's world on the left, "My code" on the right and the commands underneath.
import { useEffect, useRef, useState } from 'react';
import HandHint from '../../little/HandHint.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import CadetBar from './CadetBar.jsx';
import CadetPanel from './CadetPanel.jsx';
import { Icon } from './cadetIcons.jsx';
import { bubbleSpot } from './cadetBubble.js';
import { createCadetPlay, ideaLines } from './cadetPlay.js';
import { placeOf } from './cadetThemes.js';
import { useCadetWorld } from './useCadetWorld.js';
import './cadetPlay.css';

const BUBBLE = 250;

// `job`: { id, mission, program, isle }. `hooks` hear what happens.
export default function CadetPlay({ job, little, talk, playSfx, result, onNext, hooks }) {
  const root = useRef(null),
    host = useRef(null),
    play = useRef(null),
    hooksRef = useRef(null);
  const { world, broken } = useCadetWorld(host);
  const [ui, setUi] = useState(null),
    [nudge, setNudge] = useState(false),
    [spot, setSpot] = useState(null),
    [touches, setTouches] = useState(0);
  const { mission } = job,
    gated = Number.isInteger(mission.board.gate),
    idea = ideaLines(mission).words;
  useEffect(() => {
    hooksRef.current = { ...hooks, playSfx };
  });
  const { say, soon, stop } = talk;

  useEffect(() => {
    if (!world) return undefined;
    // The world is laid once for each mission; what is worn and driven is kept with it.
    const shown = {
      ...world,
      lay: (one) => world.lay(one, { place: placeOf(job.isle), blocks: job.blocks, hat: job.hat, machine: job.machine }),
    };
    const made = createCadetPlay({
      mission,
      program: job.program,
      world: shown,
      talk: { say, soon, stop },
      sfx: (name) => hooksRef.current.playSfx?.(name),
      show: setUi,
      onChange: (program) => hooksRef.current.onChange?.(program),
      onWon: (how) => hooksRef.current.onWon?.(how),
      onWrong: () => hooksRef.current.onWrong?.(),
    });
    play.current = made;
    made.start();
    return () => {
      play.current = null;
      stop();
    };
  }, [world, job, mission, say, soon, stop]);

  // Where the words go: over the thing that stopped him, or over him.
  const bubble = ui?.bubble ?? null;
  useEffect(() => {
    if (!world || !bubble) return undefined;
    const place = () => {
      const box = host.current?.getBoundingClientRect(),
        words = root.current?.querySelector('.cc-bubble');
      if (!box || !world.project(bubble.from)) return;
      // A square with what stands on it, as a box on the screen.
      const around = (cell) => {
        const low = world.project(cell, 0),
          high = world.project(cell, 1.7),
          wide = Math.abs(low.y - high.y) * 0.42;
        return { x0: low.x - wide, x1: low.x + wide, y0: high.y, y1: low.y + 10 };
      };
      const robot = around(bubble.from),
        thing = bubble.off ? robot : around(bubble.cell),
        low = world.project(bubble.cell, 0.7),
        size = { w: BUBBLE, h: words?.offsetHeight || 50 },
        next = bubbleSpot({ robot, thing, size, room: { w: box.width, h: box.height } }),
        mark = bubble.cell === bubble.from && !bubble.off ? null : { x: low.x + 14, y: low.y - 8 };
      setSpot((was) =>
        was && Math.abs(was.x - next.x) < 2 && Math.abs(was.y - next.y) < 2 && was.at === next.at ? was : { ...next, mark },
      );
    };
    const frame = requestAnimationFrame(place),
      timer = setInterval(place, 250);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, [world, bubble]);

  // If he waits a while, a hand shows one thing that he can do. It never does it for him.
  const idle = ui && (ui.status === 'edit' || ui.status === 'stopped') && !ui.hint,
    slips = ui?.slips ?? 0;
  useEffect(() => {
    if (!idle) return undefined;
    const timer = setTimeout(
      () => {
        if (!document.querySelector('[role="dialog"][aria-modal="true"]')) play.current?.point();
      },
      slips >= 2 ? 5000 : little ? 10000 : 18000,
    );
    return () => clearTimeout(timer);
  }, [idle, slips, little, touches]);

  const touched = () => {
    setNudge(false);
    play.current?.quiet();
    setTouches((n) => n + 1);
  };
  const steady = useSteadyTaps(`${job.id}-${result ? 'won' : 'on'}`, 600, true);
  // Buttons call the game through this, so that the screen never reads it while it is drawn.
  const act = {
    press: (command) => play.current?.press(command),
    box: () => play.current?.box(),
    repeat: (i, by) => play.current?.repeat(i, by),
    select: (place) => play.current?.select(place),
    remove: () => play.current?.remove(),
    undo: () => play.current?.undo(),
    run: () => play.current?.run(),
    step: () => play.current?.step(),
    help: () => play.current?.help(),
  };

  // What the pointing hand should be over.
  const hint = ui?.hint ?? null,
    card = hint?.card ? `[data-card="${hint.card.join('-')}"]` : null,
    key = (name) => `[data-key="${name}"]`;
  let pointing = card;
  if (hint?.key === 'plus' || hint?.key === 'minus') pointing = key(`${hint.key}-${hint.card[0]}`);
  else if (hint?.key === 'delete') pointing = ui.pick ? key('delete') : card;
  else if (hint?.key) pointing = key(hint.key);

  return (
    <div
      ref={root}
      className="cc-play"
      data-little={little || undefined}
      onPointerDownCapture={(event) => {
        steady.onPointerDownCapture(event);
        if (event.target.closest('button') && !event.target.closest('[data-key="hint"]')) touched();
      }}
      onClickCapture={steady.onClickCapture}
    >
      <main ref={host} className="cc-world" aria-label="Pip’s world">
        {broken && (
          <p className="cc-broken" role="alert">
            Pip’s world cannot be drawn just now. Go back and try again.
          </p>
        )}
        {bubble && spot && !result && (
          <>
            {spot.mark && !bubble.off && (
              <i className="cc-mark" style={{ left: spot.mark.x, top: spot.mark.y }} aria-hidden="true">
                !
              </i>
            )}
            <p
              className="cc-bubble"
              data-at={spot.at}
              style={{ left: spot.x, top: spot.y, '--tail': `${spot.tail}px` }}
              role="status"
            >
              {bubble.text}
            </p>
          </>
        )}
        {result && (
          <div
            className="cc-won"
            // Never over him; and with a machine at the back, beside him and not over that either.
            data-top={(!gated && mission.board.goal >= (mission.board.w * mission.board.h) / 2) || undefined}
            data-side={gated ? (mission.board.goal % mission.board.w < mission.board.w / 2 ? 'right' : 'left') : undefined}
            role="status"
          >
            <div>
              <h2>{result.title}</h2>
              {result.isle !== null && (
                <p className="cc-cells" aria-label={`${result.total} of 3 batteries`}>
                  {[0, 1, 2].map((n) => (
                    <i key={n} data-on={n < result.total || undefined} data-new={n === result.total - 1 || undefined} />
                  ))}
                </p>
              )}
            </div>
            <button type="button" className="cc-next-go" data-keep-going="round" onClick={onNext} aria-label="Go on">
              <Icon name="next" />
            </button>
          </div>
        )}
      </main>
      {ui ? (
        <>
          <CadetPanel
            ui={ui}
            mission={mission}
            idea={idea}
            play={act}
            onAsk={() => play.current?.ask()}
            onReplace={() => {
              playSfx?.('pop');
              setNudge(true);
            }}
          />
          <CadetBar ui={ui} mission={mission} play={act} nudge={nudge} />
        </>
      ) : null}
      <HandHint show={Boolean(pointing && !result)} mode="tap" from={() => root.current?.querySelector(pointing)} />
    </div>
  );
}
