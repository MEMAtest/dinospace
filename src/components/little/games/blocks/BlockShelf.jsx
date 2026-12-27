import { SHELVES } from './blockCatalog.js';

// Little pictures of pieces and colours to choose from.
export default function BlockShelf({ tabs, shelf, pieces, colours, icons, iconOf, piece, colour, onShelf, onPiece, onColour }) {
  return (
    <div className="bk-shelf">
      {tabs && (
        <div className="bk-tabs" role="tablist" aria-label="Kinds of piece">
          {SHELVES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              className="bk-tab"
              aria-label={s.word}
              aria-selected={shelf === s.id}
              onClick={() => onShelf(s.id)}
            >
              {icons[s.id] && <img src={icons[s.id]} alt="" draggable={false} />}
            </button>
          ))}
        </div>
      )}
      <div className="bk-colours" role="group" aria-label="Colours">
        {colours.map((c) => (
          <button
            key={c.id}
            type="button"
            className="bk-colour"
            aria-label={c.id}
            aria-pressed={colour === c.id}
            onClick={() => onColour(c.id)}
          >
            <i style={{ background: c.hex }} />
          </button>
        ))}
      </div>
      <div className="bk-pieces" role="group" aria-label="Pieces" key={shelf}>
        {pieces.map((p) => {
          const src = icons[iconOf(p)];
          return (
            <button
              key={p.id}
              type="button"
              className="bk-piece"
              aria-label={p.word}
              aria-pressed={piece === p.id}
              onClick={() => onPiece(p.id)}
            >
              {src ? <img src={src} alt="" draggable={false} /> : <i />}
              <b aria-hidden="true">{p.word}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
