import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { bare, carries, cellAt, cellOf, colOf, count, facing, inside, kindsFor, laneAt, part, put, rowOf, turns, xOf } from './board.js';
import { placeAt, simulate } from './motion.js';
import { THEMES, changes, complete, goalCount, makeWall, marblesFor, ownWall, suggest, surprise } from './walls.js';
import { SKIN_IDS, newSkin } from './marbleSkinList.js';
import MarbleShelf from './MarbleShelf.jsx';
import { MARBLES, newLuck, readRun, writeRun } from './marbleStore.js';
import { createMarbleWorld } from './marbleWorld.js';
import { CupIcon, Icon } from './MarbleIcons.jsx';
import MarbleHelp from './MarbleHelp.jsx';
import { COUNTS, PLACE_NAMES, SAY, TELL, VIEWS, goalLine, partLine } from './marbleWords.js';
import './marbleRun.css';

const HISTORY = 60;
const GOAL_ICONS = { bells: 'bells', stars: 'stars', loops: 'loops', music: 'music', bounce: 'bounce', tunnels: 'tunnels', boom: 'boom', own: 'own' };

// A round button with its one-word name underneath.
const Tool = ({ tell, word, className = '', children, ...rest }) => <button type="button" className={`mr-tool ${className}`} data-tell={tell} {...rest}>{children}<b aria-hidden="true">{word ?? TELL[tell].word}</b></button>;

// Which side the marble comes in from, where it passes through a square.
function comesFrom(size, run, cell) {
  const middle = xOf(size, colOf(size, cell));
  for (let t = 0; t < run.dur; t += 0.02) { const [x, y] = placeAt(run, t); if (cellAt(size, x, y) === cell) return Math.abs(x - middle) < 0.06 ? 0 : x > middle ? 1 : -1; }
  return 0;
}

