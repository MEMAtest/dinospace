import { Clockwork } from './Clockwork.jsx';
import { useRef, useState } from 'react';
import { clockAngles, formatClock, advanceClock } from '../../data/timeLineAdventure.js';
import { clockTimeAtPoint } from '../../data/timeLineInteraction.js';

export function LearningClock({ time, label = 'Learning clock', onChange, disabled = false, compact = false }) {
  const [hand, setHand] = useState('hour');
  const dragRef = useRef(null);

  const angles = clockAngles(time);
  const point = e => {
    const drag = dragRef.current;
    if (drag?.pointerId !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    drag.time = clockTimeAtPoint(drag.time, drag.hand, (e.clientX - r.left) / r.width * 200, (e.clientY - r.top) / r.height * 200);
    onChange?.(drag.time);
  };
  const stopDrag = e => { if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null; };
  const editable = !!onChange && !disabled;
  return <div className="maths-learning-clock mx-auto max-w-sm">
    <div className="clock-window"><div className="clock-bezel">
    <Clockwork angles={angles} />
    <svg viewBox="0 0 200 200" tabIndex={editable ? 0 : undefined} role="img" aria-label={editable ? label + '. Left and right change hours. Up and down change minutes.' : label}
      onKeyDown={event => {
        const step = { ArrowLeft:-60, ArrowRight:60, ArrowUp:15, ArrowDown:-15 }[event.key];
        if (!editable || !step) return;
        event.preventDefault();
        setHand(Math.abs(step) === 60 ? 'hour' : 'minute');
        onChange(advanceClock(time,step));
      }} data-hour-angle={angles.hour} data-minute-angle={angles.minute} className={`maths-clock-face mx-auto max-w-full drop-shadow-lg ${compact ? 'h-auto w-[min(58vw,17rem)] sm:w-[min(45vw,22rem)]' : 'h-auto w-[min(64vw,19rem)]'} ${editable ? 'touch-none cursor-grab' : ''}`}
      onPointerDown={e => {
        if (!editable || dragRef.current || e.button !== 0) return;
        const r=e.currentTarget.getBoundingClientRect();
        const x=(e.clientX-r.left)*200/r.width-100, y=(e.clientY-r.top)*200/r.height-100;
        const distance=(degrees,length)=>Math.hypot(x-Math.sin(degrees*Math.PI/180)*length, y+Math.cos(degrees*Math.PI/180)*length);
        const h=distance(angles.hour,35), m=distance(angles.minute,50);
        const tip=Math.min(h,m)<14;
        const selected=tip && Math.abs(h-m)>5 ? (h < m ? 'hour' : 'minute') : hand;
        setHand(selected);
        dragRef.current = { pointerId: e.pointerId, time, hand:selected };
        e.currentTarget.setPointerCapture(e.pointerId);
        if (!tip) point(e);
      }}
      onPointerMove={e => { if (editable) point(e); }}
      onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
      <circle cx="100" cy="100" r="96" fill="#0c4a6e" /><circle cx="100" cy="100" r="89" fill="#fffbeb" stroke="#fbbf24" strokeWidth="4" />
      {Array.from({ length: 60 }, (_, i) => <line key={i} x1="100" y1={i % 5 ? 16 : 14} x2="100" y2={i % 5 ? 19 : 23} stroke={i % 5 ? '#cbd5e1' : '#0c4a6e'} strokeWidth={i % 5 ? 1 : 2} transform={`rotate(${i * 6} 100 100)`} />)}
      {Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6 - Math.PI / 2; return <text key={i} x={100 + 64 * Math.cos(a)} y={100 + 64 * Math.sin(a)} textAnchor="middle" dominantBaseline="central" fill="#173b77" fontSize="16" fontWeight="900">{i + 1}</text>; })}
      <line x1="100" y1="108" x2="100" y2="61" stroke="#be123c" strokeWidth="10" strokeLinecap="round" transform={`rotate(${angles.hour} 100 100)`} />
      <line x1="100" y1="111" x2="100" y2="47" stroke="#0369a1" strokeWidth="6" strokeLinecap="round" transform={`rotate(${angles.minute} 100 100)`} /><circle cx="100" cy="100" r="7" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
    </svg></div></div>
    {editable ? <div className="clock-tools">
      <div className="clock-switch">
        <button type="button" data-clock-hand="hour" aria-pressed={hand==='hour'} onClick={()=>setHand('hour')}>Hour</button>
        <output aria-live="polite">{formatClock(time)}</output>
        <button type="button" data-clock-hand="minute" aria-pressed={hand==='minute'} onClick={()=>setHand('minute')}>Minutes</button>
      </div>
      <div className="clock-steps">
        {[-1,1].map(d=><button key={d} type="button" aria-label={hand === 'hour' ? (d<0?'Hour earlier':'Hour later') : (d<0?'Minute hand back 15 minutes':'Minute hand forward 15 minutes')}
          onClick={() => onChange(advanceClock(time, d*(hand === 'hour' ? 60 : 15)))}>{d<0?'−':'+'}{hand==='hour'?'1 hour':'15 min'}</button>)}
      </div>
    </div> : null}
  </div>;
}
