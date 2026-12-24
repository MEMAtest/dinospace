import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PATTERN_SHAPES } from '../../../data/patternAdventure.js';
import DragItem from '../../little/DragItem.jsx';
import HandHint from '../../little/HandHint.jsx';
import { useRoundHint } from '../../little/useRoundHint.js';
import { Leader, PatternShape } from './ParadeArt.jsx';
import { MARCH_STEP_MS, marchTime, noteFor, playMarch } from './march.js';

const near = (element, { x, y }) => {
  const box = element?.getBoundingClientRect();
  return !!box && x >= box.left - 50 && x <= box.right + 50 && y >= box.top - 60 && y <= box.bottom + 60;
};

// One pattern: the parade arrives, he brings the next wagon, and it marches
// off playing the pattern as a tune.
export default function ParadeRound({ ref, round, demo, mistake, playSfx, onWrong, onHint, onCorrect, onMarched }) {
  const [landed, setLanded] = useState(false);
  const [singing, setSinging] = useState(null);
  const [wrongChoice, setWrongChoice] = useState(null);
  const { showHint, mistakes, mistake: missed, touch } = useRoundHint({ demo });
  const [asked, setAsked] = useState(false);
  const growing = round.kind === 'growing';
  const slot = useRef(null);
  const shown = useRef(false);
  const stop = useRef(null);
  const timers = useRef([]);
  const marchedRef = useRef(onMarched);
  const hintRef = useRef(onHint);
  useEffect(() => { marchedRef.current = onMarched; hintRef.current = onHint; });
  useEffect(() => () => { stop.current?.(); timers.current.forEach(clearTimeout); }, []);

  const later = (run, ms) => timers.current.push(setTimeout(run, ms));
  // The pattern sings itself, one wagon at a time.
  const sing = useCallback((values, then) => {
    stop.current?.();
    stop.current = playMarch(values, playSfx, setSinging);
    timers.current.push(setTimeout(() => { setSinging(null); then?.(); }, values.length * MARCH_STEP_MS + 250));
  }, [playSfx]);

  useImperativeHandle(ref, () => ({
    help() {
      setAsked(true);
      shown.current = true;
      touch();
      hintRef.current();
      sing(round.sequence);
    },
  }), [round, sing, touch]);
  useEffect(() => { if (showHint) shown.current = true; }, [showHint]);

  const answer = (value) => {
    if (landed) return;
    touch();
    setAsked(false);
    if (value !== round.answer) {
      missed();
      setWrongChoice(value);
      onWrong(value);
      later(() => setWrongChoice(null), 550);
      later(() => { sing(round.sequence); if (mistakes >= 1 || mistake) hintRef.current(); }, 500);
      return;
    }
    stop.current?.();
    setSinging(null);
    setLanded(true);
    playSfx('clack');
    onCorrect(value, shown.current);
    const whole = [...round.sequence, value];
    later(() => { stop.current = playMarch(whole, playSfx, setSinging); }, 350);
    later(() => marchedRef.current(), 350 + marchTime(whole.length) + 250);
  };

  const count = round.sequence.length + 1;
  const show = (value) => <PatternShape token={growing ? round.token : value} count={growing ? value : 1} />;
  const label = (value) => (growing ? `${value} ${PATTERN_SHAPES[round.token].name}s` : PATTERN_SHAPES[value].name);
  const hand = (showHint || asked) && !landed;
  // One row when it fits; long parades wrap so the wagons stay big.
  const wide = count < 8 ? count + 1 : Math.ceil((count + 1) / 2);
  const tall = count < 6 ? 3 : 4;

  return <>
    <div className="pp-road">
      <div className="pp-line" data-marching={landed || undefined} style={{ '--cl': wide, '--cp': tall, '--march': `${marchTime(count) + 350}ms` }}>
        <Leader />
        {round.sequence.map((value, i) => <button type="button" key={i} className="pp-float" data-sing={singing === i || undefined}
          aria-label={label(value)} onClick={() => { touch(); playSfx(noteFor(value)); }}>{show(value)}</button>)}
        <div ref={slot} data-pattern-drop="" role="img" aria-label={landed ? label(round.answer) : 'Missing picture'} data-sing={singing === count - 1 || undefined}
          className={`pp-float ${landed ? 'is-landed' : 'is-empty is-next'}`}>{landed ? show(round.answer) : '?'}</div>
      </div>
    </div>
    <div className="pp-shelf" role="group" aria-label="Choose what comes next">
      {round.options.map((value) => <DragItem key={value} className="pp-choice" label={label(value)} disabled={landed} data={{ 'pattern-choice': label(value), ...(wrongChoice === value ? { wrong: 'true' } : {}), ...(value === round.answer ? { next: 'true' } : {}) }}
        onPickUp={() => { touch(); playSfx('pop'); }} onTap={() => answer(value)}
        onDrop={(point) => (near(slot.current, point) ? answer(value) : playSfx('boing'))}>
        {show(value)}
      </DragItem>)}
    </div>
    <HandHint show={hand} from={() => document.querySelector('.pp-choice[data-next]')} to={() => slot.current} />
  </>;
}
