import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../HandHint.jsx';
import { artUrl } from '../littleArt.js';
import { FireRound } from './FireRescue.jsx';
import { LadderRound } from './LadderRescue.jsx';
import { GUIDE_LINES, speakGuide } from '../../../data/guideVoice.js';
import { getOfflineVoiceClip } from '../../../data/offlineVoice.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { HOMES, lookOf, newStreet, planStreet, readStreet, ridersAt, rollOn, writeStreet } from './rescueStreetPlan.js';
import './rescueStreet.css';

const petArt = (id) => `/art/rescue-animals-v2/animal-${id}.webp`;
const TRUCK = '/art/rescue-animals-v2/ladder-truck.webp';
const FLAME = artUrl('rescue-flame');
const TAP_ROLL_MS = 900;

const shade = (colour) => `color-mix(in srgb, ${colour} 74%, #5b3b68)`;

const House = ({ home, lit = false, small = false }) => {
  const busy = new Map();
  if (lit && home.kind === 'fire') home.fires.forEach(({ slot }) => busy.set(slot, FLAME));
  if (lit && home.kind === 'ladder') busy.set(1, petArt(home.pet.id));
  return <svg viewBox="0 0 300 330" className={`rs-house${small ? ' is-small' : ''}`} aria-hidden="true">
    <ellipse cx="150" cy="322" rx="146" ry="9" fill="#17365a33" />
    <rect x="218" y="22" width="30" height="62" rx="6" fill={shade(home.colour)} />
    <path d="M12 118 150 12 288 118Z" fill={shade(home.colour)} stroke="#fff" strokeWidth="7" strokeLinejoin="round" />
    <rect x="32" y="112" width="236" height="208" rx="10" fill={home.colour} stroke="#fff" strokeWidth="6" />
    <circle cx="150" cy="76" r="18" fill="#9adcf7" stroke="#fff" strokeWidth="6" />
    {Array.from({ length: 6 }, (_, slot) => {
      const x = 52 + (slot % 3) * 70, y = slot < 3 ? 132 : 214;
      if (slot === 4) return <g key={slot}><rect x={x} y={y} width="56" height="104" rx="14" fill="#8a4b2d" stroke="#fff" strokeWidth="5" /><circle cx={x + 44} cy={y + 56} r="5" fill="#ffd54a" /></g>;
      return <g key={slot}>
        <rect x={x} y={y} width="56" height="58" rx="9" fill={busy.has(slot) ? '#40306b' : '#8bdcff'} stroke="#fff" strokeWidth="5" />
        {!busy.has(slot) && <path d={`M${x + 28} ${y + 3}v52M${x + 3} ${y + 29}h50`} stroke="#fff" strokeWidth="4" />}
        {busy.has(slot) && <image href={busy.get(slot)} x={x - 4} y={y - 10} width="64" height="68" className={home.kind === 'fire' ? 'rs-flame' : 'rs-wave'} />}
      </g>;
    })}
    {/* The door covers window five, so a fire there shows in the roof. */}
    {busy.has(4) && <image href={busy.get(4)} x="118" y="42" width="64" height="64" className="rs-flame" />}
  </svg>;
};

const Station = ({ pets = [] }) => <div className="rs-station">
  <svg viewBox="0 0 420 320" aria-hidden="true">
    <ellipse cx="210" cy="312" rx="205" ry="9" fill="#17365a33" />
    <rect x="18" y="92" width="384" height="220" rx="12" fill="#e5483f" stroke="#fff" strokeWidth="7" />
    <path d="M150 92V40q0-24 60-24t60 24v52Z" fill="#c9302c" stroke="#fff" strokeWidth="7" />
    <circle cx="210" cy="62" r="22" fill="#ffd54a" stroke="#fff" strokeWidth="5" />
    <path d="M210 50q13 13 6 23-13 5-13-7 2-8 7-16Z" fill="#e5483f" />
    {[48, 226].map((x) => <g key={x}><path d={`M${x} 312V168q0-22 73-22t73 22v144Z`} fill="#fff3d9" stroke="#fff" strokeWidth="5" /><path d={`M${x + 6} 196h134M${x + 6} 228h134M${x + 6} 260h134M${x + 6} 292h134`} stroke="#e8c48d" strokeWidth="5" /></g>)}
    <path d="M18 120h384" stroke="#fff" strokeWidth="8" />
  </svg>
  <div className="rs-party">{pets.map((pet, i) => <img key={i} src={petArt(pet.id)} alt="" style={{ animationDelay: `${i * 0.22}s` }} />)}</div>
