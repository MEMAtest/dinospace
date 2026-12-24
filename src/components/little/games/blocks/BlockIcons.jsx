// Chunky, colourful, unmistakable SVG icons for every piece and tool in Build Lab.
const svgProps = { viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': 'true' };

export function PieceIcon({ id, hex = '#f5e6c8' }) {
  switch (id) {
    case 'cube':
      return (
        <svg {...svgProps}>
          <rect x="20" y="12" width="24" height="9" rx="4" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="14" y="20" width="36" height="32" rx="6" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <path d="M19 26h10v6H19z" fill="#ffffff55" />
        </svg>
      );
    case 'brick2':
      return (
        <svg {...svgProps}>
          <rect x="14" y="16" width="14" height="8" rx="3.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="36" y="16" width="14" height="8" rx="3.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="8" y="23" width="48" height="27" rx="6" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <path d="M13 28h14v5H13z" fill="#ffffff55" />
        </svg>
      );
    case 'beam4':
      return (
        <svg {...svgProps}>
          <rect x="6" y="22" width="52" height="22" rx="6" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          {[15, 26, 38, 49].map((cx) => (
            <circle key={cx} cx={cx} cy="33" r="3.5" fill="#94a3b8" stroke="#18304d" strokeWidth="2" />
          ))}
        </svg>
      );
    case 'brick4':
      return (
        <svg {...svgProps}>
          <rect x="13" y="10" width="14" height="8" rx="3.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="37" y="10" width="14" height="8" rx="3.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="8" y="17" width="48" height="36" rx="7" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <path d="M14 23h16v6H14z" fill="#ffffff55" />
        </svg>
      );
    case 'plate':
      return (
        <svg {...svgProps}>
          <rect x="14" y="24" width="13" height="7" rx="3" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="37" y="24" width="13" height="7" rx="3" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="8" y="30" width="48" height="16" rx="5" fill={hex} stroke="#18304d" strokeWidth="3.5" />
        </svg>
      );
    case 'slope':
      return (
        <svg {...svgProps}>
          <path d="M10 50L48 14h6v36H10z" fill={hex} stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M10 50L48 14" stroke="#ffffffaa" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 34h10v12H40z" fill="#00000018" />
        </svg>
      );
    case 'arch':
      return (
        <svg {...svgProps}>
          <rect x="14" y="13" width="13" height="7" rx="3" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="37" y="13" width="13" height="7" rx="3" fill={hex} stroke="#18304d" strokeWidth="3" />
          <path d="M9 20h46v32H41V38a9 9 0 0 0-18 0v14H9V20z" fill={hex} stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      );
    case 'dome':
      return (
        <svg {...svgProps}>
          <path d="M32 10v8" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
          <path d="M12 44a20 20 0 0 1 40 0v8H12v-8z" fill={hex} stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M22 30a12 12 0 0 1 10-8" stroke="#ffffffaa" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'wheel':
      return (
        <svg {...svgProps}>
          <circle cx="32" cy="32" r="22" fill="#334155" stroke="#18304d" strokeWidth="3.5" />
          <circle cx="32" cy="32" r="11" fill={hex} stroke="#18304d" strokeWidth="3" />
          <circle cx="32" cy="32" r="4" fill="#facc15" />
        </svg>
      );
    case 'bumper':
      return (
        <svg {...svgProps}>
          <rect x="8" y="22" width="48" height="24" rx="7" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <circle cx="18" cy="34" r="5" fill="#fef08a" stroke="#18304d" strokeWidth="2.5" />
          <circle cx="46" cy="34" r="5" fill="#fef08a" stroke="#18304d" strokeWidth="2.5" />
        </svg>
      );
    case 'door':
      return (
        <svg {...svgProps}>
          <rect x="15" y="10" width="34" height="44" rx="6" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <rect x="21" y="16" width="22" height="38" rx="3" fill="#b45309" stroke="#18304d" strokeWidth="3" />
          <circle cx="37" cy="35" r="3.5" fill="#facc15" stroke="#18304d" strokeWidth="2" />
        </svg>
      );
    case 'propeller':
      return (
        <svg {...svgProps}>
          <rect x="27" y="34" width="10" height="18" rx="3" fill="#475569" stroke="#18304d" strokeWidth="3" />
          <rect x="8" y="24" width="48" height="10" rx="5" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <circle cx="32" cy="29" r="6" fill="#facc15" stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'booster':
      return (
        <svg {...svgProps}>
          <path d="M22 12h20l6 24H16l6-24z" fill={hex} stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M23 36l9 18 9-18H23z" fill="#facc15" stroke="#ea580c" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );
    case 'person':
      return (
        <svg {...svgProps}>
          <rect x="26" y="7" width="12" height="6" rx="2.5" fill="#fde047" stroke="#18304d" strokeWidth="2.5" />
          <rect x="21" y="12" width="22" height="16" rx="6" fill="#fde047" stroke="#18304d" strokeWidth="3" />
          <circle cx="28" cy="19" r="2" fill="#18304d" />
          <circle cx="36" cy="19" r="2" fill="#18304d" />
          <path d="M28 24q4 3 8 0" stroke="#18304d" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="19" y="29" width="26" height="17" rx="4" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="21" y="46" width="9" height="11" rx="2.5" fill="#1d4ed8" stroke="#18304d" strokeWidth="3" />
          <rect x="34" y="46" width="9" height="11" rx="2.5" fill="#1d4ed8" stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'window':
      return (
        <svg {...svgProps}>
          <rect x="20" y="10" width="24" height="8" rx="3.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="13" y="18" width="38" height="36" rx="6" fill={hex} stroke="#18304d" strokeWidth="3.5" />
          <rect x="20" y="25" width="24" height="22" rx="3" fill="#bae6fd" stroke="#18304d" strokeWidth="3" />
          <path d="M32 25v22M20 36h24" stroke="#18304d" strokeWidth="2.5" />
        </svg>
      );
    case 'lamp':
      return (
        <svg {...svgProps}>
          <path d="M32 7v5M16 14l4 4M48 14l-4 4" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="20" y="20" width="24" height="26" rx="8" fill="#fef08a" stroke="#18304d" strokeWidth="3.5" />
          <rect x="17" y="45" width="30" height="9" rx="4" fill="#334155" stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'tree':
      return (
        <svg {...svgProps}>
          <rect x="27" y="38" width="10" height="16" rx="2" fill="#92400e" stroke="#18304d" strokeWidth="3" />
          <rect x="14" y="26" width="36" height="14" rx="5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="19" y="16" width="26" height="12" rx="4" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="25" y="8" width="14" height="10" rx="4" fill={hex} stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'dino':
      return (
        <svg {...svgProps}>
          <rect x="10" y="32" width="12" height="10" rx="3" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="19" y="26" width="24" height="19" rx="5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="33" y="12" width="20" height="17" rx="5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <circle cx="46" cy="19" r="3" fill="#fff" />
          <circle cx="47" cy="19" r="1.5" fill="#18304d" />
          <rect x="22" y="44" width="7" height="10" rx="2.5" fill={hex} stroke="#18304d" strokeWidth="3" />
          <rect x="34" y="44" width="7" height="10" rx="2.5" fill={hex} stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'astro':
      return (
        <svg {...svgProps}>
          <circle cx="32" cy="9" r="4" fill="#facc15" stroke="#18304d" strokeWidth="2.5" />
          <rect x="17" y="15" width="30" height="22" rx="8" fill="#fff" stroke="#18304d" strokeWidth="3.5" />
          <rect x="22" y="20" width="20" height="12" rx="5" fill="#1e1b4b" />
          <path d="M26 26q2-3 4 0M34 26q2-3 4 0" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="20" y="37" width="24" height="16" rx="5" fill={hex} stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    default:
      return <PieceIcon id="cube" hex={hex} />;
  }
}

export function ToolIcon({ id }) {
  switch (id) {
    case 'build':
      return (
        <svg {...svgProps}>
          <rect x="19" y="11" width="26" height="9" rx="4" fill="#7c3aed" stroke="#18304d" strokeWidth="3.5" />
          <rect x="12" y="19" width="40" height="32" rx="7" fill="#7c3aed" stroke="#18304d" strokeWidth="3.5" />
          <path d="M32 27v16M24 35h16" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...svgProps}>
          <path d="M20 12l28 18-13 5 9 13-7 4-9-13-8 10V12z" fill="#facc15" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      );
    case 'erase':
      return (
        <svg {...svgProps}>
          <path d="M16 42L34 18l16 12-18 24H18l-2-12z" fill="#fb7185" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M27 28l16 12" stroke="#18304d" strokeWidth="3.5" />
          <path d="M14 54h36" stroke="#18304d" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'paint':
      return (
        <svg {...svgProps}>
          <path d="M46 12l6 6-22 22-8-8 24-20z" fill="#facc15" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M22 32c-6 2-10 8-10 16 8 0 15-3 18-8l-8-8z" fill="#ec4899" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      );
    case 'rotate':
      return (
        <svg {...svgProps}>
          <path d="M46 22A18 18 0 1 0 49 38" stroke="#18304d" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M48 11v14H34" stroke="#18304d" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'undo':
      return (
        <svg {...svgProps}>
          <path d="M20 26h20a14 14 0 1 1 0 28H26" stroke="#18304d" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M27 16L16 26l11 10" stroke="#18304d" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'clear':
      return (
        <svg {...svgProps}>
          <path d="M16 20h32l-4 34H20L16 20z" fill="#f87171" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M12 20h40M26 12h12v8H26zM26 30v16M38 30v16" stroke="#18304d" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'spin':
      return (
        <svg {...svgProps}>
          <ellipse cx="32" cy="34" rx="22" ry="12" stroke="#0284c7" strokeWidth="4.5" />
          <path d="M47 22l7 10-12 3" fill="#0284c7" />
          <rect x="24" y="18" width="16" height="14" rx="3" fill="#facc15" stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    case 'night':
      return (
        <svg {...svgProps}>
          <path d="M39 14a18 18 0 1 0 13 28 15 15 0 1 1-13-28z" fill="#facc15" stroke="#18304d" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="48" cy="18" r="3" fill="#38bdf8" />
        </svg>
      );
    case 'day':
      return (
        <svg {...svgProps}>
          <circle cx="32" cy="32" r="13" fill="#facc15" stroke="#18304d" strokeWidth="3.5" />
          <path d="M32 7v7M32 50v7M7 32h7M50 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case 'play':
      return (
        <svg {...svgProps}>
          <path d="M22 14l30 18-30 18V14z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );
    case 'stop':
      return (
        <svg {...svgProps}>
          <rect x="18" y="18" width="28" height="28" rx="6" fill="#fff" />
        </svg>
      );
    case 'worlds':
      return (
        <svg {...svgProps}>
          <circle cx="32" cy="32" r="22" fill="#38bdf8" stroke="#18304d" strokeWidth="3.5" />
          <path d="M18 28c4-6 12-6 14 0s8 6 12 2c2 8-4 18-14 18s-16-8-12-20z" fill="#4ade80" stroke="#18304d" strokeWidth="2.5" />
        </svg>
      );
    case 'modes':
      return (
        <svg {...svgProps}>
          <rect x="10" y="12" width="20" height="20" rx="5" fill="#7c3aed" stroke="#18304d" strokeWidth="3" />
          <rect x="34" y="12" width="20" height="20" rx="5" fill="#22c55e" stroke="#18304d" strokeWidth="3" />
          <rect x="10" y="36" width="20" height="20" rx="5" fill="#facc15" stroke="#18304d" strokeWidth="3" />
          <rect x="34" y="36" width="20" height="20" rx="5" fill="#38bdf8" stroke="#18304d" strokeWidth="3" />
        </svg>
      );
    default:
      return <PieceIcon id="cube" />;
  }
}
