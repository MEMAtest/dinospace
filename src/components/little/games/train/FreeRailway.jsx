import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { addPiece, cellOf, centre, connect, emptyBoard, erase, isEmpty, ON_TRACK, PIECES, pointsAt, put, sideTowards, thingsFor } from './freeTrack.js';
import { newCrowd, signsFor, wave } from './freeRiders.js';
import { Driver, Smiles } from './FreeExtras.jsx';
import { MAX_TRAINS, mend, newSim, place, placeAnywhere, remove, throwPoints, whereIs } from './freeSim.js';
import { readBoard, readFree, readSigns, readSmiles, readTrains, writeBoard, writeFree } from './freeStore.js';
import { createFreeWorld } from './freeWorld.js';
import { Icon } from './TrainIcons.jsx';
import { FREE, LAND_NAMES, RAIL, SKY, SPEEDS, VIEWS } from './trainWords.js';
import TogetherButton from '../../together/TogetherButton.jsx';
import TogetherTrain from './TogetherTrain.jsx';
import './free.css';

const HINT = [cellOf(5, 4), cellOf(5, 9)];
const THING_WORD = { crossing: 'Crossing', barn: 'Barn', lighthouse: 'Light', monkey: 'Monkey', alien: 'Alien', station: 'Station', bridge: 'Bridge', tunnel: 'Tunnel', tower: 'Tower', house: 'House', shop: 'Shop', park: 'Park', lights: 'Lights', road: 'Road', tree: 'Tree', mill: 'Windmill', sheep: 'Sheep', flowers: 'Flowers', volcano: 'Volcano', dinosaur: 'Dinosaur', rocks: 'Rocks', eggs: 'Eggs', igloo: 'Igloo', snowman: 'Snowman', penguin: 'Penguin', umbrella: 'Umbrella', castle: 'Castle', hut: 'Hut', boat: 'Boat', temple: 'Temple', tiger: 'Tiger', crater: 'Crater', dome: 'Dome', rocket: 'Rocket', crystal: 'Crystal', rover: 'Rover', gumdrops: 'Sweets', gingerbread: 'Cake', icecream: 'Ice', cane: 'Canes' };
const TRAIN_WORD = ['Red', 'Blue', 'Green', 'Yellow'];
const UNDOS = 40;

const Tool = ({ icon, word, className = '', children, ...rest }) => <button type="button" className={`fr-tool ${className}`} {...rest}>{icon && <Icon id={icon} />}{children}<b aria-hidden="true">{word}</b></button>;

