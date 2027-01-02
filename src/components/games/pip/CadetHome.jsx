// The first screen: four ways to play, Pip's islands, and his own maze.
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { Icon } from './cadetIcons.jsx';
import { Top } from './CadetTop.jsx';
import { usePictures } from './usePictures.js';

export const MODE_WORDS = Object.freeze({
  plan: { title: 'Planning a route', short: 'Plan', icon: 'fwd', tone: 'blue' },
  repeat: { title: 'Repeat commands', short: 'Repeat', icon: 'repeat', tone: 'purple' },
  fix: { title: 'Find and fix', short: 'Fix', icon: 'warn', tone: 'amber' },
  make: { title: 'Code my creation', short: 'My creation', icon: 'hammer', tone: 'teal' },
});
const IDS = ['plan', 'repeat', 'fix', 'islands', 'maze'];

export default function CadetHome({ done, rover, woken, onMode, onIslands, onMaze, onBack, soundOn, onSound }) {
  const pictures = usePictures(IDS, rover),
    steady = useSteadyTaps('home', 600, true);
  return (
    <div className="cc-home" {...steady}>
      <Top onBack={onBack} soundOn={soundOn} onSound={onSound} />
      <main className="cc-modes">
        {Object.entries(MODE_WORDS).map(([mode, { title, icon, tone }]) => (
          <button
            key={mode}
            type="button"
            className="cc-tile"
            data-tone={tone}
            data-mode={mode}
            onClick={() => onMode(mode)}
            aria-label={title}
          >
            <span className="cc-tile-art">
              {pictures[mode === 'make' ? rover[0]?.id : mode] && (
                <img src={pictures[mode === 'make' ? rover[0].id : mode]} alt="" draggable={false} />
              )}
            </span>
            <span className="cc-tile-name">
              <i>
                <Icon name={icon} />
              </i>
              {title}
            </span>
            {done[mode] > 0 && (
              <span className="cc-tile-stars">
                <Icon name="star" />
                {done[mode]}
              </span>
            )}
          </button>
        ))}
      </main>
      <footer className="cc-more">
        <button type="button" data-mode="islands" onClick={onIslands}>
          {pictures.islands && <img src={pictures.islands} alt="" draggable={false} />}
          <span>
            My islands
            <small>{woken} of 8 awake</small>
          </span>
        </button>
        <button type="button" data-mode="maze" onClick={onMaze}>
          {pictures.maze && <img src={pictures.maze} alt="" draggable={false} />}
          <span>
            My maze
            <small>Make one</small>
          </span>
        </button>
      </footer>
    </div>
  );
}
