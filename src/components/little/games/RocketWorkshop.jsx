import Cue from '../../shared/Cue.jsx';
import OrbitTrip from './OrbitTrip.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RocketPart } from '../VehicleArt.jsx';
import { LITTLE_LINES, ROCKET_COLOURS } from '../../../data/littleGames.js';
import { steps, stickers, parts, choices, ports, paints, readTrips, saveTrips, timings, nextSlot, parkRocket, readDesign, readHangar, readyToFly, saveDesign } from './rocketWorkshop.js';
import { GUIDE_LINES, speakGuide } from '../../../data/guideVoice.js';
import { useGuide } from '../../shared/useGuide.js';
import ToyStage from '../../shared/ToyStage.jsx';
import { rocketModel } from './rocketModel.js';
import './rocketWorkshop.css';

const colours = [...ROCKET_COLOURS,...paints];
const boxes = ['49 78 102 146', '42 5 116 105', '5 150 190 110', '40 184 120 92'];
const trims = ['#2267ed', '#ff458b', '#9534df', '#ef7204', '#018895','#f6af1e','#ec4a56','#00bdb7'];
function Module({ slot, choice, colour, lit }) {
  const art = (part) => <RocketPart part={part} colour={colour} illustrated />;
  if (slot === 0)
    return (
      <>
        {art('body')}
        {choice>=5 && <path d={['M53 170H147L160 205H40Z','M51 110L30 146L50 190H150L170 146L149 110Z','M60 155L12 208H188L140 155Z'][choice-5]} fill={trims[choice]} stroke="white" strokeWidth="4"/>}
        <path
          d="M57 106 Q100 111 143 106 M58 205 Q100 210 142 205"
          stroke={trims[choice]}
          strokeWidth="10"
          fill="none"
        />
        <path d="M60 95 Q100 100 140 95" stroke="#ffffff99" strokeWidth="2" fill="none" />
        {choice === 3 &&
          Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={60 + 10 * i} y={i % 2 ? 189 : 179} width="10" height="10" fill="#122349" />
          ))}
        {choice === 2 && <path d="M61 165 L70 156 M130 175 L139 166" stroke="#9b44df" strokeWidth="6" />}
        {art('window')}
      </>
    );
  if (slot === 1)
    return (
      <g
        transform={`translate(100 103) scale(${[1, 1, 0.98, 0.86, 1.12][choice]} ${[1, 1.12, 0.72, 1.02, 0.9][choice]}) translate(-100 -92)`}
      >
        {art('nose')}
      </g>
    );
  if (slot === 2)
    return (
      <g
        transform={`translate(100 200) scale(${[1, 0.95, 0.85, 1.14, 1.12][choice]} ${[1, 1.26, 0.74, 1, 0.69][choice]}) translate(-100 -200)`}
      >
        {art('fins')}
      </g>
    );
  const jets = [[100], [78, 122], [69, 100, 131], [100], [100]][choice];
  return (
    <>
      {jets.map((x) => (
        <g key={x} transform={`translate(${x} 215) scale(${[0.8, 0.56, 0.46, 1.07, 0.59][choice]})`}>
          {lit && <g transform="translate(-100 -192) scale(1 .95)">{art('flame')}</g>}
          <path d="M-21 -10 H21 L31 28 Q0 36 -31 28Z" fill="#334584" stroke="#95b9ff" strokeWidth="3" />
          <path d="M-14 -6 H-6 L-9 26 H-21Z" fill="#9bcbff" />
          <rect
            x="-33"
            y="20"
            width="66"
            height="11"
            rx="5"
            fill={lit ? '#fff270' : '#ff9230'}
            stroke="#fff"
            strokeWidth="2"
          />
        </g>
      ))}
    </>
  );
}

function Icon({ slot, choice, colour }) {
  if (slot === 4) return <span className="rw-paint" style={{ backgroundColor: colours[choice].hex }} />;
  if (slot === 5) return <span>{stickers[choice]}</span>;
  return (
    <svg aria-hidden="true" viewBox={boxes[slot]}>
      <Module slot={slot} choice={choice} colour={colour} />
    </svg>
  );
}

const Sketch = ({ design }) => (
  <svg viewBox="0 0 200 305" aria-hidden="true">
    {[3, 2, 0, 1].map((k) => <Module key={k} slot={k} choice={design[k] ?? 0} colour={colours[design[4] ?? 0].hex} />)}
    {design[5] != null && <text textAnchor="middle" x="100" y="191" fontSize="29">{stickers[design[5]]}</text>}
  </svg>
);

