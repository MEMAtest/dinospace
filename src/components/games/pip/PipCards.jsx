import { cardSaid, readCard } from './pipRules.js';

const SPIN = { up: -90, right: 0, down: 90, left: 180 };
// The picture on a card. All of them are drawn here, so they are sharp at every size.
export function CardArt({ card }) {
  const { name, hop, way } = readCard(card);
  if (name === 'lt' || name === 'rt')
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true" style={{ transform: name === 'lt' ? 'scaleX(-1)' : undefined }}>
        <path d="M12 41 V25 Q12 15 22 15 H29" fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M27 4 L43 15 L27 26 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  const spin = name === 'step' ? -90 : [SPIN.up, SPIN.right, SPIN.down, SPIN.left][way];
  if (hop)
    return (
      <svg
        viewBox="0 0 48 48"
        aria-hidden="true"
        style={{ transform: `rotate(${spin}deg)${name.endsWith('left') ? ' scaleY(-1)' : ''}` }}
      >
        <path d="M6 34 Q18 4 33 25" fill="none" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M23 27 L41 36 L41 15 Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="21" cy="40" r="3.6" fill="currentColor" opacity=".5" />
      </svg>
    );
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" style={{ transform: `rotate(${spin}deg)` }}>
      <path d="M7 24 H28" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
      <path d="M25 8 L43 24 L25 40 Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
const toneOf = (card) => readCard(card).name.replace('hop', '');

// The strip: one place for each card, the way Pip will do them.
export function PipStrip({ ui, onCard, stripRef }) {
  const loop = ui.kit === 'loop',
    slots = Array.from({ length: Math.max(ui.slots, ui.cards.length) }, (_, i) => ui.cards[i] ?? null),
    at = ui.kit === 'count' ? (ui.pick ?? Math.min(ui.last ?? ui.cards.length - 1, ui.cards.length - 1)) : ui.pick;
  return (
    <div
      ref={stripRef}
      className="pi-strip"
      data-loop={loop || undefined}
      data-many={slots.length > 5 || undefined}
      role="group"
      aria-label="Pip’s cards"
    >
      {slots.map((card, i) =>
        card ? (
          <button
            key={i}
            type="button"
            className="pi-card"
            data-tone={toneOf(card)}
            data-lit={ui.lit === i || undefined}
            data-bad={ui.bad === i || undefined}
            data-pick={ui.pick === i || undefined}
            data-now={(at === i && ui.pick === null) || undefined}
            aria-label={`Card ${i + 1}: ${cardSaid(card)}${ui.pick === i ? '. Press again to take it away' : ''}`}
            onClick={() => onCard(i)}
          >
            <CardArt card={card} />
            {ui.kit === 'count' && <b aria-hidden="true">{readCard(card).n}</b>}
            {ui.pick === i && <i aria-hidden="true">×</i>}
          </button>
        ) : (
          <span key={i} className="pi-gap" data-next={i === ui.cards.length || undefined} aria-hidden="true" />
        ),
      )}
      {loop && (
        <span className="pi-loop" data-on={ui.running || undefined} aria-hidden="true">
          <svg viewBox="0 0 48 48">
            <path d="M39 24 A15 15 0 1 1 33 12" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            <path d="M27 3 L42 11 L29 21 Z" fill="currentColor" />
          </svg>
        </span>
      )}
    </div>
  );
}
