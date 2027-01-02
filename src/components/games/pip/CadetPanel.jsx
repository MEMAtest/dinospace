import { Fragment, useSyncExternalStore } from 'react';
// "My code": the cards from Start to Finish, and the buttons that work on them.
import { WORDS, isBox, samePlace, moveCount } from './cadetProgram.js';
import { Icon } from './cadetIcons.jsx';

function Card({ place, command, ui, onSelect, inside }) {
  const done = ui.checked.some((one) => samePlace(one, place)),
    bad = samePlace(ui.bad, place),
    lit = samePlace(ui.lit, place);
  return (
    <button
      type="button"
      className="cc-card"
      data-card={place.join('-')}
      data-in={inside || undefined}
      data-lit={lit || undefined}
      data-bad={bad || undefined}
      aria-pressed={samePlace(ui.pick, place)}
      onClick={() => onSelect(place)}
      aria-label={`${WORDS[command]}${bad ? ', change this one' : ''}`}
    >
      <Icon name={command} />
      <span>{WORDS[command]}</span>
      {bad ? <Icon name="warn" /> : done && !lit ? <i className="cc-done">{<Icon name="tick" />}</i> : null}
    </button>
  );
}

function Box({ card, i, ui, play }) {
  const bad = samePlace(ui.bad, [i]),
    waiting = ui.open === i;
  return (
    <div
      className="cc-box"
      data-card={i}
      data-bad={bad || undefined}
      data-open={waiting || undefined}
      data-picked={samePlace(ui.pick, [i]) || undefined}
    >
      <button type="button" className="cc-box-icon" onClick={() => play.select([i])} aria-label="Pick this box">
        <Icon name={bad ? 'warn' : 'repeat'} />
      </button>
      <div className="cc-box-top">
        <button type="button" className="cc-box-name" onClick={() => play.select([i])} aria-label={`Repeat ${card.n} times`}>
          <span>
            Repeat <em>{card.n} times</em>
          </span>
        </button>
        <div className="cc-count">
          <button type="button" data-key={`minus-${i}`} onClick={() => play.repeat(i, -1)} aria-label="One time fewer">
            <Icon name="minus" />
          </button>
          <b>{card.n}</b>
          <button type="button" data-key={`plus-${i}`} onClick={() => play.repeat(i, 1)} aria-label="One time more">
            <Icon name="plus" />
          </button>
        </div>
      </div>
      <div className="cc-box-body">
        {card.body.map((command, j) => (
          <Card key={j} place={[i, j]} command={command} ui={ui} onSelect={play.select} inside />
        ))}
        {!card.body.length && (
          <button type="button" className="cc-gap" onClick={() => play.select([i])} aria-label="Put an arrow in the box">
            <Icon name="plus" />
          </button>
        )}
      </div>
    </div>
  );
}

// Upright there is less room for the list: it goes into two columns sooner.
const UPRIGHT = '(orientation: portrait)';
const watch = (changed) => {
  const media = window.matchMedia(UPRIGHT);
  media.addEventListener?.('change', changed);
  return () => media.removeEventListener?.('change', changed);
};
const useUpright = () => useSyncExternalStore(watch, () => window.matchMedia(UPRIGHT).matches);

export default function CadetPanel({ ui, mission, idea, play, onAsk, onReplace }) {
  const upright = useUpright(),
    { program } = ui,
    boxes = program.filter(isBox).length,
    hole = ui.before ?? -1,
    gap = hole < 0 && program.length < mission.slots && ui.status !== 'won' && mission.mode !== 'fix',
    // How tall the list is, in cards: a box takes about two and a half.
    cells = program.length + (gap || hole >= 0 ? 1 : 0),
    rows = cells + boxes * 1.4,
    two = rows > (upright ? 3 : boxes ? (ui.note ? 3 : 6) : ui.note ? 3.5 : 4.5),
    columns = two && !boxes && cells > 8 ? 3 : 2,
    moves = moveCount(program),
    again = ui.status === 'stopped';
  return (
    <section className="cc-panel" aria-label="My code">
      <div className="cc-panel-top">
        <i className="cc-code-mark">
          <Icon name="code" />
        </i>
        <h2>My code</h2>
        <span className="cc-moves">
          {moves} {moves === 1 ? 'move' : 'moves'}
        </span>
      </div>
      {!ui.note && (
        <button type="button" className="cc-say" onClick={onAsk} aria-label="Hear it again">
          <Icon name="sound" />
          <span>{idea}</span>
        </button>
      )}
      <div
        className="cc-list"
        data-flow={mission.mode === 'repeat' || undefined}
        data-two={two || undefined}
        style={{ '--columns': columns, '--half': Math.ceil(cells / columns), '--row': boxes ? 'auto' : '52px' }}
      >
        <p className="cc-end">
          <Icon name="play" />
          Start
        </p>
        <div className="cc-cards">
          {program.map((card, i) => (
            <Fragment key={i}>
              {i === hole && (
                <p
                  className="cc-gap cc-next"
                  data-waiting=""
                  aria-label={ui.why === 'gate' ? 'Turn on is missing here' : 'The lights are missing here'}
                >
                  <Icon name={ui.why === 'gate' ? 'work' : 'light'} />
                </p>
              )}
              {isBox(card) ? (
                <Box card={card} i={i} ui={ui} play={play} />
              ) : (
                <Card place={[i]} command={card.c} ui={ui} onSelect={play.select} />
              )}
            </Fragment>
          ))}
          {gap && <p className="cc-gap cc-next" data-waiting={(!ui.pick && ui.open === null) || undefined} aria-hidden="true" />}
        </div>
        <p className="cc-end" data-bad={ui.bad === 'end' || undefined}>
          <Icon name={ui.bad === 'end' ? 'warn' : 'stop'} />
          Finish
        </p>
      </div>
      <div className="cc-under">
        {ui.note ? (
          <button type="button" className="cc-note" onClick={onAsk} aria-label={`${ui.note} Hear it again`}>
            <Icon name="hint" />
            <span>{ui.note}</span>
          </button>
        ) : null}
        {ui.pick && ui.status !== 'won' ? (
          <div className="cc-edit">
            <button type="button" data-key="delete" onClick={play.remove}>
              <Icon name="bin" />
              Delete
            </button>
            <button type="button" data-key="replace" onClick={onReplace}>
              <Icon name="swap" />
              Replace
            </button>
          </div>
        ) : null}
      </div>
      <div className="cc-go">
        <button
          type="button"
          className="cc-run"
          data-key="run"
          disabled={ui.status === 'running' || ui.status === 'won'}
          onClick={play.run}
        >
          <Icon name="play" />
          {again ? 'Try again' : 'Run'}
        </button>
        <button
          type="button"
          className="cc-step"
          data-key="step"
          disabled={ui.status === 'running' || ui.status === 'won'}
          onClick={play.step}
        >
          <Icon name="step" />
          Step
        </button>
      </div>
    </section>
  );
}