const phases = {
  testing: 'Testing engines…',
  ready: 'Engines ready!',
  three: '3',
  two: '2',
  one: '1',
  flight: 'Blast off!',

  landed: 'Perfect landing!',
};
export default function RocketWorkshop({
  playerId = 'amari',
  playSfx,
  speak,
  soundOn = true,
  onPhaseChange,
  lessons,
}) {
  const [trips,setTrips]=useState(()=>readTrips(playerId));
  const port=ports[trips%ports.length], target=ports[(trips+1)%ports.length];
  const [design, setDesign] = useState(() => readDesign(playerId) ?? Array(6).fill(null));
  const [slot, setSlot] = useState(() => Math.max(0, nextSlot(design)));
  const [phase, setPhase] = useState('build');
  const [unsaved, setUnsaved] = useState(false);
  const [hangar, setHangar] = useState(() => readHangar(playerId));
  useGuide('rocketbuilder', { speak, soundOn });
  const audio = useRef();
  useEffect(() => {
    audio.current = { soundOn, speak, playSfx };
  });
  useEffect(() => {
    onPhaseChange?.('play');
  }, [phase, onPhaseChange]);
  useEffect(() => {
    if (!timings[phase]) return;
    const [delay, next] = timings[phase];
    const idx = ['three', 'two', 'one', 'flight'].indexOf(phase);
    if (audio.current.soundOn && idx >= 0) {
      audio.current.speak?.(LITTLE_LINES.countdown[idx]);
      audio.current.playSfx?.(idx === 3 ? 'launch' : 'countdown');
    }
    if(phase==='flight')return;
    const timer = setTimeout(() => setPhase(next), delay);
    return () => clearTimeout(timer);
  }, [phase]);
  const model = useMemo(() => () => rocketModel(design, phase, port), [design, phase, port]);
  const arrive=()=>{
    setHangar(parkRocket(playerId,design));
    const landed=saveTrips(playerId,trips+1);
    setUnsaved(!saveDesign(playerId,design) || !landed);
    setTrips(trips+1);
    setSlot(0);
    setPhase('landing');
  };
  if(phase==='flight')return <OrbitTrip design={design} port={port} target={target} land={arrive} soundOn={soundOn} playSfx={playSfx}/>;
  const busy = !!timings[phase];
  const missing = nextSlot(design);
  const ready = readyToFly(design);
  const landed = phase === 'landed';
  const colour = colours[design[4] ?? 0].hex;
  const choose = (i) => {
    const next = design.map((v, k) => (k === slot ? i : v));
    setDesign(next);
    setUnsaved(!saveDesign(playerId, next) || !saveTrips(playerId,trips));
    if (soundOn) playSfx?.('click');
    if (nextSlot(next) !== -1) setSlot(nextSlot(next));
    setPhase('build');
    if (!ready && readyToFly(next)) speakGuide(GUIDE_LINES.rocketready, { speak, soundOn });
  };
  const load = (saved) => {
    setDesign(saved);
    setUnsaved(!saveDesign(playerId, saved) || !saveTrips(playerId,trips));
    setSlot(Math.max(0, nextSlot(saved)));
    setPhase('build');
    if (soundOn) playSfx?.('click');
  };
  const fresh = () => load(Array(steps.length).fill(null));
  const hero = 'Fly to '+target.name;
  return (
    <section className="rw-bay" data-port={port.name} data-board-focus="" data-flight={phase}>
      <header>
        <h1>🚀 {trips ? port.name+" workshop" : "Rocket Builder"}</h1>
        <button type="button" disabled={busy} onClick={lessons}><Cue kind="lessons">Lessons</Cue></button>
      </header>
      <nav aria-label="Rocket parts">
        {steps.map((name, k) => (
          <button type="button" key={name} aria-pressed={slot === k} disabled={busy} onClick={() => setSlot(k)}>
            <Icon slot={k} choice={design[k] ?? 0} colour={colour} />
            <b>{name}</b>
            {design[k] != null && <i>✓</i>}
          </button>
        ))}
      </nav>
      <div className="rw-stage">
        <ToyStage name="rocket" model={model} label="My rocket. Drag or press left and right to turn. Home faces forward." turnable />
        {!busy && <small className="rw-turn" aria-label="Drag to turn">↔</small>}
        <svg className="rw-ship" viewBox="0 0 200 305" role="img" aria-label="My rocket">
          {[3, 2, 0, 1].map((k) => (
            <g key={k} opacity={design[k] === null ? 0.56 : 1}>
              <Module
                slot={k}
                choice={design[k] ?? 0}
                colour={colour}
                lit={['testing', 'flight', 'landing'].includes(phase)}
              />
            </g>
          ))}
          {design[5] != null && (
            <text textAnchor="middle" x="100" y="191" fontSize="29">
              {stickers[design[5]]}
            </text>
          )}
        </svg>
      </div>
      <p role="status">
        {phase==='landing' ? 'Landing on '+port.name+'…' : landed ? (trips<ports.length ? 'Try your new '+port.hull+'!' : 'Landed! Try another design.') : phases[phase] ?? (ready ? (missing < 0 ? 'Ready to fly!' : `Ready to fly! Or add ${steps[slot].toLowerCase()}`) : 'Pick your ' + steps[slot].toLowerCase())}
      </p>
      <div className="rw-palette" key={slot+"-"+trips}>
        {choices(slot,trips).map((i) => (
          <button
            key={i}
            type="button"
            disabled={busy}
            aria-label={parts[slot][i] + ' ' + steps[slot]}
            data-new={trips>0 && trips<ports.length && i===4+trips && design[slot]!==i || undefined}
            aria-pressed={design[slot] === i}
            onClick={() => choose(i)}
          >
            <Icon slot={slot} choice={i} colour={colour} />
          </button>
        ))}
      </div>
      {unsaved && (
        <button type="button" onClick={() => setUnsaved(!saveDesign(playerId, design) || !saveTrips(playerId,trips))}>
          Couldn’t save. Try again
        </button>
      )}
      {!busy && ready && (
        <div className="rw-launch">
          <button type="button" className="rw-go" onClick={() => setPhase('three')}>
            <span aria-hidden="true">🚀</span> {hero}
          </button>
          {hangar.length>0 && (
            <button type="button" className="rw-go rw-new" onClick={fresh}>
              <span aria-hidden="true">🔧</span> New rocket
            </button>
          )}
        </div>
      )}
      {!busy && hangar.length > 0 && (
        <div className="rw-hangar" role="group" aria-label="Rockets I have flown">
          {hangar.map((saved, i) => (
            <button key={saved.join('-')} type="button" aria-label={`Fly rocket ${i + 1} again`} onClick={() => load(saved)}>
              <Sketch design={saved} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
