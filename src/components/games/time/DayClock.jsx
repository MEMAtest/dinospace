import { useEffect, useRef } from 'react';
import { clockAngles, formatClock } from '../../../data/timeLineAdventure.js';
import { handTo, pickHand } from './dayMaths.js';
import { LongHand, ShortHand } from './Hands.jsx';

const KEYS = { ArrowLeft: ['hour', -1], ArrowRight: ['hour', 1], ArrowUp: ['minute', 15], ArrowDown: ['minute', -15] };

// A big clock whose hands a finger turns. `onTurn` follows the finger and
// `onLet` says which hand was let go.
export default function DayClock({ time, hoursOnly = false, locked = false, glow = null, small = false, onTurn, onLet }) {
  const drag = useRef(null);
  const latest = useRef(time);
  useEffect(() => { latest.current = time; }, [time]);
  const angles = clockAngles(time);
  const at = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * 200, ((event.clientY - box.top) / box.height) * 200];
  };
  const turn = (event) => {
    const next = handTo(latest.current, drag.current.hand, ...at(event));
    if (next.hour === latest.current.hour && next.minute === latest.current.minute) return;
    latest.current = next;
    onTurn(next);
  };
  const end = (event, cancelled) => {
    if (drag.current?.id !== event.pointerId) return;
    const { hand, from } = drag.current, now = latest.current;
    drag.current = null;
    if (!cancelled) onLet(now, hand, now.hour !== from.hour || now.minute !== from.minute);
  };
  return <svg className="tt-clock" viewBox="0 0 200 200" tabIndex={locked ? undefined : 0} role="img" data-time={formatClock(time)} data-still={small || undefined}
    aria-hidden={small || undefined} aria-label={`Clock showing ${formatClock(time)}. Left and right change hours. Up and down change minutes.`}
    onKeyDown={(event) => {
      const step = KEYS[event.key];
      if (locked || !step || (hoursOnly && step[0] === 'minute')) return;
      event.preventDefault();
      const total = (((time.hour % 12) * 60 + time.minute + step[1] * (step[0] === 'hour' ? 60 : 1)) + 720) % 720;
      const next = { hour: Math.floor(total / 60) || 12, minute: total % 60 };
      latest.current = next;
      onTurn(next);
      onLet(next, step[0]);
    }}
    onPointerDown={(event) => {
      if (locked || drag.current || event.button !== 0) return;
      latest.current = time;
      drag.current = { id: event.pointerId, hand: pickHand(time, ...at(event), hoursOnly), from: time };
      event.currentTarget.setPointerCapture(event.pointerId);
      turn(event);
    }}
    onPointerMove={(event) => { if (drag.current?.id === event.pointerId) turn(event); }}
    onPointerUp={(event) => end(event)} onPointerCancel={(event) => end(event, true)} onLostPointerCapture={(event) => end(event, true)}>
    <circle cx="100" cy="100" r="99" fill="#f59e0b" />
    <circle cx="100" cy="100" r="92" fill="#fffdf4" stroke="#b45309" strokeWidth="2" />
    {Array.from({ length: 60 }, (_, i) => <line key={i} x1="100" y1="9" x2="100" y2={i % 5 ? 11 : 13} stroke={i % 5 ? '#cbd5e1' : '#1e3a8a'} strokeWidth={i % 5 ? 1 : 2.5} transform={`rotate(${i * 6} 100 100)`} />)}
    {Array.from({ length: 12 }, (_, i) => {
      const a = ((i + 1) * Math.PI) / 6 - Math.PI / 2;
      return <text key={i} data-hour={i + 1} x={100 + 78 * Math.cos(a)} y={100 + 78 * Math.sin(a)} textAnchor="middle" dominantBaseline="central" fill="#1e3a8a" fontSize="19" fontWeight="900">{i + 1}</text>;
    })}
    <circle cx="100" cy="100" r="67" fill="#fff" stroke="#fde9c4" strokeWidth="1.5" />
    <g transform={`translate(100 100) rotate(${angles.hour})`}><ShortHand className="tt-short" data-glow={glow === 'hour' || undefined} /></g>
    <g transform={`translate(100 100) rotate(${angles.minute})`}><LongHand className="tt-long" data-glow={glow === 'minute' || undefined} /></g>
    <circle cx="100" cy="100" r="6.5" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
  </svg>;
}
