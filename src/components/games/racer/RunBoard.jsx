import { signFace } from './raceModels.js';

const faces = new Map();
const faceOf = (show, id) => {
  const key = `${show}-${id}`;
  if (!faces.has(key)) faces.set(key, signFace(show, id, 128).toDataURL());
  return faces.get(key);
};

// What he has to fetch, and what he has got already. Tap it to hear it again.
export default function RunBoard({ run, pictures, onAgain }) {
  if (run.kind === 'course')
    return (
      <div
        className="sr-run"
        role="img"
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={`${run.clean} of ${run.rows.length} done`}
      >
        {run.rows.map((kind, i) => (
          <i key={i} data-got={i < run.clean || undefined} />
        ))}
      </div>
    );
  const show = run.kind === 'word' ? 'letter' : 'number',
    // Later on Amari finds the next letter or number by himself. After a slip it is shown.
    hidden = run.big && run.tier > 1 && !run.missed;
  return (
    <button type="button" className="sr-run" aria-label={`Hear it again: ${run.lines.join(' ')}`} onClick={onAgain}>
      {run.inOrder
        ? run.list.map((id, i) => (
            <span key={i} data-got={i < run.got.length || undefined} data-next={i === run.got.length || undefined}>
              {i < run.got.length || i === 0 || !hidden ? <img src={faceOf(show, id)} alt="" draggable={false} /> : <b>?</b>}
            </span>
          ))
        : run.want.map(({ id, n }) => (
            <span key={id} className="sr-goods">
              {Array.from({ length: n }, (_, i) => (
                <span key={i} data-got={i < run.got.filter((one) => one === id).length || undefined}>
                  {pictures[id] && <img src={pictures[id]} alt="" draggable={false} />}
                </span>
              ))}
            </span>
          ))}
    </button>
  );
}
