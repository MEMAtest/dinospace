const P = {
  track: (
    <>
      <path d="M20 58 27 8M44 58 37 8" stroke="#64748b" strokeWidth="5" />
      <path d="M15 50h34M17 38h30M19 26h26M21 14h22" stroke="#9a6233" strokeWidth="6" />
      <path d="M20 58 27 8M44 58 37 8" stroke="#cbd5e1" strokeWidth="3.5" />
    </>
  ),
  engine: (
    <>
      <path d="M8 20h22v26H8z" fill="#e53935" />
      <path d="M5 15h28" stroke="#ffd54a" strokeWidth="6" />
      <path d="M13 24h11v10H13z" fill="#bfeaff" />
      <rect x="28" y="26" width="27" height="20" rx="8" fill="#e53935" />
      <path d="M44 26V13" stroke="#39425f" strokeWidth="7" />
      <path d="M38 12h12" stroke="#39425f" strokeWidth="6" />
      <circle cx="17" cy="49" r="9" fill="#39425f" />
      <circle cx="17" cy="49" r="3.5" fill="#fff" />
      <circle cx="36" cy="51" r="7" fill="#39425f" />
      <circle cx="36" cy="51" r="2.6" fill="#fff" />
      <circle cx="51" cy="51" r="7" fill="#39425f" />
      <circle cx="51" cy="51" r="2.6" fill="#fff" />
    </>
  ),
  cars: (
    <>
      <rect x="4" y="18" width="25" height="27" rx="5" fill="#1e88e5" />
      <rect x="35" y="18" width="25" height="27" rx="5" fill="#fb8c00" />
      <path d="M8 24h7v8H8zM18 24h7v8h-7zM39 24h7v8h-7zM49 24h7v8h-7z" fill="#e6f7ff" />
      <path d="M29 41h6" stroke="#39425f" strokeWidth="5" />
      {[10, 23, 41, 54].map((x) => (
        <circle key={x} cx={x} cy="49" r="6" fill="#39425f" />
      ))}
    </>
  ),
  drive: (
    <>
      <path d="M3 54h42" stroke="#9a6233" strokeWidth="5" />
      <path d="M3 50h44" stroke="#94a3b8" strokeWidth="3" />
      <rect x="3" y="29" width="15" height="15" rx="3" fill="#fb8c00" />
      <path d="M18 40h5" stroke="#39425f" strokeWidth="4" />
      <path d="M23 22h11v22H23z" fill="#e53935" />
      <rect x="32" y="29" width="17" height="15" rx="5" fill="#e53935" />
      <path d="M43 29v-8" stroke="#39425f" strokeWidth="5" />
      <circle cx="46" cy="12" r="5" fill="#cbd5e1" />
      <circle cx="37" cy="7" r="4" fill="#cbd5e1" />
      <circle cx="8" cy="46" r="4" fill="#39425f" />
      <circle cx="28" cy="45" r="5" fill="#39425f" />
      <circle cx="42" cy="46" r="4" fill="#39425f" />
      <circle cx="50" cy="47" r="13" fill="#22c55e" stroke="#fff" strokeWidth="3" />
      <path d="M46 40v14l11-7Z" fill="#fff" />
    </>
  ),
  lock: (
    <>
      <path d="M20 30V20a12 12 0 0 1 24 0v10" stroke="#fff" strokeWidth="7" />
      <rect x="12" y="28" width="40" height="29" rx="7" fill="#fff" />
    </>
  ),
  house: (
    <>
      <path d="M8 32 32 10l24 22" stroke="#e5483f" strokeWidth="7" />
      <path d="M14 31v24h36V31L32 15Z" fill="#fde68a" />
      <rect x="26" y="37" width="12" height="18" rx="3" fill="#8a4b2d" />
    </>
  ),
  junction: (
    <>
      <path d="M18 60V6" stroke="#9a6233" strokeWidth="13" strokeDasharray="4 5" />
      <path d="M18 42Q20 24 50 20" stroke="#9a6233" strokeWidth="13" strokeDasharray="4 5" />
      <path d="M14 60V6M22 60V6" stroke="#cbd5e1" strokeWidth="3.5" />
      <path d="M18 40Q22 22 46 20" stroke="#22c55e" strokeWidth="5" />
      <path d="M42 10 56 19 44 30Z" fill="#22c55e" />
    </>
  ),
  maps: (
    <>
      <path d="M5 14 23 7v43L5 57Z" fill="#86cf5f" />
      <path d="M23 7 41 14v43L23 50Z" fill="#ffd97a" />
      <path d="M41 14 59 7v43L41 57Z" fill="#5fc0f5" />
      <path d="M11 44q10-16 20-8t18-14" stroke="#e5483f" strokeWidth="4" strokeDasharray="5 6" />
      <circle cx="50" cy="19" r="6" fill="#e5483f" />
    </>
  ),
  night: (
    <>
      <path d="M40 6a26 26 0 1 0 18 38A22 22 0 0 1 40 6Z" fill="#ffd23c" />
      <path d="m50 12 2 5 5 1-4 4 1 5-4-3-5 3 1-5-4-4 6-1Z" fill="#fff3b0" />
    </>
  ),
  day: (
    <>
      <circle cx="32" cy="32" r="13" fill="#ffc21c" />
      <path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6" stroke="#ffb000" strokeWidth="5" />
    </>
  ),
  straight: <path d="M32 58V14M14 30 32 10l18 20" stroke="#fff" strokeWidth="10" />,
  left: <path d="M46 58V38q0-14-14-14H14M30 8 12 24l18 16" stroke="#fff" strokeWidth="10" />,
  right: <path d="M18 58V38q0-14 14-14h18M34 8l18 16-18 16" stroke="#fff" strokeWidth="10" />,
  uncouple: (
    <>
      <rect x="3" y="20" width="27" height="24" rx="5" fill="#fb8c00" />
      <circle cx="10" cy="48" r="5" fill="#39425f" />
      <circle cx="23" cy="48" r="5" fill="#39425f" />
      <path d="M37 32h20M46 22 57 32 46 42" stroke="#e53935" strokeWidth="7" transform="rotate(180 47 32)" />
    </>
  ),
  'see-board': (
    <>
      <path d="M4 50 14 20h36l10 30Z" fill="#8fd766" />
      <ellipse cx="32" cy="36" rx="18" ry="9" stroke="#9a6233" strokeWidth="5" />
      <rect x="34" y="23" width="11" height="8" rx="2.5" fill="#e53935" />
      <path d="M32 3v9M27 8l5 5 5-5" stroke="#0ea5e9" strokeWidth="4" />
    </>
  ),
  'see-chase': (
    <>
      <path d="M22 58 29 28M42 58 35 28" stroke="#9a6233" strokeWidth="5" />
      <rect x="17" y="13" width="30" height="29" rx="7" fill="#e53935" />
      <path d="M13 13h38" stroke="#ffd54a" strokeWidth="6" />
      <rect x="24" y="20" width="16" height="10" rx="3" fill="#bfeaff" />
      <circle cx="22" cy="44" r="5" fill="#39425f" />
      <circle cx="42" cy="44" r="5" fill="#39425f" />
    </>
  ),
  'see-cab': (
    <>
      <rect x="4" y="8" width="56" height="46" rx="12" fill="#c62f3a" />
      <rect x="11" y="14" width="42" height="26" rx="6" fill="#bfeaff" />
      <path d="M11 32h42v8H11z" fill="#86cf5f" />
      <path d="M24 40 31 27M40 40 33 27" stroke="#9a6233" strokeWidth="3.5" />
      <circle cx="20" cy="47" r="3.5" fill="#fff" />
      <circle cx="32" cy="47" r="3.5" fill="#ffd54a" />
      <circle cx="44" cy="47" r="3.5" fill="#7ee081" />
    </>
  ),
  undo: <path d="M25 14 11 27l14 13M12 27h25a14 14 0 0 1 0 28H24" stroke="#334a68" strokeWidth="7" fill="none" />,
  broom: (
    <>
      <path d="M48 8 32 32" stroke="#b9793f" strokeWidth="6" />
      <path d="M24 28 40 39 30 57Q16 56 8 47Z" fill="#fbbf24" />
      <path d="M24 28 40 39" stroke="#e53935" strokeWidth="6" />
    </>
  ),
  wand: (
    <>
      <path d="M12 54 36 28" stroke="#6d4bd8" strokeWidth="7" />
      <path d="m42 8 4 10 11 1-8 7 2 11-9-6-10 6 3-11-8-7 11-1Z" fill="#ffd23c" stroke="#f59e0b" strokeWidth="2" />
    </>
  ),
  body: (
    <>
      <rect x="8" y="22" width="48" height="24" rx="9" fill="#e53935" />
      <circle cx="20" cy="49" r="8" fill="#39425f" />
      <circle cx="44" cy="49" r="8" fill="#39425f" />
    </>
  ),
  colour: (
    <>
      <path d="M12 30h40v22a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6Z" fill="#94a3b8" />
      <path d="M12 30q8 14 14 2 6 18 13 0 6 9 13-2Z" fill="#e53935" />
      <ellipse cx="32" cy="29" rx="20" ry="7" fill="#ff6b66" />
      <path d="M14 28q18-34 36 0" stroke="#64748b" strokeWidth="4" fill="none" />
    </>
  ),
  top: (
    <>
      <path d="M24 24h16l3 32H21Z" fill="#39425f" />
      <path d="M18 14h28v11H18z" fill="#39425f" />
      <path d="M18 24h28" stroke="#ffd54a" strokeWidth="5" />
    </>
  ),
  wheels: (
    <>
      <circle cx="32" cy="32" r="24" fill="#39425f" />
      <circle cx="32" cy="32" r="15" fill="#f1f5f9" />
      <path d="M32 17v30M17 32h30" stroke="#39425f" strokeWidth="5" />
      <circle cx="32" cy="32" r="5" fill="#ffd54a" />
    </>
  ),
  slow: (
    <>
      <path d="M10 42q2-26 22-26t22 26Z" fill="#22a35a" />
      <path d="M22 40l4-14h12l4 14M26 26l-9 5M38 26l9 5" stroke="#15803d" strokeWidth="3" />
      <circle cx="55" cy="35" r="7" fill="#86d99a" />
      <circle cx="57" cy="33" r="1.8" fill="#14532d" />
      <path d="M16 42v9M46 42v9" stroke="#86d99a" strokeWidth="8" />
    </>
  ),
  fast: (
    <>
      <ellipse cx="29" cy="42" rx="19" ry="12" fill="#d6a26a" />
      <circle cx="48" cy="31" r="10" fill="#d6a26a" />
      <path d="M43 23 32 5M50 22 45 3" stroke="#d6a26a" strokeWidth="7" />
      <circle cx="52" cy="29" r="2" fill="#422006" />
      <circle cx="10" cy="38" r="5" fill="#fff" />
      <path d="M18 54h12M38 54h11" stroke="#b98450" strokeWidth="6" />
    </>
  ),
  start: <path d="M20 10v44l36-22Z" fill="#fff" />,
  stop: <rect x="15" y="15" width="34" height="34" rx="7" fill="#fff" />,
  whistle: (
    <>
      <path d="M6 24h36a15 15 0 1 1-15 15v-5H6Z" fill="#f59e0b" />
      <circle cx="42" cy="39" r="6" fill="#fff3c4" />
      <path d="M44 16l3-9M53 19l7-6M34 16l-2-8" stroke="#0ea5e9" strokeWidth="4" />
    </>
  ),
  things: (
    <>
      <path d="M4 34 20 18l16 16" stroke="#e5483f" strokeWidth="6" />
      <path d="M8 33v23h24V33L20 21Z" fill="#fde68a" />
      <rect x="16" y="42" width="9" height="14" fill="#8a4b2d" />
      <path d="M47 38v18" stroke="#9a6233" strokeWidth="6" />
      <circle cx="47" cy="24" r="14" fill="#43a047" />
    </>
  ),
  rub: (
    <>
      <path d="M36 8 58 30 34 54H20L8 42Z" fill="#ff8fb8" />
      <path d="M22 22 44 44 34 54H20L8 42Z" fill="#e6f0ff" />
      <path d="M36 8 58 30 34 54H20L8 42ZM22 22l22 22" stroke="#334a68" strokeWidth="4" />
      <path d="M26 58h32" stroke="#334a68" strokeWidth="5" />
    </>
  ),
  land: (
    <>
      <circle cx="47" cy="16" r="9" fill="#ffd23c" />
      <path d="M3 54 22 20l12 20 7-10 20 24Z" fill="#7f8bb0" />
      <path d="m22 20-7 12h13Z" fill="#fff" />
      <path d="M2 54q30-14 60 0v6H2Z" fill="#6cc255" />
    </>
  ),
};
export const Icon = ({ id }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {P[id]}
  </svg>
);
