import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { GUIDE_LINES, speakGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { LANDS, carriagesFor, centre, finish, landAt, openAt, railway, reach, touching, undo } from './track.js';
import { CARS, COLOURS, ENGINE_PARTS, readTrain, writeTrain } from './trainStore.js';
import { HOME_TARGET } from './trips.js';
import { createTrainWorld } from './trainWorld.js';
import { Icon } from './TrainIcons.jsx';
import './trainBuilder.css';

const STEPS = ['track', 'engine', 'cars', 'drive'];
const STEP_NAMES = { track: 'Lay the track', engine: 'Build the engine', cars: 'Choose the carriages', drive: 'Drive the train' };
const PART_NAMES = { body: ['Steam engine', 'Diesel engine', 'Fast train', 'Dinosaur engine'], colour: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'], top: ['Chimney', 'Star', 'Flashing light', 'Crown'], wheels: ['Black wheels', 'Gold wheels', 'Red wheels'] };
const CAR_NAMES = { coach: 'Passenger carriage', logs: 'Log wagon', icecream: 'Ice cream wagon', treasure: 'Treasure wagon', tanker: 'Water tank', garden: 'Flower wagon' };
const VIEWS = ['board', 'chase', 'cab'];
const EMPTY = Object.freeze({ path: Object.freeze([]), closed: false });
const DONE = ENGINE_PARTS.length;

const Railway = ({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) => {
  const big = Boolean(bigKid);
  const [save, setSave] = useState(() => readTrain(playerId));
  const now = useRef(save);
  const land = landAt(save.land);
  const track = save.tracks[land.id] ?? EMPTY;
  const max = useMemo(() => (track.closed ? carriagesFor(railway(track.path, true, land).total, big) : big ? 4 : 3), [big, land, track]);
  const cars = useMemo(() => save.cars.slice(0, max), [max, save.cars]);
  const missing = !track.closed ? 'track' : save.chosen < DONE ? 'engine' : !cars.length ? 'cars' : null;
  const [step, showStep] = useState(() => missing ?? 'drive');
  const [part, setPart] = useState(() => Math.min(save.chosen, DONE - 1));
  const [going, setGoing] = useState(false);
  const [fast, setFast] = useState(false);
  const [view, setView] = useState('board');
  const [stop, setStop] = useState(null);
  const [broken, setBroken] = useState(false);
  const [thumbs, setThumbs] = useState({});
  const [idle, setIdle] = useState(false);
  const [touches, setTouches] = useState(0);
  const setStep = useCallback((next) => { setGoing(false); setStop(null); setView('board'); showStep(next); }, []);
  const host = useRef(null), world = useRef(null), anchors = useRef([]), petButtons = useRef([]), goButton = useRef(null), tray = useRef(null);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const target = HOME_TARGET[big ? 'big' : 'little'];
  const everyoneHome = save.home >= target;

  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  const say = useCallback((line) => speakGuide(GUIDE_LINES[line], { soundOn: sound.current }), []);
  const store = useCallback((change) => {
    const next = { ...now.current, ...change };
    now.current = next;
    writeTrain(playerId, next);
    setSave(next);
  }, [playerId]);
  const lay = useCallback((next) => {
    const id = landAt(now.current.land).id;
    store({ tracks: { ...now.current.tracks, [id]: next } });
  }, [store]);
  const touched = () => { setIdle(false); setTouches((n) => n + 1); };

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  // ---- the 3D world, made once --------------------------------------
  const act = useRef({});
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'tb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const box = host.current;
    box.prepend(canvas);
    let made = null;
    try {
      made = createTrainWorld(canvas, {
        big, reduced,
        onCell: (...args) => act.current.cell?.(...args),
        onRelease: () => act.current.release?.(),
        onStop: (info) => act.current.stop?.(info),
        onBoard: (info) => act.current.board?.(info),
        onAlight: (n) => act.current.alight?.(n),
        onLeave: () => act.current.leave?.(),
        onChuff: () => act.current.chuff?.(),
        onFrame: () => act.current.frame?.(),
      });
      world.current = made;
    } catch (error) {
      console.warn('The train needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => { world.current = null; made?.dispose(); canvas.remove(); };
  }, [big, reduced]);

  useEffect(() => {
    const w = world.current;
    if (!w) return;
    w.setGuide(!big);
    w.setLand(land);
    w.setTrack(track.path, track.closed, { quiet: !w.ready });
    w.ready = true;
  }, [big, land, track]);
  useEffect(() => { world.current?.setMax(max); world.current?.setTrain(save.engine, cars); }, [cars, max, save.engine]);
  useEffect(() => {
    world.current?.setMode(step);
  }, [step]);
  useEffect(() => { world.current?.setView(view); }, [view]);
  useEffect(() => { world.current?.setPace(fast ? 'fast' : 'slow'); }, [fast]);
  useEffect(() => { world.current?.setGoing(going); }, [going]);

  useEffect(() => {
    const w = world.current;
    if (!w) return;
    if (step === 'cars') setThumbs((old) => (old.coach ? old : { ...old, ...Object.fromEntries(CARS.map((car) => [car, w.snap('car', car)])) }));
    if (step === 'engine') {
      const [name, list] = ENGINE_PARTS[part];
      if (name !== 'colour') setThumbs((old) => ({ ...old, ...Object.fromEntries(list.map((_, i) => [`${name}${i}`, w.snap('engine', { engine: { ...save.engine, [name]: i }, focus: name })])) }));
    }
  }, [part, save.engine, step]);

  // ---- moving on by itself ------------------------------------------
  const go = useCallback((next) => {
    if (next === 'engine') setPart(now.current.chosen < DONE ? now.current.chosen : 0);
    setStep(next);
  }, [setStep]);
  const choose = (next) => {
    touched();
    playSfx?.('tap');
    go(next === 'drive' && missing ? missing : next);
  };
  const finished = track.closed && step === 'track';
  const justClosed = useRef(false);
  useEffect(() => {
    if (!finished || !justClosed.current) return undefined;
    const timer = setTimeout(() => { justClosed.current = false; go(now.current.chosen < DONE ? 'engine' : now.current.cars.length ? 'drive' : 'cars'); }, 1900);
    return () => clearTimeout(timer);
  }, [finished, go, touches]);

  const lines = useRef(new Set());
  useEffect(() => {
    const line = step === 'track' ? (track.closed ? null : big ? 'trainStars' : 'trainbuilder') : step === 'engine' ? 'trainEngine' : step === 'cars' ? 'trainCars' : 'trainGo';
    const key = `${line}${save.lands}`;
    if (!line || lines.current.has(key)) return undefined;
    const timer = setTimeout(() => { lines.current.add(key); say(line); }, 500);
    return () => clearTimeout(timer);
  }, [big, save.lands, say, step, track.closed]);

  // ---- laying track --------------------------------------------------
  const change = useCallback((next, { magic = false } = {}) => {
    if (!next) return;
    const old = now.current.tracks[landAt(now.current.land).id] ?? EMPTY;
    if (next.closed && !old.closed) {
      justClosed.current = true;
      playSfx?.('success');
      setTimeout(() => world.current?.sparkle(centre(next.path[0]).x, 0.6, centre(next.path[0]).z, 50, 2), magic ? 900 : 200);
    } else playSfx?.(next.path.length > old.path.length ? 'clack' : 'tap');
    lay(next);
  }, [lay, playSfx]);
  useEffect(() => {
    act.current.cell = (cell, first) => {
      const here = landAt(now.current.land), old = now.current.tracks[here.id] ?? EMPTY;
      setIdle(false); setTouches((n) => n + 1);
      if (old.closed) {
        // Lifting a piece out of a finished loop leaves two ends to join.
        const open = first ? openAt(old.path, cell, here) : null;
        if (open) { justClosed.current = false; change({ path: open, closed: false }); }
        return;
      }
      const next = reach(here, old.path, cell);
      if (next) change(next);
      else if (first && cell !== old.path[old.path.length - 1]) playSfx?.('oops');
    };
    act.current.release = () => {
      const old = now.current.tracks[landAt(now.current.land).id] ?? EMPTY;
      // Two ends side by side want to be joined.
      if (!old.closed && old.path.length >= 4 && touching(old.path[0], old.path[old.path.length - 1])) change({ path: old.path, closed: true });
    };
  }, [change, playSfx]);

  // ---- choosing parts ------------------------------------------------
  const partTimer = useRef(null);
  useEffect(() => () => clearTimeout(partTimer.current), []);
  const pickPart = (i) => {
    const [name] = ENGINE_PARTS[part], first = save.chosen <= part;
    touched();
    playSfx?.('clank');
    store({ engine: { ...now.current.engine, [name]: i }, chosen: Math.max(now.current.chosen, part + 1) });
    clearTimeout(partTimer.current);
    if (first) partTimer.current = setTimeout(() => { if (part + 1 < DONE) setPart(part + 1); else go(now.current.cars.length ? 'drive' : 'cars'); }, 950);
  };
  const addCar = (car) => {
    touched();
    if (cars.length >= max) { playSfx?.('oops'); if (max < (big ? 5 : 3)) say('trainLonger'); return; }
    playSfx?.('clank');
    store({ cars: [...cars, car] });
  };

  // ---- driving -------------------------------------------------------
  const driveTimer = useRef(null);
  const pressGo = () => {
    touched();
    if (!going) { playSfx?.('whistle'); world.current?.toot(); if (view === 'board' && !reduced) setView('chase'); }
    setGoing((on) => !on);
  };
  const told = useRef(0);
  useEffect(() => {
    const w = () => world.current;
    act.current.stop = (info) => {
      clearTimeout(driveTimer.current);
      setStop(info); setIdle(false);
      if (info.canBoard && told.current < (big ? 2 : 1)) { told.current += 1; say(big && told.current === 2 ? 'trainTickets' : 'trainStop'); }
      driveTimer.current = setTimeout(() => (info.canBoard ? setIdle(true) : w()?.leave()), info.canBoard ? 1800 : 2000);
    };
    act.current.board = ({ more }) => {
      playSfx?.('pop');
      clearTimeout(driveTimer.current);
      setIdle(false); setTouches((n) => n + 1);
      setStop((old) => (old ? { ...old, canBoard: more } : old));
      driveTimer.current = setTimeout(() => (more ? setIdle(true) : w()?.leave()), more ? 1800 : 1250);
    };
    act.current.alight = (n) => {
      playSfx?.('chime');
      const home = Math.min(target, now.current.home + n), before = now.current.home;
      store({ home });
      if (home >= target && before < target) {
        w()?.cheer();
        playSfx?.('levelup-big');
        say('trainLand');
        onCelebrate?.('Everyone is home!', 2, 0, 'trainbuilder', { quiet: true, rewardToken: rewardClaimToken('trainbuilder', `land-${now.current.lands}`) });
        onGameEvent?.('trainbuilder', 'level_completed');
      }
    };
    act.current.leave = () => { clearTimeout(driveTimer.current); setStop(null); setIdle(false); setGoing(true); playSfx?.('whistle'); };
    act.current.chuff = () => playSfx?.('chuff');
    act.current.frame = () => {
      const v = world.current;
      if (!v) return;
      v.waitingSpots().forEach((spot, i) => { const el = petButtons.current[i]; if (el) { el.style.translate = spot ? `${spot.x}px ${spot.y}px` : '-999px 0'; el.hidden = !spot; } });
      anchors.current.forEach((el) => { if (!el) return; const p = v.project(centre(Number(el.dataset.cell))); el.style.translate = `${p.x}px ${p.y}px`; });
    };
  }, [big, onCelebrate, onGameEvent, playSfx, say, store, target]);
  useEffect(() => () => clearTimeout(driveTimer.current), [step]);
  // Nobody is left behind: if no one taps, the next animal hops on by itself.
  useEffect(() => {
    if (!stop?.canBoard) return undefined;
    const timer = setTimeout(() => { const i = world.current?.waitingSpots().findIndex(Boolean) ?? -1; if (i >= 0) world.current.boardPet(i); }, 8000);
    return () => clearTimeout(timer);
  }, [stop, touches]);

  // ---- a helping hand ------------------------------------------------
  useEffect(() => {
    if (step === 'drive' && (going || stop)) return undefined;
    const timer = setTimeout(() => setIdle(true), step === 'track' && track.path.length ? 7000 : 3200);
    return () => clearTimeout(timer);
  }, [going, step, stop, touches, track.path.length]);
  const hintCells = useMemo(() => {
    const { path } = track, { guide } = land;
    if (!path.length) return [guide[0], guide[3]];
    const rest = finish(land, path);
    const tail = rest.path.slice(0, path.length).every((cell, i) => cell === path[i]) ? [...rest.path.slice(path.length), path[0]] : [];
    return tail.length ? [path[path.length - 1], tail[Math.min(2, tail.length - 1)]] : null;
  }, [land, track]);

  const newLand = () => {
    touched();
    playSfx?.('whistle');
    const next = landAt(now.current.land + 1), tracks = { ...now.current.tracks };
    delete tracks[next.id];
    told.current = 0;
    store({ land: (now.current.land + 1) % LANDS.length, lands: now.current.lands + 1, home: 0, tracks });
    setStep('track');
  };

  const [partName, partList] = ENGINE_PARTS[part];
  const hint = !idle || broken ? null : step === 'track' ? (!track.closed && hintCells ? 'track' : null) : step === 'drive' ? (stop ? (stop.canBoard ? 'pet' : null) : going ? null : 'go')
    : step === 'engine' ? (save.chosen <= part ? 'tray' : null) : cars.length ? 'go' : 'tray';
  const firstPet = () => petButtons.current.find((el) => el && !el.hidden);

  return <div className="tb-game" data-board-focus="" data-little-game="trainbuilder" data-step={step} data-land={land.id} data-view={stop ? 'stop' : view}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Creative Lab' : 'Back to home'} />
      <h1 className="sr-only">Train Builder</h1>
      <nav className="tb-steps" aria-label="Build your railway">
        {STEPS.map((id) => <button key={id} type="button" onClick={() => choose(id)} aria-label={STEP_NAMES[id]} aria-current={step === id ? 'step' : undefined}
          data-ready={(id === 'track' ? track.closed : id === 'engine' ? save.chosen >= DONE : id === 'cars' ? cars.length > 0 : false) || undefined}><Icon id={id} /></button>)}
      </nav>
      <button type="button" className="tb-sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main className="tb-stage" ref={host}>
      {broken && <div className="tb-broken"><Icon id="engine" /><p>The train is resting on this tablet.</p></div>}
      {step === 'track' && hintCells?.map((cell, i) => <i key={i} ref={(el) => { anchors.current[i] = el; }} className="tb-anchor" data-cell={cell} />)}
      {step === 'drive' && <>
        <div className="tb-cab" aria-hidden="true" />
        <div className="tb-home" role="img" aria-label={`${save.home} of ${target} animals are home`}><b aria-hidden="true">🏠</b>{Array.from({ length: target }, (_, i) => <i key={i} data-on={i < save.home || undefined} />)}</div>
        {stop?.waiting.map((pet, i) => <button key={`${stop.station}-${i}`} ref={(el) => { petButtons.current[i] = el; }} type="button" className="tb-pet" aria-label={`Help the ${pet} hop on`} onClick={() => world.current?.boardPet(i)} />)}
        {everyoneHome && <button type="button" className="tb-onward" data-keep-going="" onClick={newLand} aria-label="Build in a new land"><Icon id="land" /><i>▶</i></button>}
      </>}
    </main>
    <footer className="tb-tray" ref={tray}>
      {step === 'track' && <>
        <button type="button" className="tb-tool" onClick={() => { touched(); justClosed.current = false; change({ path: undo(track.path), closed: false }); }} disabled={!track.path.length} aria-label="Take the last piece up"><Icon id="undo" /></button>
        <button type="button" className="tb-tool" onClick={() => { touched(); playSfx?.('swish'); justClosed.current = false; lay(EMPTY); }} disabled={!track.path.length} aria-label="Clear the track"><Icon id="broom" /></button>
        <button type="button" className="tb-tool is-magic" onClick={() => { touched(); change(finish(land, track.path), { magic: true }); }} disabled={track.closed} aria-label="Finish the track for me"><Icon id="wand" /></button>
        {track.closed && <button type="button" className="tb-next" onClick={() => choose(missing ?? 'drive')} aria-label="Next">▶</button>}
      </>}
      {step === 'engine' && <>
        <div className="tb-parts" role="tablist" aria-label="Engine parts">{ENGINE_PARTS.map(([name], i) => <button key={name} type="button" role="tab" aria-selected={i === part} aria-label={{ body: 'Engine', colour: 'Colour', top: 'Top', wheels: 'Wheels' }[name]} disabled={i > save.chosen} onClick={() => { touched(); setPart(i); }}><Icon id={name} /></button>)}</div>
        <div className="tb-options">{partList.map((item, i) => <button key={`${partName}${i}`} type="button" className="tb-option" aria-pressed={save.chosen > part && save.engine[partName] === i} aria-label={PART_NAMES[partName][i]} onClick={() => pickPart(i)}>
          {partName === 'colour' ? <span className="tb-paint" style={{ background: COLOURS[i] }} /> : thumbs[`${partName}${i}`] ? <img src={thumbs[`${partName}${i}`]} alt="" draggable={false} /> : null}
        </button>)}</div>
        {save.chosen >= DONE && <button type="button" className="tb-next" onClick={() => choose(cars.length ? 'drive' : 'cars')} aria-label="Next">▶</button>}
      </>}
      {step === 'cars' && <>
        <button type="button" className="tb-tool" onClick={() => { touched(); playSfx?.('tap'); store({ cars: cars.slice(0, -1) }); }} disabled={!cars.length} aria-label="Take the last carriage off"><Icon id="undo" /></button>
        <div className="tb-options">{CARS.map((car) => <button key={car} type="button" className="tb-option" data-full={cars.length >= max || undefined} aria-label={CAR_NAMES[car]} onClick={() => addCar(car)}>{thumbs[car] && <img src={thumbs[car]} alt="" draggable={false} />}</button>)}</div>
        <button ref={goButton} type="button" className="tb-next" data-ready={cars.length >= max || undefined} disabled={!cars.length} onClick={() => choose('drive')} aria-label="Go to the railway">▶</button>
      </>}
      {step === 'drive' && <>
        <button type="button" className="tb-tool" onClick={() => { touched(); playSfx?.('tap'); setView(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]); }} aria-label="Change the view"><Icon id="camera" /></button>
        <button type="button" className="tb-tool" onClick={() => { touched(); playSfx?.('tap'); setFast((on) => !on); }} aria-pressed={fast} aria-label={fast ? 'Go slowly' : 'Go fast'}><Icon id={fast ? 'fast' : 'slow'} /></button>
        <button ref={goButton} type="button" className="tb-go" data-running={going || undefined} onClick={pressGo} aria-label={going ? 'Stop the train' : 'Start the train'}><Icon id={going ? 'stop' : 'start'} /></button>
        <button type="button" className="tb-tool is-whistle" onClick={() => { touched(); playSfx?.('whistle'); world.current?.toot(); }} aria-label="Blow the whistle"><Icon id="whistle" /></button>
      </>}
    </footer>
    <HandHint key={`${hint}-${step}-${part}`} show={Boolean(hint)} mode={hint === 'track' ? 'drag' : 'tap'}
      from={() => (hint === 'track' ? anchors.current[0] : hint === 'pet' ? firstPet() : hint === 'go' ? goButton.current : tray.current?.querySelector('.tb-option:nth-child(2)'))} to={() => anchors.current[1]} />
  </div>;
};

export default function TrainBuilder(props) {
  return <Railway key={props.playerId} {...props} />;
}
