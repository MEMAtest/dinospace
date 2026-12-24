import './mathTrail.css';
import { ArrowRight, Check, Star } from 'lucide-react';
import { trail, trailState } from '../../data/mathsTrail.js';

export default function ArithmeticTrail({ games, playerId, onLaunch, favouriteGames, onToggleFavourite }) {
  const { current, complete, started } = trailState(playerId);
  const stages = trail.map((id) => games.find((g) => g.id === id));
  return (
    <section className="maths-trail" aria-label="Arithmetic">
      <div className="trail-title">
        <h2>Arithmetic</h2>
        <span>{complete.filter(Boolean).length} of 6</span>
        <button type="button" data-trail-continue onClick={() => onLaunch(current, 'launch')}>
          {started ? 'Continue' : 'Start'} · {stages[trail.indexOf(current)].title}{' '}
          <ArrowRight size={22} aria-hidden="true" />
        </button>
      </div>
      <ol>
        {stages.map(({ id, title, icon }, i) => {
          const fav = favouriteGames.includes(id);
          return (
            <li key={id} className="discovery-world-page-card">
              <button
                className="maths-stop"
                type="button"
                data-trail-stage={id}
                aria-current={current === id ? 'step' : undefined}
                onClick={() => onLaunch(id)}
              >
                <b>{complete[i] ? <Check aria-label="Completed" size={18} strokeWidth={4} /> : i + 1}</b>
                {icon}
                <span>{title}</span>
              </button>
              <button
                className="trail-fav"
                type="button"
                aria-pressed={fav}
                aria-label={`${fav ? 'Remove' : 'Add'} ${title} ${fav ? 'from' : 'to'} favourites`}
                onClick={() => onToggleFavourite(id)}
              >
                <Star size={18} fill={fav ? 'gold' : 'none'} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
