import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Grid2x2, Hand, RotateCcw, Volume2 } from 'lucide-react';
import { GERMAN_MATCH_MODES } from '../../data/index.js';
import { storeBookmark } from '../../data/mathsBookmark.js';
import { GERMAN_MODE_ITEMS, buildSeededGermanRound, germanHistoryMode, germanTranslation, readGermanTargetHistory, rememberGermanTarget, saveGermanTargetHistory } from '../../data/germanLearning.js';
import { commitGermanChapter, pendingGermanChapterRewards } from '../../data/germanChapterProgress.js';
import { applyGermanDriveCommand, buildGermanDriveRouteOrder, createGermanDriveState } from '../../data/germanRouteFlow.js';
import PlayBar, { BarButton } from './older/PlayBar.jsx';
import PictureRow from './older/PictureRow.jsx';
import Confetti, { Dots } from './older/Payoff.jsx';
import DragItem from '../little/DragItem.jsx';
import HandHint from '../little/HandHint.jsx';
import { useRoundHint } from '../little/useRoundHint.js';
import Picture from './german/Pictures.jsx';
import DriveBoard from './german/DriveBoard.jsx';
import useGermanAudio from './german/useGermanAudio.js';
import useGarageRewards from './german/useGarageRewards.js';
import { OLDER_WORDS } from './olderWords.js';
import emptyGarage from '../../assets/german-garage/empty-garage.png';
import friendlyCar from '../../assets/german-garage/friendly-car.png';
import numbersScene from '../../assets/german-garage/scenes/numbers.webp';
import animalsScene from '../../assets/german-garage/scenes/animals.webp';
import shapesScene from '../../assets/german-garage/scenes/shapes.webp';
import foodsScene from '../../assets/german-garage/scenes/foods.webp';
import bodyScene from '../../assets/german-garage/scenes/body.webp';
import greetingsScene from '../../assets/german-garage/scenes/greetings.webp';
import './german/german.css';

const CHAPTERS = [
  { id: 'colour-painter', title: 'Colour Painter', word: 'Paint', art: '🎨', modes: ['paint', 'park'], goal: 5 },
  { id: 'vehicle-workshop', title: 'Vehicle Workshop', word: 'Cars', art: '🔧', modes: ['vehicles', 'parts'], goal: 6 },
  { id: 'direction-driver', title: 'Direction Driver', word: 'Drive', art: '⭐', modes: ['directions'], goal: 7 },
];
const PRACTICE_WORDS = { numbers: 'Numbers', animals: 'Animals', shapes: 'Shapes', foods: 'Food', vehicles: 'Vehicles', body: 'Body', greetings: 'Hello', parts: 'Parts', directions: 'Ways' };
const PRACTICE_ART = { parts: '🔩', directions: '🧭' };
const SCENES = { paint: emptyGarage, park: emptyGarage, numbers: numbersScene, animals: animalsScene, shapes: shapesScene, foods: foodsScene, vehicles: emptyGarage, parts: emptyGarage, directions: emptyGarage, body: bodyScene, greetings: greetingsScene };
const HEADING = { Geradeaus: 0, Rechts: 90, Zurück: 180, Links: -90 };
const lineFor = (mode, practice) => OLDER_WORDS[practice ? 'find' : { paint: 'paint', park: 'park', parts: 'fit', vehicles: 'bring', directions: 'drive' }[mode] || 'find'];

function makeSeed() {
  try { return globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? Math.floor(Math.random() * 0x100000000); }
  catch { return Math.floor(Math.random() * 0x100000000); }
}

const readDraft = (playerId, latest, done) => {
  try {
    const d = JSON.parse(localStorage.getItem(`${playerId}_german_bookmark_v1`));
    const valid = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (d && valid(d.chapter, latest) && valid(d.seed, 4294967295)
      && valid(d.turn, CHAPTERS[d.chapter].goal - 1) && valid(d.step, 2)
      && typeof d.last === 'string' && d.last.length < 90
      && Array.isArray(d.history) && d.history.length <= 20 && d.history.every((x) => typeof x === 'string' && x.length < 60)
      && (!(d.turn + 1 === CHAPTERS[d.chapter].goal && (d.solved || d.step === 2)) || done.has(CHAPTERS[d.chapter].id))) return d;
  } catch { /* Start from unlocked progress. */ }
  return null;
};