const Wall = ({ playerId, bigKid, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange }) => {
  const big = Boolean(bigKid);
  const [save, setSave] = useState(() => { const was = readRun(playerId, big); return was.luck || was.won || was.own || count(was.parts) || count(was.other) ? was : { ...was, luck: newLuck() }; });
  const now = useRef(save);
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const wall = useMemo(() => (save.own ? ownWall(big, save.start) : makeWall(save.wall, big, save.luck)), [big, save.luck, save.own, save.start, save.wall]), { size } = wall;
  const walls = save.wall + (save.won ? 1 : 0);
  // A puzzle that is done stays done while he is at his own wall.
  const won = save.won && !save.own;
  const theme = save.theme ?? wall.theme, { parts } = save, marbles = marblesFor(wall, save.marbles);
  const kinds = kindsFor(big);
  const [picked, setPicked] = useState(big ? 'ramp' : null), [removing, setRemoving] = useState(false);
  const [going, setGoing] = useState(false), [view, setView] = useState(reduced ? 'wall' : 'follow');
  const [gap, setGap] = useState(false), [got, setGot] = useState(0);
  const [balls, setBalls] = useState({}), [shelf, setShelf] = useState(false), [prize, setPrize] = useState(false);
  const [thumbs, setThumbs] = useState({}), [broken, setBroken] = useState(false), [past, setPast] = useState([]);
  const [idle, setIdle] = useState(false), [touches, setTouches] = useState(0), [help, setHelp] = useState(false);
  const [cursor, setCursor] = useState(-1), [carried, setCarried] = useState(null);
  const host = useRef(null), world = useRef(null), game = useRef(null), ghost = useRef(null), spot = useRef(null), goButton = useRef(null), tray = useRef(null), order = useRef([]), heard = useRef([]), failed = useRef(null);

  const ready = useMemo(() => goalCount(wall, simulate(wall, parts, marbles).flatMap((one) => one.events)) >= wall.goal.need, [marbles, parts, wall]);
  // Where the next marbles will go. The second one matters when they split up.
  const paths = useMemo(() => { const [a, b] = simulate(wall, parts, 2); return a.end.col !== b.end.col && marbles > 1 ? [a, b] : [a]; }, [marbles, parts, wall]);
  // Askia always sees the next good place. Amari sees it when there is a gap.
  const wantsHint = !ready && !won && !save.own && (!big || gap);
  const next = useMemo(() => (wantsHint ? suggest(wall, parts) : null), [parts, wall, wantsHint]);

  // ---- voice and sound ----------------------------------------------
  const sound = useRef(soundOn);
  useEffect(() => { sound.current = soundOn; }, [soundOn]);
  const say = useCallback((line) => speakGuide(line, { soundOn: sound.current }), []);
  // The first time a button is used it says what it does, and why.
  const explained = useRef(new Set());
  const explain = useCallback((id) => { if (explained.current.has(id)) return false; explained.current.add(id); say(TELL[id].line); return true; }, [say]);
  const touched = useCallback(() => { setIdle(false); setTouches((n) => n + 1); }, []);
  const closeHelp = useCallback(() => { setHelp(false); stopGuide(); }, []);
  const root = useCallback(() => game.current, []);

  const store = useCallback((change) => {
    const after = { ...now.current, ...change };
    now.current = after;
    writeRun(playerId, after);
    setSave(after);
  }, [playerId]);
  // Every change to the wall goes through here, so Undo can take it back.
  const build = useCallback((after, { first = true, list = [] } = {}) => {
    const { parts: before } = now.current;
    if (after === before) return;
    order.current = list;
    if (first) setPast((old) => [...old.slice(1 - HISTORY), before]);
    setGoing(false); setGap(false); setGot(0);
    store({ parts: after });
  }, [setGoing, store]);

  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  // ---- the 3D wall, made once ---------------------------------------
  const act = useRef({});
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'mr-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const box = host.current;
    box.prepend(canvas);
    let made = null;
    try {
      made = createMarbleWorld(canvas, {
        reduced,
        onPress: (...args) => act.current.press?.(...args), onDrag: (...args) => act.current.drag?.(...args), onDrop: (...args) => act.current.drop?.(...args), onCancel: () => act.current.cancel?.(),
        onEvent: (...args) => act.current.event?.(...args), onDone: () => act.current.done?.(), onFrame: () => act.current.frame?.(),
      });
      world.current = made;
      const pictures = Object.fromEntries(kindsFor(big).map((kind) => [kind, made.snap(kind)]));
      const round = Object.fromEntries(SKIN_IDS.map((id) => [id, made.snap(id, true)]));
      queueMicrotask(() => { setThumbs(pictures); setBalls(round); });
    } catch (error) {
      console.warn('The marbles need 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => { world.current = null; made?.dispose(); canvas.remove(); };
  }, [big, reduced]);
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    w.setWall(wall, theme);
    w.setParts(parts, { quiet: !w.ready, order: order.current });
    order.current = [];
    w.ready = true;
  }, [parts, theme, wall]);
  useEffect(() => { world.current?.setSkin(save.skin); }, [save.skin]);
  useEffect(() => { world.current?.setTrail(paths); }, [paths]);
  useEffect(() => { world.current?.setHint(next); }, [next, wall]);
  useEffect(() => { world.current?.setView(view); }, [view]);
  useEffect(() => { world.current?.setCursor(cursor); }, [cursor]);
  useEffect(() => {
    heard.current = [];
    if (going) world.current?.start(simulate(wall, now.current.parts, marbles)); else world.current?.rest();
  }, [going, marbles, wall]);

  // ---- building ------------------------------------------------------
  const target = wall.goal.id === 'cup' ? wall.cups[wall.goal.cup].col : null;
  const fresh = useCallback((kind, cell) => part(kind, facing(size, now.current.parts, cell, kind, { from: comesFrom(size, simulate(wall, now.current.parts, 1)[0], cell), towards: target })), [size, target, wall]);
  const tapPart = useCallback((cell) => {
    const all = now.current.parts, one = all[cell];
    if (!one) return;
    if (!turns(one.kind)) { world.current?.poke(cell); playSfx?.(one.kind === 'bell' ? `bell${(size.rows - 1 - rowOf(size, cell) + colOf(size, cell)) % 8}` : 'swirl'); return; }
    playSfx?.('flip');
    // A long slope turns round in one piece.
    const lane = carries(one) ? laneAt(size, all, cell) : null;
    build(all.map((old, i) => (old && (i === cell || (lane && rowOf(size, i) === lane.row && Math.min(lane.first, lane.last) <= colOf(size, i) && colOf(size, i) <= Math.max(lane.first, lane.last))) ? part(old.kind, -old.dir) : old)));
  }, [build, playSfx, size]);
  const takeOff = useCallback((cell, first = true) => { if (now.current.parts[cell]) { playSfx?.('pop'); build(put(now.current.parts, cell, null), { first }); } }, [build, playSfx]);
  const lay = useCallback((cell, one, first = true) => { playSfx?.('clack'); build(put(now.current.parts, cell, one), { first }); }, [build, playSfx]);
  // What a tap on a square does. The glowing square always takes the part it shows.
  const tapCell = useCallback((cell) => {
    const here = now.current.parts[cell];
    if (removing) { if (here) takeOff(cell); else playSfx?.('tap'); return null; }
    if (next?.cell === cell && (here || !picked)) { if (next.part) { explain(next.part.kind); lay(cell, next.part); } else takeOff(cell); return null; }
    if (here) { tapPart(cell); return null; }
    const kind = picked ?? 'ramp', one = fresh(kind, cell);
    if (!big) setPicked(null);
    lay(cell, one);
    return one;
  }, [big, explain, fresh, lay, next, picked, playSfx, removing, takeOff, tapPart]);

  const gesture = useRef(null);
  const showCarried = useCallback((item) => { setCarried(item?.kind ?? null); if (!item) world.current?.setDrag(null); }, []);
  // A part under the finger: on the wall it snaps to a square, off the wall it follows.
  const carry = useCallback((g, cell, x, y) => {
    const all = now.current.parts, free = cell >= 0 && (!all[cell] || cell === g.from);
    if (g.at !== cell) { g.at = cell; g.item = cell >= 0 && g.from < 0 ? fresh(g.item.kind, cell) : g.item; world.current?.setDrag(free ? { cell, part: g.item } : null, g.from); }
    if (ghost.current) { ghost.current.style.translate = `${x}px ${y}px`; ghost.current.hidden = free; }
  }, [fresh]);
  const letGo = useCallback((g) => {
    showCarried(null);
    const all = now.current.parts;
    if (g.at >= 0 && g.at === g.from) return;
    if (g.at < 0) { if (g.from >= 0) takeOff(g.from); return; }
    if (all[g.at]) { playSfx?.('oops'); return; }
    playSfx?.('clack');
    build(put(g.from >= 0 ? put(all, g.from, null) : all, g.at, g.item));
  }, [build, playSfx, showCarried, takeOff]);

  useEffect(() => {
    act.current.press = (cell, event) => {
      touched(); setCursor(-1);
      gesture.current = null;
      if (going) { playSfx?.('pop'); world.current?.tickle(event.clientX, event.clientY); return; }
      if (cell < 0) { if (wall.own && world.current?.overStarter(event.clientX, event.clientY)) { playSfx?.('tap'); gesture.current = { mode: 'machine', x: event.clientX, moved: false }; } return; }
      const here = now.current.parts[cell];
      if (here && !removing && !(next?.cell === cell)) { gesture.current = { mode: 'hold', cell, from: cell, item: here, x: event.clientX, y: event.clientY }; return; }
      const one = tapCell(cell);
      gesture.current = removing ? { mode: 'bin' } : one ? { mode: carries(one) ? 'paint' : 'hold', cell, from: cell, item: one, x: event.clientX, y: event.clientY, laid: true, fresh: [cell] } : null;
    };
    act.current.drag = (cell, event) => {
      const g = gesture.current;
      if (!g) return;
      if (g.mode === 'machine') { const col = world.current?.colUnder(event.clientX, event.clientY); if (Math.abs(event.clientX - g.x) > 8) g.moved = true; if (g.moved && col && col !== now.current.start) { playSfx?.('clack'); store({ start: col }); } return; }
      if (g.mode === 'bin') { if (cell >= 0) takeOff(cell, false); return; }
      if (g.mode === 'hold') {
        if (Math.hypot(event.clientX - g.x, event.clientY - g.y) < 12 || cell === g.cell) return;
        Object.assign(g, { mode: 'carry', at: g.cell });
        showCarried(g.item);
      }
      if (g.mode === 'carry') { carry(g, cell, event.clientX, event.clientY); return; }
      if (cell < 0 || cell === g.cell) return;
      // Drawing a slope with a finger: it leans the way the finger goes.
      const row = rowOf(size, cell), across = colOf(size, cell) - colOf(size, g.cell);
      if (row === rowOf(size, g.cell) && across) {
        const dir = Math.sign(across);
        let after = now.current.parts;
        if (g.fresh.includes(g.cell) && after[g.cell]?.dir !== dir && !g.fresh.some((one) => one !== g.cell && rowOf(size, one) === row)) after = put(after, g.cell, part(after[g.cell].kind, dir));
        for (let col = colOf(size, g.cell) + dir; inside(size, row, col) && (cell % size.cols - col) * dir >= 0; col += dir) { const one = cellOf(size, row, col); if (!after[one]) { after = put(after, one, part(g.item.kind, dir)); g.fresh.push(one); } }
        if (after !== now.current.parts) { playSfx?.('clack'); build(after, { first: false }); }
      } else if (!now.current.parts[cell]) { g.fresh.push(cell); lay(cell, fresh(g.item.kind, cell), false); }
      g.cell = cell;
    };
    act.current.drop = (cell, event) => {
      const g = gesture.current;
      gesture.current = null;
      if (!g) return;
      // A tap moves the machine one along, and round to the first again.
      if (g.mode === 'machine') { if (!g.moved) { playSfx?.('clack'); store({ start: now.current.start >= size.cols - 2 ? 1 : now.current.start + 1 }); } return; }
      if (g.mode === 'carry') { carry(g, cell, event.clientX, event.clientY); letGo(g); } else if (g.mode === 'hold' && !g.laid) tapPart(g.cell);
    };
    act.current.cancel = () => { gesture.current = null; showCarried(null); };
  }, [build, carry, fresh, going, lay, letGo, next, playSfx, removing, showCarried, size, store, takeOff, tapCell, tapPart, touched, wall]);

  // ---- the tray ------------------------------------------------------
  const pick = (kind) => {
    touched(); setGoing(false); setRemoving(false);
    playSfx?.('tap');
    if (!explain(kind)) say(partLine(kind));
    setPicked(kind);
  };
  const pull = useRef(null);
  const pullStart = (kind) => (event) => { if (event.button > 0 || pull.current) return; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the pointer already left */ } pull.current = { id: event.pointerId, item: part(kind), from: -1, at: -2, x: event.clientX, y: event.clientY, moving: false }; };
  const pullMove = (event) => {
    const g = pull.current;
    if (g?.id !== event.pointerId) return;
    if (!g.moving) {
      if (Math.hypot(event.clientX - g.x, event.clientY - g.y) < 10) return;
      g.moving = true;
      touched(); setGoing(false); setRemoving(false);
      showCarried(g.item);
    }
    carry(g, world.current?.cellUnder(event.clientX, event.clientY) ?? -1, event.clientX, event.clientY);
  };
  const dragged = useRef(0);
  const pullEnd = (event) => {
    const g = pull.current;
    if (g?.id !== event.pointerId) return;
    pull.current = null;
    if (!g.moving) return;
    dragged.current = event.timeStamp;
    if (event.type === 'pointerup') letGo(g); else showCarried(null);
  };
  const pressPart = (kind) => (event) => { if (event.timeStamp - dragged.current < 350) return; pick(kind); };

  const undo = () => { touched(); explain('undo'); playSfx?.('tap'); setRemoving(false); if (!past.length) return; const before = past[past.length - 1]; setPast((old) => old.slice(0, -1)); build(before, { first: false }); };
  const clear = () => { touched(); explain('clear'); playSfx?.('swish'); setRemoving(false); if (count(parts)) build(bare(size)); };
  const bin = () => { touched(); playSfx?.('tap'); if (!removing && !explain('bin')) say(SAY.bin); setGoing(false); setRemoving(!removing); };
  const luck = useRef(0);
  const wand = () => {
    touched(); setRemoving(false);
    if (save.own) { luck.current += 1; const after = surprise(wall, save.wall * 31 + luck.current, kinds); playSfx?.('sparkle'); if (!explain('surprise')) say(SAY.surprise); build(after, { list: changes(wall, bare(size), after).map(({ cell }) => cell) }); return; }
    const after = complete(wall, parts);
    if (after === parts) { say(SAY.ready); return; }
    playSfx?.('sparkle');
    if (!explain('magic')) say(SAY.wand);
    build(after, { list: changes(wall, parts, after).map(({ cell }) => cell) });
  };

  // ---- letting go ----------------------------------------------------
  useEffect(() => () => clearTimeout(failed.current), [going]);
  const letMarbleGo = useCallback(() => {
    setRemoving(false); setGap(false); setGot(0);
    playSfx?.('launch');
    setGoing(true);
  }, [playSfx, setGoing]);
  const pressGo = () => { touched(); if (going) { playSfx?.('tap'); setGoing(false); } else letMarbleGo(); };
  useEffect(() => {
    const cue = { land: 'tock', tok: 'tock', swirl: 'swirl', wheel: 'whirr', split: 'flip', cup: 'chime', star: 'sparkle', loop: 'whee', tunnel: 'tunnel', boost: 'launch', balloon: 'rise', boom: 'boom', plop: 'plop' };
    act.current.event = (event) => {
      const name = event.type === 'bell' ? `bell${(size.rows - 1 - rowOf(size, event.cell) + colOf(size, event.cell)) % 8}` : event.type === 'tune' ? `tune${event.dir > 0 ? 'Up' : 'Down'}${event.col}` : event.type === 'bounce' ? (event.tired ? 'plop' : 'boing') : cue[event.type];
      if (name) playSfx?.(name);
      if (event.type === 'bar') return;
      heard.current.push(event);
      setGot(goalCount(wall, heard.current));
    };
    act.current.done = () => {
      const enough = goalCount(wall, heard.current) >= wall.goal.need;
      if (wall.own) {
        // His own wall is never wrong. A cup is a nice surprise.
        if (enough) { world.current?.cheer(); playSfx?.('success'); say(SAY.cheer); }
        failed.current = setTimeout(() => setGoing(false), 1700);
        return;
      }
      if (enough) {
        world.current?.cheer();
        playSfx?.('levelup-big');
        if (!now.current.won) {
          const fresh = newSkin(now.current.wall + 1);
          if (fresh) setPrize(true);
          say(fresh ? SAY.prize : now.current.wall % 2 ? SAY.wonToo : SAY.won);
          store({ won: true });
          onCelebrate?.('What a marble run!', 2, 0, 'marblerun', { quiet: true, rewardToken: rewardClaimToken('marblerun', `wall-${now.current.wall}`) });
          onGameEvent?.('marblerun', 'level_completed');
        }
        failed.current = setTimeout(() => setGoing(false), 3200);
        return;
      }
      const fell = heard.current.some(({ type }) => type === 'plop');
      say(fell ? SAY.gap : SAY.nearly);
      failed.current = setTimeout(() => { setGoing(false); setGap(true); }, 1500);
    };
    act.current.frame = () => {
      const w = world.current;
      if (!w || !spot.current || spot.current.dataset.cell === undefined) return;
      const at = w.cellSpot(Number(spot.current.dataset.cell));
      spot.current.style.translate = `${at.x}px ${at.y}px`;
    };
  }, [onCelebrate, onGameEvent, playSfx, say, size, store, wall]);

  // ---- a new wall ------------------------------------------------
  const newWall = () => {
    touched(); playSfx?.('whoosh');
    setPast([]); setGoing(false); setGap(false); setGot(0); setRemoving(false); setPicked(big ? 'ramp' : null);
    store({ wall: save.wall + 1, luck: newLuck(), parts: bare(size), won: false, theme: null });
  };
  const lines = useRef(-1);
  // Between the puzzles and his own wall. What stands on the other one waits there.
  const swap = () => {
    touched(); playSfx?.('whoosh');
    setPast([]); setGoing(false); setGap(false); setGot(0); setRemoving(false); setPicked(big || !save.own ? 'ramp' : null);
    lines.current = -1;
    store({ own: !save.own, parts: save.other, other: save.parts });
  };
  const choose = (id) => { touched(); setGoing(false); setShelf(false); setPrize(false); playSfx?.('success'); store({ skin: id }); say(SAY.mine); };
  const nextPlace = () => { touched(); playSfx?.('whoosh'); const name = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]; store({ theme: name }); say(`${PLACE_NAMES[name]}!`); };
  useEffect(() => {
    if (lines.current === save.wall || won) return undefined;
    const timer = setTimeout(() => { const first = lines.current < 0; lines.current = save.wall; say(save.own ? (count(now.current.parts) ? SAY.move : TELL.own.line) : big || wall.goal.id !== 'cup' || (first && !count(now.current.parts)) ? goalLine(wall, big) : ready ? SAY.ready : save.wall === 1 ? SAY.slide : SAY.again); }, 700);
    return () => clearTimeout(timer);
  }, [big, ready, save.own, save.wall, won, say, wall]);
  // Once it works, say so.
  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current && !won && !save.own) { playSfx?.('success'); const timer = setTimeout(() => say(SAY.ready), 700); wasReady.current = true; return () => clearTimeout(timer); }
    wasReady.current = ready;
    return undefined;
  }, [playSfx, ready, save.own, won, say]);

  // ---- a helping hand ------------------------------------------------
  useEffect(() => {
    if (going || won) return undefined;
    const timer = setTimeout(() => setIdle(true), count(parts) ? 4200 : 3000);
    return () => clearTimeout(timer);
  }, [going, parts, won, touches]);
  const pointCell = next?.cell ?? (big && !count(parts) ? cellOf(size, 0, wall.start) : null);
  const hand = !idle || broken || going || help || shelf || won || (save.own && count(parts)) ? null : ready ? 'go' : pointCell !== null ? (big ? 'drag' : 'cell') : null;

  // ---- the keyboard --------------------------------------------------
  const describe = (cell) => { const one = parts[cell]; return `Row ${rowOf(size, cell) + 1}, column ${colOf(size, cell) + 1}: ${one ? `${TELL[one.kind].word}${turns(one.kind) ? `, facing ${one.dir > 0 ? 'right' : 'left'}` : ''}` : 'empty'}${next?.cell === cell ? ', put a part here' : ''}`; };
  const keys = (event) => {
    const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key], at = cursor < 0 ? cellOf(size, 0, wall.start) : cursor;
    if (step) {
      event.preventDefault();
      const row = rowOf(size, at) + (cursor < 0 ? 0 : step[0]), col = colOf(size, at) + (cursor < 0 ? 0 : step[1]);
      if (inside(size, row, col)) setCursor(cellOf(size, row, col));
    } else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); touched(); if (going) { setGoing(false); return; } if (cursor < 0) setCursor(at); tapCell(at); }
    else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); touched(); takeOff(at); }
  };

  const goalIcon = (i) => (wall.goal.id === 'fly' ? (i ? <CupIcon colour={wall.cups[wall.goal.cup].colour} /> : <Icon id="fly" />) : wall.goal.id === 'cup' ? <CupIcon colour={wall.cups[wall.goal.cup].colour} /> : wall.goal.id === 'both' ? <CupIcon colour={wall.cups[i].colour} /> : <Icon id={GOAL_ICONS[wall.goal.id]} />);
  const goalSay = !big && wall.goal.id === 'cup' ? goalLine(wall, true) : goalLine(wall, big);
  const lit = won ? wall.goal.need : got, otherView = view === 'wall' ? 'follow' : 'wall';

  return <div ref={game} className="mr-game" data-own={save.own || undefined} data-board-focus="" data-little-game="marblerun" data-place={theme} data-rolling={going || undefined} data-big={big || undefined} data-broken={broken || undefined}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={onBack} label={big ? 'Back to Creative Lab' : 'Back to home'} />
      <h1 className="sr-only">Marble Run</h1>
      <button type="button" className="mr-goal" data-tell={save.own ? 'own' : 'goal'} data-need={wall.goal.need} onClick={() => { touched(); playSfx?.('tap'); say(goalSay); }} aria-label={`${goalSay} ${lit} of ${wall.goal.need} done.`}>
        {Array.from({ length: wall.goal.need }, (_, i) => <span key={i} data-on={i < lit || undefined}>{goalIcon(i)}{i < lit && <i><Icon id="tick" /></i>}</span>)}
        <b aria-hidden="true">{TELL[save.own ? 'own' : 'goal'].word}</b>
      </button>
      <button type="button" className="mr-round mr-ask" data-tell="help" onClick={() => { touched(); setGoing(false); setHelp(true); }} aria-label="What does each button do?"><i aria-hidden="true">?</i><b aria-hidden="true">{TELL.help.word}</b></button>
      <button type="button" className="mr-round" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 /> : <VolumeX />}<b aria-hidden="true">Sound</b></button>
    </header>
    <main className="mr-stage" ref={host}>
      {broken && <div className="mr-broken"><Icon id="loops" /><p>The marbles are resting on this tablet.</p></div>}
      <div className="mr-keys" tabIndex={0} role="application" aria-label="The wall. Use the arrow keys to move, Enter to put a part or turn it, and Delete to take it off." onKeyDown={keys} onBlur={() => setCursor(-1)} />
      <p className="sr-only" aria-live="polite">{cursor >= 0 ? describe(cursor) : ''}</p>
      {pointCell !== null && <i ref={spot} className="mr-spot" data-cell={pointCell} />}
      <button type="button" className="mr-chip is-left" data-tell="place" onClick={nextPlace} aria-label={`Change the place. Now: ${PLACE_NAMES[theme]}`}><Icon id="place" /><b aria-hidden="true">{TELL.place.word}</b></button>
      <button type="button" className="mr-chip is-left is-low" data-tell="skin" data-prize={prize || undefined} onClick={() => { touched(); setGoing(false); playSfx?.('tap'); if (!explain('skin')) stopGuide(); setShelf(true); }} aria-label="Choose your marble">{balls[save.skin] && <img src={balls[save.skin]} alt="" draggable={false} />}<b aria-hidden="true">{TELL.skin.word}</b></button>
      <button type="button" className="mr-chip is-right is-low" data-tell={save.own ? 'puzzle' : 'own'} onClick={swap} aria-label={save.own ? 'Back to the puzzles' : 'Build on my own wall'}><Icon id={save.own ? 'puzzle' : 'own'} /><b aria-hidden="true">{TELL[save.own ? 'puzzle' : 'own'].word}</b></button>
      <button type="button" className="mr-chip is-right" data-tell="view" aria-pressed={view === 'follow'} onClick={() => { touched(); playSfx?.('tap'); setView(otherView); say(VIEWS[otherView]); }} aria-label={view === 'follow' ? 'Follow the marble: on' : 'Follow the marble: off'}><Icon id={`see-${view}`} /><b aria-hidden="true">{view === 'follow' ? 'Follow' : 'Wall'}</b></button>
      {won && !help && <button type="button" className="mr-onward" data-tell="next" data-keep-going="" onClick={newWall} aria-label="Go to a new wall"><Icon id="next" /><b aria-hidden="true">{TELL.next.word}</b><i aria-hidden="true">➜</i></button>}
    </main>
    <footer className="mr-tray" ref={tray}>
      <div className="mr-parts" role="group" aria-label="Parts" data-n={kinds.length}>
        {kinds.map((kind) => <button key={kind} type="button" className="mr-part" data-tell={kind} aria-pressed={picked === kind && !removing} aria-label={TELL[kind].word} data-wanted={!big && !picked && next?.part?.kind === kind ? '' : undefined}
          onClick={pressPart(kind)} onPointerDown={pullStart(kind)} onPointerMove={pullMove} onPointerUp={pullEnd} onPointerCancel={pullEnd}>
          <span>{thumbs[kind] && <img src={thumbs[kind]} alt="" draggable={false} />}</span><b aria-hidden="true">{TELL[kind].word}</b></button>)}
      </div>
      <div className="mr-tools">
        <Tool tell="undo" onClick={undo} disabled={!past.length} aria-label="Undo the last change"><Icon id="undo" /></Tool>
        <Tool tell="bin" className="is-bin" onClick={bin} aria-pressed={removing} disabled={!count(parts) && !removing} aria-label="Take parts away"><Icon id="bin" /></Tool>
        <Tool tell="clear" onClick={clear} disabled={!count(parts)} aria-label="Clear the wall and start again"><Icon id="broom" /></Tool>
        {big && <Tool tell="marbles" className="is-count" onClick={() => { touched(); playSfx?.('pop'); setGoing(false); const n = MARBLES[(MARBLES.indexOf(save.marbles) + 1) % MARBLES.length]; store({ marbles: n }); if (!explain('marbles')) say(COUNTS[n]); }} aria-label={`Marbles: ${save.marbles}`}><Icon id={`marbles${save.marbles}`} /></Tool>}
        <Tool tell={save.own ? 'surprise' : 'magic'} className="is-magic" onClick={wand} aria-label={save.own ? 'Build a surprise' : 'Finish the marble run for me'}><Icon id="wand" /></Tool>
        <button ref={goButton} type="button" className="mr-go" data-tell="go" data-running={going || undefined} data-ready={(ready && !going) || undefined} onClick={pressGo} disabled={broken} aria-label={going ? 'Stop the marble' : 'Let the marble go'}><Icon id={going ? 'stop' : 'go'} /><b aria-hidden="true">{going ? 'Stop' : 'Go'}</b></button>
      </div>
    </footer>
    {carried && <img ref={ghost} className="mr-ghost" src={thumbs[carried]} alt="" hidden />}
    {shelf && <MarbleShelf pictures={balls} walls={walls} skin={save.skin} say={say} playSfx={playSfx} onPick={choose} onClose={() => { setShelf(false); playSfx?.('tap'); }} />}
    {help && <MarbleHelp root={root} say={say} onClose={closeHelp} />}
    <HandHint key={`${hand}-${pointCell}`} show={Boolean(hand) && !carried} mode={hand === 'drag' ? 'drag' : 'tap'} from={() => (hand === 'go' ? goButton.current : hand === 'drag' ? tray.current?.querySelector(`[data-tell=${next?.part?.kind ?? 'ramp'}]`) : spot.current)} to={() => spot.current} />
  </div>;
};

export default function MarbleRun(props) {
  return <Wall key={props.playerId} {...props} />;
}
