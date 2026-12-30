import { Children } from 'react';
import './fine.css';
import './sideCard.css';

// One quiet card beside a board: what is played, who plays, and whatever else the game puts below.
// `players`: [{ side: 'w' | 'b', name, face, now, thinking, extra }], the other one first.
export default function SideCard({ icon, title, note, players, ask = false, owl = false, children }) {
  return (
    <aside className="ct-card" data-ask={ask || undefined} data-owl={owl || undefined}>
      <header>
        {icon}
        <h2>{title}</h2>
        {note && <span>{note}</span>}
      </header>
      {players.map(({ side, name, face, now, thinking, extra, extraName }) => (
        <section
          key={side}
          className="ct-player"
          data-side={side}
          data-now={now || undefined}
          aria-label={`${name}${now ? ', plays now' : ''}`}
        >
          <span className="ct-face">{face && <img src={face} alt="" draggable={false} />}</span>
          <b>{name}</b>
          {thinking && (
            <i className="ct-dots" aria-label="is thinking">
              <u />
              <u />
              <u />
            </i>
          )}
          {Children.count(extra) > 0 && (
            <span className="ct-taken" aria-label={extraName}>
              {extra}
            </span>
          )}
        </section>
      ))}
      {children}
    </aside>
  );
}
