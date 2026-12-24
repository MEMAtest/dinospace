import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { NOTE_COLOURS, PLAYERS, petArt, stageLayout } from './bandPlan.js';
import Tap from './Tap.jsx';
import { Instrument } from './BandArt.jsx';

const move = (el, frames, duration) => { el?.animate?.(frames, { duration, easing: 'ease-out' }); };
const SWING = { uke: [['right', 24], ['body', -3]], xylo: [['left', 22], ['right', -22]], drum: [['left', 24], ['right', -24]], trumpet: [['body', -9]], shaker: [['left', -30], ['right', 30]] };

// Curtains, lights and the five players. `ref` makes one of them perform.
export default function BandStage({ ref, press, glow, reduced }) {
  const box = useRef(null), players = useRef({}), sky = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useImperativeHandle(ref, () => {
    const perform = (id, note = 0, quiet = false) => {
      const el = players.current[id];
      if (!el) return;
      el.dataset.playing = '';
      clearTimeout(el.rest);
      el.rest = setTimeout(() => { delete el.dataset.playing; }, 300);
      if (reduced) return;
      move(el.firstChild, [{ transform: 'none' }, { transform: 'translateY(-9%) scale(1.06,1.03)', offset: 0.35 }, { transform: 'translateY(0) scale(1.07,.94)', offset: 0.7 }, { transform: 'none' }], 340);
      SWING[id].forEach(([part, turn]) => move(el.querySelector(`[data-part="${part}"]`), [{ transform: 'none' }, { transform: `rotate(${turn}deg)`, offset: 0.3 }, { transform: 'none' }], 260));
      if (id === 'xylo') move(el.querySelector(`[data-part="note${note}"]`), [{ transform: 'none' }, { transform: 'translateY(3px) scale(1.18)', offset: 0.3 }, { transform: 'none' }], 320);
      if (quiet || sky.current.childElementCount > 18) return;
      const bit = document.createElement('i'), at = el.getBoundingClientRect(), from = box.current.getBoundingClientRect();
      bit.textContent = id === 'drum' || id === 'shaker' ? '✦' : '♪';
      bit.style.cssText = `left:${at.left - from.left + at.width * (0.3 + Math.random() * 0.4)}px;top:${at.top - from.top + at.height * 0.2}px;color:${NOTE_COLOURS[id === 'drum' ? 0 : id === 'shaker' ? 2 : note]};font-size:${Math.max(22, at.width * 0.2)}px`;
      bit.onanimationend = () => bit.remove();
      sky.current.append(bit);
    };
    return {
      perform,
      cheer() {
        PLAYERS.forEach(({ id }, i) => move(players.current[id], [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-5deg)', offset: 0.25 }, { transform: 'none', offset: 0.5 }, { transform: 'translateY(-10%) rotate(5deg)', offset: 0.75 }, { transform: 'none' }], 900 + i * 60));
      },
      wiggle(id) { if (!reduced) move(players.current[id], [{ transform: 'none' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], 300); },
    };
  }, [reduced]);

  const { spots, size: s } = stageLayout(size.w, size.h - 24);
  return <div className="bd-stage" ref={box}>
    <i className="bd-back" aria-hidden="true" />
    <i className="bd-beam is-one" aria-hidden="true" /><i className="bd-beam is-two" aria-hidden="true" />
    <i className="bd-floor" aria-hidden="true" />
    <i className="bd-curtain is-left" aria-hidden="true" /><i className="bd-curtain is-right" aria-hidden="true" />
    <i className="bd-valance" aria-hidden="true" />
    <div className="bd-players" data-tell="animal">
      {size.w > 0 && PLAYERS.map(({ id, pet, name }, i) => <Tap key={id} className="bd-player" data-player={id} data-glow={glow === id || undefined} aria-label={name}
        ref={(el) => { players.current[id] = el; }} style={{ left: spots[i].x, top: spots[i].y, width: s, height: s }} run={() => press(id)}>
        <span><span className="bd-bob" style={{ animationDelay: `${i * -0.09}s` }}><img src={petArt(pet)} alt="" draggable={false} /><Instrument id={id} className="bd-kit" /></span></span>
      </Tap>)}
    </div>
    <div className="bd-sky" ref={sky} aria-hidden="true" />
    <i className="bd-bulbs" aria-hidden="true" />
  </div>;
}
