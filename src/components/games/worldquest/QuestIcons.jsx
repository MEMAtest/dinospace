const P = {
  passport: <><rect x="11" y="5" width="42" height="54" rx="6" fill="#d6453f" /><path d="M11 11a6 6 0 0 1 6-6h3v54h-3a6 6 0 0 1-6-6Z" fill="#a92f2c" /><circle cx="37" cy="27" r="11" stroke="#ffd66b" strokeWidth="3.5" /><path d="M26 27h22M37 16q-8 11 0 22q8-11 0-22" stroke="#ffd66b" strokeWidth="2.6" /><path d="M28 48h18" stroke="#ffd66b" strokeWidth="4" /></>,
  museum: <><path d="M6 24 32 7l26 17Z" fill="#ffd66b" /><path d="M9 25h46v6H9z" fill="#f2b632" /><path d="M13 32h7v18h-7zM28.500 32h7v18h-7zM44 32h7v18h-7z" fill="#fff1cf" /><path d="M7 51h50v7H7z" fill="#f2b632" /><circle cx="32" cy="17" r="3.500" fill="#d6453f" /></>,
  quiz: <><path d="M8 14a7 7 0 0 1 7-7h34a7 7 0 0 1 7 7v23a7 7 0 0 1-7 7H30L18 56V44h-3a7 7 0 0 1-7-7Z" fill="#8a5cf0" /><path d="M25 20q1-6 7.500-6 7 0 7 6.500 0 4-4.500 6.500-3 1.500-3 4.500" stroke="#fff" strokeWidth="5" /><circle cx="32" cy="38" r="3" fill="#fff" /></>,
  on: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#334a68" /><path d="M42 23q8 9 0 18M49 15q15 17 0 34" stroke="#0ea5e9" strokeWidth="5.500" /></>,
  off: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#94a3b8" /><path d="m43 24 15 16M58 24 43 40" stroke="#e5484d" strokeWidth="6.500" /></>,
  siren: <><path d="M14 44V30a18 18 0 0 1 36 0v14Z" fill="#ff4d4d" /><path d="M24 40V31a8 8 0 0 1 8-8" stroke="#ffc2c2" strokeWidth="5" /><rect x="8" y="44" width="48" height="12" rx="5" fill="#39425f" /></>,
  globe: <><circle cx="32" cy="32" r="25" fill="#2fa8ea" /><path d="M14 20q10-10 18-3t-4 12-3 12-9-6-2-15ZM38 34q9-4 14 2-2 11-11 15-6-9-3-17ZM42 13q6 3 8 8-6 3-9-1Z" fill="#6cc24a" /></>,
  next: <path d="M16 32h30M34 18l14 14-14 14" stroke="#fff" strokeWidth="9" />,
  hear: <><path d="M8 25h11l14-12v38L19 39H8Z" fill="currentColor" /><path d="M42 24q7 8 0 16" stroke="currentColor" strokeWidth="6" /></>,
  stickers: <><rect x="8" y="5" width="48" height="54" rx="8" fill="#8a5cf0" /><path d="M8 13a8 8 0 0 1 8-8h3v54h-3a8 8 0 0 1-8-8Z" fill="#6d3fd4" /><path d="m38 17 4.700 9.600 10.500 1.500-7.600 7.400 1.800 10.500-9.400-5-9.400 5 1.800-10.500-7.600-7.400 10.500-1.500Z" fill="#ffd23c" stroke="#fff" strokeWidth="3" /></>,
  lock: <><path d="M20 30V20a12 12 0 0 1 24 0v10" stroke="#8fa0bd" strokeWidth="7" /><rect x="12" y="28" width="40" height="29" rx="7" fill="#8fa0bd" /></>,
};
export const Icon = ({ id }) => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{P[id]}</svg>;
// The shape of the hole in the pot.
export const Hole = ({ shape }) => <svg viewBox="0 0 100 100" aria-hidden="true" data-shape={shape}>{shape === 'round' ? <circle cx="50" cy="50" r="38" /> : shape === 'square' ? <rect x="14" y="14" width="72" height="72" rx="5" /> : shape === 'three' ? <path d="M50 11 92 84H8Z" /> : <path d="M37 10a40 40 0 1 1-1 80 9 9 0 0 1 0-15 26 26 0 0 0 1-50 9 9 0 0 1 0-15Z" />}</svg>;
