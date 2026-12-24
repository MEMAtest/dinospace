import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import TurnSides from '../../together/TurnSides.jsx';
import Party from '../../together/Party.jsx';
import { PAIR_SAY, RIDE_SAY } from '../../together/togetherWords.js';
import { speakGuide, stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { centre, routeFrom } from './freeTrack.js';
import { newCrowd, signsFor } from './freeRiders.js';
import { body, newSim, place, placeAnywhere, turnBack } from './freeSim.js';
import { readBoard, readFree, readSigns, readTrains } from './freeStore.js';
import { createFreeWorld } from './freeWorld.js';
import { activeOf, arriving, awayFrom, load, newRide, newTrip, nextRide, passenger, playable, readyMade, ROUND, stepRiders, stopped, unload, withPassenger } from './pairPlan.js';
import { Drive, Load, Unload } from './PairPanels.jsx';
import { Icon } from './TrainIcons.jsx';
import { RAIL, tellTime } from './trainWords.js';
import './togetherTrain.css';

// The child's own railway is only read. The game plays on a copy in memory, so
// nothing the boys built can be changed by it.
function setUp(playerId, land) {
  const free = readFree(playerId), saved = free.lands[land], board = readBoard(saved, land);
  const use = playable(board, readTrains(saved)) ?? readyMade(land);
  return { ...use, night: free.night, signs: signsFor(use.board, land, use.own ? readSigns(saved, use.board, land) : {}) };
}

export default function TogetherTrain({ playerId, land, playSfx, soundOn, onToggleSound, cancelNarration, onLeave, onCelebrate }) {
  const [yard] = useState(() => setUp(playerId, land));
  const [state, setState] = useState(() => newRide({ here: yard.stations[0] })), now = useRef(state);
  const [pictures, setPictures] = useState({}), [broken, setBroken] = useState(false);
  const [going, setGoing] = useState(false), goingNow = useRef(false);
  const [here, setHere] = useState(false), [slow, setSlow] = useState(false), [seated, setSeated] = useState(false);
  const [nudge, setNudge] = useState(0), [touches, setTouches] = useState(0), [ghost, setGhost] = useState(null), [wrong, setWrong] = useState(0);
  const [party, setParty] = useState(null), [honked, setHonked] = useState(false);
  const host = useRef(null), world = useRef(null), sim = useRef(null), crowd = useRef(null), ring = useRef(null), root = useRef(null);
  const ids = useRef(0), busy = useRef(false), trip = useRef(newTrip());
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);

  const sound = useRef(soundOn), until = useRef(0), talk = useRef(null);
  useEffect(() => { sound.current = soundOn; if (!soundOn) stopGuide(); }, [soundOn]);
  const say = useCallback((line) => { clearTimeout(talk.current); until.current = performance.now() + tellTime(line); speakGuide(line, { soundOn: sound.current }); }, []);
  const sayNext = useCallback((line) => { clearTimeout(talk.current); talk.current = setTimeout(() => say(line), Math.max(0, until.current - performance.now())); }, [say]);
  const jobs = useRef(new Set());
  const soon = useCallback((ms, run) => { const job = setTimeout(() => { jobs.current.delete(job); run(); }, ms); jobs.current.add(job); }, []);
  useEffect(() => { const waiting = jobs.current; return () => { waiting.forEach(clearTimeout); waiting.clear(); clearTimeout(talk.current); stopGuide(); }; }, []);

  const commit = useCallback((next) => { now.current = next; setState(next); setNudge(0); }, []);
  const touched = () => { setNudge(0); setTouches((n) => n + 1); };
  const drive = useCallback((on) => { goingNow.current = on; setGoing(on); world.current?.setGoing(on); }, []);

  // Somebody new on the platform where the train is standing.
  const arriveNext = useCallback((base) => {
    ids.current += 1;
    const train = sim.current.trains[0];
    const who = passenger({ id: ids.current, here: base.here, stations: train ? awayFrom(yard.stations, body(yard.board, train), base.here) : yard.stations, signs: yard.signs, land });
    // The one who has to pick sees nobody on the platform until they have.
    if (activeOf(base) === 'askia') crowd.current.people.push({ id: who.id, look: who.look, state: 'wait', at: base.here, to: who.to, t: 0 });
    commit(withPassenger(base, who));
  }, [commit, land, yard]);

  // ---- every frame --------------------------------------------------------
  const live = useRef({});
  useEffect(() => {
    live.current.frame = ({ dt, happened }) => {
      stepRiders(crowd.current, dt);
      const train = sim.current.trains[0], ride = now.current;
      if (!train || ride.phase !== 'drive') return;
      const to = ride.who.to;
      if (happened.toot.length) { world.current?.toot(train.colour); playSfx?.('whistle'); }
      if (ride.driver === 'askia') {
        // His train pulls up all by itself.
        if (happened.stopped.length && train.halted === to) live.current.arrived();
        return;
      }
      const log = trip.current, at = arriving(log, body(yard.board, train), to);
      if (goingNow.current) log.moved = true;
      if (at !== log.was) {
        log.was = at;
        setHere(at);
        if (goingNow.current && at) say(RIDE_SAY.stop);
        else if (goingNow.current && log.moved) {
          log.passes += 1;
          say(RIDE_SAY.past);
          // Twice past: the train goes gently from now on.
          if (log.passes >= 2) setSlow(true);
        }
      }
      if (at && log.moved && !goingNow.current && !train.v) live.current.arrived();
    };
    live.current.arrived = () => {
      const next = stopped(now.current, true);
      if (next === now.current) return;
      drive(false); setHere(false); setSeated(false);
      playSfx?.('chime'); say(RAIL.arrived);
      world.current?.sparkle(next.here, 30);
      commit(next);
    };
  }, [commit, drive, playSfx, say, yard]);

  // ---- the 3D railway, made once -------------------------------------------
  useEffect(() => {
    const canvas = document.createElement('canvas'), box = host.current;
    canvas.className = 'fr-canvas'; canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    let made = null;
    sim.current = newSim();
    sim.current.halts = [];
    crowd.current = newCrowd();
    if (!place(yard.board, sim.current, yard.colour, now.current.here)) placeAnywhere(yard.board, sim.current, yard.colour);
    try {
      made = createFreeWorld(canvas, {
        reduced,
        riders: (frame) => live.current.frame?.(frame),
        onChuff: () => playSfx?.('chuff'),
        onFrame: (project) => {
          const el = ring.current, ride = now.current;
          if (!el) return;
          const cell = ride.phase === 'drive' || ride.phase === 'load' ? (ride.phase === 'drive' ? ride.who?.to : ride.here) : null;
          el.hidden = cell === null || cell === undefined || el.dataset.seated === 'true';
          if (el.hidden) return;
          const c = centre(cell), p = project(c), q = project({ x: c.x + 1.7, z: c.z }), r = project({ x: c.x, z: c.z + 1.7 });
          const size = 2 * Math.max(Math.hypot(q.x - p.x, q.y - p.y), Math.hypot(r.x - p.x, r.y - p.y));
          el.style.width = el.style.height = `${size}px`;
          el.style.transform = `translate(${p.x - size / 2}px, ${p.y - size / 2}px)`;
        },
        onLost: () => setBroken(true),
      });
      world.current = made;
      made.setLand(land);
      made.setNight(yard.night);
      made.setBoard(yard.board, sim.current, yard.signs, crowd.current);
      made.setFollow(yard.colour);
      // Come in close: only this train's own line matters here.
      made.focus([...routeFrom(yard.board, yard.stations[0])]);
      const shots = Object.fromEntries([...new Set([...Object.values(yard.signs).map(({ kind }) => kind)])].map((kind) => [kind, made.picture(kind)]));
      for (let i = 0; i < 4; i += 1) shots[`figure-${i}`] = made.picture(`figure-${i}`);
      shots[`train-${yard.colour}`] = made.picture(yard.colour);
      queueMicrotask(() => { if (world.current !== made) return; setPictures(shots); arriveNext(newRide({ driver: now.current.driver, here: now.current.here, delivered: now.current.delivered })); });
    } catch (error) {
      console.warn('The train needs 3D pictures', error);
      canvas.remove();
      queueMicrotask(() => setBroken(true));
    }
    return () => { world.current = null; made?.dispose(); canvas.remove(); };
  }, [arriveNext, land, playSfx, reduced, yard]);

  // Pictures of places only the wrong passengers want.
  useEffect(() => {
    const need = (state.who?.choices ?? []).map((one) => one.sign.kind).filter((kind) => !pictures[kind]);
    if (need.length && world.current) setPictures((old) => ({ ...old, ...Object.fromEntries(need.map((kind) => [kind, world.current.picture(kind)])) }));
  }, [pictures, state.who]);

  useEffect(() => { world.current?.setView(seated ? 'cab' : 'board'); }, [seated]);
  useEffect(() => { if (sim.current) sim.current.slow = slow ? { [yard.colour]: true } : {}; }, [slow, yard]);

  // ---- the loader -----------------------------------------------------------
  const person = () => crowd.current.people.find((one) => one.id === now.current.who?.id);
  const putOn = (choice) => {
    const old = now.current;
    if (busy.current || !world.current) return;
    touched();
    const { state: next, ok, idle } = load(old, choice);
    if (idle) return;
    if (!ok) { commit(next); setWrong((n) => n + 1); playSfx?.('oops'); say(RIDE_SAY.look); return; }
    let one = person();
    if (!one) { one = { id: old.who.id, look: old.who.look, state: 'wait', at: old.here, to: old.who.to, t: 0 }; crowd.current.people.push(one); }
    // A frame on the platform first, so they can be seen to hop.
    busy.current = true; playSfx?.('pop'); say(RAIL.aboard);
    soon(150, () => Object.assign(one, { boarding: true, train: yard.colour, seat: 0 }));
    soon(1300, () => {
      busy.current = false;
      trip.current = newTrip();
      setHonked(false); setSlow(false); setHere(false);
      sim.current.halts = next.driver === 'askia' ? [next.who.to] : [];
      // Point the train away from the buffers, so it never starts by bumping.
      const train = sim.current.trains[0];
      if (train && train.legs[train.legs.length - 1].b === null && train.end - train.s < 0.4) turnBack(train);
      commit(next);
    });
  };
  const takeOff = () => {
    const old = now.current;
    if (busy.current || old.phase !== 'unload') return;
    touched();
    const one = person();
    if (one) { Object.assign(one, { state: 'off', at: old.here, t: 0 }); delete one.train; }
    const next = unload(old);
    busy.current = true; playSfx?.('success');
    soon(1500, () => {
      busy.current = false;
      if (next.phase !== 'done') { arriveNext(next); return; }
      commit(next);
      playSfx?.('levelup-big'); say(PAIR_SAY.done);
      for (const cell of yard.stations) world.current?.sparkle(cell, 22);
      // The boy who is logged in gets his usual stars, once for each round.
      onCelebrate?.(PAIR_SAY.done, 2, 0, 'trainbuilder', { quiet: true, rewardToken: rewardClaimToken('trainbuilder', `together-${Date.now()}-${next.delivered}`) });
      setParty({ won: true });
    });
  };
  const again = (swap) => {
    if (busy.current || !world.current) return;
    touched(); setParty(null); playSfx?.('doorbell');
    if (swap) say(PAIR_SAY.swap);
    crowd.current.people = [];
    arriveNext(nextRide(now.current, swap));
  };

  // ---- the driver -------------------------------------------------------------
  const horn = () => { touched(); setHonked(true); playSfx?.('whistle'); world.current?.toot(yard.colour); };
  const press = (on) => {
    if (busy.current || now.current.phase !== 'drive') return;
    touched();
    if (on) playSfx?.('clack');
    drive(on);
  };
  const easy = state.driver === 'askia';
  const go = easy ? { onClick: () => { if (!goingNow.current) press(true); } } : {
    onPointerDown: (event) => { if (event.button) return; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the finger already left */ } press(true); },
    onPointerUp: () => press(false),
    onPointerCancel: () => press(false),
    onLostPointerCapture: () => { if (goingNow.current) press(false); },
    onKeyDown: (event) => { if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) { event.preventDefault(); press(true); } },
    onKeyUp: () => press(false),
    onContextMenu: (event) => event.preventDefault(),
  };

  // Tap, or drag anywhere: either one is enough to move somebody.
  const drag = useRef(null), skip = useRef(false);
  const holder = (act) => (choice) => ({
    onPointerDown: (event) => { if (event.button || busy.current) return; skip.current = false; drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, on: false }; try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* the finger already left */ } },
    onPointerMove: (event) => {
      const d = drag.current;
      if (!d || d.pointer !== event.pointerId || (!d.on && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 9)) return;
      d.on = true;
      const img = event.currentTarget.querySelector('.tp-figure');
      setGhost({ turn: state.phase, src: img?.src, x: event.clientX, y: event.clientY, w: img?.offsetWidth });
    },
    onPointerUp: (event) => {
      const d = drag.current; drag.current = null; setGhost(null);
      if (!d?.on) return;
      skip.current = true;
      if (Math.hypot(event.clientX - d.x, event.clientY - d.y) > 30) act(choice);
    },
    onPointerCancel: () => { drag.current = null; setGhost(null); },
    onClick: () => { if (skip.current) { skip.current = false; return; } act(choice); },
  });

  // ---- what to say, and help that grows ------------------------------------------
  const active = party || broken || !state.who ? null : activeOf(state), turn = `${state.delivered}-${state.driver}-${state.phase}`;
  const pick = state.phase === 'load' && active === 'amari';
  useEffect(() => {
    if (!active) return;
    if (state.phase === 'load') sayNext(active === 'amari' ? RIDE_SAY.pick : RIDE_SAY.load);
    else if (state.phase === 'unload') sayNext(RIDE_SAY.off);
    else { sayNext(RIDE_SAY.drive); soon(4200, () => { if (now.current.phase === 'drive' && !goingNow.current) say(now.current.driver === 'askia' ? RIDE_SAY.press : RIDE_SAY.hold); }); }
    // Once for each new step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, Boolean(active)]);
  useEffect(() => {
    if (!active || going || nudge >= 2) return undefined;
    const timer = setTimeout(() => setNudge((n) => n + 1), nudge ? 3000 : active === 'askia' ? 3500 : 8000);
    return () => clearTimeout(timer);
  }, [active, going, nudge, touches, turn]);
  const hint = !going && (nudge >= 2 || state.stuck >= 2);

  const sign = state.who && yard.signs[state.who.to];
  const shared = { pictures, hint, colour: yard.colour };
  const panel = !active ? null
    : state.phase === 'load' ? <Load {...shared} who={state.who} sign={sign} pick={pick} hold={holder(putOn)} />
      : state.phase === 'unload' ? <Unload {...shared} who={state.who} sign={sign} hold={holder(takeOff)} />
        : <Drive {...shared} sign={sign} easy={easy} going={going} here={here} go={go} onHorn={horn} honk={!honked} slow={slow} onSlow={() => { touched(); playSfx?.('clack'); setSlow((on) => !on); }} seated={seated} onSeat={() => { touched(); playSfx?.('tap'); setSeated((on) => !on); }} />;
  const inRound = state.delivered % ROUND || (state.phase === 'done' ? ROUND : 0);

  return <div ref={root} className="tp-game" data-board-focus="" data-little-game="trainbuilder" data-together="" data-phase={state.phase} data-driver={state.driver} data-going={going || undefined} data-here={here || undefined} data-own={yard.own || undefined}>
    <header className="tp-head game-back-bar">
      <GameBackButton onClick={onLeave} label="Back to my railway" />
      <h1 className="sr-only">Drive the train together</h1>
      <div className="tp-dots" role="img" aria-label={`${inRound} of ${ROUND} passengers delivered`}>{Array.from({ length: ROUND }, (_, i) => <i key={i} data-on={i < inRound || undefined}>★</i>)}</div>
      <button type="button" className="tp-top" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}<b aria-hidden="true">Sound</b></button>
    </header>
    <main className="tp-stage" ref={host}>
      {broken && <div className="tb-broken"><Icon id="engine" /><p>The train is resting on this tablet.</p></div>}
      <i ref={ring} className="tp-ring" data-seated={seated} data-at={here || undefined} hidden aria-hidden="true" />
    </main>
    <TurnSides active={active} turn={active ?? 'none'} say={say} cheer={wrong} sides={{ askia: active === 'askia' ? panel : null, amari: active === 'amari' ? panel : null }} />
    {party && <Party won label={PAIR_SAY.done} onSwap={() => again(true)} next="Play again" onNext={() => again(false)} />}
    {ghost && ghost.turn === state.phase && active && <img className="tp-ghost" src={ghost.src} alt="" style={{ left: ghost.x, top: ghost.y, width: ghost.w }} />}
    <HandHint key={`${turn}-${state.stuck}`} show={Boolean(active) && hint} mode={state.phase === 'drive' ? (easy ? 'tap' : 'hold') : pick ? 'tap' : 'drag'}
      from={() => root.current?.querySelector(`.tg-side[data-on] [data-key="${state.phase === 'drive' ? 'go' : 'person'}"]`)} to={() => root.current?.querySelector('.tg-side[data-on] [data-key="train"], .tg-side[data-on] .tp-sign[data-big]')} />
  </div>;
}