function OwnRailway({ playerId, land, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onTogether }) {
  const [start] = useState(() => {
    const free = readFree(playerId), saved = free.lands[land];
    const board = readBoard(saved, land);
    return { free, first: !saved, board, trains: readTrains(saved), signs: readSigns(saved, board, land), smiles: readSmiles(saved) };
  });
  const free = useRef(start.free), board = useRef(start.board), sim = useRef(null), history = useRef([]);
  const host = useRef(null), world = useRef(null), anchors = useRef([]), stroke = useRef(null), pieces = useRef(0);
  const signs = useRef(start.signs), crowd = useRef(null);
  const [tool, setTool] = useState('track');
  const [kind, setKind] = useState(() => thingsFor(land)[ON_TRACK.length]);
  const [colour, setColour] = useState(0);
  const [going, setGoing] = useState(false);
  const [driving, setDriving] = useState(false);
  const [slow, setSlow] = useState(false);
  const [smiles, setSmiles] = useState(start.smiles);
  const dim = useRef(null);
  const [night, setNight] = useState(start.free.night);
  const [shown, setShown] = useState(() => ({ empty: isEmpty(start.board), trains: [], undo: 0 }));
  const [thumbs, setThumbs] = useState({});
  const [idle, setIdle] = useState(false);
  const [touches, setTouches] = useState(0);
  const [broken, setBroken] = useState(false);
  const untouched = useRef(start.first && isEmpty(start.board));

  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  const said = useRef(new Set());
  const say = useCallback((line) => speakGuide(line, { soundOn: sound.current }), []);
  // Instructions are spoken the first time only, so they never nag.
  const tell = useCallback((line) => { if (!said.current.has(line)) { said.current.add(line); say(line); } }, [say]);
  const touched = useCallback(() => { untouched.current = false; setIdle(false); setTouches((n) => n + 1); }, []);

  const snapshot = () => ({ board: board.current, trains: sim.current.trains.map(whereIs) });
  const persist = useCallback(() => {
    if (!sim.current) return;
    const lands = { ...free.current.lands, [land]: writeBoard(board.current, sim.current.trains.map(whereIs), { signs: signs.current, smiles: crowd.current?.smiles }) };
    free.current = { ...readFree(playerId), night: free.current.night, lands };
    writeFree(playerId, free.current);
  }, [land, playerId]);
  // Redraw, save and tell React after any change.
  const commit = useCallback(() => {
    signs.current = signsFor(board.current, land, readSigns({ signs: signs.current }, board.current, land));
    world.current?.setBoard(board.current, sim.current, signs.current, crowd.current);
    persist();
    setShown({ empty: isEmpty(board.current), trains: sim.current.trains.map((train) => train.colour), undo: history.current.length });
  }, [land, persist]);
  const remember = (before) => { history.current = [...history.current.slice(1 - UNDOS), before]; };
  const change = (next) => {
    if (next === board.current) return false;
    board.current = next;
    mend(next, sim.current);
    return true;
  };
  const setTrains = (trains) => {
    sim.current.trains = [];
    for (const train of trains) {
      if (!place(board.current, sim.current, train.colour, train.cell, train.side)) placeAnywhere(board.current, sim.current, train.colour);
    }
  };

  // ---- the world, made once -------------------------------------------------
  const act = useRef({});
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'fr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas);
    let made = null;
    sim.current = newSim();
    crowd.current = newCrowd(start.smiles);
    setTrains(start.trains);
    try {
      made = createFreeWorld(canvas, {
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        onDown: (info) => act.current.down?.(info),
        onCells: (cells) => act.current.cells?.(cells),
        onUp: (info) => act.current.up?.(info),
        onEvents: (happened) => act.current.events?.(happened),
        onChuff: (which) => act.current.chuff?.(which),
        onFrame: (project) => anchors.current.forEach((el, i) => { if (!el) return; const p = project(centre(HINT[i])); el.style.translate = `${p.x}px ${p.y}px`; }),
        onLost: () => setBroken(true),
        // Into a tunnel the driver's view goes dark, then light again.
        onDark: (why) => act.current.dark?.(why),
      });
      world.current = made;
      made.setLand(land);
      made.setNight(free.current.night);
      commit();
    } catch (error) {
      console.warn('The train needs 3D pictures', error);
      queueMicrotask(() => setBroken(true));
    }
    window.addEventListener('pagehide', persist);
    return () => { window.removeEventListener('pagehide', persist); persist(); world.current = null; made?.dispose(); canvas.remove(); stopGuide(); };
    // The land and the child never change while this is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { world.current?.setGoing(going); }, [going]);
  const seated = driving && shown.trains.length > 0;
  useEffect(() => { world.current?.setView(seated ? 'cab' : 'board'); if (!seated && dim.current) dim.current.dataset.dark = ''; }, [seated]);
  // The train being driven is the one the lever slows down.
  const driven = shown.trains.includes(colour) ? colour : shown.trains[0];
  useEffect(() => { if (sim.current) sim.current.slow = driven === undefined ? {} : { [driven]: slow }; }, [driven, slow]);
  useEffect(() => { world.current?.setFollow(driven ?? colour); world.current?.choose(tool === 'train' ? colour : null); }, [colour, driven, tool]);
  useEffect(() => {
    if (tool !== 'things' && tool !== 'train') return;
    const list = tool === 'things' ? thingsFor(land) : [0, 1, 2, 3];
    setThumbs((old) => (old[list[0]] ? old : { ...old, ...Object.fromEntries(list.map((id) => [id, world.current?.picture(id)])) }));
  }, [land, tool]);

  // ---- doing things --------------------------------------------------------
  const startGoing = () => { setGoing(true); playSfx?.('whistle'); };
  const addTrain = (which, cell) => {
    const before = snapshot();
    const train = cell === undefined ? placeAnywhere(board.current, sim.current, which) : place(board.current, sim.current, which, cell);
    if (!train) return false;
    remember(before);
    commit();
    playSfx?.('clank');
    return true;
  };
  const noTrack = () => { playSfx?.('oops'); say(board.current.mask.some(Boolean) ? FREE.full : FREE.first); };
  const switchPoints = (cell) => {
    if (!pointsAt(board.current.mask[cell] ?? 0)) return false;
    throwPoints(sim.current, cell);
    playSfx?.('clack');
    return true;
  };

  const magic = (only) => {
    const order = only ? [only] : PIECES.map((_, i) => PIECES[(pieces.current + i) % PIECES.length]);
    pieces.current += 1;
    const before = snapshot();
    const made = order.reduce((found, piece) => found ?? addPiece(board.current, piece, land), null);
    if (!made) { playSfx?.('oops'); say(FREE.full); return; }
    remember(before);
    change(made.board);
    const spare = [0, 1, 2, 3].find((i) => !sim.current.trains.some((train) => train.colour === i));
    if (spare !== undefined && place(board.current, sim.current, spare, made.cells[Math.floor(made.cells.length / 2)])) setColour(spare);
    commit();
    made.cells.forEach((cell, i) => { if (i % 3 === 0) world.current?.sparkle(cell, 10); });
    playSfx?.('success');
    say(FREE.magic);
    setGoing(true);
  };

  useEffect(() => {
    act.current.down = ({ cell, upper, train, person, driving: inCab }) => {
      touched();
      if (!sim.current) return;
      // Nothing gets built from the driver's seat.
      if (inCab) { stroke.current = null; return; }
      const now = stroke.current = { before: snapshot(), at: cell, cell, train, changed: false, tapped: false };
      if (person !== null && tool !== 'rub') {
        now.tapped = true;
        const who = wave(crowd.current, person);
        if (!who) return;
        playSfx?.('pop');
        say(who.to === null ? RAIL.ride : RAIL.wish);
        // Where they want to go lights up.
        if (who.to !== null) world.current?.sparkle(who.to, 22);
        return;
      }
      if (tool === 'rub') {
        if (train !== null) { remove(sim.current, train); now.changed = true; playSfx?.('swish'); commit(); return; }
        const target = cell >= 0 && (board.current.mask[cell] || board.current.things[cell]) ? cell : upper >= 0 ? upper : cell;
        now.at = target;
        if (target >= 0 && change(erase(board.current, target))) { now.changed = true; playSfx?.('swish'); commit(); }
        return;
      }
      if (train !== null && tool !== 'track') { now.tapped = true; setColour(train); world.current?.toot(train); playSfx?.('whistle'); return; }
      if (cell < 0) return;
      if (tool === 'things') {
        const next = put(board.current, cell, kind);
        if (!next) { if (!switchPoints(cell)) { playSfx?.('oops'); if (ON_TRACK.includes(kind)) say(FREE.onTrack); } return; }
        if (change(next)) { now.changed = true; playSfx?.('pop'); commit(); world.current?.sparkle(cell, 8); }
        return;
      }
      if (tool === 'train') {
        now.tapped = true;
        if (switchPoints(cell)) return;
        if (!board.current.mask[cell] || !addTrain(colour, cell)) noTrack();
      }
    };
    act.current.cells = (cells) => {
      const now = stroke.current;
      if (!now || now.tapped) return;
      touched();
      let changed = false;
      for (const cell of cells) {
        const from = now.at;
        now.at = cell;
        if (tool === 'track' && from >= 0 && sideTowards(from, cell) >= 0) {
          const next = connect(board.current, from, cell);
          if (!next) { playSfx?.('tap'); continue; }
          if (change(next)) { changed = true; playSfx?.('clack'); }
        } else if (tool === 'rub') {
          if (change(erase(board.current, cell))) { changed = true; playSfx?.('swish'); }
        } else if (tool === 'things' && !ON_TRACK.includes(kind)) {
          const next = put(board.current, cell, kind);
          if (next && change(next)) { changed = true; playSfx?.('pop'); }
        }
      }
      if (changed) { now.changed = true; commit(); }
    };
    act.current.up = ({ tap }) => {
      const now = stroke.current;
      stroke.current = null;
      if (!now) return;
      if (now.changed) { remember(now.before); commit(); return; }
      if (tool === 'track' && tap) {
        if (now.train !== null) { world.current?.toot(now.train); setColour(now.train); playSfx?.('whistle'); } else if (!switchPoints(now.cell)) tell(FREE.track);
      }
    };
    act.current.events = ({ toot, stopped, on, off }) => {
      toot.forEach((which) => world.current?.toot(which));
      if (toot.length) playSfx?.('whistle');
      if (on) { playSfx?.('pop'); tell(RAIL.aboard); }
      if (off) {
        playSfx?.('success'); tell(RAIL.arrived);
        setSmiles(crowd.current.smiles);
        persist();
      } else if (stopped.length) playSfx?.('chime');
    };
    act.current.dark = (why) => {
      const el = dim.current;
      if (!el) return;
      if (why === 'cut') { el.dataset.dark = 'cut'; setTimeout(() => { el.dataset.dark = ''; }, 120); return; }
      el.dataset.dark = why;
      if (why === 'tunnel') tell(RAIL.dark);
    };
    act.current.chuff = () => playSfx?.('chuff');
  });

  const takeBack = () => {
    touched();
    const before = history.current.pop();
    if (!before) return;
    board.current = before.board;
    setTrains(before.trains);
    playSfx?.('tap');
    commit();
  };
  const clear = () => {
    touched();
    if (isEmpty(board.current)) return;
    remember(snapshot());
    board.current = emptyBoard();
    sim.current.trains = [];
    crowd.current.people = [];
    setGoing(false);
    playSfx?.('swish');
    say(FREE.clear);
    commit();
  };
  const pick = (next, line) => { touched(); playSfx?.('tap'); setTool(next); setDriving(false); if (line) tell(line); };
  const pressGo = () => {
    touched();
    if (going) { setGoing(false); playSfx?.('tap'); return; }
    if (!sim.current.trains.length && !addTrain(colour)) { noTrack(); return; }
    startGoing();
    sim.current.trains.forEach((train) => world.current?.toot(train.colour));
  };
  const pickTrain = (i) => {
    touched();
    setColour(i);
    if (shown.trains.includes(i)) { playSfx?.('whistle'); world.current?.toot(i); tell(FREE.train); return; }
    if (addTrain(i)) { world.current?.toot(i); tell(FREE.train); } else noTrack();
  };

  // ---- a helping hand ------------------------------------------------------
  const blank = shown.empty;
  useEffect(() => {
    if (!blank) return undefined;
    const show = setTimeout(() => setIdle(true), 2600);
    // A first visit which stays quiet is given something to watch.
    const example = setTimeout(() => { if (untouched.current) { untouched.current = false; act.current.example?.(); } }, 10600);
    return () => { clearTimeout(show); clearTimeout(example); };
  }, [blank, touches]);
  useEffect(() => { act.current.example = () => magic(PIECES[2]); });
  useEffect(() => { const timer = setTimeout(() => say(isEmpty(board.current) ? FREE.track : `${LAND_NAMES[land]}!`), 500); return () => clearTimeout(timer); }, [land, say]);

  const view = VIEWS[seated ? 0 : 2];
  const toggleView = () => { touched(); playSfx?.('tap'); say(view.line); setDriving(!seated); };
  const horn = () => { touched(); playSfx?.('whistle'); if (driven !== undefined) world.current?.toot(driven); };
  const lever = (next) => {
    touched();
    if (slow !== next || !going) say(next ? SPEEDS.slow : SPEEDS.fast);
    playSfx?.('clack');
    setSlow(next);
    if (!going) startGoing();
  };
  return <div className="fr-game" data-board-focus="" data-little-game="trainbuilder" data-screen="own" data-land={land} data-tool={tool} data-going={going || undefined} data-driving={seated || undefined} data-smiles={smiles} data-trains={shown.trains.length} data-night={night || undefined}>
    <h1 className="sr-only">My own railway in {LAND_NAMES[land]}</h1>
    <nav className="fr-side" aria-label="More">
      <div className="fr-back game-back-bar"><GameBackButton onClick={onBack} label="Back to the railway pictures" /></div>
      <Tool icon="wand" word="Magic" className="is-magic" onClick={() => { touched(); magic(); }} aria-label="Make me a ready-made railway" />
      <Tool icon={`see-${view.id}`} word={view.word} className="is-view" disabled={!shown.trains.length} aria-pressed={seated} onClick={toggleView} aria-label={seated ? 'Look from above' : 'Sit in the driver’s seat'} />
      <Tool icon={night ? 'day' : 'night'} word={night ? 'Day' : 'Night'} aria-pressed={night} onClick={() => { touched(); playSfx?.('sparkle'); say(night ? SKY.day : SKY.night); free.current = { ...free.current, night: !night }; world.current?.setNight(!night); setNight(!night); persist(); }} aria-label={night ? 'Make it day' : 'Make it night'} />
      <Tool word="Sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</Tool>
    </nav>
    <main className="fr-middle">
      <div className="fr-stage" ref={host}>
        {broken && <div className="tb-broken"><Icon id="engine" /><p>The train is resting on this tablet.</p></div>}
        {HINT.map((cell, i) => <i key={cell} ref={(el) => { anchors.current[i] = el; }} className="fr-anchor" />)}
        <div ref={dim} className="fr-dim" aria-hidden="true" />
        <Smiles count={smiles} />
        {!seated && !broken && <TogetherButton label="Drive the train together: Askia and Amari" onClick={() => { cancelNarration?.(); playSfx?.('tap'); onTogether(); }} />}
        {seated && <Driver train={driven} slow={slow} going={going} onHorn={horn} onLever={lever} />}
      </div>
      {tool === 'things' && !seated && <div className="fr-shelf" role="group" aria-label="Things to put down">
        {thingsFor(land).map((id) => <button key={id} type="button" data-thing={id} aria-pressed={kind === id} aria-label={THING_WORD[id]} onClick={() => { touched(); playSfx?.('tap'); setKind(id); tell(ON_TRACK.includes(id) ? FREE.onTrack : FREE.things); }}>
          {thumbs[id] && <img src={thumbs[id]} alt="" draggable={false} />}<b aria-hidden="true">{THING_WORD[id]}</b></button>)}
      </div>}
      {tool === 'train' && !seated && <div className="fr-shelf" role="group" aria-label="Trains">
        {Array.from({ length: MAX_TRAINS }, (_, i) => <button key={i} type="button" data-train={i} aria-pressed={colour === i} aria-label={`${TRAIN_WORD[i]} train${shown.trains.includes(i) ? ', on the track' : ''}`} onClick={() => pickTrain(i)}>
          {thumbs[i] && <img src={thumbs[i]} alt="" draggable={false} />}<b aria-hidden="true">{TRAIN_WORD[i]}</b>{shown.trains.includes(i) && <u aria-hidden="true">✓</u>}</button>)}
      </div>}
    </main>
    <nav className="fr-tools" aria-label="Build">
      <Tool icon="track" word="Track" aria-pressed={tool === 'track'} onClick={() => pick('track', FREE.track)} aria-label="Draw track" />
      <Tool icon="things" word="Things" aria-pressed={tool === 'things'} onClick={() => pick('things', FREE.things)} aria-label="Put things down" />
      <Tool icon="engine" word="Train" aria-pressed={tool === 'train'} onClick={() => pick('train', FREE.train)} aria-label="Add a train" />
      <Tool icon="rub" word="Rub" aria-pressed={tool === 'rub'} onClick={() => pick('rub', FREE.rub)} aria-label="Rub out" />
      <Tool icon="undo" word="Undo" disabled={!shown.undo} onClick={takeBack} aria-label="Undo" />
      <Tool icon="broom" word="Clear" disabled={shown.empty} onClick={clear} aria-label="Clear everything" />
      <Tool icon={going ? 'stop' : 'start'} word={going ? 'Stop' : 'Go'} className="is-go" data-running={going || undefined} onClick={pressGo} aria-label={going ? 'Stop the trains' : 'Start the trains'} />
    </nav>
    <HandHint show={idle && blank && tool === 'track' && !broken} mode="drag" from={() => anchors.current[0]} to={() => anchors.current[1]} />
  </div>;
}

export default function FreeRailway(props) {
  // Two boys on one tablet; leaving comes back to the railway as it was.
  const [pair, setPair] = useState(false);
  return pair ? <TogetherTrain {...props} onLeave={() => setPair(false)} /> : <OwnRailway {...props} onTogether={() => setPair(true)} />;
}
