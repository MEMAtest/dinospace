// Which creation shall he program? His own from the Block Builder, or a ready-made one.
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { Icon } from './cadetIcons.jsx';
import { Top } from './CadetTop.jsx';
import { usePictures } from './usePictures.js';

const NONE = [];

export default function CadetPicker({ builds, chosen, onPick, onBuild, onBack, soundOn, onSound }) {
  const pictures = usePictures(NONE, builds),
    steady = useSteadyTaps('picker', 600, true);
  return (
    <div className="cc-home cc-picker" {...steady}>
      <Top title="Code my creation" onBack={onBack} soundOn={soundOn} onSound={onSound} />
      <h2>Which one will you program?</h2>
      <main className="cc-builds" data-n={builds.length + 1}>
        {builds.map((one) => (
          <button
            key={one.id}
            type="button"
            className="cc-tile"
            data-build={one.id}
            aria-pressed={chosen === one.id}
            onClick={() => onPick(one.id)}
            aria-label={one.word}
          >
            <span className="cc-tile-art">{pictures[one.id] && <img src={pictures[one.id]} alt="" draggable={false} />}</span>
            <span className="cc-tile-name">{one.word}</span>
          </button>
        ))}
        <button
          type="button"
          className="cc-tile cc-tile-build"
          data-build="new"
          onClick={onBuild}
          aria-label="Build one in the Block Builder"
        >
          <span className="cc-tile-art">
            <Icon name="hammer" />
            <Icon name="plus" />
          </span>
          <span className="cc-tile-name">Build one</span>
        </button>
      </main>
    </div>
  );
}
