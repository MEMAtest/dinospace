import { useEffect, useRef, useState, useMemo } from 'react';
import {
  rounds,
  readProgress,
  saveProgress,
  initial,
  advance,
  checkNumber,
  readPick,
  savePick,
  shortcut,
} from './makeTen.js';
import { mathsModel } from './mathsModel.js';
import { crossedToys, sweepToys } from './subtractionSweep.js';
import ToyStage from '../shared/ToyStage.jsx';
import MissionFlow from './MissionFlow.jsx';
import './makeTen.css';

export default function MakeTen(props) {
  return <PlanetGame key={props.playerId} {...props} />;
}

function PlanetGame({ onPhaseChange, playerId, playSfx, soundOn, onToggleSound, speak, cancelNarration }) {
  const [stored] = useState(() => readProgress(playerId));
  const [progress, setProgress] = useState(stored ?? initial);
  const [slots, setSlots] = useState(() => readPick(playerId, stored));
  const [failed, setFailed] = useState(!stored);
  const [wrong, setWrong] = useState(false);
  const [speechDone, setSpeechDone] = useState(true);
  const [hint, setHint] = useState(false);
  const drag = useRef(null),
    selection = useRef(slots);
  const { round, solved, best } = progress;
  const finished = round === rounds.length;
  const [known, options] = rounds[round] ?? rounds[0];
  const shown = useMemo(() => (solved ? shortcut(known, 10 - known) : slots), [slots, solved, known]);
  const count = shown.length,
    total = known + count,
    extra = Math.max(0, total - 10);
  const model = useMemo(
    () => () => mathsModel(known, count, hint, solved, finished, shown),
    [known, count, hint, solved, finished, shown],
  );
  const previous = round && rounds[round - 1][0];
  const previousExample = previous
    ? { prompt: 'You filled every ring!', explanation: previous + ' + ' + (10 - previous) + ' = 10' }
    : null;
  useEffect(() => {
    onPhaseChange?.(finished && !failed ? 'finish' : 'play');
  }, [onPhaseChange, finished, failed]);

  function sound(value) {
    if (soundOn) speak?.(String(value), { premium: false, segments: [String(value)] });
  }
  function persist(next) {
    setProgress(next);
    const ok = saveProgress(playerId, next);
    setFailed(!ok);
    if (ok) savePick(playerId, next.round, []);
  }
  function check(value) {
    const result = checkNumber(progress, value);
    if (result === progress) {
      setWrong(true);
      if (soundOn) playSfx?.('wrong');
      return;
    }
    drag.current = null;
    persist(result);
    if (soundOn) playSfx?.('success');
    setSpeechDone(!soundOn || !speak);
    if (soundOn) speak?.('10', { premium: false, segments: ['10'], onPlaybackEnd: () => setSpeechDone(true) });
  }
  function update(next, direct = true) {
    if (solved || finished || next === selection.current) return;
    setWrong(false);
    setHint(false);
    selection.current = next;
    setSlots(next);
    if (direct && known + next.length === 10) {
      check(next.length);
      return;
    }
    // A later draft write must not mask an unsaved round transition.
    if (!failed) setFailed(!savePick(playerId, round, next));
    if (soundOn) playSfx?.('tap');
    if (direct) sound(known + next.length);
  }
  function nextRound() {
    if (failed) return;
    cancelNarration?.();
    drag.current = null;
    selection.current = [];
    setSlots([]);
    setWrong(false);
    setHint(false);
    persist(advance(progress));
  }
  function select(indices, returning) {
    const current = selection.current;
    if (current.length > 10 - known && returning) {
      update(current.slice(0, -1));
      return;
    }
    update(sweepToys(current, indices, returning, 10 - known, known));
  }
  function start(e) {
    if (solved || !e.isPrimary || e.button !== 0 || drag.current) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const index = Number(e.target.closest('[data-slot]')?.dataset.slot);
    if (!Number.isInteger(index)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cols = getComputedStyle(e.currentTarget).gridTemplateColumns.split(' ').length;
    const returning = selection.current.includes(index);
    drag.current = { id: e.pointerId, bounds, cols, returning, point: { x: e.clientX, y: e.clientY } };
    select([index], returning);
  }
  function move(e) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId || solved) return;
    const point = { x: e.clientX, y: e.clientY };
    const hits = crossedToys(g.point, point, g.bounds, g.cols, 10 / g.cols, 10);
    g.point = point;
    if (hits.length) select(hits, g.returning);
  }
  function end(e) {
    if (drag.current?.id === e.pointerId) drag.current = null;
  }
  const message = solved
    ? 'Ten planets!'
    : wrong
      ? 'Try a ' + (extra ? 'smaller' : 'bigger') + ' number.'
      : hint
        ? 'Count the glowing rings.'
        : extra
          ? 'Too many. Undo or pick a smaller number.'
          : total === 10
            ? 'Check your answer.'
            : 'Tap or slide across the empty rings.';
  return (
    <section className="mt-game" data-board-focus="" data-round={round + 1}>
      <header>
        <h1>Make 10</h1>
        {previousExample && !finished && !solved && (
          <MissionFlow key={round} locked={false} previous={previousExample} cancel={cancelNarration} />
        )}
        <button type="button" aria-label={soundOn ? 'Mute sounds' : 'Turn on sounds'} onClick={onToggleSound}>
          {soundOn ? '🔊' : '🔇'}
        </button>
      </header>
      <div className="mt-progress" aria-label={round + Number(solved) + ' of 6 completed'}>
        {rounds.map((_, i) => (
          <b key={i} data-now={i === round} data-earned={i < round + Number(solved)}>
            {i < round + Number(solved) ? '★' : i + 1}
          </b>
        ))}
      </div>
      <div className="mt-stage" data-extra={extra > 0}>
        <ToyStage
          name="maths"
          model={model}
          label={finished ? 'Six gold stars' : known + ' purple planets and ' + count + ' blue planets.'}
        />
        {finished ? (
          <div className="mt-flat" aria-hidden="true">
            🏆
          </div>
        ) : (
          <>
            <div
              className="planet-slots"
              onPointerDown={start}
              onPointerMove={move}
              onPointerCancel={end}
              onPointerUp={end}
              onLostPointerCapture={end}
              onContextMenu={(e) => e.preventDefault()}
            >
              {Array.from({ length: 10 }, (_, i) => {
                const fixed = i < known,
                  selected = shown.includes(i),
                  kind = fixed ? 'purple' : selected ? 'blue' : 'empty';
                return (
                  <button
                    key={i}
                    data-slot={i}
                    data-kind={kind}
                    aria-pressed={selected}
                    disabled={fixed || solved}
                    type="button"
                    aria-label={
                      'Ring ' +
                      (i + 1) +
                      ', ' +
                      (fixed ? 'purple planet' : selected ? 'remove blue planet' : 'add planet')
                    }
                    onClick={(e) => {
                      if (!e.detail) select([i], selected);
                    }}
                  >
                    <i aria-hidden="true" data-hint={hint} />
                    {!fixed && !selected && <b aria-hidden="true">+</b>}
                  </button>
                );
              })}
            </div>
            {!!extra && (
              <div className="mt-extra" aria-label={extra + ' extra planets'}>
                {Array.from({ length: extra }, (_, i) => (
                  <b key={i} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <div className="mt-controls">
        {finished ? (
          <>
            <h2>Six stars earned!</h2>
            <p>Best score · {best} of 6</p>
          </>
        ) : (
          <>
            <div className="mt-sum">
              <strong className="mt-question">
                {known} + {count || '?'} = {count ? total : 10}
              </strong>
              <strong>
                Now <span data-mt-total>{total}</span>
              </strong>
            </div>
            <p role="status">{message}</p>
            {!solved && (
              <div className="mt-answers">
                {options.map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === count}
                    type="button"
                    onClick={() => update(shortcut(known, n), false)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <div className="mt-actions">
          {!finished && !solved && (
            <>
              <button disabled={!count} type="button" onClick={() => update(slots.slice(0, -1))}>
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  setHint(true);
                  setWrong(false);
                }}
              >
                Hint
              </button>
              <button type="button" className="mt-go" disabled={!count} onClick={() => check(count)}>
                Check answer
              </button>
            </>
          )}
          {(solved || finished) && (
            <button type="button" className="mt-go" disabled={failed} onClick={nextRound}>
              {finished ? 'Play again' : round === 5 ? 'See rewards' : 'Next →'}
            </button>
          )}
          {!finished && !failed && solved && (
            <MissionFlow
              key={round}
              locked={solved}
              last={round === 5}
              previous={previousExample}
              next={nextRound}
              speechDone={speechDone || !soundOn}
              cancel={cancelNarration}
            />
          )}
        </div>
        {failed && (
          <button
            type="button"
            onClick={() => {
              if (solved || finished) persist(progress);
              else setFailed(!saveProgress(playerId, progress) || !savePick(playerId, round, slots));
            }}
          >
            Progress not saved. Try again
          </button>
        )}
      </div>
    </section>
  );
}
