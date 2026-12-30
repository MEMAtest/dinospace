import { Home, Play } from 'lucide-react';
import './fine.css';
import './sideCard.css';

// The game is over. `faces`: who won, or both of them after a draw.
export default function EndCard({ faces, title, again = 'Play again', onAgain, onHome }) {
  return (
    <section className="ct-end" data-how={faces.length > 1 ? 'draw' : undefined} aria-label="The game is over">
      {faces.map((face, i) => (
        <img key={i} src={face} alt="" draggable={false} />
      ))}
      <h2 role="status">{title}</h2>
      <div>
        <button type="button" className="ct-again" data-keep-going="round" onClick={onAgain}>
          <Play aria-hidden="true" />
          {again}
        </button>
        <button type="button" className="ct-home" onClick={onHome} aria-label="Choose another game">
          <Home aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
