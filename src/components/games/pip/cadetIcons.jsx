// Every command is a big picture; the words are only an extra. All are drawn here, so they are sharp at every size.
const SPIN = { up: -90, right: 0, down: 90, left: 180, fwd: -90 };
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 6.5, strokeLinecap: 'round', strokeLinejoin: 'round' };
const solid = { fill: 'currentColor', stroke: 'currentColor', strokeWidth: 3, strokeLinejoin: 'round' };

const ART = {
  arrow: <path d="M8 24 H39 M25 9 L40 24 L25 39" {...line} strokeWidth="7.5" />,
  fwd: (
    <>
      <path d="M12 24 H39 M27 11 L40 24 L27 37" {...line} strokeWidth="7.5" />
      <path d="M5 14 V34" {...line} />
    </>
  ),
  turn: (
    <>
      <path d="M12 42 V25 Q12 15 22 15 H35" {...line} strokeWidth="7" />
      <path d="M28 5 L40 15 L28 25" {...line} strokeWidth="7" />
    </>
  ),
  repeat: (
    <>
      <path d="M10 22 Q12 9 26 10 Q33 11 37 17 M38 7 V18 H27" {...line} strokeWidth="5.5" />
      <path d="M38 26 Q36 39 22 38 Q15 37 11 31 M10 41 V30 H21" {...line} strokeWidth="5.5" />
    </>
  ),
  light: (
    <>
      <path d="M24 12 Q35 12 35 23 Q35 28 30 32 V35 H18 V32 Q13 28 13 23 Q13 12 24 12 Z M19 41 H29" {...line} strokeWidth="4.5" />
      <path d="M24 2 V5 M5 11 L8 14 M43 11 L40 14 M3 25 H6 M45 25 H42" {...line} strokeWidth="4" />
    </>
  ),
  scan: (
    <>
      <circle cx="12" cy="36" r="6" {...solid} />
      <path d="M12 22 Q26 22 26 36 M12 12 Q36 12 36 36 M14 3 Q45 5 45 34" {...line} strokeWidth="5" />
    </>
  ),
  work: (
    <>
      <path d="M24 6 V22" {...line} strokeWidth="6.5" />
      <path d="M14.5 12.5 A16 16 0 1 0 33.5 12.5" {...line} strokeWidth="6.5" />
    </>
  ),
  play: <path d="M13 8 L40 24 L13 40 Z" {...solid} strokeWidth="5" />,
  step: <path d="M6 11 L23 24 L6 37 Z M26 11 L43 24 L26 37 Z" {...solid} strokeWidth="4" />,
  stop: <rect x="11" y="11" width="26" height="26" rx="5" {...solid} />,
  undo: <path d="M10 20 H30 Q40 20 40 30 Q40 40 30 40 H18 M19 9 L8 20 L19 31" {...line} />,
  bin: <path d="M10 13 H38 M19 13 V8 H29 V13 M14 13 L16 41 H32 L34 13 M21 21 V33 M27 21 V33" {...line} strokeWidth="4.5" />,
  swap: <path d="M8 16 H38 M30 8 L39 16 L30 24 M40 33 H10 M18 25 L9 33 L18 41" {...line} strokeWidth="5" />,
  hint: (
    <>
      <path d="M24 12 Q35 12 35 23 Q35 28 30 32 V35 H18 V32 Q13 28 13 23 Q13 12 24 12 Z M19 41 H29" {...line} strokeWidth="4.5" />
      <path d="M24 2 V5 M6 10 L9 13 M42 10 L39 13 M3 24 H6 M45 24 H42" {...line} strokeWidth="4" />
    </>
  ),
  tick: <path d="M11 25 L21 34 L37 15" {...line} />,
  warn: (
    <>
      <path d="M24 6 L44 40 H4 Z" {...solid} strokeWidth="6" />
      <path d="M24 18 V28 M24 35 V35.5" {...line} stroke="#fff" strokeWidth="5" />
    </>
  ),
  code: <path d="M16 13 L5 24 L16 35 M32 13 L43 24 L32 35 M28 9 L20 39" {...line} strokeWidth="5" />,
  sound: (
    <>
      <path d="M7 18 H15 L26 9 V39 L15 30 H7 Z" {...solid} />
      <path d="M32 17 Q37 24 32 31 M37 11 Q47 24 37 37" {...line} strokeWidth="4" />
    </>
  ),
  star: <path d="M24 4 L30 17 L44 19 L34 29 L36 43 L24 36 L12 43 L14 29 L4 19 L18 17 Z" {...solid} strokeWidth="4" />,
  next: <path d="M8 24 H39 M25 9 L40 24 L25 39" {...line} strokeWidth="8" />,
  hammer: <path d="M10 40 L28 22 M22 10 L30 6 L43 19 L37 26 L32 21 L30 23 L24 17 L26 15 Z" {...line} strokeWidth="5" />,
  plus: <path d="M24 10 V38 M10 24 H38" {...line} strokeWidth="8" />,
  minus: <path d="M10 24 H38" {...line} strokeWidth="8" />,
};

export function Icon({ name }) {
  const arrow = name in SPIN && name !== 'fwd',
    turn = name === 'tl' || name === 'tr';
  return (
    <svg
      className="cc-icon"
      viewBox="0 0 48 48"
      aria-hidden="true"
      style={arrow || name === 'fwd' ? { rotate: `${SPIN[name]}deg` } : name === 'tl' ? { scale: '-1 1' } : undefined}
    >
      {ART[arrow ? 'arrow' : turn ? 'turn' : name]}
    </svg>
  );
}