</div>;

// The road between two rescues. Hold (or tap) anywhere and the truck drives.
const Drive = ({ street, stop, homes, big, onArrive, playSfx }) => {
  const field = useRef(null);
  const truck = useRef(null);
  const drive = useRef({ position: 0, speed: 0, held: false, until: 0, done: false });
  const latest = useRef({ onArrive, playSfx });
  useEffect(() => { latest.current = { onArrive, playSfx }; });
  const [moving, setMoving] = useState(false);
  const [idle, setIdle] = useState(false);
  const last = stop === HOMES;
  const pets = ridersAt(homes, stop);

  useEffect(() => {
    if (moving) return undefined;
    const timer = setTimeout(() => setIdle(true), stop === 0 ? 1200 : 3500);
    return () => clearTimeout(timer);
  }, [moving, stop]);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame, before = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      const d = drive.current;
      const held = d.held || now < d.until;
      d.speed = rollOn(d.speed, d.position, held, dt, reduced);
      d.position = Math.min(1, d.position + d.speed * dt);
      const el = field.current;
      if (el) {
        el.style.setProperty('--p', d.position.toFixed(4));
        el.style.setProperty('--v', Math.min(1, d.speed / 0.46).toFixed(3));
        el.dataset.position = d.position.toFixed(3);
      }
      if (d.position >= 1 && !d.done) {
        d.done = true;
        latest.current.playSfx?.('success');
        setMoving(false);
        latest.current.onArrive();
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const release = () => { drive.current.held = false; };
    window.addEventListener('blur', release);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('blur', release); };
  }, []);

  const go = () => {
    const d = drive.current;
    if (d.done) return;
    d.held = true;
    d.until = performance.now() + TAP_ROLL_MS;
    setIdle(false);
    if (!moving) latest.current.playSfx?.('siren');
    setMoving(true);
  };
  const rest = () => { drive.current.held = false; };

  return <div ref={field} className="rs-drive" data-look={lookOf(street)} data-moving={moving || undefined} data-stop={stop}
    onPointerDown={(event) => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture?.(event.pointerId); go(); }}
    onPointerUp={rest} onPointerCancel={rest} onLostPointerCapture={rest} onContextMenu={(event) => event.preventDefault()}>
    <div className="rs-sky" aria-hidden="true"><i /><b /><b /><b /></div>
    <div className="rs-hills" aria-hidden="true" />
    <div className="rs-row" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => <House key={i} small home={{ ...homes[(i + stop + 1) % HOMES], kind: 'calm' }} />)}
    </div>
    <div className="rs-trees" aria-hidden="true" />
    <div className="rs-goal" aria-hidden="true">{last ? <Station /> : <House home={homes[stop]} lit />}</div>
    <div className="rs-road" aria-hidden="true" />
    <button ref={truck} type="button" className="rs-truck" aria-label={last ? 'Drive home to the fire station' : 'Drive to the next rescue'}
      onKeyDown={(event) => { if ([' ', 'Enter', 'ArrowRight'].includes(event.key)) { event.preventDefault(); go(); } }}
      onKeyUp={rest} onBlur={rest}>
      <span className="rs-riders">{pets.map((pet, i) => <img key={i} src={petArt(pet.id)} alt="" />)}</span>
      <img src={TRUCK} alt="" draggable={false} />
      <i className="rs-light" />
    </button>
    <HandHint show={idle && !moving} from={() => truck.current} mode="hold" key={big ? 'big' : 'little'} />
  </div>;
};

