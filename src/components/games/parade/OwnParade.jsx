import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { PATTERN_SHAPES } from '../../../data/patternAdventure.js';
import Confetti from '../older/Payoff.jsx';
import DragItem from '../../little/DragItem.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useRoundHint } from '../../little/useRoundHint.js';
import { Leader, PatternShape } from './ParadeArt.jsx';
import { OWN_SIZE, OWN_TOKENS, canMarch, paradeFrom, readOwn, saveOwn } from './ownParade.js';
import { marchTime, noteFor, playMarch } from './march.js';

const inside = (element, { x, y }) => {
  const box = element?.getBoundingClientRect();
  return !!box && x >= box.left - 30 && x <= box.right + 30 && y >= box.top - 30 && y <= box.bottom + 30;
};

export default function OwnParade({ playerId, playSfx }) {
  const [unit, setUnit] = useState(() => readOwn(playerId));
  const [marching, setMarching] = useState(false);
  const { showHint, touch } = useRoundHint({ demo: true });
  const road = useRef(null);
  const stop = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => { stop.current?.(); clearTimeout(timer.current); }, []);

  const change = (next) => { setUnit(next); saveOwn(playerId, next); };
  const add = (token) => {
    touch();
    if (marching) return;
    playSfx?.(noteFor(token));
    change(unit.length < OWN_SIZE ? [...unit, token] : [...unit.slice(0, -1), token]);
  };
  const march = () => {
    touch();
    setMarching(true);
    stop.current = playMarch(paradeFrom(unit), playSfx);
    timer.current = setTimeout(() => setMarching(false), marchTime(unit.length * 3) + 500);
  };
  const shown = marching ? paradeFrom(unit) : [...unit, ...Array(OWN_SIZE - unit.length).fill(null)];
  const ready = canMarch(unit);

  return <>
    <div className="pp-road" ref={road}>
      <div className="pp-line" data-marching={marching || undefined} style={{ '--cl': shown.length + 1, '--cp': Math.min(3, shown.length) + 1 }}>
        <Leader />
        {shown.map((token, i) => <button type="button" key={i} className={`pp-float ${token ? '' : 'is-empty'}`} disabled={marching || !token}
          aria-label={token ? `Take off the ${PATTERN_SHAPES[token].name}` : 'Empty wagon'} onClick={() => { touch(); playSfx?.('pop'); change(unit.filter((_, at) => at !== i)); }}>
          {token && <PatternShape token={token} />}
        </button>)}
      </div>
    </div>
    <div className="pp-shelf is-own">
      {OWN_TOKENS.map((token) => <DragItem key={token} className="pp-choice" label={PATTERN_SHAPES[token].name} disabled={marching}
        onTap={() => add(token)} onPickUp={() => { touch(); playSfx?.('pop'); }} onDrop={(point) => (inside(road.current, point) ? add(token) : playSfx?.('boing'))}>
        <PatternShape token={token} />
      </DragItem>)}
      <button type="button" className="pp-go" aria-label="March the parade" disabled={!ready || marching} onClick={march}><Play fill="currentColor" aria-hidden="true" /></button>
      <button type="button" className="pp-again" aria-label="Start again" disabled={!unit.length || marching} onClick={() => { touch(); playSfx?.('swish'); change([]); }}><RotateCcw aria-hidden="true" /></button>
    </div>
    {marching && <Confetti />}
    <HandHint show={showHint && !marching} mode={ready ? 'tap' : 'drag'}
      from={() => document.querySelector(ready ? '.pp-go' : '.pp-shelf .pp-choice:nth-child(' + (unit.length + 1) + ')')}
      to={() => document.querySelector('.pp-float.is-empty')} />
  </>;
}
