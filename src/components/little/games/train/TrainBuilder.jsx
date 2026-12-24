import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { GUIDE_LINES, speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { LANDS, centre, finish, landAt, openAt, reach, touching, undo } from './track.js';
import { MAX_BRANCHES, canJoin, carriagesOn, pull, settle, suggestBranch, validBranches } from './network.js';
import { CARS, COLOURS, ENGINE_PARTS, readTrain, writeTrain } from './trainStore.js';
import { HOME_TARGET, PETS } from './trips.js';
import TrainMaps from './TrainMaps.jsx';
import { STOP_COLOURS, createTrainWorld } from './trainWorld.js';
import { Icon } from './TrainIcons.jsx';
import TrainHelp from './TrainHelp.jsx';
import { CAR_NAMES, FIRST, LAND_NAMES, PART_NAMES, SKY, SPEEDS, TELL, VIEWS, partLine, stationLine } from './trainWords.js';
import TrainChooser from './TrainChooser.jsx';
import FreeRailway from './FreeRailway.jsx';
import { readBoard, readFree, writeFree } from './freeStore.js';
import { isEmpty } from './freeTrack.js';
import { FREE } from './trainWords.js';
import './trainBuilder.css';
import './free.css';

const STEPS = ['track', 'engine', 'cars', 'drive'];
const STEP_NAMES = { track: 'Lay the track', engine: 'Build the engine', cars: 'Choose the carriages', drive: 'Drive the train' };
const petArt = (i) => `/art/rescue-animals-v2/animal-${PETS[i % PETS.length]}.webp`;
const EMPTY = Object.freeze({ path: Object.freeze([]), closed: false, branches: Object.freeze([]) });
const DONE = ENGINE_PARTS.length;

// A round button with its one-word name underneath.
const Tool = ({ tell, word, className = '', children, ...rest }) => <button type="button" className={`tb-tool ${className}`} data-tell={tell} {...rest}>{children}<b aria-hidden="true">{word ?? TELL[tell].word}</b></button>;
const Next = ({ to, buttonRef, ...rest }) => <button ref={buttonRef} type="button" className="tb-next" data-tell="next" aria-label={`Next: ${STEP_NAMES[to]}`} {...rest}><Icon id={to} /><i aria-hidden="true">➜</i><b aria-hidden="true">{TELL[to].word}</b></button>;

const Railway = ({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) => {
  const big = Boolean(bigKid);
  const [save, setSave] = useState(() => readTrain(playerId));
  const now = useRef(save);
  const land = landAt(save.land);
  const track = save.tracks[land.id] ?? EMPTY;
  const max = useMemo(() => (track.closed ? carriagesOn(track, land, big) : big ? 4 : 3), [big, land, track]);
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
  const [junction, setJunction] = useState(null), [maps, setMaps] = useState(false);
  const setStep = useCallback((next) => { setGoing(false); setStop(null); setJunction(null); setView('board'); showStep(next); }, []);
  const host = useRef(null), world = useRef(null), anchors = useRef([]), petButtons = useRef([]), pointButtons = useRef([]), lastTouch = useRef(0), goButton = useRef(null), tray = useRef(null);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const target = HOME_TARGET[big ? 'big' : 'little'];
  const everyoneHome = save.home >= target;

  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  const speakLine = useCallback((line) => speakGuide(line, { soundOn: sound.current }), []);
  const say = useCallback((line) => speakLine(GUIDE_LINES[line]), [speakLine]);
  // The first time a button is used it says what it did, and why.
  const explained = useRef(new Set());
  const explain = (id) => { if (!explained.current.has(id)) { explained.current.add(id); speakLine(TELL[id].line); } };
  const [help, setHelp] = useState(false), game = useRef(null);
  const root = useCallback(() => game.current, []);
  const closeHelp = useCallback(() => { setHelp(false); stopGuide(); }, []);
  const askHelp = () => { touched(); if (going) setGoing(false); setHelp(true); };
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

  useEffect(() => { lastTouch.current = performance.now(); }, [touches]);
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
        onJunction: (info) => act.current.junction?.(info),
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
    w.setTrack(track, { quiet: !w.ready });
    w.ready = true;
  }, [big, land, track]);
  useEffect(() => { world.current?.setMax(max); world.current?.setTrain(save.engine, cars); }, [cars, max, save.engine]);
  useEffect(() => {
    world.current?.setMode(step);
  }, [land, step]);
  useEffect(() => { world.current?.setView(view); }, [view]);
  useEffect(() => { world.current?.setNight(save.night); }, [save.night]);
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
  const lines = useRef(new Set()), [nudge, setNudge] = useState(null);
  const lineFor = (id) => (id === 'track' ? (track.closed ? null : big ? 'trainStars' : 'trainbuilder') : { engine: 'trainEngine', cars: 'trainCars', drive: 'trainGo' }[id]);
  const lineKey = (id) => `${lineFor(id)}${save.lands}`;
  const choose = (next) => {
    touched();
    if (next === 'drive' && missing) {
      // Say what is missing, and go there.
      playSfx?.('oops');
      lines.current.add(lineKey(missing));
      speakLine(FIRST[missing]);
      setNudge((old) => ({ id: missing, n: (old?.n ?? 0) + 1 }));
      go(missing);
      return;
    }
    playSfx?.('tap');
    if (next === step || lines.current.has(lineKey(next))) speakLine(TELL[next].line);
    go(next);
  };
  const finished = track.closed && step === 'track' && !maps;
  const justClosed = useRef(false);
  const another = useMemo(() => (track.closed ? suggestBranch(land, track, max) : null), [land, max, track]);
  // Amari, and Askia once he has built a few, are offered a second way round.
  const offer = Boolean(another) && !track.branches.length && (big || save.lands > 1);
  useEffect(() => {
    if (!finished || !justClosed.current) return undefined;
    const ask = offer ? setTimeout(() => say('trainAsk'), 900) : null;
    const timer = setTimeout(() => { justClosed.current = false; go(now.current.chosen < DONE ? 'engine' : now.current.cars.length ? 'drive' : 'cars'); }, offer ? 7600 : track.branches.length ? 4200 : 1900);
    return () => { clearTimeout(timer); clearTimeout(ask); };
  }, [finished, go, offer, say, touches, track.branches.length]);

  useEffect(() => {
    const line = lineFor(step), key = lineKey(step);
    if (!line || lines.current.has(key)) return undefined;
    const timer = setTimeout(() => { lines.current.add(key); say(line); }, 500);
    return () => clearTimeout(timer);
  });

  // ---- laying track --------------------------------------------------
  const change = useCallback((next, { magic = false } = {}) => {
    if (!next) return;
    const old = now.current.tracks[landAt(now.current.land).id] ?? EMPTY;
    if (next.closed && !old.closed) {
      justClosed.current = true;
      playSfx?.('success');
      setTimeout(() => world.current?.sparkle(centre(next.path[0]).x, 0.6, centre(next.path[0]).z, 50, 2), magic ? 900 : 200);
    } else playSfx?.(next.path.length > old.path.length ? 'clack' : 'tap');
    lay({ branches: [], ...next });
  }, [lay, playSfx]);
  // A second way round, if it is long enough for the train.
  const addBranch = useCallback((branch) => {
    const here = landAt(now.current.land), old = now.current.tracks[here.id], next = { ...old, branches: [...old.branches, branch] };
    if (!validBranches(here, old.path, next.branches) || carriagesOn(next, here, big) < Math.min(now.current.cars.length || 1, carriagesOn(old, here, big))) {
      playSfx?.('oops'); say('trainShort');
      world.current?.setTrack(old, { quiet: true });
      return;
    }
    playSfx?.('success');
    say('trainTwoWays');
    lay(next);
    const middle = centre(branch[Math.floor(branch.length / 2)]);
    setTimeout(() => world.current?.sparkle(middle.x, 0.6, middle.z, 36, 1.6), 350);
  }, [big, lay, playSfx, say]);
  const pressed = useRef(-1), draft = useRef(null);
  useEffect(() => {
    act.current.cell = (cell, first) => {
      const here = landAt(now.current.land), old = now.current.tracks[here.id] ?? EMPTY;
      setIdle(false); setTouches((n) => n + 1);
      if (old.closed) {
        if (first) { pressed.current = cell; draft.current = null; return; }
        // Dragging off a finished loop pulls out another way round.
        if (!draft.current) {
          if (!canJoin(here, old.path, old.branches, pressed.current) || old.branches.length >= MAX_BRANCHES) return;
          draft.current = [pressed.current];
        }
        const pulled = pull(here, old, draft.current, cell);
        if (!pulled) return;
        draft.current = pulled.draft;
        if (pulled.done) { const branch = draft.current; draft.current = null; pressed.current = -1; addBranch(branch); } else { playSfx?.('clack'); world.current?.setTrack(old, { pulling: draft.current }); }
        return;
      }
      const next = reach(here, old.path, cell);
      if (next) change(next);
      else if (first && cell !== old.path[old.path.length - 1]) playSfx?.('oops');
    };
    act.current.release = () => {
      const here = landAt(now.current.land), old = now.current.tracks[here.id] ?? EMPTY, cell = pressed.current, pulled = draft.current;
      pressed.current = -1; draft.current = null;
      if (old.closed && pulled) {
        const branch = settle(here, old, pulled);
        if (branch) addBranch(branch); else world.current?.setTrack(old, { quiet: true });
        return;
      }
      if (old.closed && cell >= 0) {
        // A tap lifts something out: a whole branch, or one piece of the loop.
        const k = old.branches.findIndex((branch) => branch.slice(1, -1).includes(cell));
        if (k >= 0) { playSfx?.('tap'); lay({ ...old, branches: old.branches.filter((_, i) => i !== k) }); return; }
        const open = old.branches.length ? null : openAt(old.path, cell, here);
        if (open) { justClosed.current = false; change({ path: open, closed: false }); }
        return;
      }
      // Two ends side by side want to be joined.
      if (!old.closed && old.path.length >= 4 && touching(old.path[0], old.path[old.path.length - 1])) change({ path: old.path, closed: true });
    };
  }, [addBranch, change, lay, playSfx]);
  const takeUp = () => {
    touched(); explain('undo');
    if (track.branches.length) { playSfx?.('tap'); lay({ ...track, branches: track.branches.slice(0, -1) }); return; }
    justClosed.current = false;
    change({ path: undo(track.path), closed: false });
  };

  // ---- choosing parts ------------------------------------------------
  const partTimer = useRef(null);
  useEffect(() => () => clearTimeout(partTimer.current), []);
  const pickPart = (i) => {
    const [name] = ENGINE_PARTS[part], first = save.chosen <= part;
    touched();
    playSfx?.('clank');
    speakLine(partLine(name, i));
    store({ engine: { ...now.current.engine, [name]: i }, chosen: Math.max(now.current.chosen, part + 1) });
    clearTimeout(partTimer.current);
    if (first) partTimer.current = setTimeout(() => { if (part + 1 < DONE) setPart(part + 1); else go(now.current.cars.length ? 'drive' : 'cars'); }, 950);
  };
  const addCar = (car) => {
    touched();
    if (cars.length >= max) { playSfx?.('oops'); if (max < (big ? 5 : 3)) say('trainLonger'); return; }
    playSfx?.('clank');
    speakLine(`${CAR_NAMES[car]}!`);
    store({ cars: [...cars, car] });
  };

  // ---- driving -------------------------------------------------------
  const driveTimer = useRef(null);
  const pressGo = () => {
    touched();
    if (!going) { playSfx?.('whistle'); world.current?.toot(); if (view === 'board' && !reduced) setView('chase'); }
    setGoing((on) => !on);
  };
  const told = useRef({ stops: 0, ways: 0 }), asked = useRef({ k: -1, at: 0, n: 0 });
  useEffect(() => {
    const w = () => world.current;
    act.current.stop = (info) => {
      clearTimeout(driveTimer.current);
      setStop(info); setIdle(false); setJunction(null);
      if (info.canBoard && told.current.stops < (big ? 2 : 1)) { told.current.stops += 1; say(big && told.current.stops === 2 ? 'trainTickets' : 'trainStop'); }
      driveTimer.current = setTimeout(() => (info.canBoard ? setIdle(true) : w()?.leave()), info.canBoard ? 1800 : 2000);
    };
    act.current.junction = (info) => {
      setJunction(info);
      if (!info || (asked.current.k === info.k && performance.now() - asked.current.at < 5000)) return;
      asked.current = { k: info.k, at: performance.now(), n: asked.current.n + 1 };
      if (told.current.ways < 2) { told.current.ways += 1; say(big && told.current.ways === 2 ? 'trainWayTicket' : 'trainWay'); }
      // Left alone, the train works out a good way by itself.
      if (performance.now() - lastTouch.current > 14000) {
        const want = w()?.riders() ?? [], after = ({ list }) => Math.min(...want.map((to) => (list.includes(to) ? list.indexOf(to) : 9)), 9);
        const best = big ? [...info.ways].sort((x, y) => after(x) - after(y))[0] : info.ways[asked.current.n % 2];
        if (best.way !== info.on) { w()?.throwPoints(info.k, best.way); playSfx?.('clack'); }
      }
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
      store({ home, ...(home >= target ? { done: { ...now.current.done, [landAt(now.current.land).id]: true } } : {}) });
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
      v.pointSpots().forEach((spot) => { const el = pointButtons.current[spot.k]; if (el) el.style.translate = `${spot.x}px ${spot.y}px`; });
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

  // Every land keeps its own railway and its own animals.
  const travel = (index) => {
    touched();
    playSfx?.('whistle');
    setMaps(false);
    const v = now.current, here = landAt(v.land), next = LANDS[index], homes = { ...v.homes, [here.id]: v.home }, tracks = { ...v.tracks };
    if (homes[next.id] >= target) { homes[next.id] = 0; delete tracks[next.id]; }
    if (index !== v.land || v.home >= target) store({ land: index, lands: v.lands + 1, home: homes[next.id] ?? 0, homes, tracks });
    speakLine(`${LAND_NAMES[next.id]}!`);
    justClosed.current = false;
    lines.current.add(`trainGo${now.current.lands}`);
    setStep(!tracks[next.id]?.closed ? 'track' : now.current.chosen < DONE ? 'engine' : now.current.cars.length ? 'drive' : 'cars');
  };
  const newLand = () => travel((now.current.land + 1) % LANDS.length);
  const openMaps = () => { touched(); playSfx?.('tap'); setGoing(false); setMaps(true); say('trainMaps'); };
  const switchPoints = (k, way) => {
    touched();
    playSfx?.('clack');
    const info = world.current?.throwPoints(k, way);
    if (!info) return;
    if (junction) setJunction(info);
    const { station } = info.ways.find((one) => one.way === way);
    if (station !== null) speakLine(stationLine(station));
  };

  const [partName, partList] = ENGINE_PARTS[part];
  const hint = !idle || broken || maps ? null : step === 'track' ? (!track.closed && hintCells ? 'track' : null) : step === 'drive' ? (stop ? (stop.canBoard ? 'pet' : null) : going ? null : 'go')
    : step === 'engine' ? (save.chosen <= part ? 'tray' : null) : cars.length ? 'go' : 'tray';
  const firstPet = () => petButtons.current.find((el) => el && !el.hidden);

  const lockedOut = (id) => id === 'drive' && Boolean(missing);
  const ready = { track: track.closed, engine: save.chosen >= DONE, cars: cars.length > 0, drive: false };
  const nextView = VIEWS[(VIEWS.findIndex(({ id }) => id === view) + 1) % VIEWS.length];
  const afterTrack = missing ?? 'drive', afterEngine = !track.closed ? 'track' : cars.length ? 'drive' : 'cars';

  return <div ref={game} className="tb-game" data-board-focus="" data-little-game="trainbuilder" data-step={step} data-land={land.id} data-view={stop ? 'stop' : view}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label="Back to the railway pictures" />
      <h1 className="sr-only">Train Builder</h1>
      <nav className="tb-steps" aria-label="Build your railway">
        {STEPS.map((id, i) => <button key={nudge?.id === id ? `${id}${nudge.n}` : id} type="button" onClick={() => choose(id)} data-tell={id} data-nudge={nudge?.id === id || undefined}
          aria-label={`${i + 1}. ${STEP_NAMES[id]}${ready[id] ? ', done' : lockedOut(id) ? ', not ready yet' : ''}`} aria-current={step === id ? 'step' : undefined}
          data-ready={ready[id] || undefined} data-locked={lockedOut(id) || undefined}>
          <Icon id={id} /><b aria-hidden="true">{TELL[id].word}</b><i aria-hidden="true">{ready[id] ? '✓' : lockedOut(id) ? <Icon id="lock" /> : i + 1}</i></button>)}
      </nav>
      <button type="button" className="tb-sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}</button>
    </header>
    <main className="tb-stage" ref={host}>
      {broken && <div className="tb-broken"><Icon id="engine" /><p>The train is resting on this tablet.</p></div>}
      {step === 'track' && hintCells?.map((cell, i) => <i key={i} ref={(el) => { anchors.current[i] = el; }} className="tb-anchor" data-cell={cell} />)}
      <div className="tb-side">
        {(step === 'track' || step === 'drive') && <>
          <button type="button" data-tell="maps" onClick={openMaps} aria-label="Choose a map"><Icon id="maps" /><b aria-hidden="true">Maps</b></button>
          <button type="button" data-tell="night" aria-pressed={save.night} onClick={() => { touched(); playSfx?.('sparkle'); speakLine(save.night ? SKY.day : SKY.night); store({ night: !save.night }); }} aria-label={save.night ? 'Make it day' : 'Make it night'}><Icon id={save.night ? 'day' : 'night'} /><b aria-hidden="true">{save.night ? 'Day' : 'Night'}</b></button>
        </>}
        <button type="button" className="tb-ask" onClick={askHelp} aria-label="What does each button do?"><i aria-hidden="true">?</i><b aria-hidden="true">Help</b></button>
      </div>
      {step === 'drive' && <>
        <div className="tb-cab" aria-hidden="true" />
        <div className="tb-home" data-tell="home" data-long={target > 8 || undefined} role="img" aria-label={`${save.home} of ${target} animals are home`}>{Array.from({ length: target }, (_, i) => <img key={i} src={petArt(i)} alt="" data-on={i < save.home || undefined} />)}<Icon id="house" /></div>
        {stop?.waiting.map((pet, i) => <button key={`${stop.station}-${i}`} ref={(el) => { petButtons.current[i] = el; }} type="button" className="tb-pet" aria-label={`Help the ${pet} hop on`} onClick={() => world.current?.boardPet(i)} />)}
        {view === 'board' && !stop && track.branches.map((branch, k) => <button key={k} ref={(el) => { pointButtons.current[k] = el; }} type="button" className="tb-point" aria-label={`Switch the points at junction ${k + 1}`} onClick={() => switchPoints(k, !world.current.junctionAt(k).on)} />)}
        {junction && !stop && <div className="tb-ways" data-tell="points" role="group" aria-label="Which way?">
          {[...junction.ways].sort((x, y) => ['left', 'straight', 'right'].indexOf(x.turn) - ['left', 'straight', 'right'].indexOf(y.turn)).map(({ way, turn, station }) => <button key={turn} type="button" aria-pressed={junction.on === way} onClick={() => switchPoints(junction.k, way)}
            aria-label={`${turn === 'straight' ? 'Straight on' : `Go ${turn}`}${station === null ? '' : `, to station ${station + 1}`}`}><Icon id={turn} />{station !== null && <i aria-hidden="true" style={{ background: STOP_COLOURS[station] }}>{station + 1}</i>}</button>)}
        </div>}
        {everyoneHome && !help && <button type="button" className="tb-onward" data-tell="land" data-keep-going="" onClick={newLand} aria-label="Build in a new land"><Icon id="land" /><b aria-hidden="true">New land</b><i>➜</i></button>}
      </>}
    </main>
    <footer className="tb-tray" ref={tray}>
      {step === 'track' && <>
        <Tool tell="undo" onClick={takeUp} disabled={!track.path.length} aria-label="Undo: take the last piece up"><Icon id="undo" /></Tool>
        <Tool tell="clear" onClick={() => { touched(); playSfx?.('swish'); justClosed.current = false; explain('clear'); lay(EMPTY); }} disabled={!track.path.length} aria-label="Clear the track and start again"><Icon id="broom" /></Tool>
        {track.closed ? <Tool tell="junction" className="is-magic" data-pulse={offer || undefined} onClick={() => { touched(); if (another) addBranch(another); }} disabled={!another} aria-label="Add a junction: a second way round"><Icon id="junction" /></Tool>
          : <Tool tell="magic" className="is-magic" onClick={() => { touched(); explain('magic'); change(finish(land, track.path), { magic: true }); }} aria-label="Finish the track for me"><Icon id="wand" /></Tool>}
        {track.closed && <Next to={afterTrack} onClick={() => choose(afterTrack)} />}
      </>}
      {step === 'engine' && <>
        <div className="tb-parts" role="tablist" aria-label="Engine parts">{ENGINE_PARTS.map(([name], i) => <button key={name} type="button" role="tab" data-tell={name} aria-selected={i === part} aria-label={TELL[name].word} disabled={i > save.chosen} onClick={() => { touched(); speakLine(TELL[name].line); setPart(i); }}><Icon id={name} /><b aria-hidden="true">{TELL[name].word}</b></button>)}</div>
        <div className="tb-options">{partList.map((item, i) => <button key={`${partName}${i}`} type="button" className="tb-option" aria-pressed={save.chosen > part && save.engine[partName] === i} aria-label={PART_NAMES[partName][i]} onClick={() => pickPart(i)}>
          {partName === 'colour' ? <span className="tb-paint" style={{ background: COLOURS[i] }} /> : thumbs[`${partName}${i}`] ? <img src={thumbs[`${partName}${i}`]} alt="" draggable={false} /> : null}
        </button>)}</div>
        {save.chosen >= DONE && <Next to={afterEngine} onClick={() => choose(afterEngine)} />}
      </>}
      {step === 'cars' && <>
        <Tool tell="off" onClick={() => { touched(); playSfx?.('tap'); explain('off'); store({ cars: cars.slice(0, -1) }); }} disabled={!cars.length} aria-label="Take the last carriage off"><Icon id="uncouple" /></Tool>
        <div className="tb-options">{CARS.map((car) => <button key={car} type="button" className="tb-option" data-full={cars.length >= max || undefined} aria-label={CAR_NAMES[car]} onClick={() => addCar(car)}>{thumbs[car] && <img src={thumbs[car]} alt="" draggable={false} />}</button>)}</div>
        <Next to="drive" buttonRef={goButton} data-ready={cars.length >= max || undefined} disabled={!cars.length} onClick={() => choose('drive')} />
      </>}
      {step === 'drive' && <>
        <Tool tell="view" word={nextView.word} onClick={() => { touched(); playSfx?.('tap'); speakLine(nextView.line); setView(nextView.id); }} aria-label={`Change the view: ${nextView.word}`}><Icon id={`see-${nextView.id}`} /></Tool>
        <Tool tell="speed" word={fast ? 'Fast' : 'Slow'} className="tb-speed" onClick={() => { touched(); playSfx?.('tap'); speakLine(fast ? SPEEDS.slow : SPEEDS.fast); setFast((on) => !on); }} role="switch" aria-checked={fast} aria-label="Go fast"><span data-on={!fast || undefined}><Icon id="slow" /></span><span data-on={fast || undefined}><Icon id="fast" /></span></Tool>
        <button ref={goButton} type="button" className="tb-go" data-tell="go" data-running={going || undefined} onClick={pressGo} aria-label={going ? 'Stop the train' : 'Start the train'}><Icon id={going ? 'stop' : 'start'} /><b aria-hidden="true">{going ? 'Stop' : 'Go'}</b></button>
        <Tool tell="whistle" className="is-whistle" onClick={() => { touched(); playSfx?.('whistle'); world.current?.toot(); }} aria-label="Blow the whistle"><Icon id="whistle" /></Tool>
      </>}
    </footer>
    {maps && <TrainMaps at={save.land} done={save.done} onPick={travel} onClose={() => { setMaps(false); stopGuide(); }} />}
    {help && <TrainHelp root={root} first={step} say={speakLine} onClose={closeHelp} />}
    <HandHint key={`${hint}-${step}-${part}`} show={Boolean(hint) && !help} mode={hint === 'track' ? 'drag' : 'tap'}
      from={() => (hint === 'track' ? anchors.current[0] : hint === 'pet' ? firstPet() : hint === 'go' ? goButton.current : tray.current?.querySelector('.tb-option:nth-child(2)'))} to={() => anchors.current[1]} />
  </div>;
};

// The railway a child was last making, if there is anything in it.
function inProgress(playerId) {
  const free = readFree(playerId), mission = readTrain(playerId), begun = Boolean(mission.tracks[landAt(mission.land).id]?.path.length);
  const own = free.last && !isEmpty(readBoard(free.lands[free.last.land], free.last.land));
  if (free.last?.mode === 'own' && own) return free.last;
  return begun ? { mode: 'missions', land: landAt(mission.land).id } : null;
}

// The first screen: two ways to play and eight places to build.
function Station(props) {
  const { playerId, bigKid, soundOn, onToggleSound, cancelNarration, onBack, onPhaseChange } = props;
  const [screen, setScreen] = useState(null);
  const [resume, setResume] = useState(() => inProgress(playerId));
  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);
  useEffect(() => {
    if (screen) return undefined;
    const timer = setTimeout(() => speakGuide(FREE.choose, { soundOn: sound.current }), 600);
    return () => { clearTimeout(timer); stopGuide(); };
  }, [screen]);
  const open = (mode, land) => {
    props.playSfx?.('whistle');
    const free = readFree(playerId);
    const here = land ?? (mode === 'own' ? (free.last?.mode === 'own' ? free.last.land : 'city') : landAt(readTrain(playerId).land).id);
    writeFree(playerId, { ...free, last: { mode, land: here } });
    setScreen({ mode, land: here });
  };
  const leave = () => { setResume(inProgress(playerId)); setScreen(null); };
  if (screen?.mode === 'missions') return <Railway {...props} onBack={leave} />;
  if (screen) return <FreeRailway {...props} land={screen.land} onBack={leave} />;
  return <TrainChooser big={Boolean(bigKid)} resume={resume} soundOn={soundOn} onSound={() => { cancelNarration?.(); onToggleSound?.(); }} onBack={onBack}
    onResume={() => open(resume.mode, resume.land)} onMissions={() => open('missions')} onOwn={(land) => open('own', land)} />;
}

export default function TrainBuilder(props) {
  return <Station key={props.playerId} {...props} />;
}
