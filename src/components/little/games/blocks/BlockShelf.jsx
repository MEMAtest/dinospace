import { useEffect, useRef, useState } from 'react';
import { PackageOpen, Paintbrush, X } from 'lucide-react';
import { SHELVES } from './blockCatalog.js';

const START = 30; // how far up a finger goes before a piece comes along with it: a sloppy tap is still a tap

// A piece he can tap, or pull straight onto the board.
function Piece({ id, word, src, chosen, onPiece, onCarry }) {
  const held = useRef(null);
  const carry = (phase, e) => onCarry?.(phase, e.clientX, e.clientY);
  const end = (phase) => (e) => {
    const was = held.current;
    held.current = null;
    if (was?.out) carry(phase, e);
  };
  return (
    <button
      type="button"
      className="bk-piece"
      aria-label={word}
      aria-pressed={chosen}
      onPointerDown={(e) => {
        if (!onCarry) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        held.current = { y: e.clientY, out: false };
      }}
      onPointerMove={(e) => {
        const was = held.current;
        if (!was) return;
        if (!was.out && was.y - e.clientY > START) {
          was.out = true;
          onPiece(id);
        }
        if (was.out) carry('move', e);
      }}
      onPointerUp={end('up')}
      onPointerCancel={end('cancel')}
      onClick={() => onPiece(id)}
    >
      {src ? <img src={src} alt="" draggable={false} /> : <i />}
      <b aria-hidden="true">{word}</b>
    </button>
  );
}

// What he builds with: his colour, a few pieces, and the box with all the rest.
export default function BlockShelf({
  pieces,
  icons,
  iconOf,
  piece,
  colour,
  colours,
  painting,
  onPiece,
  onCarry,
  onColour,
  onPaint,
  onBox,
}) {
  const [mixing, setMixing] = useState(false);
  const now = colours.find((c) => c.id === colour) ?? colours[0];
  return (
    <div className="bk-shelf">
      {mixing && <button type="button" className="bk-away" aria-label="Close the colours" onClick={() => setMixing(false)} />}
      {mixing && (
        <div className="bk-colours" role="group" aria-label="Colours">
          {colours.map((c) => (
            <button
              key={c.id}
              type="button"
              className="bk-colour"
              aria-label={c.id}
              aria-pressed={colour === c.id}
              onClick={() => {
                onColour(c.id);
                setMixing(false);
              }}
            >
              <i style={{ background: c.hex }} />
            </button>
          ))}
          <button
            type="button"
            className="bk-colour is-brush"
            aria-label="Paint a block"
            aria-pressed={painting}
            onClick={() => {
              onPaint();
              setMixing(false);
            }}
          >
            <Paintbrush aria-hidden="true" />
          </button>
        </div>
      )}
      <button
        type="button"
        className="bk-pot"
        aria-label={`Colour: ${now.id}`}
        aria-expanded={mixing}
        onClick={() => setMixing(!mixing)}
      >
        <i style={{ background: now.hex }}>{painting && <Paintbrush aria-hidden="true" />}</i>
      </button>
      <div className="bk-pieces" role="group" aria-label="Pieces">
        {pieces.map((p) => (
          <Piece key={p.id} {...p} src={icons[iconOf(p)]} chosen={piece === p.id} {...{ onPiece, onCarry }} />
        ))}
      </div>
      <button type="button" className="bk-box" aria-label="More pieces" onClick={onBox}>
        <PackageOpen aria-hidden="true" />
        <b aria-hidden="true">More</b>
      </button>
    </div>
  );
}

// The box: every piece there is, one kind at a time.
export function BlockBox({ shelves, shelf, pieces, icons, iconOf, piece, onShelf, onPiece, onClose }) {
  const root = useRef(null);
  useEffect(() => {
    root.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [shelf]);
  return (
    <div
      ref={root}
      className="bk-sheet is-box"
      role="dialog"
      aria-modal="true"
      aria-label="All the pieces"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bk-crate">
        <div className="bk-tabs" role="tablist" aria-label="Kinds of piece">
          {(shelves ?? SHELVES).map((s) => (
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
          <button type="button" className="bk-shut" aria-label="Close the box" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="bk-all" role="group" aria-label="Pieces" key={shelf}>
          {pieces.map((p) => (
            <Piece key={p.id} {...p} src={icons[iconOf(p)]} chosen={piece === p.id} onPiece={onPiece} />
          ))}
        </div>
      </div>
    </div>
  );
}
