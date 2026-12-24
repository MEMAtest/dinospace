// One picture to trace, filling the paper. The vehicle follows his finger along
// the current stroke; an animated hand shows the way when nothing is happening.
import { useEffect, useMemo, useRef, useState } from 'react';
import { advance, fitStrokes, reached, sample } from './bigTrace.js';

const STEP = 6, IDLE_MS = 3200;
const path = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const heading = (points, at) => {
  const a = points[Math.max(0, at - 2)], b = points[Math.min(points.length - 1, at + 2)];
  return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
};
// Cars and tractors face left as drawn; the rocket points up and to the right.
const turn = (vehicle, angle) => {
  if (vehicle === '🚀') return `rotate(${angle + 45})`;
  const rightwards = Math.abs(angle) < 89;
  return ['🚗', '🚜', '🚒', '🦕', '🦖'].includes(vehicle) && rightwards ? 'scale(-1,1)' : '';
};

const TracePaper = ({ item, done, onStroke, stroke }) => {
  const box = useRef(null), hand = useRef(null), active = useRef(null), idleSince = useRef(0);
  // The finger that finished the last stroke; it must lift before it can start the next.
  const spent = useRef(null);
  const [size, setSize] = useState(null);
  const [part, setPart] = useState(0); // how far along the current stroke, 0 to 1
  const still = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  useEffect(() => {
    const node = box.current;
    const measure = () => {
      const { width, height } = node.getBoundingClientRect();
      if (width && height) setSize({ width, height });
    };
    measure();
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    watch?.observe(node);
    window.addEventListener('resize', measure);
    return () => { watch?.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  const drawn = useMemo(() => {
    if (!size) return null;
    const short = Math.min(size.width, size.height);
    const road = Math.round(Math.max(48, Math.min(132, short * (item.kind === 'letter' ? 0.14 : item.kind === 'line' ? 0.22 : 0.16))));
    const pad = { x: road / 2 + Math.max(20, road * 0.45), y: road / 2 + Math.max(14, road * 0.3) };
    const strokes = fitStrokes(item.strokes, size.width, size.height, { pad, stretch: item.stretch }).map((points) => sample(points, STEP));
    return { road, reach: Math.max(52, road * 0.95), strokes };
  }, [item, size]);

  const current = drawn && !done ? drawn.strokes[stroke] : null;
  const cursor = current ? Math.round(part * (current.length - 1)) : 0;
  const at = useRef(0);
  useEffect(() => { at.current = cursor; }, [cursor]);

  // The hand: from the vehicle onwards, over and over, until he touches.
  useEffect(() => {
    if (!current || !hand.current) return undefined;
    let frame = null;
    idleSince.current = performance.now() - (stroke ? IDLE_MS - 900 : IDLE_MS - 1600);
    const place = (i, shown) => {
      const [x, y] = current[i];
      hand.current?.setAttribute('transform', `translate(${x} ${y})`);
      hand.current?.setAttribute('opacity', shown ? '1' : '0');
    };
    const draw = (now) => {
      const idle = now - idleSince.current - IDLE_MS;
      if (idle < 0 || active.current !== null) place(at.current, false);
      else if (still) place(at.current, true);
      else {
        const from = at.current, length = current.length - 1 - from;
        const time = Math.max(900, length * STEP * 3.2);
        place(from + Math.round(Math.min(1, (idle % (time + 700)) / time) * length), true);
      }
      frame = requestAnimationFrame(draw);
    };
    const run = () => { cancelAnimationFrame(frame); if (document.visibilityState !== 'hidden') frame = requestAnimationFrame(draw); };
    run();
    document.addEventListener('visibilitychange', run);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', run); };
  }, [current, stroke, still]);

  const point = (event) => {
    const rect = box.current.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };
  const move = (finger) => {
    const next = advance(current, at.current, finger, drawn.reach, STEP);
    if (next === at.current) return;
    at.current = next;
    if (reached(current, next, drawn.reach, STEP)) {
      spent.current = active.current;
      active.current = null;
      at.current = 0;
      setPart(0);
      onStroke(drawn.strokes.length);
    } else setPart(next / (current.length - 1));
  };
  // Landing on the vehicle takes hold of it, and so does sliding onto it: small
  // children often start again from the beginning of the road.
  const take = (event, finger) => {
    const here = current[at.current];
    if (Math.hypot(finger[0] - here[0], finger[1] - here[1]) > drawn.reach * 1.5) return;
    active.current = event.pointerId;
    try { box.current.setPointerCapture(event.pointerId); } catch { /* older WebView */ }
    move(finger);
  };
  const down = (event) => {
    idleSince.current = performance.now();
    if (!current || active.current !== null) return;
    const finger = point(event), here = current[at.current];
    // A dot only needs a touch.
    const isDot = current.every(([x, y]) => x === current[0][0] && y === current[0][1]);
    if (isDot) {
      if (Math.hypot(finger[0] - here[0], finger[1] - here[1]) <= drawn.reach * 1.3) onStroke(drawn.strokes.length);
      return;
    }
    take(event, finger);
  };
  const drag = (event) => {
    if (!current) return;
    if (active.current === null && event.buttons && spent.current !== event.pointerId) { take(event, point(event)); return; }
    if (event.pointerId !== active.current) return;
    idleSince.current = performance.now();
    move(point(event));
  };
  const up = (event) => {
    if (event.pointerId === active.current) active.current = null;
    if (event.pointerId === spent.current) spent.current = null;
    idleSince.current = performance.now();
  };

  const here = current?.[cursor];
  return <div ref={box} className="bt-paper" data-testid="trace-paper" data-kind={item.kind} data-id={item.id}
    onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
    {drawn && <svg width={size.width} height={size.height} role="img" aria-label="Follow the path with your finger" data-stroke={stroke} data-done={done || undefined}
      data-route={current ? current.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ') : ''}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {drawn.strokes.map((points, i) => <path key={`edge-${i}`} d={path(points)} className="bt-edge" strokeWidth={drawn.road + 10} />)}
        {drawn.strokes.map((points, i) => <path key={`bed-${i}`} d={path(points)} className="bt-bed" strokeWidth={drawn.road} />)}
        {drawn.strokes.map((points, i) => (done || i < stroke) && <path key={`done-${i}`} d={path(points)} className="bt-done" strokeWidth={drawn.road * 0.72} />)}
        {current && <>
          <path d={path(current)} className="bt-now" strokeWidth={drawn.road} />
          {cursor > 0 && <path d={path(current.slice(0, cursor + 1))} className="bt-done" strokeWidth={drawn.road * 0.72} />}
          <path d={path(current)} className="bt-dash" strokeWidth={Math.max(4, drawn.road * 0.08)} strokeDasharray={`${drawn.road * 0.18} ${drawn.road * 0.34}`} />
        </>}
      </g>
      {done && <g transform={`translate(${drawn.strokes.at(-1).at(-1).join(' ')})`} className="bt-arrived">
        <circle r={drawn.road * 0.56} className="bt-ride" />
        <text fontSize={drawn.road * 0.78}>{item.vehicle}</text>
      </g>}
      {current && <>
        {/* where this stroke ends, and where the later ones begin */}
        <g transform={`translate(${current.at(-1)[0]} ${current.at(-1)[1]})`}><text className="bt-goal" fontSize={drawn.road * 0.62}>⭐</text></g>
        {cursor < current.length - 3 && current.length > 4 && <g transform={`translate(${current[Math.min(current.length - 1, cursor + Math.round(drawn.road * 0.95 / STEP))].join(' ')}) rotate(${heading(current, Math.min(current.length - 1, cursor + Math.round(drawn.road * 0.95 / STEP)))})`}>
          <path d={`M${-drawn.road * 0.16} ${-drawn.road * 0.24}L${drawn.road * 0.2} 0L${-drawn.road * 0.16} ${drawn.road * 0.24}`} className="bt-arrow" strokeWidth={drawn.road * 0.13} />
        </g>}
        <g transform={`translate(${here[0]} ${here[1]})`} data-testid="trace-vehicle">
          <circle r={drawn.road * 0.56} className="bt-ride" />
          <text className="bt-vehicle" fontSize={drawn.road * 0.78} transform={turn(item.vehicle, heading(current, cursor))}>{item.vehicle}</text>
        </g>
        <g ref={hand} opacity="0" className="bt-hand" aria-hidden="true"><text fontSize={Math.max(48, drawn.road * 0.9)} x={Math.max(48, drawn.road * 0.9) * 0.1} y={Math.max(48, drawn.road * 0.9) * 0.46}>👆</text></g>
      </>}
    </svg>}
  </div>;
};

export default TracePaper;
