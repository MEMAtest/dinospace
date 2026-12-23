import Cue from '../shared/Cue.jsx';
import { useRef, useState } from 'react';
import { Nursery } from './Clockwork.jsx';
import { spot, trayTop, trayShape, toggleSnack } from './monsterFeast.js';
import { monsterCountVisualLabels } from '../../data/monsterMathEpisodes.js';
import './monsterFeast.css';

export default function MonsterTray({ model, marked, setMarked, locked, playSfx }) {
  const { count, emoji } = model;
  const labels = monsterCountVisualLabels(model);
  const { cols, rows } = trayShape(count);
  const box = useRef(null),
    mouth = useRef(null),
    press = useRef(null);
  const [drag, setDrag] = useState(null);
  const [flight, setFlight] = useState(null);
  const all = marked.length === count;
  const [feedback, setFeedback] = useState('');
  function toggle(index, from) {
    if (locked) return;
    setFeedback('');
    setFlight(marked.includes(index) ? null : { index, from });
    setMarked((old) => toggleSnack(old, index));
    playSfx('tap');
  }
  function down(e, index) {
    if (locked || !e.isPrimary || e.button !== 0 || press.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { index, id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function move(e) {
    const p = press.current;
    if (!p || p.id !== e.pointerId || marked.includes(p.index)) return;
    if (!drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
    const b = box.current.getBoundingClientRect();
    setFlight(null);
    setDrag({ index: p.index, x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height });
  }
  function cancel(e) {
    if (press.current?.id !== e.pointerId) return;
    press.current = null;
    setDrag(null);
  }
  function up(e) {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const b = mouth.current.getBoundingClientRect();
    const hit = e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
    cancel(e);
    if (!drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) toggle(p.index);
    else if (hit && !marked.includes(p.index)) toggle(p.index, drag);
    else setFeedback('Aim for the monster or tap a picture.');
  }
  const shown = locked
    ? [...marked, ...Array.from({ length: count }, (_, i) => i).filter((i) => !marked.includes(i))]
    : marked;
  return (
    <div className="feast">
      <p className="feast-cue" aria-live="polite">
        {locked
          ? 'All collected!'
          : feedback || (all ? 'All gone! Pick how many.' : <span className="said">Tap or drag each picture to the monster.</span>)}
      </p>
      <div className="feast-stage" ref={box} style={{ '--tray-top': trayTop * 100 + '%' }} data-dragging={!!drag}>
        <Nursery model={model} cols={cols} state={{ marked: shown, drag, flight: locked ? null : flight }} />
        <div ref={mouth} data-monster-mouth aria-label="Give to the monster">
          <span aria-hidden="true">👾</span>
        </div>
        <output className="feast-total">
          Given <b data-fed>{shown.length}</b>
        </output>
        {!locked && (
          <button
            type="button"
            className="feast-undo"
            disabled={!marked.length}
            onClick={() => toggle(marked.at(-1))}
          ><Cue kind="undo">Undo</Cue></button>
        )}
        <div className="feast-slots" role="group" aria-label={labels.group}>
          {Array.from({ length: count }, (_, i) => {
            const p = spot(i, count),
              rank = shown.indexOf(i);
            return (
              <button
                key={i}
                className="monster-count-token"
                type="button"
                style={{
                  left: p.x * 100 + '%',
                  top: ((p.y - trayTop) / (1 - trayTop)) * 100 + '%',
                  width: 100 / cols + '%',
                  height: 100 / rows + '%',
                }}
                aria-pressed={rank !== -1}
                aria-label={`${labels.picture} ${i + 1}`}
                disabled={locked}
                onPointerDown={(e) => down(e, i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={cancel}
                onLostPointerCapture={cancel}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (!e.detail) toggle(i);
                }}
              >
                {rank === -1 ? (
                  <span aria-hidden="true" hidden={drag?.index === i}>
                    {emoji}
                  </span>
                ) : (
                  <b>{rank + 1}</b>
                )}
              </button>
            );
          })}
        </div>
        {drag && (
          <span className="feast-ghost" style={{ left: drag.x * 100 + '%', top: drag.y * 100 + '%' }}>
            {emoji}
          </span>
        )}
      </div>
    </div>
  );
}
