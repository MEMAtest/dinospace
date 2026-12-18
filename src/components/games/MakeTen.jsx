import { useEffect, useMemo, useState } from 'react';
import { rounds, readProgress, saveProgress, initial, advance, checkNumber } from './makeTen.js';
import { mathsModel } from './mathsModel.js';
import ToyStage from '../shared/ToyStage.jsx';
import './makeTen.css';

export default function MakeTen({ onPhaseChange, playerId, playSfx, soundOn, onToggleSound }) {
  const [stored] = useState(() => readProgress(playerId));
  const [progress, setProgress] = useState(stored ?? initial);
  const [failed, setFailed] = useState(!stored);
  const [guess, setGuess] = useState(() => {
    if (!stored || stored.solved) return null;
    try {
      const draft = JSON.parse(localStorage.getItem('make10_pick:'+playerId));
      return stored.round===draft?.round && rounds[stored.round]?.[1].includes(draft.guess) ? draft.guess : null;
    } catch { return null; }
  });
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(false);
  const { round, solved, best } = progress;
  const finished = round === rounds.length;
  useEffect(()=>{ onPhaseChange?.(finished && !failed ? 'finish':'play'); },[onPhaseChange,finished,failed]);
  const [known, options] = rounds[round] ?? rounds[0];
  useEffect(() => {
    if (!stored) return;
    try {
      if (guess===null || solved) localStorage.removeItem('make10_pick:'+playerId);
      else localStorage.setItem('make10_pick:'+playerId,JSON.stringify({round,guess}));
    } catch { /* Checked answers still use the separate progress record. */ }
  },[stored,playerId,round,guess,solved]);
  const choice = solved ? 10 - known : guess;
  const total = known + (choice ?? 0);
  const model = useMemo(
    () => () => mathsModel(known, choice, hint, solved, finished),
    [known, choice, hint, solved, finished],
  );
  const persist = (next) => {
    setProgress(next);
    setFailed(!saveProgress(playerId, next));
  };
  function check() {
    const next = checkNumber(progress, guess);
    if (next === progress) {
      setWrong(true);
      return;
    }
    persist(next);
    if (soundOn) playSfx?.('success');
  }
  function nextRound() {
    setGuess(null);
    setWrong(false);
    setHint(false);
    persist(advance(progress));
  }
  const equation = known + ' + ' + (solved ? choice : '?') + ' = 10';
  const message = solved
    ? 'You made 10!'
    : wrong
      ? known + ' + ' + guess + ' = ' + total + '. Try a ' + (total > 10 ? 'smaller' : 'bigger') + ' number.'
      : hint
        ? 'Count the empty rings.'
        : guess === null
          ? 'Pick the missing number.'
          : 'Check your answer.';
  return (
    <section className="mt-game" data-board-focus="" data-round={round + 1}>
      <header>
        <h1>Maths Missions</h1>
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
      <div className="mt-stage">
        <ToyStage
          name="maths"
          model={model}
          label={
            finished
              ? 'Six gold stars'
              : known +
                ' purple counters and ' +
                (choice ?? 0) +
                ' blue counters. ' +
                Math.max(0, 10 - total) +
                ' empty spaces.' +
                (total > 10 ? ' ' + (total - 10) + ' extra.' : '')
          }
        />
        <div className="mt-flat" data-hint={hint} aria-hidden="true">
          {finished
            ? '🏆'
            : Array.from({ length: 10 }, (_, i) => (
                <b key={i} data-type={i < known ? 'purple' : i < total ? 'blue' : 'empty'} />
              ))}
          {!finished && total > 10 && (
            <div className="mt-extra">
              {Array.from({ length: total - 10 }, (_, i) => (
                <b key={i} data-type="blue" />
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="mt-controls">
        <h2>{finished ? 'Six stars earned!' : 'Make 10'}</h2>
        {finished ? (
          <p>Best score · {best} of 6</p>
        ) : (
          <>
            <strong className="mt-question">{equation}</strong>
            <p role="status">{message}</p>
            <div className="mt-answers">
              {options.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={choice === n}
                  disabled={solved}
                  onClick={() => {
                    setGuess(n);
                    setWrong(false);
                    setHint(false);
                    if (soundOn) playSfx?.('click');
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="mt-actions">
          {solved || finished ? (
            <button className="mt-go" type="button" onClick={nextRound}>
              {finished ? 'Play again' : round === 5 ? 'See rewards' : 'Next →'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setHint(true);
                  setWrong(false);
                  setGuess(null);
                }}
              >
                💡 Hint
              </button>
              <button className="mt-go" type="button" disabled={guess === null} onClick={check}>
                Check answer
              </button>
            </>
          )}
        </div>
        {failed && (
          <button type="button" onClick={() => persist(progress)}>
            Progress not saved. Try again
          </button>
        )}
      </div>
    </section>
  );
}