function GaragePlay({ onBack, playSfx, soundOn, onToggleSound, speak, onCelebrate, onGameEvent, onPhaseChange, playerId = 'amari', cancelNarration }) {
  const { progress, claimError, claim, refresh, drain } = useGarageRewards({ playerId, onCelebrate });
  const { play, instruct, stop, failed } = useGermanAudio({ soundOn, speak, cancelNarration });
  const [historyRead] = useState(() => readGermanTargetHistory(playerId));
  const recent = useRef(historyRead.history);
  const prior = useRef([]);
  const last = useRef('');
  const [seed, setSeed] = useState(0);
  const [chapterIndex, setChapterIndex] = useState(null);
  const [practice, setPractice] = useState(null);
  const [mode, setMode] = useState('paint');
  const [roundIndex, setRoundIndex] = useState(0);
  const [round, setRound] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [drive, setDrive] = useState(null);
  const [heading, setHeading] = useState(0);
  const [held, setHeld] = useState(null);
  const [miss, setMiss] = useState(null);
  const [words, setWords] = useState(false);
  const [asked, setAsked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const { showHint, mistake, touch } = useRoundHint();
  const entered = useRef(false);
  const attempt = useRef(null);
  const answered = useRef(false);
  const wrong = useRef(false);
  const helped = useRef(false);
  const missTimer = useRef(null);
  const world = useRef(null);

  const chapter = chapterIndex === null ? null : CHAPTERS[chapterIndex];
  const started = chapter !== null || practice !== null;
  const activeMode = practice || mode;
  const driving = chapterIndex === 2 && !practice;
  const route = driving ? routes[roundIndex] : null;
  const done = new Set(progress.progress?.completedChapterIds || []);
  const latest = Math.min(progress.progress?.unlockedChapterIndex ?? 0, CHAPTERS.length - 1);
  const pendingReward = claimError && progress.ok && pendingGermanChapterRewards(progress.storedProgress).length > 0;
  const target = round?.target;

  useEffect(() => () => clearTimeout(missTimer.current), []);
  useEffect(() => { onPhaseChange?.(!started ? 'intro' : held?.final && !saving && !saveError ? 'finish' : 'play'); }, [started, held?.final, onPhaseChange, saveError, saving]);

  const freshRound = () => {
    answered.current = false; wrong.current = false; helped.current = false;
    setHeld(null); setMiss(null); setWords(false); setAsked(false); setSaveError(false); setSaving(false);
    touch();
  };

  const openRoute = (next, index, list) => {
    setRoundIndex(index);
    setDrive(createGermanDriveState(list[index]));
    setHeading(0);
    instruct(OLDER_WORDS.drive, next);
  };

  const start = (index, practiceMode = null, draft = null) => {
    if (index !== null && (!progress.ok || index > progress.progress.unlockedChapterIndex)) return;
    stop();
    setChoosing(false);
    freshRound();
    const nextSeed = draft?.seed ?? makeSeed();
    const turn = draft?.turn ?? 0;
    const entry = index === null ? null : CHAPTERS[index];
    const first = practiceMode || entry.modes[turn % entry.modes.length];
    last.current = draft?.last || '';
    setSeed(nextSeed);
    setChapterIndex(index);
    setPractice(practiceMode);
    setMode(first);
    setRoundIndex(turn);
    attempt.current = index === null ? null : `${playerId}_${index}_${nextSeed.toString(36)}`;
    if (index === 2 && !practiceMode) {
      const list = buildGermanDriveRouteOrder(nextSeed);
      setRoutes(list);
      setRound(null);
      openRoute(list[turn].commands, turn, list);
      if (draft?.driving) {
        let state = createGermanDriveState(list[turn]);
        for (const id of list[turn].commands.slice(0, draft.step)) state = applyGermanDriveCommand(list[turn], state, id).state;
        setDrive(state);
        if (state.solved) { answered.current = true; setHeld({ kind: 'route', final: turn === list.length - 1, saved: true }); }
      }
      onGameEvent?.('german', 'chapter_start', { chapter: 'direction-driver', seed: nextSeed, difficulty: 'challenge' });
      return;
    }
    const history = draft?.history || recent.current[germanHistoryMode(first)] || [];
    const firstRound = buildSeededGermanRound(first, history, 4, nextSeed, turn);
    prior.current = history;
    setRound(firstRound);
    if (draft?.solved) {
      answered.current = true;
      setHeld({ kind: 'word', target: firstRound.target.name, mode: first, final: turn + 1 === entry.goal, saved: true });
    }
    recent.current = rememberGermanTarget(recent.current, first, firstRound.target.name);
    onGameEvent?.('german', practiceMode ? 'practice_start' : 'chapter_start', { chapter: entry?.id || 'practice', seed: nextSeed, difficulty: practiceMode ? 'practice' : index === 0 ? 'starter' : 'growing' });
    instruct(lineFor(first, practiceMode), [firstRound.target.name]);
  };

  // Straight in: the chapter he was on, where he left it.
  useEffect(() => {
    if (entered.current || !progress.ok || pendingReward) return undefined;
    const timer = setTimeout(() => {
      entered.current = true;
      const draft = readDraft(playerId, latest, done);
      start(draft?.chapter ?? latest, null, draft);
    }, 0);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    if (!progress.ok || !chapter || practice || saving || saveError || (held?.final && !held.saved)) return;
    storeBookmark(playerId, 'german', { chapter: chapterIndex, turn: roundIndex, seed, history: prior.current,
      solved: held?.kind === 'word', last: last.current, driving, step: driving ? drive?.step ?? 0 : 0 });
  }, [progress.ok, chapter, practice, saving, saveError, held, playerId, chapterIndex, roundIndex, seed, driving, drive]);

  const submit = async () => {
    if (chapterIndex === null || practice || saving) return;
    setSaving(true); setSaveError(false);
    const committed = commitGermanChapter(playerId, chapterIndex, attempt.current);
    if (!committed.ok) { setSaving(false); setSaveError(true); return; }
    refresh();
    if (committed.receipt && committed.rewardDelta > 0 && !await claim(committed.receipt, false)) { setSaving(false); setSaveError(true); return; }
    setSaving(false);
    setHeld((current) => (current ? { ...current, saved: true } : current));
    playSfx?.('complete');
  };

  const nextRound = () => {
    const index = roundIndex + 1;
    const nextMode = practice || chapter.modes[index % chapter.modes.length];
    const history = recent.current[germanHistoryMode(nextMode)] || [];
    prior.current = history;
    const next = buildSeededGermanRound(nextMode, history, 4, seed, index + (practice ? 50 : 0));
    recent.current = rememberGermanTarget(recent.current, nextMode, next.target.name);
    saveGermanTargetHistory(playerId, recent.current);
    freshRound();
    setRoundIndex(index); setMode(nextMode); setRound(next);
    instruct(lineFor(nextMode, practice), [next.target.name]);
  };

  const advance = () => {
    if (!held || saving) return;
    stop();
    if (held.final) {
      storeBookmark(playerId, 'german', null);
      start(chapterIndex < CHAPTERS.length - 1 ? chapterIndex + 1 : 0);
      return;
    }
    if (held.kind === 'route-step') {
      wrong.current = false;
      answered.current = false;
      setHeld(null);
      play([route.commands[drive.step]]);
      return;
    }
    if (held.kind === 'route') {
      freshRound();
      openRoute(routes[roundIndex + 1].commands, roundIndex + 1, routes);
      return;
    }
    last.current = `${held.target} · ${germanTranslation(held.mode, held.target)}`;
    nextRound();
  };
  const advanceRef = useRef(advance);
  useEffect(() => { advanceRef.current = advance; });
  // The game keeps going by itself after the little celebration.
  useEffect(() => {
    if (!held || held.final || saving || choosing) return undefined;
    const timer = setTimeout(() => advanceRef.current(), held.kind === 'route-step' ? 900 : 2600);
    return () => clearTimeout(timer);
  }, [held, saving, choosing]);

  const wobble = (id) => {
    setMiss(id);
    clearTimeout(missTimer.current);
    missTimer.current = setTimeout(() => setMiss(null), 550);
  };

  const choose = (option) => {
    touch();
    if (answered.current || !round) { play([option.name]); return; }
    if (option.name !== target.name) {
      wrong.current = true;
      mistake();
      wobble(option.name);
      playSfx?.('boing');
      play([option.name, target.name]);
      onGameEvent?.('german', 'answer_attempt', { chapter: chapter?.id || 'practice', round: roundIndex, seed: round.seed, firstAttempt: false, assisted: helped.current });
      return;
    }
    answered.current = true;
    const final = !practice && roundIndex + 1 >= chapter.goal;
    const box = world.current?.getBoundingClientRect();
    const door = document.querySelector(`[data-word="${option.name}"]`)?.getBoundingClientRect();
    if (box && door) world.current.style.setProperty('--to-x', `${door.left + door.width / 2 - box.left - box.width / 2}px`);
    setHeld({ kind: 'word', final, saved: !final, mode: activeMode, target: target.name });
    saveGermanTargetHistory(playerId, rememberGermanTarget(recent.current, activeMode, target.name));
    playSfx?.('success');
    play([target.name]);
    onGameEvent?.('german', practice ? 'practice_correct' : 'answer_correct', { chapter: chapter?.id || 'practice', round: roundIndex, seed: round.seed, firstAttempt: !wrong.current, assisted: helped.current, finalRound: final });
    if (final) void submit();
  };

  const move = (commandId) => {
    touch();
    if (!drive || answered.current) return;
    const result = applyGermanDriveCommand(route, drive, commandId);
    if (!result.accepted) {
      const expected = result.expected || route.commands[drive.step];
      const firstAttempt = !wrong.current;
      wrong.current = true;
      mistake();
      wobble(commandId);
      playSfx?.('boing');
      play([commandId, expected]);
      onGameEvent?.('german', 'route_attempt', { chapter: 'direction-driver', route: route.id, step: drive.step, firstAttempt, assisted: helped.current, reason: result.reason });
      return;
    }
    const firstAttempt = !wrong.current;
    const { solved } = result.state;
    const final = solved && roundIndex + 1 >= routes.length;
    answered.current = true;
    setDrive(result.state);
    if (commandId in HEADING) setHeading(HEADING[commandId]);
    setWords(false);
    setHeld({ kind: solved ? 'route' : 'route-step', final, saved: !final });
    playSfx?.(solved ? 'success' : 'click');
    play([commandId]);
    onGameEvent?.('german', 'route_step', { chapter: 'direction-driver', route: route.id, step: drive.step, commandIndex: ['Links', 'Rechts', 'Geradeaus', 'Zurück', 'Langsam', 'Halt'].indexOf(commandId), slow: result.state.moveDurationMs > 260, solved, firstAttempt, assisted: helped.current });
    if (final) void submit();
  };

  const hear = () => {
    touch();
    play(driving ? route.commands.slice(drive?.step || 0) : [target.name]);
  };
  const help = () => {
    hear();
    if (held) return;
    setAsked(true);
    if (driving && !words) onGameEvent?.('german', 'route_assistance', { chapter: 'direction-driver', route: route.id, step: drive?.step || 0, helpType: 'german-word-list' });
    if (driving) setWords(true);
    helped.current = true;
  };
  const leave = () => { stop(); onBack?.(); };

  const hint = started && !held && !choosing && (asked || showHint);
  const answerSelector = () => document.querySelector(driving ? `[data-command="${route?.commands[drive?.step]}"]` : `[data-word="${target?.name}"]`);
  const items = [
    ...CHAPTERS.map((item, index) => ({ id: index, label: item.title, word: item.word, current: !practice && index === chapterIndex,
      locked: !progress.ok || index > latest, done: done.has(item.id), art: <span className="gg-mini">{item.art}</span> })),
    ...[...GERMAN_MATCH_MODES.map(({ id }) => id), 'parts', 'directions'].map((id) => ({ id, label: `${PRACTICE_WORDS[id]} practice`, word: PRACTICE_WORDS[id], current: practice === id,
      art: <span className="gg-mini">{PRACTICE_ART[id] || GERMAN_MODE_ITEMS[id][0].emoji}</span> })),
  ];
  const dropOnCar = (option) => ({ x, y }) => {
    const box = world.current?.getBoundingClientRect();
    if (box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) choose(option);
  };
  const dropCar = ({ x, y }) => {
    const option = round.options.find(({ name }) => {
      const box = document.querySelector(`[data-word="${name}"]`)?.getBoundingClientRect();
      return box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });
    if (option) choose(option);
  };
  const solved = held?.kind === 'word' ? target : null;
  const paint = activeMode === 'paint' ? solved?.hex : null;
  const kind = solved && (['paint', 'park', 'parts'].includes(activeMode) ? activeMode : 'find');
  const say = driving ? (words || !soundOn || failed ? route?.commands.slice(drive?.step || 0).join(' · ') : '') : target?.name;

  return <main className="ob-game gg" data-board-focus="" data-german-chapter={chapter?.id || (practice ? 'practice' : '')} data-german-mode={started ? activeMode : ''}
    data-german-route={route?.id || ''} data-german-step={driving ? drive?.step ?? '' : ''} data-run-seed={seed} data-done={kind || undefined}
    style={{ '--scene': `url("${SCENES[activeMode]}")`, '--car': `url("${friendlyCar}")` }}>
    <PlayBar onBack={leave} backLabel="Back to Explore & Languages" soundOn={soundOn} onToggleSound={onToggleSound}
      tools={<>
        {started && <BarButton label="Show me" word="Help" onClick={help}><Hand aria-hidden="true" /></BarButton>}
        <BarButton label="Choose a game" word="Games" onClick={() => setChoosing(true)}><Grid2x2 aria-hidden="true" /></BarButton>
      </>}>
      {chapter && !practice && <Dots total={chapter.goal} done={roundIndex + Number(Boolean(held && held.kind !== 'route-step'))} label={`Round ${roundIndex + 1} of ${chapter.goal}`} />}
    </PlayBar>
    {!started ? <div className="gg-middle">
      {(!progress.ok || pendingReward) && <>
        <p role="alert" className="gg-note">Not saved yet</p>
        <button type="button" className="ob-next" aria-label="Try saving again" onClick={() => { void drain(); }}><RotateCcw aria-hidden="true" /></button>
      </>}
    </div> : <div className="gg-stage">
      <button type="button" className="gg-word" key={`${activeMode}-${say}`} aria-label={driving ? 'Hear the commands' : 'Hear the word'} onClick={hear}>
        {say}<Volume2 aria-hidden="true" />
      </button>
      {driving ? route && <DriveBoard route={route} state={drive} heading={heading} locked={Boolean(held)} missed={miss} onMove={move} onCar={hear} /> : <>
        <div className="gg-world" ref={world}>
          {activeMode === 'park'
            ? <DragItem key={roundIndex} className="gg-car" label="The car" onTap={hear} onDrop={dropCar}><img src={friendlyCar} alt="" /></DragItem>
            : <button type="button" key={`${activeMode}-${roundIndex}`} className="gg-car" aria-label="The car" onClick={hear}>
              <img src={friendlyCar} alt="" />{paint && <i style={{ backgroundColor: paint }} />}
            </button>}
          {solved && !['paint', 'park'].includes(activeMode) && <span className="gg-fitted"><Picture mode={activeMode} option={solved} /></span>}
        </div>
        <div className="gg-shelf" role="group" aria-label="Choose the matching picture">
          {round?.options.map((option) => <DragItem key={`${roundIndex}-${option.name}`} className="gg-choice" label={germanTranslation(activeMode, option.name)}
            data={{ word: option.name, ...(miss === option.name && { miss: true }), ...(solved?.name === option.name && { right: true }) }}
            onTap={() => choose(option)} onDrop={activeMode === 'park' ? () => choose(option) : dropOnCar(option)}>
            <Picture mode={activeMode} option={option} />
          </DragItem>)}
        </div>
      </>}
      {saveError && <>
        <p role="alert" className="gg-note">Not saved yet</p>
        <button type="button" className="ob-next" aria-label="Retry save" disabled={saving} onClick={submit}><RotateCcw aria-hidden="true" /></button>
      </>}
    </div>}
    {held?.final && !saving && !saveError && <>
      <Confetti />
      <div className="ob-next-row"><button type="button" className="ob-next" data-keep-going="" aria-label="Next chapter" onClick={advance}><ArrowRight aria-hidden="true" /></button></div>
    </>}
    {choosing && <PictureRow label="Choose a game" items={items} onClose={() => setChoosing(false)}
      onPick={(id) => (typeof id === 'number' ? start(id) : start(null, id))} />}
    <HandHint show={hint} mode={driving ? 'tap' : 'drag'}
      from={() => (activeMode === 'park' && !driving ? world.current?.querySelector('.gg-car') : answerSelector())}
      to={() => (activeMode === 'park' ? answerSelector() : world.current?.querySelector('.gg-car'))} />
  </main>;
}

export default function GermanGarage(props) {
  return <GaragePlay key={props.playerId || 'amari'} {...props} />;
}
