import { Home, Play, Trophy } from 'lucide-react';
import './fine.css';
import './doneCard.css';

// A puzzle is solved. `facts`: up to three times [name, value].
export default function DoneCard({ title, facts, again = 'Another one', onAgain, onHome }) {
  return (
    <section className="fd-end" aria-label="Finished">
      <Trophy aria-hidden="true" />
      <h2 role="status">{title}</h2>
      <dl>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="fd-again" onClick={onAgain}>
        <Play aria-hidden="true" />
        {again}
      </button>
      <button type="button" className="fd-home" onClick={onHome} aria-label="Choose another game">
        <Home aria-hidden="true" />
      </button>
    </section>
  );
}
