const P = {
  shops: <><path d="M9 30h46v27H9z" fill="#fff6e2" /><path d="M36 38h12v19H36z" fill="#c2688c" /><path d="M15 38h15v11H15z" fill="#8fd9ff" /><path d="M6 12h52l3 15a7 7 0 0 1-11 4 9 9 0 0 1-12 0 9 9 0 0 1-12 0 9 9 0 0 1-12 0A7 7 0 0 1 3 27Z" fill="#ff5d6c" /><path d="M17 12h10l-1 19a9 9 0 0 1-12 0ZM37 12h10l3 19a9 9 0 0 1-12 0Z" fill="#fff" /></>,
  undo: <path d="M25 14 11 27l14 13M12 27h25a14 14 0 0 1 0 28H24" stroke="#334a68" strokeWidth="7" fill="none" />,
  gift: <><path d="M9 29h46v27H9z" fill="#ff5d8f" /><path d="M5 19h54v12H5z" fill="#ff7fa8" /><path d="M27 19h10v37H27z" fill="#ffd23c" /><path d="M32 18C18 18 14 5 22 5c7 0 10 13 10 13S35 5 42 5c8 0 4 13-10 13Z" stroke="#ffd23c" strokeWidth="5" /></>,
  paint: <><path d="M12 30h40v22a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6Z" fill="#94a3b8" /><path d="M12 30q8 14 14 2 6 18 13 0 6 9 13-2Z" fill="var(--pot,#e53935)" /><ellipse cx="32" cy="29" rx="20" ry="7" fill="var(--pot,#ff6b66)" /><path d="M14 28q18-34 36 0" stroke="#64748b" strokeWidth="4" fill="none" /></>,
  lock: <><path d="M20 30V20a12 12 0 0 1 24 0v10" stroke="#fff" strokeWidth="7" /><rect x="12" y="28" width="40" height="29" rx="7" fill="#fff" /></>,
  on: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#334a68" /><path d="M42 23q8 9 0 18M49 15q15 17 0 34" stroke="#0ea5e9" strokeWidth="5.5" /></>,
  off: <><path d="M6 24h12l16-13v42L18 40H6Z" fill="#94a3b8" /><path d="m43 24 15 16M58 24 43 40" stroke="#e5484d" strokeWidth="6.5" /></>,
};
export const Icon = ({ id }) => <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">{P[id]}</svg>;
