import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import HandHint from '../HandHint.jsx';
import { GUIDE_LINES } from '../../../data/guideVoice.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { rescueDone, rescueFloorPrompt, rescuePrompt } from '../../../data/littleGames.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { createOneFinger } from '../../shared/oneFinger.js';
import { useCrew } from '../../games/worldquest/useCrew.js';
import { HOMES, lookOf, newStreet, planStreet, readStreet, writeStreet } from './rescueStreetPlan.js';
import { GO_WORDS, STREET_LINES, STREET_WORDS } from './rescue/streetWords.js';
import { createStreetWorld } from './rescue/streetWorld.js';
import { luckOf } from '../../../data/luck.js';
import './rescueStreet.css';

const petArt = (id) => `/art/rescue-animals-v2/animal-${id}.webp`;
const ICON = { fire: '🔥', ladder: '🪜', flood: '🌊', stuck: '🚙', jump: '☂️', torch: '🔦', tree: '🪚', bridge: '🌉' };
const DRAGS = ['flood', 'stuck', 'bridge', 'tree', 'jump'];
const NUMBERS = ['One!', 'Two!', 'Three!', 'Four!', 'Five!'];

function Street({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) {
  const big = Boolean(bigKid), reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  // A street that he had begun before there was luck stays as it was.
  const [luck] = useState(() => { const was = readStreet(playerId, big); return luckOf(playerId, 'street', was.stop > 0 || was.arrived); });
  const [record, setRecord] = useState(() => readStreet(playerId, big, undefined, luck)), current = useRef(record), { street, stop, arrived } = record;
  const homes = useMemo(() => planStreet(street, big, luck), [street, big, luck]), home = homes[stop];
  const [broken, setBroken] = useState(false), [ready, setReady] = useState(false), [touches, setTouches] = useState(0), [hint, setHint] = useState(0), [safe, setSafe] = useState(false), [open, setOpen] = useState(false);
  const host = useRef(null), world = useRef(null), act = useRef({}), mark = useRef(null), goal = useRef(null), [drag, setDrag] = useState(false), misses = useRef(0), sprayed = useRef(false), [finger] = useState(createOneFinger), { say, then, left, soon, stop: hush } = useCrew(soundOn);
  const store = useCallback((next) => { current.current = next; writeStreet(playerId, next); setRecord(next); }, [playerId]);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => keepVoices(STREET_LINES), []);
  useEffect(() => {
    const canvas = document.createElement('canvas'); canvas.className = 'rs-canvas'; canvas.setAttribute('aria-hidden', 'true'); host.current.prepend(canvas); let made = null;
    try { made = createStreetWorld(canvas, { reduced, on: (event, detail) => act.current.on?.(event, detail), onLost: () => setBroken(true) }); canvas.street = made; world.current = made; queueMicrotask(() => setReady(true)); }
    catch (error) { console.warn('Rescue Street needs 3D pictures', error); canvas.remove(); queueMicrotask(() => setBroken(true)); return undefined; }
    return () => { world.current = null; made.dispose(); delete canvas.street; canvas.remove(); };
  }, [reduced]);

  // What to do here, said once.
  const greet = useCallback((now) => {
    const here = planStreet(now.street, big, luck)[now.stop]; misses.current = 0; setOpen(true);
    if (!now.arrived) { say(GUIDE_LINES[now.stop === HOMES ? 'streetHome' : now.stop === 0 ? 'rescuestreet' : here.kind === 'fire' ? 'streetFire' : 'streetLadder']); if (now.stop && GO_WORDS[here?.kind]) say(GO_WORDS[here.kind]); return; }
    if (!here) { setSafe(true); say(GUIDE_LINES.streetSafe); return; }
    if (GO_WORDS[here.kind]) { const [first, ...more] = world.current?.ask() ?? []; if (first) say(first); more.forEach((line) => then(line)); return; }
    say(here.kind === 'fire' ? STREET_WORDS.spray : big ? rescueFloorPrompt(here.targetFloor) : rescuePrompt(here.pet));
  }, [big, luck, say, then]);
  // A new street is laid out once; after that the engine simply drives along it.
  useEffect(() => {
    if (!ready) return; const now = current.current; world.current.begin({ street: now.street, name: lookOf(now.street + luck), homes: planStreet(now.street, big, luck), stop: now.stop, arrived: now.arrived, out: now.out, driver: big ? 'amari' : 'askia', little: !big });
    if (now.arrived) world.current.act(); soon(400, () => greet(now));
  }, [big, greet, luck, ready, soon, street]);

  useEffect(() => { act.current.again = () => { if (home.kind === 'ladder') say(rescueFloorPrompt(home.targetFloor)); else { const [first, ...more] = world.current?.ask() ?? []; if (first) say(first); more.forEach((line) => then(line)); } }; act.current.on = (event, detail) => {
    const w = world.current, now = current.current; setHint(0);
    if (event === 'arrive') {
      playSfx?.('success'); setOpen(false); const next = { ...now, arrived: true }; store(next);
      if (now.stop === HOMES) { onCelebrate?.('Everyone is safe!', 2, 0, 'rescuestreet', { quiet: true, rewardToken: rewardClaimToken('rescuestreet', `street-${now.street}`) }); onGameEvent?.('rescuestreet', 'level_completed'); playSfx?.('levelup-big'); }
      soon(500, () => { w.act(); greet(next); });
    } else if (event === 'out') {
      playSfx?.('chime'); store({ ...now, out: [...now.out, detail.slot] });
      if (detail.left) say(NUMBERS[detail.n - 1]); else { setOpen(false); say(STREET_WORDS.out); soon(700, () => w.welcome()); }
    } else if (event === 'tell') { if (detail.sfx) playSfx?.(detail.sfx); if (detail.text) say(detail.text); }
    else if (event === 'missed') onGameEvent?.('rescuestreet', 'answer_wrong', { correct: false, item: home.kind, masteryEligible: false });
    else if (event === 'done') { setOpen(false); playSfx?.(detail.sfx); if (detail.text) say(detail.text); soon(1500, () => w.welcome()); }
    else if (event === 'clear') w.welcome();
    else if (event === 'there') playSfx?.('chime'); else if (event === 'no') { playSfx?.('boing'); say(STREET_WORDS.other); then(big ? rescueFloorPrompt(home.targetFloor) : rescuePrompt(home.pet)); misses.current += 1; if (misses.current > 1 || !big) w.shine(home.targetFloor - 1); }
    else if (event === 'aboard') {
      onGameEvent?.('rescuestreet', 'answer_correct', { correct: true, item: `${home.kind}-${now.stop + 1}`, masteryEligible: false }); playSfx?.('complete'); say(rescueDone(home.pet));
      soon(Math.max(1500, left()), () => { const next = { ...newStreet(now.street), stop: now.stop + 1 }; store(next); w.next(next.stop); greet(next); });
    }
  }; });

  // Show him when he has stopped. The engine never drives or rescues by itself.
  // Where Amari has to work something out, he hears the question again first. The hand comes much later.
  const thinks = big && arrived && ['ladder', 'bridge', 'tree'].includes(home?.kind), busy = !ready || broken || !open || safe;
  useEffect(() => {
    if (busy || hint > 2) return undefined; const wait = hint ? (thinks ? 14000 : big ? 9000 : 4500) : stop === 0 && !arrived ? 3200 : 6000;
    const timer = setTimeout(() => { if (hint && !big && arrived && home?.kind === 'ladder') world.current?.shine(home.targetFloor - 1); if (!hint && thinks) act.current.again?.(); setHint(hint + 1); }, wait); return () => clearTimeout(timer);
  }, [arrived, big, busy, hint, home, stop, thinks, touches]);
  useEffect(() => {
    if (busy || !hint) return undefined; const put = () => { const all = world.current?.targets() ?? [], right = arrived && home?.kind === 'ladder' ? all.find(({ id }) => id === home.targetFloor - 1) : all[0]; if (right && mark.current) { mark.current.style.left = `${right.x}px`; mark.current.style.top = `${right.y}px`; if (right.to) { goal.current.style.left = `${right.to.x}px`; goal.current.style.top = `${right.to.y}px`; } setDrag(Boolean(right.to)); } };
    put(); const timer = setInterval(put, 120); return () => clearInterval(timer);
  }, [arrived, busy, hint, home]);

  const spot = (event) => { const box = host.current.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  const rescue = (floor) => { const ok = floor === home.targetFloor - 1; world.current.climb(floor, ok); playSfx?.('whoosh'); setHint(0); };
  const down = (event) => {
    if (event.target.closest('button') || !world.current || !finger.down(event)) return; event.currentTarget.setPointerCapture?.(event.pointerId); setTouches((n) => n + 1); setHint(0); const w = world.current, { mode } = w.state();
    if (mode === 'drive') { if (w.state().rolling < 0.5) playSfx?.('siren'); w.hold(true); } else if (mode === 'fire') { w.point(...spot(event)); playSfx?.('splash'); sprayed.current = true; } else if (mode === 'ladder') { const floor = w.floorAt(...spot(event)); if (floor !== null) rescue(floor); } else if (mode === 'job') w.touch('down', ...spot(event));
  };
  const move = (event) => { if (!finger.move(event) || !world.current) return; const { mode } = world.current.state(); if (mode === 'fire') world.current.point(...spot(event)); else if (mode === 'job') world.current.touch('move', ...spot(event)); };
  // The engine drives on as long as any finger is still down.
  const up = (event) => { const mine = finger.up(event); if (!finger.any()) world.current?.hold(false); if (!mine) return; world.current?.touch('up'); world.current?.point(0, 0, false); setTouches((n) => n + 1); };
  useEffect(() => { const rest = () => { finger.clear(); world.current?.hold(false); }; window.addEventListener('blur', rest); return () => window.removeEventListener('blur', rest); }, [finger]);
  const keys = (event) => {
    const w = world.current; if (!w || event.target.closest('button')) return; const { mode } = w.state();
    if (mode === 'drive' && [' ', 'Enter', 'ArrowRight'].includes(event.key)) { event.preventDefault(); w.hold(true); setHint(0); } else if ((mode === 'fire' || mode === 'job') && [' ', 'Enter'].includes(event.key)) { event.preventDefault(); if (mode === 'fire' || !event.repeat) w.help(); } else if (mode === 'ladder' && /^[1-5]$/.test(event.key) && Number(event.key) <= home.animals.length) rescue(Number(event.key) - 1);
  };
  const onward = () => { hush(); setSafe(false); setOpen(false); playSfx?.('click'); store(newStreet(street + 1)); };

  return <div className="rs-game" data-board-focus="" data-little-game="rescuestreet" data-street={street} data-scene={arrived ? home?.kind ?? 'home' : 'drive'} data-stop={stop}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Maths Missions' : 'Back to home'} />
      <h1 className="sr-only">Rescue Street</h1>
      <ol className="rs-map" aria-label={`Rescue ${Math.min(stop + 1, HOMES)} of ${HOMES}`}>
        {homes.map(({ kind, pet }, i) => <li key={i} data-state={i < stop ? 'safe' : i === stop ? 'now' : 'next'}>{i < stop ? <img src={petArt(pet.id)} alt="" /> : ICON[kind]}</li>)}
        <li data-state={stop === HOMES ? 'now' : 'next'}>🏠</li>
      </ol>
      <button type="button" className="rs-sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main ref={host} className="rs-stage" tabIndex={0} aria-label={arrived ? (home?.kind === 'ladder' ? 'Touch the right window, or press its number' : home ? (home.kind === 'fire' ? 'Spray the fires' : 'Help here. The space bar does the next small thing') : 'Everyone is safe') : 'Hold to drive'} onKeyDown={keys} onKeyUp={() => { world.current?.hold(false); world.current?.point(0, 0, false); }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(event) => event.preventDefault()}>
      {broken && <p className="rs-broken" role="alert">The street cannot be drawn just now. Go back and try again.</p>}
      <i ref={mark} className="rs-mark" aria-hidden="true" />
      <i ref={goal} className="rs-mark" aria-hidden="true" />
      {safe && <button type="button" className="rs-onward" data-keep-going="" aria-label="Drive to a new street" onClick={onward}><ArrowRight aria-hidden="true" /></button>}
      <HandHint show={!busy && hint > (thinks ? 1 : 0)} from={() => (mark.current?.style.left ? mark.current : null)} to={() => goal.current} mode={!arrived || home?.kind === 'fire' ? 'hold' : drag && DRAGS.includes(home?.kind) ? 'drag' : 'tap'} />
    </main>
  </div>;
}

export default function RescueStreet(props) { return <Street key={props.playerId} {...props} />; }
