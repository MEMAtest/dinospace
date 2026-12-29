const cup = (x, y, s, fill) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-13-10h26l-4 23h-18Z" fill={fill} /><path d="M-15-11h30" stroke="#fff" strokeWidth="5" /><circle cx="-4.5" cy="0" r="2.2" fill="#2a3157" /><circle cx="4.5" cy="0" r="2.2" fill="#2a3157" /><path d="M-4 6q4 4 8 0" stroke="#2a3157" strokeWidth="2.2" /></g>;
const HUE = { blue: '#2f8dff', red: '#f0414f', yellow: '#ffc21f' };
const marble = (x, y, r, a = '#ff3d63', b = '#ffd84a') => <g key={`${x}${y}`}><circle cx={x} cy={y} r={r} fill={a} /><path d={`M${x - r * 0.8} ${y + r * 0.35}q${r * 0.8} ${-r * 1.1} ${r * 1.65} ${-r * 0.55}`} stroke={b} strokeWidth={r * 0.42} /><circle cx={x - r * 0.35} cy={y - r * 0.42} r={r * 0.2} fill="#fff" /></g>;
const note = (fill) => <><ellipse cx="20" cy="47" rx="10" ry="7.5" fill={fill} transform="rotate(-18 20 47)" /><ellipse cx="46" cy="41" rx="10" ry="7.5" fill={fill} transform="rotate(-18 46 41)" /><path d="M28 46V16l26-6v30" stroke={fill} strokeWidth="5" /><path d="M28 19l26-6" stroke={fill} strokeWidth="9" /></>;

