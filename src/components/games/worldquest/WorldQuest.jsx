import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import Refresh from '../../shared/Refresh.jsx';
import ShopHelp from '../../little/games/shop/ShopHelp.jsx';
import CurriculumQuest from '../CurriculumQuest.jsx';
import Mission from './Mission.jsx';
import { Museum, Passport } from './QuestBooks.jsx';
import { Icon } from './QuestIcons.jsx';
import { StickerBook } from './LittleBook.jsx';
import { PLACES, PLACE_IDS } from './questPlan.js';
import { BIG, SMALL, doneHere } from './questKinds.js';
import { PLACE_WORDS, TELL } from './questWords.js';
import { createQuestWorld } from './questWorld.js';
import { printCanvas } from './oldModels.js';
import { useCrew } from './useCrew.js';
import { keepVoices } from '../../../data/keepVoices.js';
import './worldQuest.css';

const RIDES = Object.fromEntries(PLACE_IDS.map((place) => [place, PLACES[place].ride]));
const PRINTS = ['elephant', 'giraffe', 'lion', 'ostrich', 'camel', 'penguin', 'jaguar', 'hedgehog', 'dog', 'roo', 'panda', 'bear'];

function Quest({ kind, playerId, playSfx, soundOn, onToggleSound, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange, onQuiz }) {
  const { little, missions: MISSIONS, talk: TALK, say: SAY, keep: KEEP } = kind;
  const [save, setSave] = useState(() => kind.read(playerId)), [view, setView] = useState('globe'), [mission, setMission] = useState(null), [run, setRun] = useState(0), [flying, setFlying] = useState(false), [panel, setPanel] = useState(null), [curtain, setCurtain] = useState(null);
  const [pictures, setPictures] = useState(() => Object.fromEntries(PRINTS.map((id) => [`print-${id}`, printCanvas(id, '#6b4a1c').toDataURL()]))), [ready, setReady] = useState(false), [broken, setBroken] = useState(false), [worlds, setWorlds] = useState(0);
  const root = useRef(null), host = useRef(null), world = useRef(null), act = useRef({}), crew = useCrew(soundOn), { say, then, soon, stop } = crew;
  const reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const alarm = kind.alarm(save), call = kind.next(save, alarm);
  useEffect(() => { onPhaseChange?.(view === 'globe' ? 'finish' : 'play'); }, [onPhaseChange, view]);

  // Pictures are taken of the real models, once each, a few at a time.
  const wanted = useRef(new Set()), taking = useRef(null);
  const picture = useCallback((ids) => {
    ids.forEach((id) => wanted.current.add(id));
    const take = () => { taking.current = null; const w = world.current; if (!w) return; const made = {}, start = performance.now(); for (const id of wanted.current) { wanted.current.delete(id); made[id] = w.snap(id); if (performance.now() - start > 24) break; } setPictures((old) => ({ ...made, ...old })); if (wanted.current.size) taking.current = setTimeout(take, 16); };
    taking.current ??= setTimeout(take, 0);
  }, []);
  const have = useRef(pictures); useEffect(() => { have.current = pictures; });
  const ask = useCallback((ids) => picture(ids.filter((id) => !have.current[id])), [picture]);

  const openGlobe = useCallback((from) => {
    const w = world.current, now = readNow.current, ring = kind.alarm(now); if (!w) return;
    w.globe({ alarm: ring, from, pins: PLACE_IDS.map((place) => ({ place, who: KEEP[kind.next(now, place)], pin: MISSIONS[kind.next(now, place)].pin, done: doneHere(kind, now, place) === kind.inPlace(place).length })) });
  }, [KEEP, MISSIONS, kind]);
  const readNow = useRef(save); useEffect(() => { readNow.current = save; }, [save]);

  // ---- the 3D world, made once and used for everything -------------------------------------
  useEffect(() => {
    const canvas = document.createElement('canvas'), box = host.current; canvas.className = 'wq-canvas'; canvas.setAttribute('aria-hidden', 'true'); box.prepend(canvas); let made = null, live = true;
    try {
      made = createQuestWorld(canvas, { reduced, onPoke: (kind, place) => act.current.pin?.(place), onLost: () => { if (worlds < 2) setWorlds(worlds + 1); else setBroken(true); } });
      canvas.quest = made; world.current = made; openGlobe(readNow.current.last ? MISSIONS[readNow.current.last].pin : null);
      queueMicrotask(() => { if (!live) return; setReady(true); setView('globe'); setMission(null); ask(['pip', ...Object.values(RIDES), ...Object.values(KEEP)]); });
    } catch (error) { console.warn('World Quest needs 3D pictures', error); canvas.remove(); queueMicrotask(() => setBroken(true)); }
    return () => { live = false; clearTimeout(taking.current); taking.current = null; stop(); world.current = null; made?.dispose(); delete canvas.quest; canvas.remove(); };
  }, [KEEP, MISSIONS, ask, openGlobe, reduced, stop, worlds]);

  useEffect(() => keepVoices(kind.lines), [kind]);
  const hello = useRef(false);
  useEffect(() => { if (!ready || view !== 'globe' || hello.current) return; hello.current = true; soon(400, () => { say(save.visits ? SAY.globe : SAY.hello); then(TALK[call].call); }); }, [SAY, TALK, call, ready, save.visits, say, soon, then, view]);
  // Keep his ship clear of the tray and the cards at the bottom.
  useEffect(() => {
    const measure = () => { const el = host.current?.querySelector('.wq-dock, .wq-tray, .wq-finds'); const beside = el?.matches('.wq-dock') && el.offsetWidth < host.current.clientWidth * 0.8; world.current?.setInset(el && !beside ? Math.min(host.current.clientHeight * 0.45, el.offsetHeight) : 0, beside ? el.offsetWidth : 0); };
    const watch = new MutationObserver(measure); watch.observe(host.current, { childList: true, subtree: true }); const size = new ResizeObserver(measure); size.observe(host.current); measure(); return () => { watch.disconnect(); size.disconnect(); };
  }, [worlds]);

  const start = (id) => {
    if (flying || !world.current) return; const { place, pin } = MISSIONS[id]; stop(); setPanel(null); setFlying(true); playSfx?.('launch'); say(SAY.go);
    world.current.globe({ alarm: place, from: save.last ? MISSIONS[save.last].pin : null, pins: PLACE_IDS.map((one) => ({ place: one, who: KEEP[one === place ? id : kind.next(save, one)], pin: one === place ? pin : MISSIONS[kind.next(save, one)].pin, done: false })) });
    world.current.flyTo(place, () => { setCurtain({ place, on: true }); playSfx?.('whoosh'); soon(reduced ? 60 : 620, () => { setMission(id); setRun((n) => n + 1); setView('mission'); setFlying(false); soon(420, () => setCurtain({ place, on: false })); }); });
  };
  const visit = (place) => { if (flying) return; playSfx?.('tap'); start(kind.next(save, place)); };
  useEffect(() => { act.current.pin = visit; });
  const home = useCallback(() => {
    const from = readNow.current.last ? MISSIONS[readNow.current.last].pin : null, place = mission && MISSIONS[mission].place; stop(); setCurtain({ place, on: true }); playSfx?.('whoosh');
    soon(reduced ? 60 : 620, () => { setView('globe'); setMission(null); openGlobe(from); soon(260, () => setCurtain({ place, on: false })); const now = readNow.current; say(SAY.globe); then(TALK[kind.next(now, kind.alarm(now))].call); });
  }, [MISSIONS, SAY, TALK, kind, mission, openGlobe, playSfx, reduced, say, soon, stop, then]);
  const store = useCallback((next) => { readNow.current = next; setSave(next); kind.write(playerId, next); }, [kind, playerId]);

  const keys = (event) => { const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]; if (!way || view !== 'mission') return; const sea = mission && MISSIONS[mission].place === 'ocean'; world.current?.push(way[0], sea ? -way[1] : way[1]); event.preventDefault(); };
  const getWorld = useCallback(() => world.current, []);
  const getRoot = useCallback(() => root.current, []), all = { ...TELL, ...PLACE_WORDS };
  const shut = () => { setPanel(null); stop(); };
  return <div ref={root} className="wq-game" data-board-focus="" data-view={view} data-little={little || undefined} onKeyDown={keys}>
    <header className="little-focus-header game-back-bar">
      <GameBackButton onClick={view === 'globe' ? onBack : home} label={view === 'globe' ? (little ? 'Back' : 'Back to Explore') : 'Back to the globe'} />
      <h1 className="sr-only">World Quest{mission && view === 'mission' ? `: ${TALK[mission].title}` : ''}</h1>
      <span className="wq-gap" />
      {view === 'globe' && little && <button type="button" className="wq-top wq-album" disabled={flying} onClick={() => { playSfx?.('click'); setPanel('stickers'); say(SAY.book); }} aria-label="My stickers"><Icon id="stickers" /></button>}
      {view === 'globe' && !little && <>
        <button type="button" className="wq-top" data-tell="passport" disabled={flying} onClick={() => { playSfx?.('click'); setPanel('passport'); say(SAY.passport); }} aria-label="Passport"><Icon id="passport" /><b aria-hidden="true">{TELL.passport.word}</b></button>
        <button type="button" className="wq-top" data-tell="museum" disabled={flying} onClick={() => { playSfx?.('click'); setPanel('museum'); say(SAY.museum); }} aria-label="Museum"><Icon id="museum" /><b aria-hidden="true">{TELL.museum.word}</b></button>
        <button type="button" className="wq-top" data-tell="quiz" disabled={flying} onClick={() => { playSfx?.('click'); onQuiz(); }} aria-label="Quiz"><Icon id="quiz" /><b aria-hidden="true">{TELL.quiz.word}</b></button>
      </>}
      {!little && <button type="button" className="wq-top wq-ask" disabled={flying} onClick={() => setPanel('help')} aria-label="What does each thing do?"><i aria-hidden="true">?</i><b aria-hidden="true">Help</b></button>}
      <button type="button" className="wq-top" data-tell="sound" onClick={() => { cancelNarration?.(); onToggleSound?.(); }} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}><Icon id={soundOn ? 'on' : 'off'} />{!little && <b aria-hidden="true">Sound</b>}</button>
    </header>
    <main className="wq-stage" ref={host} data-place={mission ? MISSIONS[mission].place : 'globe'}>
      {broken && <div className="wq-broken"><Icon id="globe" />{little ? <button type="button" onClick={onBack} aria-label="Back"><Icon id="next" /></button> : <button type="button" onClick={onQuiz}>Play the quiz</button>}</div>}
      {!broken && view === 'globe' && <div className="wq-dock" data-flying={flying || undefined}>{PLACE_IDS.map((place) => { const loud = place === alarm, who = kind.finds[kind.next(save, place)][0]; return <button key={place} type="button" className="wq-place" data-tell={place} data-place={place} data-alarm={loud || undefined} disabled={flying} onClick={() => visit(place)} aria-label={`${PLACE_WORDS[place].word}: ${TALK[kind.next(save, place)].call} ${doneHere(kind, save, place)} of ${kind.inPlace(place).length} done`}>
        {loud && <span className="wq-siren" aria-hidden="true"><Icon id="siren" /></span>}
        <img className="wq-ride" src={pictures[RIDES[place]]} alt="" />{little && <img className="wq-pal" src={pictures[who]} alt="" />}{loud && !little && pictures[who] && <span className="wq-who" aria-hidden="true"><img src={pictures[who]} alt="" /></span>}
        {!little && <><b aria-hidden="true">{PLACE_WORDS[place].word}</b><span className="wq-dots" aria-hidden="true">{kind.inPlace(place).map(({ id }) => <i key={id} data-on={save.done[id] ? '' : undefined} />)}</span></>}</button>; })}</div>}
      {!broken && (view === 'mission' || crew.line) && <button type="button" className="wq-crew" data-tell="crew" onClick={() => { playSfx?.('tap'); if (crew.line) say(crew.line); }} aria-label={`Hear again: ${crew.line}`}><img src={pictures.pip} alt="" /><span aria-hidden="true"><Icon id="hear" /></span></button>}
      {!broken && view === 'mission' && mission && <Mission key={run} kind={kind} id={mission} world={getWorld} ready={ready} save={save} crew={crew} pictures={pictures} picture={ask} playSfx={playSfx} onSave={store} onCelebrate={onCelebrate} onGameEvent={onGameEvent} onDone={home} />}
      {curtain && <div className="wq-curtain" data-on={curtain.on || undefined} data-place={curtain.place} aria-hidden="true" />}
    </main>
    {panel === 'stickers' && <StickerBook kind={kind} save={save} pictures={pictures} onHear={(line) => { playSfx?.('chime'); say(line); }} onPlay={(id) => { playSfx?.('tap'); start(id); }} onClose={shut} />}
    {panel === 'passport' && <Passport save={save} pictures={pictures} onPick={(id) => { playSfx?.('tap'); start(id); }} onLocked={() => { playSfx?.('oops'); say(SAY.empty); }} onClose={shut} />}
    {panel === 'museum' && <Museum save={save} pictures={pictures} say={(line) => { playSfx?.('chime'); say(line); }} onClose={shut} />}
    {panel === 'help' && <ShopHelp root={getRoot} say={say} tell={all} onClose={shut} />}
  </div>;
}

// The quick quiz, with the look it always had.
const Quiz = ({ onLeave, ...props }) => <div className="discovery-game-surface" data-discovery-game="worldmap" data-discovery-world="explore" data-shared-game-exit="" style={{ '--discovery-game-art': 'url("/art/catalog-v3/game-worldmap.webp")' }}>
  <nav className="game-back-bar shared-game-exit" aria-label="Game navigation"><GameBackButton onClick={onLeave} label="Back" /><span className="exit-title">World Quest</span><Refresh /></nav>
  <div className="discovery-game-content"><CurriculumQuest {...props} onBack={onLeave} /></div>
</div>;

export default function WorldQuest(props) {
  // A link to one topic (from Fact Finder, or coming back from the clock) opens the quiz.
  const [quiz, setQuiz] = useState(Boolean(props.initialModule));
  // The youngest explorer has his own missions, and no quiz.
  if (props.littleMode) return <Quest key={props.playerId} {...props} kind={SMALL} />;
  return quiz ? <Quiz {...props} onLeave={props.initialModule ? props.onBack : () => setQuiz(false)} /> : <Quest key={props.playerId} {...props} kind={BIG} onQuiz={() => setQuiz(true)} />;
}