const Home = ({ street, homes, onNext }) => {
  const pets = ridersAt(homes, HOMES);
  const next = useRef(onNext);
  useEffect(() => { next.current = onNext; });
  useEffect(() => {
    const timer = setTimeout(() => next.current(), 6500);
    return () => clearTimeout(timer);
  }, []);
  return <button type="button" className="rs-drive rs-home" data-look={lookOf(street)} onClick={() => onNext()} aria-label="Everyone is safe! Drive to a new street">
    <span className="rs-sky" aria-hidden="true"><i /><b /><b /><b /></span>
    <span className="rs-hills" aria-hidden="true" />
    <span className="rs-trees" aria-hidden="true" />
    <span className="rs-road" aria-hidden="true" />
    <Station pets={pets} />
    <span className="rs-stars" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.31}s` }}>⭐</i>)}</span>
    <span className="rs-onward" aria-hidden="true"><i>▶</i></span>
  </button>;
};

const Street = ({ playerId, bigKid, speak, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) => {
  const big = Boolean(bigKid);
  const [record, setRecord] = useState(() => readStreet(playerId, big));
  const current = useRef(record);
  const { street, stop, arrived } = record;
  const homes = useMemo(() => planStreet(street, big), [street, big]);
  const home = homes[stop];
  const voice = useRef({ speak, soundOn });
  useEffect(() => { voice.current = { speak, soundOn }; }, [speak, soundOn]);
  const say = useCallback((line) => speakGuide(line, voice.current), []);
  const speakLine = useCallback((text) => {
    if (voice.current.soundOn === false || !getOfflineVoiceClip(text)) return;
    voice.current.speak?.(text, { premium: false, segments: [text] });
  }, []);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  const store = useCallback((next) => {
    current.current = next;
    writeStreet(playerId, next);
    setRecord(next);
  }, [playerId]);

  const line = !arrived ? (stop === HOMES ? 'streetHome' : stop === 0 ? 'rescuestreet' : homes[stop].kind === 'fire' ? 'streetFire' : 'streetLadder') : stop === HOMES ? 'streetSafe' : null;
  useEffect(() => {
    if (!line) return undefined;
    const timer = setTimeout(() => say(GUIDE_LINES[line]), 450);
    return () => clearTimeout(timer);
  }, [line, say, street, stop]);

  const remember = useCallback((kind, slot) => {
    const now = current.current;
    if (!now[kind].includes(slot)) store({ ...now, [kind]: [...now[kind], slot] });
  }, [store]);

  const arrive = () => {
    if (stop === HOMES) {
      onCelebrate?.('Everyone is safe!', 2, 0, 'rescuestreet', { quiet: true, rewardToken: rewardClaimToken('rescuestreet', `street-${street}`) });
      onGameEvent?.('rescuestreet', 'level_completed');
      playSfx?.('levelup-big');
    }
    // Let the truck stop before the doors open.
    setTimeout(() => store({ ...current.current, arrived: true }), 650);
  };
  const rescued = () => {
    onGameEvent?.('rescuestreet', 'answer_correct', { correct: true, item: `${home.kind}-${stop + 1}`, masteryEligible: false });
    playSfx?.('complete');
    store({ ...newStreet(street), stop: stop + 1 });
  };

  return <div className="rs-game" data-board-focus="" data-little-game="rescuestreet" data-street={street} data-scene={arrived ? home?.kind ?? 'home' : 'drive'}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Maths Missions' : 'Back to home'} />
      <h1 className="sr-only">Rescue Street</h1>
      <ol className="rs-map" aria-label={`Rescue ${Math.min(stop + 1, HOMES)} of ${HOMES}`}>
        {homes.map(({ pet }, i) => <li key={i} data-state={i < stop ? 'safe' : i === stop ? 'now' : 'next'}>{i < stop ? <img src={petArt(pet.id)} alt="" /> : homes[i].kind === 'fire' ? '🔥' : '🪜'}</li>)}
        <li data-state={stop === HOMES ? 'now' : 'next'}>🏠</li>
      </ol>
      <button type="button" className="rs-sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main className="rs-stage">
      {!arrived && <Drive key={`${street}-${stop}`} street={street} stop={stop} homes={homes} big={big} onArrive={arrive} playSfx={playSfx} />}
      {arrived && home?.kind === 'fire' && <FireRound key={`${street}-${stop}`} count={home.fires.length} targetSpots={home.fires} cats={home.cats} record={record} remember={remember}
        houseColour={home.colour} pet={home.pet.id} complete={rescued} speak={speakLine} playSfx={playSfx} firstRound={street === 1 && stop === 0} paused={false} />}
      {arrived && home?.kind === 'ladder' && <LadderRound key={`${street}-${stop}`} paused={false} animals={home.animals} targetFloor={home.targetFloor}
        byFloorNumber={big && street > 1} complete={rescued} speak={speakLine} cancelNarration={cancelNarration} playSfx={playSfx} firstRound={false} />}
      {arrived && !home && <Home street={street} homes={homes} onNext={() => { if (current.current.street === street) store(newStreet(street + 1)); }} />}
    </main>
  </div>;
};

export default function RescueStreet(props) {
  return <Street key={props.playerId} {...props} />;
}
