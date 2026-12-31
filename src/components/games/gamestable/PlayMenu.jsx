import { Check, Play, RotateCcw } from 'lucide-react';
import './playMenu.css';

// The first page of a board game: what to play, how hard, and whether the owl helps. The board itself stands behind it.
// `games`: [{ id, name, picture }]. `levels`: names, or nothing when there is nothing to choose.
export default function PlayMenu({
  title,
  games,
  value,
  onGame,
  levels = null,
  level = 0,
  onLevel,
  help = null,
  helpNames = ['Owl helps', 'On my own'],
  onHelp,
  owl,
  looks = null,
  look,
  onLook,
  resume = false,
  onPlay,
  onNew,
  children,
}) {
  return (
    <section className="pm" aria-label={title}>
      <h2>{title}</h2>
      {games.length > 0 && (
        <div className="pm-games" role="group" aria-label="What to play" data-n={games.length}>
          {games.map(({ id, name, picture }) => (
            <button key={id} type="button" aria-pressed={id === value} onClick={() => onGame(id)}>
              {/* Four pictures make a little board, two stand side by side. */}
              <i data-four={picture?.length === 4 || undefined} data-two={picture?.length === 2 || undefined}>
                {picture && [picture].flat().map((src) => <img key={src} src={src} alt="" draggable={false} />)}
              </i>
              <b>{name}</b>
              {id === value && <Check aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      {levels && (
        <div className="pm-levels" role="group" aria-label="How hard">
          {levels.map((name, i) => (
            <button key={name} type="button" aria-pressed={i === level} onClick={() => onLevel(i)}>
              <span aria-hidden="true">
                {Array.from({ length: levels.length }, (_, n) => (
                  <u key={n} data-on={n <= i || undefined} style={{ height: `${30 + ((n + 1) / levels.length) * 70}%` }} />
                ))}
              </span>
              {name}
            </button>
          ))}
        </div>
      )}
      {(help !== null || looks) && (
        <div className="pm-more">
          {help !== null && (
            <button type="button" className="pm-owl" role="switch" aria-checked={help} onClick={() => onHelp(!help)}>
              {owl && <img src={owl} alt="" draggable={false} />}
              <b>{helpNames[help ? 0 : 1]}</b>
              <i aria-hidden="true" />
            </button>
          )}
          {looks && (
            <div className="pm-looks" role="group" aria-label="Which pieces">
              {looks.map(({ id, name, picture }) => (
                <button key={id} type="button" aria-pressed={id === look} onClick={() => onLook(id)} aria-label={name}>
                  {picture && <img src={picture} alt="" draggable={false} />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {children}
      <div className="pm-go">
        {resume && (
          <button type="button" className="pm-new" onClick={onNew}>
            <RotateCcw aria-hidden="true" />
            New game
          </button>
        )}
        <button type="button" className="pm-play" onClick={onPlay}>
          <Play aria-hidden="true" />
          {resume ? 'Carry on' : 'Play'}
        </button>
      </div>
    </section>
  );
}
