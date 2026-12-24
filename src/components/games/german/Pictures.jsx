import { cardArt } from '../memory/memoryArt.js';

// Each car part drawn so that no two look alike.
const PARTS = {
  Rad: <><circle cx="50" cy="50" r="42" fill="#334155" /><circle cx="50" cy="50" r="30" fill="#cbd5e1" />{[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x="46" y="24" width="8" height="26" rx="4" fill="#64748b" transform={`rotate(${a} 50 50)`} />)}<circle cx="50" cy="50" r="9" fill="#f59e0b" /></>,
  Reifen: <><circle cx="50" cy="50" r="34" fill="none" stroke="#1f2937" strokeWidth="22" /><circle cx="50" cy="50" r="42" fill="none" stroke="#6b7280" strokeWidth="7" strokeDasharray="6 7" /></>,
  Lenkrad: <><circle cx="50" cy="50" r="40" fill="none" stroke="#7c2d12" strokeWidth="11" /><path d="M14 50H86M50 50V88" stroke="#7c2d12" strokeWidth="10" /><circle cx="50" cy="50" r="13" fill="#ef4444" /></>,
  Tür: <><path d="M14 90V46Q34 10 58 10H86V90Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="5" strokeLinejoin="round" /><path d="M25 47Q40 20 60 19H77V47Z" fill="#bae6fd" /><rect x="60" y="58" width="18" height="7" rx="3" fill="#fef3c7" /></>,
  Licht: <><path d="M40 20Q14 24 14 50T40 80Z" fill="#fde047" stroke="#475569" strokeWidth="6" strokeLinejoin="round" />{[24, 50, 76].map((y) => <path key={y} d={`M52 ${y}H90`} stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />)}</>,
  Sitz: <><path d="M30 12Q46 6 50 20L58 58H82Q92 60 90 72L86 78H40Q32 78 30 68L20 26Q18 14 30 12Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="5" strokeLinejoin="round" /><path d="M44 80L40 92M80 80L84 92" stroke="#475569" strokeWidth="7" strokeLinecap="round" /></>,
};
const NUMBERS = ['Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn'];

export const PartPicture = ({ name }) => <svg viewBox="0 0 100 100" aria-hidden="true">{PARTS[name]}</svg>;

export default function Picture({ mode, option }) {
  if (mode === 'paint') return <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 34H80L73 90H27Z" fill="#e2e8f0" stroke="#475569" strokeWidth="4" strokeLinejoin="round" /><ellipse cx="50" cy="34" rx="30" ry="11" fill={option.hex} stroke="#475569" strokeWidth="4" /><path d="M24 40Q22 62 30 60T34 44Q44 50 52 45Q56 70 63 66T66 44L76 41" fill={option.hex} /><path d="M22 34Q50 -8 78 34" fill="none" stroke="#475569" strokeWidth="4" /></svg>;
  if (mode === 'park') return <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M4 40L50 6L96 40V96H4Z" fill={option.hex} stroke="#334155" strokeWidth="4" strokeLinejoin="round" /><rect x="18" y="46" width="64" height="50" rx="4" fill="#1e293b" /><path d="M18 56H82" stroke="#94a3b8" strokeWidth="5" /></svg>;
  if (mode === 'parts') return <PartPicture name={option.name} />;
  const number = NUMBERS.indexOf(option.name) + 1;
  if (mode === 'numbers' && number) return <span className="gg-number" aria-hidden="true"><b>{number}</b><span>{Array.from({ length: number }, (_, i) => <i key={i} />)}</span></span>;
  const art = cardArt(option.emoji);
  return art ? <img src={art.src} alt="" draggable="false" /> : <span className="gg-emoji" aria-hidden="true">{option.emoji}</span>;
}