const P = {
  undo: <path d="M25 14 11 27l14 13M12 27h25a14 14 0 0 1 0 28H24" stroke="#334a68" strokeWidth="7" />,
  bin: <><path d="M14 20h36l-4 36a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4Z" fill="#94a3b8" /><path d="M10 18h44" stroke="#64748b" strokeWidth="7" /><path d="M25 14q0-7 7-7t7 7" stroke="#64748b" strokeWidth="5" /><path d="M26 29v21M38 29v21" stroke="#fff" strokeWidth="4.5" /></>,
  broom: <><path d="M48 8 32 32" stroke="#b9793f" strokeWidth="6" /><path d="M24 28 40 39 30 57Q16 56 8 47Z" fill="#fbbf24" /><path d="M24 28 40 39" stroke="#e53935" strokeWidth="6" /></>,
  wand: <><path d="M12 54 36 28" stroke="#6d4bd8" strokeWidth="7" /><path d="m42 8 4 10 11 1-8 7 2 11-9-6-10 6 3-11-8-7 11-1Z" fill="#ffd23c" stroke="#f59e0b" strokeWidth="2" /></>,
  go: <path d="M20 10v44l36-22Z" fill="#fff" />,
  stop: <rect x="15" y="15" width="34" height="34" rx="7" fill="#fff" />,
  marbles1: marble(32, 32, 19),
  marbles3: <>{marble(32, 19, 13)}{marble(17, 44, 13, '#1f8dff', '#a5f3ff')}{marble(47, 44, 13, '#22b45c', '#eaff7a')}</>,
  marbles5: <>{marble(32, 32, 10.5, '#9b4dff', '#ffb3f0')}{marble(14, 17, 10.5)}{marble(50, 17, 10.5, '#1f8dff', '#a5f3ff')}{marble(14, 48, 10.5, '#22b45c', '#eaff7a')}{marble(50, 48, 10.5, '#ff8a1f', '#fff3b0')}</>,
  // Standing back to see it all, or close behind the marble.
  'see-wall': <><rect x="8" y="5" width="48" height="53" rx="7" fill="#3aa7e8" /><rect x="13" y="10" width="38" height="42" rx="3" fill="#fff3da" /><path d="M18 19h20M28 30h18M18 41h18" stroke="#ff7a1f" strokeWidth="5" />{marble(44, 19, 4.5)}</>,
  'see-follow': <><circle cx="27" cy="27" r="20" fill="#fff3da" stroke="#334a68" strokeWidth="6" /><path d="M42 42 56 56" stroke="#334a68" strokeWidth="9" /><path d="M15 36 37 41" stroke="#ff7a1f" strokeWidth="5" />{marble(27, 26, 10)}</>,
  place: <><path d="M5 14 23 7v43L5 57Z" fill="#86cf5f" /><path d="M23 7 41 14v43L23 50Z" fill="#ffd97a" /><path d="M41 14 59 7v43L41 57Z" fill="#5fc0f5" /><path d="M32 45c-9-10-12-14-12-20a12 12 0 0 1 24 0c0 6-3 10-12 20Z" fill="#e5483f" /><circle cx="32" cy="25" r="5" fill="#fff" /></>,
  next: <><rect x="6" y="6" width="52" height="52" rx="9" fill="#3aa7e8" /><rect x="12" y="12" width="40" height="40" rx="4" fill="#fff3da" /><path d="m32 15 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#ffc31f" stroke="#f59e0b" strokeWidth="2" /></>,
  bells: <><path d="M32 8q17 2 17 24l5 13H10l5-13Q15 10 32 8Z" fill="#ffc31f" /><path d="M9 46h46" stroke="#e89a00" strokeWidth="6" /><circle cx="32" cy="54" r="6" fill="#b3541e" /></>,
  stars: <path d="m32 5 8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2Z" fill="#ffcf2e" stroke="#f59e0b" strokeWidth="3" />,
  loops: <><path d="M4 52h56" stroke="#2f86ff" strokeWidth="7" /><circle cx="32" cy="30" r="19" stroke="#2f86ff" strokeWidth="7" />{marble(32, 18, 7)}</>,
  music: note('#a066ff'),
  bounce: <><path d="M14 50v9M50 50v9" stroke="#5b34c9" strokeWidth="6" /><path d="M8 48h48" stroke="#8b5cf6" strokeWidth="9" /><path d="M14 38q4-26 18-26t18 16" stroke="#ff9f3d" strokeWidth="4" strokeDasharray="1 8" />{marble(32, 14, 9)}</>,
  tunnels: <><path d="M6 54V34a26 26 0 0 1 52 0v20Z" fill="#14b8a6" /><path d="M17 54V35a15 15 0 0 1 30 0v19Z" fill="#134e4a" /><path d="M6 34a26 26 0 0 1 52 0" stroke="#ffcf2e" strokeWidth="6" />{marble(32, 44, 9)}</>,
  boom: <><path d="m16 44 26-30 11 9-24 31Z" fill="#4453d6" /><path d="m39 12 16 13" stroke="#ffd23c" strokeWidth="6" /><circle cx="20" cy="47" r="11" fill="#b3541e" /><circle cx="20" cy="47" r="4" fill="#ffd23c" />{marble(56, 9, 6)}</>,
  fly: <><path d="M32 4a19 19 0 0 1 19 19c0 9-8 15-12 20H25c-4-5-12-11-12-20A19 19 0 0 1 32 4Z" fill="#ff4d6d" /><path d="M32 4c-6 6-8 12-8 19s2 14 4 20h8c2-6 4-13 4-20s-2-13-8-19Z" fill="#ffd23c" /><path d="M26 44v6M38 44v6" stroke="#8a5a34" strokeWidth="3" /><rect x="22" y="49" width="20" height="11" rx="3" fill="#c98a4b" /></>,
  own: <><rect x="6" y="6" width="52" height="52" rx="9" fill="#ff8f5c" /><rect x="12" y="12" width="40" height="40" rx="4" fill="#fff3da" /><path d="M18 46 40 24" stroke="#2f86ff" strokeWidth="8" /><path d="M34 16 48 30" stroke="#334a68" strokeWidth="11" /></>,
  puzzle: <path d="M10 22h13c-4-12 14-12 10 0h13v12c12-4 12 14 0 10v12H33c4-12-14-12-10 0H10Z" fill="#8b5cf6" stroke="#6d3fe0" strokeWidth="3" />,
  tick: <path d="m12 33 14 14 27-30" stroke="#fff" strokeWidth="11" />,
};
export const Icon = ({ id }) => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{P[id]}</svg>;
// The marble dropping into the cup of the right colour.
export const CupIcon = ({ colour }) => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{cup(32, 42, 1.42, HUE[colour])}{marble(32, 12, 9)}</svg>;
