import { Pond } from './TrailStage.jsx';
import { useRef } from 'react';
export const Frog = ({ compact = false }) => <svg viewBox="0 0 80 64" aria-hidden="true" className={`${compact ? 'h-8 w-10 sm:h-10 sm:w-12' : 'h-12 w-14'} drop-shadow-md`}>
  <ellipse cx="40" cy="45" rx="30" ry="16" fill="#15803d" /><ellipse cx="40" cy="34" rx="27" ry="22" fill="#4ade80" /><ellipse cx="40" cy="45" rx="18" ry="12" fill="#d9f99d" />
  <circle cx="24" cy="17" r="13" fill="#4ade80" /><circle cx="56" cy="17" r="13" fill="#4ade80" /><circle cx="24" cy="16" r="8" fill="white" /><circle cx="56" cy="16" r="8" fill="white" /><circle cx="26" cy="17" r="4" fill="#173b37" /><circle cx="54" cy="17" r="4" fill="#173b37" /><path d="M27 34 Q40 44 53 34" fill="none" stroke="#166534" strokeWidth="3" strokeLinecap="round" /><ellipse cx="16" cy="55" rx="13" ry="6" fill="#22c55e" /><ellipse cx="64" cy="55" rx="13" ry="6" fill="#22c55e" />
</svg>;

// A display scale, not 21 tiny tap targets. Large hop controls remain below it.
export default function NumberLineJourney({ limit, start, end, position: initial, step, choose, explore, count, setCount, total, trail = [], label, showRoute = false, onSwipe, disabled = false, compact = false }) {
  const pointer = useRef(null);
  const position = explore ? initial + count * explore : initial;
  const canHop = explore && position + explore >= 0 && position + explore <= limit;
  if (explore && count && !showRoute) {
    trail = Array.from({length:count}, (_, i) => initial + (i+1)*explore);
  }
  const pct = n => 10 + n / limit * 80;
  const x = n => 60 + n / limit * 480;
  const path = trail.length ? [explore ? initial : start, ...trail] : showRoute && Number.isInteger(start) && Number.isInteger(end) ? Array.from({ length: Math.abs(end - start) + 1 }, (_, i) => start + i * Math.sign(end - start)) : [];
  return <figure aria-label={label} className={`min-w-0 rounded-2xl border-2 border-teal-200 bg-gradient-to-b from-sky-50 to-lime-50 ${compact ? 'p-1 sm:p-3' : 'p-2 sm:p-4'}`}>
    <figcaption className={`flex flex-wrap justify-center gap-x-3 gap-y-0.5 font-black text-teal-950 ${step ? 'said' : ''} ${compact ? 'text-[11px] leading-tight sm:text-sm' : 'text-sm'}`}><span>{label}</span>{Number.isInteger(start) && <span>Start: {start}</span>}{Number.isInteger(end) && <span>Land: {end}</span>}</figcaption>
    <div className={`relative select-none ${compact ? 'number-line-track mt-1' : 'mt-2 h-40'}`} role="group" aria-label={`Number line from 0 to ${limit}`}>
      {step && <div className="pond-path" aria-hidden="true" dir={step < 0 ? 'rtl' : 'ltr'}>
        {Array.from({length:total}, (_,i) => <span key={i} data-jumped={i < trail.length}>{i < trail.length ? trail[i] : step > 0 ? '→' : '←'}</span>)}
      </div>}
      {choose && <button type="button" className="pond-choose" aria-label={`Choose ${label}`} onClick={choose} />}
      {step && <button type="button" className="pond-step" aria-label={`Jump to ${position + step}`}
        style={{left: `${pct(position + step)}%`}} onClick={() => onSwipe(step)}>{position + step}</button>}
      {explore && <div className="pond-explore">
        <button type="button" disabled={!count} onClick={() => setCount(0)}>Reset</button>
        <button type="button" disabled={!canHop} onClick={() => setCount(n => n+1)}>
          {explore < 0 ? '← Hop back' : 'Hop →'} · {count}
        </button>
      </div>}
      <Pond limit={limit} position={position} trail={trail} path={path} />
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <line x1="60" y1="104" x2="540" y2="104" stroke="#64748b" strokeWidth="3" />
        {path.slice(1).map((n, i) => <path key={`${i}:${n}`} data-hop-arc d={`M ${x(path[i])} 98 Q ${(x(path[i]) + x(n)) / 2} 48 ${x(n)} 98`} fill="none" stroke="#0f766e" strokeWidth="4" />)}
      </svg>
      {Array.from({ length: limit + 1 }, (_, n) => <div key={n} data-tick={n%2} data-start={start === n || undefined} data-land={position === n || undefined} className="absolute top-[65%] -translate-x-1/2 text-center" style={{ left: `${pct(n)}%` }}><span className={`mx-auto block w-0.5 ${compact ? 'h-[7px] sm:h-3' : 'h-3'} ${path.includes(n) ? 'bg-teal-700' : 'bg-slate-400'}`} /><span className={`mt-1 block font-black text-slate-800 ${compact ? 'text-xs leading-none sm:text-sm' : 'text-xs sm:text-sm'} `}>{n}</span></div>)}
      {Number.isInteger(position) && <div className={`absolute -translate-x-1/2 transition-[left] duration-300 motion-reduce:transition-none ${compact ? 'number-line-frog flex min-h-11 min-w-11 flex-col items-center' : 'top-[26px]'} ${onSwipe && !disabled ? 'touch-pan-y cursor-grab' : ''}`} style={{ left: `${pct(position)}%` }}
        onPointerDown={e => { if (!onSwipe || disabled) return; pointer.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={e => { const p = pointer.current; pointer.current = null; if (!p || disabled) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.abs(dx) >= 18 && Math.abs(dx) > Math.abs(dy)) onSwipe?.(dx > 0 ? 1 : -1); }}
        onPointerCancel={() => { pointer.current = null; }}><Frog compact={compact} /><span className="mx-auto block w-fit rounded-full bg-teal-800 px-2 text-xs font-black text-white">{position}</span></div>}
    </div>
  </figure>;
}
