import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import {readParade,saveParade} from '../../data/paradeBookmark.js';
import './paradeTrain.css';
import StudioStart from '../shared/StudioStart.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { PATTERN_CHAPTERS, PATTERN_INTRO_RULE, PATTERN_RUN_LENGTH, PATTERN_SHAPES, createPatternRun, seededPatternRunSeed } from '../../data/patternAdventure.js';
import { completePatternChapter, isPatternChapterUnlocked, readPatternProgress, rememberPatternRun } from '../../data/patternAdventureProgress.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';

const noop = () => {};
const PROMPT = 'What comes next? Look for the rule.';

// Smiling toy shapes. The names stay the ones the recorded clues use.
const FACE_AT = { circle: 52, square: 52, star: 55, diamond: 51, sun: 51, drum: 60 };

function PatternShape({ token, count = 1 }) {
  const item = PATTERN_SHAPES[token];
  if (!item) return null;
  const paths = {
    star: <polygon points="50,7 61,37 94,38 68,58 78,91 50,72 22,91 32,58 6,38 39,37" />,
    leaf: <path d="M18 72C15 35 43 10 84 16c2 40-23 68-62 56l38-39" />,
    diamond: <polygon points="50,5 92,50 50,95 8,50" />,
    sun: <><circle cx="50" cy="50" r="24" /><path d="M50 4v14m0 64v14M4 50h14m64 0h14M17 17l10 10m46 46 10 10m0-66L73 27M27 73 17 83" fill="none" stroke={item.color} strokeWidth="9" strokeLinecap="round" /></>,
    drum: <><ellipse cx="50" cy="27" rx="34" ry="13" /><path d="M16 27v44c0 8 15 15 34 15s34-7 34-15V27M16 45c0 8 15 14 34 14s34-6 34-14" fill="none" stroke="#633d53" strokeWidth="5" /><path d="M32 27v44m36-44v44" stroke="#fff" strokeWidth="4" opacity=".8" /></>,
  };
  return <span className="parade-art" data-count={count} role="img" aria-label={`${count} ${item.name}${count === 1 ? '' : 's'}`}>
    {Array.from({ length: count }, (_, index) => <svg key={index} aria-hidden="true" width="84" height="84" viewBox="0 0 100 100" className="shrink-0" style={{ fill: item.color, '--shape': item.color }}>
      <g className="parade-toy">
      {item.shape === 'circle' && <circle cx="50" cy="50" r="41" />}
      {item.shape === 'square' && <rect x="10" y="10" width="80" height="80" rx="13" />}
      {paths[item.shape]}
      </g>
      {FACE_AT[item.shape] && <g className="parade-face" transform={`translate(50 ${FACE_AT[item.shape]})`}>
        <ellipse cx="-11" cy="-3" rx="4.6" ry="6.4"/><ellipse cx="11" cy="-3" rx="4.6" ry="6.4"/>
        <circle cx="-9.6" cy="-5.4" r="1.7" fill="#fff"/><circle cx="12.4" cy="-5.4" r="1.7" fill="#fff"/>
        <path d="M-8 7Q0 15 8 7" fill="none" stroke="#2b1a4d" strokeWidth="3.4" strokeLinecap="round"/>
      </g>}
    </svg>)}
  </span>;
}

function Engine({stop}) {
  return <div className="parade-rail" aria-hidden="true">
    <div className="parade-trip" style={{left:(stop*16)+'%'}}>
      <svg viewBox="-6 -18 202 130" preserveAspectRatio="xMidYMax meet">
        <g fill="#fff" className="steam"><circle cx="120" cy="6" r="9"/><circle cx="101" cy="-2" r="13"/><circle cx="80" cy="-5" r="9"/></g>
        <g stroke="#422a5d" strokeWidth="5" strokeLinejoin="round">
          <path fill="#fa6b50" d="M14 23H77V82H14Z"/>
          <path fill="#ffca45" d="M3 24Q40 -8 88 24L86 30H3Z"/>
          <rect fill="#9fefff" x="27" y="39" width="33" height="25" rx="5"/>
          <path fill="#764ad0" d="M120 58L111 23H149L143 58Z"/>
          <rect x="107" y="19" width="46" height="12" rx="5" fill="#ffcc3d"/>
          <rect fill="#48c9eb" x="76" y="47" width="83" height="40" rx="12"/>
          <path stroke="white" opacity=".8" d="M85 55H145"/>
          <path fill="#fc604e" d="M7 74H164L186 98H157L148 86H7Z"/>
          {[37,96,136].map((x,i)=><g key={x}><circle fill="#482c73" cx={x} cy={i?93:87} r={i?14:20}/><circle fill="#ffdb48" cx={x} cy={i?93:87} r={i?8:13}/></g>)}
          <circle fill="#ffef78" cx="159" cy="58" r="10"/>
        </g>
      </svg>
    </div>
  </div>;
}

function TrainChoices({round,attempt,onAnswer,dropRef}){
  const active=useRef(null);
  const [ghost,setGhost]=useState(null);
  const [outside,setOutside]=useState(false);
  const suppress=useRef(false);
  const contains=(x,y)=>{
    const r=dropRef.current?.getBoundingClientRect();
    return !!r&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  };
  function begin(e,value){
    if(active.current||!e.isPrimary||e.button!==0)return;
    suppress.current=false;
    active.current={id:e.pointerId,value,x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
    setOutside(false);
  }
  function move(e){
    const drag=active.current;
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
    drag.moved=true;
    setGhost({value:drag.value,x:e.clientX,y:e.clientY});
    dropRef.current.dataset.over=String(contains(e.clientX,e.clientY));
  }
  function end(e,cancelled=false){
    const drag=active.current;
    if(!drag||drag.id!==e.pointerId)return;
    active.current=null;
    setGhost(null);
    if(dropRef.current)delete dropRef.current.dataset.over;
    suppress.current=cancelled||drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=9;
    if(cancelled||!suppress.current)return;
    if(contains(e.clientX,e.clientY))onAnswer(drag.value);
    else setOutside(true);
  }
  const growing=round.kind==='growing';
  const show=value=><PatternShape token={growing?round.token:value} count={growing?value:1}/>;
  return <>
    <p className="parade-call" role="status"><span className={outside?undefined:'said'}>{outside?'Drop on the ? or tap a picture.':'Tap a picture or drag it to the ?'}</span></p>
    <div className="pattern-focus-answers" role="group" aria-label="Choose what comes next">
      {round.options.map(value=>{
        const label=growing?value+' '+PATTERN_SHAPES[round.token].name+'s':PATTERN_SHAPES[value].name;
        return <button key={value} type="button" data-pattern-choice={label} aria-label={label} data-tried={attempt===value||undefined}
          onPointerDown={e=>begin(e,value)} onPointerMove={move} onPointerUp={e=>end(e)}
          onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>end(e,true)}
          onClick={e=>{if(!suppress.current||e.detail===0)onAnswer(value);}}>
          {show(value)}<b>{growing?value:label}</b>
        </button>;
      })}
    </div>
    {ghost&&<div className="parade-ghost" aria-hidden="true" style={{left:ghost.x,top:ghost.y}}>{show(ghost.value)}</div>}
  </>;
}

const PatternSession = ({ onLaunchGame, onBack = noop, playSfx = noop, speak = noop, soundOn, onToggleSound, cancelNarration = noop, onCelebrate = noop, onGameEvent, onPhaseChange, playerId = 'amari', littleMode = false }) => {
  const [progressState, setProgressState] = useState(() => ({ playerId, progress: readPatternProgress(playerId) }));
  const progress = progressState.playerId === playerId ? progressState.progress : readPatternProgress(playerId);
  const storeProgress = (value) => setProgressState({ playerId, progress: value });
  const [entry]=useState(()=>{
    const saved=readParade(playerId,progress);
    if(saved)return {...saved,resume:true};
    const chapter=Math.min(2,progress.unlockedChapterIndex);
    const recent=progress.recentMissionIds;
    return {chapter,recent,run:createPatternRun(PATTERN_CHAPTERS[chapter].id,seededPatternRunSeed(),recent)};
  });
  const [phase,setPhase]=useState('play');
  const [selectedChapter,setSelectedChapter]=useState(entry.chapter);
  const [run,setRun]=useState(entry.run);
  const [roundIndex,setRoundIndex]=useState(entry.index||0);
  const [attempt, setAttempt] = useState(null);
  const [answerState, setAnswerState] = useState(null);
  const [hadMistake, setHadMistake] = useState(!!entry.mistake);
  const [hintUsed, setHintUsed] = useState(!!entry.hint);
  const [hintShown, setHintShown] = useState(!!entry.hint);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [assistedCount, setAssistedCount] = useState(entry.assisted||0);
  const [result, setResult] = useState(null);
  const awardShownRef = useRef(false);
  const lastSceneKeyRef = useRef(null);
  const dropRef=useRef(null);
  const recentRef=useRef(entry.recent);
  const entered=useRef(false);
  const skipPrompt=useRef(false);
  const solved=useRef(null);
  const questionRef=useRef(null);

  const chapter = PATTERN_CHAPTERS[selectedChapter];
  const round = run?.rounds[roundIndex];
  const liveChapterIndex = useMemo(() => PATTERN_CHAPTERS.findIndex(({ id }) => id === run?.chapterId), [run]);

  useEffect(()=>{
    if(entered.current)return;
    entered.current=true;
    if(!entry.resume)rememberPatternRun(playerId,entry.run.chapterId,entry.run.rounds.map(r=>r.id));
    onGameEvent?.('pattern','start',{level:entry.chapter,round:entry.index||0,seed:entry.run.seed,item:entry.run.rounds[entry.index||0].id});
  },[entry,playerId,onGameEvent]);

  useEffect(() => { onPhaseChange?.(phase); }, [onPhaseChange, phase]);
  useEffect(() => () => cancelNarration(), [cancelNarration]);
  useEffect(() => { if (!soundOn) cancelNarration(); }, [cancelNarration, soundOn]);


  const playExactNarration = useCallback((text) => {
    if (!soundOn || !text || !getOfflineVoiceClip(text)) return false;
    cancelNarration();
    speak(text, { premium: false, segments: [text] });
    return true;
  }, [cancelNarration, soundOn, speak]);
  const hasClip = (text) => Boolean(getOfflineVoiceClip(text));

  useEffect(() => {
    if(phase!=='play'||!round||questionRef.current===round)return;
    questionRef.current=round;
    if(!skipPrompt.current)playExactNarration(PROMPT);
    skipPrompt.current=false;
  }, [phase, round, playExactNarration]);

  useEffect(() => {
    if (phase !== 'play' || !round || !run) return;
    const sceneKey = `${run.seed}:${roundIndex}:${round.id}`;
    if (lastSceneKeyRef.current === sceneKey) return;
    lastSceneKeyRef.current = sceneKey;
    onGameEvent?.('pattern', 'scene', { level: liveChapterIndex, round: roundIndex, seed: run.seed, item: round.id });
  }, [liveChapterIndex, onGameEvent, phase, round, roundIndex, run]);

  const startChapter = (index = selectedChapter, replay = false) => {
    const target = PATTERN_CHAPTERS[index];
    if (!target || !isPatternChapterUnlocked(progress, index)) return;
    cancelNarration();
    const seed = seededPatternRunSeed();
    const recent=readPatternProgress(playerId).recentMissionIds;
    const made = createPatternRun(target.id, seed, recent, PATTERN_RUN_LENGTH);
    if (!made) return;
    lastSceneKeyRef.current = null;
    rememberPatternRun(playerId, target.id, made.rounds.map(({ id }) => id));
    storeProgress(readPatternProgress(playerId));
    recentRef.current=recent;
    setRun(made);
    setAttempt(null);
    setSelectedChapter(index);
    setRoundIndex(0);
    setAnswerState(null);
    setHadMistake(false);
    setHintUsed(false);
    setHintShown(false);
    setOptionsOpen(false);
    setAssistedCount(0);
    setResult(null);
    awardShownRef.current = false;
    setPhase('play');
    playSfx('click');
    onGameEvent?.('pattern', replay ? 'replay' : 'start', { level: index, round: 0, seed: made.seed, item: made.rounds[0]?.id });
  };

  useEffect(()=>{
    if(phase!=='play'||!run)return;
    saveParade(playerId,{seed:run.seed,chapter:liveChapterIndex,recent:recentRef.current,index:roundIndex,
      mistake:hadMistake,hint:hintUsed,assisted:assistedCount});
  },[phase,run,roundIndex,playerId,liveChapterIndex,hadMistake,hintUsed,assistedCount]);

  const revealHint = () => {
    if (!round || hintUsed || answerState === 'correct') return;
    setHintUsed(true);
    setHadMistake(true);
    setHintShown(true);
    setAssistedCount((current) => current + 1);
    cancelNarration();
    playExactNarration(round.clue);
    onGameEvent?.('pattern', 'hint', { level: liveChapterIndex, round: roundIndex, seed: run.seed, item: round.id, hintType: 'clue', hints: 1 });
    playSfx('click');
  };

  const handleAnswer = (choice) => {
    if (!round || solved.current===round) return;
    if (choice !== round.answer) {
      cancelNarration();
      setHadMistake(true);
      setAttempt(choice);
      setAnswerState('wrong');
      onGameEvent?.('pattern', 'answer_wrong', { level: liveChapterIndex, round: roundIndex, seed: run.seed, item: round.id, response: choice, correct: false, firstAttempt: !hadMistake, independent: !hadMistake && !hintUsed });
      playSfx('oops');
      return;
    }
    const isLast = roundIndex === run.rounds.length - 1;
    cancelNarration();
    solved.current=round;
    onGameEvent?.('pattern', 'answer_correct', { level: liveChapterIndex, round: roundIndex, seed: run.seed, item: round.id, response: choice, correct: true, firstAttempt: !hadMistake, independent: !hadMistake && !hintUsed, assisted: hintUsed });
    playSfx('sparkle');
    skipPrompt.current=playExactNarration(round.rule)&&!isLast;
    if (isLast) {
      // This write happens in the same turn as the final correct choice,
      // before the Finish state is rendered.
      const completion = completePatternChapter(playerId, chapter.id, run.rounds.map(({ id }) => id));
      if (completion) {
        if(completion.persisted)saveParade(playerId,null);
        storeProgress(completion);
        setResult({ newlyCompleted: completion.newlyCompleted, persisted: completion.persisted, assisted: assistedCount, finalRule: round.rule, missionIds: run.rounds.map(({ id }) => id) });
        if (completion.newlyCompleted && completion.persisted && !awardShownRef.current) {
          awardShownRef.current = true;
          onCelebrate(`${chapter.title} complete!`, 4, 0, 'pattern', { quiet: true });
        }
      }
      onGameEvent?.('pattern', 'level_complete', { level: liveChapterIndex, round: roundIndex, seed: run.seed, item: round.id, assistedRounds: assistedCount });
      setPhase('finish');
    }else{
      setAttempt(null);
      setRoundIndex(roundIndex+1);
      setAnswerState(null);
      setHadMistake(false);
      setHintUsed(false);
      setHintShown(false);
    }
  };

  const retryChapterSave = () => {
    if (!result || result.persisted) return;
    const completion = completePatternChapter(playerId, chapter.id, result.missionIds);
    if (!completion) return;
    if(completion.persisted)saveParade(playerId,null);
    storeProgress(completion);
    setResult((current) => ({ ...current, newlyCompleted: completion.newlyCompleted, persisted: completion.persisted }));
    if (completion.newlyCompleted && completion.persisted && !awardShownRef.current) {
      awardShownRef.current = true;
      onCelebrate(`${chapter.title} complete!`, 4, 0, 'pattern', { quiet: true });
    }
  };

  const leave = () => {
    cancelNarration();
    onGameEvent?.('pattern', 'leave', { level: run ? liveChapterIndex : selectedChapter, round: roundIndex, seed: run?.seed, item: round?.id });
    onBack?.();
  };

  const openOptions = () => { cancelNarration(); setOptionsOpen(true); };
  const closeOptions = () => setOptionsOpen(false);
  const audioChoice = (label, line) => ({ label, action: () => { closeOptions(); playExactNarration(line); } });
  const isPlaying = phase === 'play' && round;
  const nextChapter = PATTERN_CHAPTERS[liveChapterIndex + 1];
  const exitChoice = { label: littleMode ? 'Back to home' : 'Back to Thinking & Play', action: leave };
  const options = [
    ...(phase === 'intro' ? [
      ...PATTERN_CHAPTERS.map((item, index) => ({
        label: item.title,
        description: progress.completedChapterIds.includes(item.id) ? 'Badge earned. Replay for practice.' : item.subtitle,
        disabled: !isPatternChapterUnlocked(progress, index),
        button: 'Start chapter',
        action: () => startChapter(index),
      })),
      { label: 'How patterns work', description: PATTERN_INTRO_RULE, button: 'Back to Pattern Parade', action: () => { closeOptions(); playExactNarration(PATTERN_INTRO_RULE); } },
    ] : []),
    ...(isPlaying ? [
      {label:'Choose a chapter',action:()=>{closeOptions();setPhase('intro');}},
      { label: 'How patterns work', description: PATTERN_INTRO_RULE, button: 'Back to the pattern', action: () => { closeOptions(); playExactNarration(PATTERN_INTRO_RULE); } },
      ...(soundOn && hasClip(PROMPT) ? [audioChoice('Hear the question', PROMPT)] : []),
      ...(hintShown && soundOn && hasClip(round.clue) ? [audioChoice('Hear the clue', round.clue)] : []),
    ] : []),
    ...(isPlaying&&roundIndex>0&&soundOn&&hasClip(run.rounds[roundIndex-1].rule)?[audioChoice('Hear the rule',run.rounds[roundIndex-1].rule)]:[]),
    ...(phase==='finish'&&soundOn&&hasClip(result?.finalRule)?[audioChoice('Hear the rule',result.finalRule)]:[]),
    ...(phase === 'finish' ? [
      { label: `Replay ${chapter.title}`, action: () => startChapter(selectedChapter, true) },
      { label: 'Choose a chapter', action: () => { closeOptions();setSelectedChapter(Math.min(PATTERN_CHAPTERS.length - 1, progress.unlockedChapterIndex)); setPhase('intro'); } },
    ] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { closeOptions(); onToggleSound?.(); } },
    exitChoice,
  ];

  if (phase === 'intro' && !optionsOpen) {
    return <StudioStart id="pattern" description="Find the rule. Pick what comes next."
      levels={PATTERN_CHAPTERS.map((item, index) => ({
        title: item.title, locked: !isPatternChapterUnlocked(progress, index),
        done: progress.completedChapterIds.includes(item.id),
      }))}
      selected={selectedChapter} onSelect={setSelectedChapter} onOptions={openOptions}
      onPlay={() => startChapter(selectedChapter)} onLaunchGame={littleMode ? null : onLaunchGame} />;
  }

  if(isPlaying&&!optionsOpen){
    const growing=round.kind==='growing',length=round.sequence.length+1;
    const half=Math.ceil(length/2);
    const previous=run.rounds[roundIndex-1];
    return <main className="parade-game" data-board-focus="" data-pattern-round={round.id} data-stop={roundIndex+1}>
      <header>
        <div><p><Steps at={roundIndex+1} of={run.rounds.length} /></p><h1>What comes next?</h1></div>
        <button onClick={openOptions}><Cue kind="options">Options</Cue></button>
      </header>
      <div className="parade-scene">
        <Engine stop={roundIndex}/>
        <div className="pattern-focus-sequence" key={round.id}
          data-kind={round.kind} data-long={length>8} data-showing-clue={hintShown||undefined}
          style={{'--steps':length,'--half':half,'--tight':Math.ceil(length/3)}}>
          {round.sequence.map((value,i)=><div className="pattern-focus-token" key={i}
              data-row-start={i===0?'first':length>8&&i%Math.ceil(length/3)===0?'third':i===half?'half':undefined} style={{'--pattern-step':i}}>
            <PatternShape token={growing?round.token:value} count={growing?value:1}/>
            <b aria-hidden="true">{growing?value:i+1}</b>
            <span aria-hidden="true" className="parade-way">
              <svg viewBox="0 0 32 32"><path d={i?'M5 4 V11 Q5 17 12 17 H26 M17 8 L26 17 L17 26':'M4 16 H26 M17 7 L26 16 L17 25'} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </span>
          </div>)}
          <div ref={dropRef} data-pattern-drop="" className="pattern-focus-token is-missing" aria-label="Missing picture">?</div>
        </div>
      </div>
      <div className="parade-guidance">
        <div role="status">
          {answerState==='wrong'&&<strong className="thinking-focus-retry">Try another picture.</strong>}
          {hintShown?<span className="thinking-focus-clue">{round.clue}</span>:
            answerState!=='wrong'&&previous?<span className="said">✓ Last train {previous.rule}</span>:
            answerState!=='wrong'&&<span className="said">{growing?'Count the shapes in each wagon.':'Follow the wagons from left to right.'}</span>}
        </div>
        {!hintShown&&<button className="thinking-clue-button" onClick={revealHint}><Cue kind="hint">Show a clue</Cue></button>}
      </div>
      <TrainChoices key={round.id} round={round} attempt={attempt} dropRef={dropRef} onAnswer={handleAnswer}/>
    </main>;
  }

  return <div className="focus-game pattern-focused" data-board-focus="">
    <main className="focus-game-body is-menu">
      <header className="focus-game-heading"><h1>Pattern Parade</h1></header>
      {optionsOpen ? <FocusMenu key={phase} choices={options} onBack={closeOptions} /> : <>
        {phase === 'finish' && <>
          <h2 className="text-xl font-black">{result && !result.persisted ? 'Save your chapter' : `${chapter.title} finished!`}</h2>
          <p className="focus-game-message" role={result && !result.persisted ? 'alert' : 'status'}>{result && !result.persisted ? 'Your progress is ready to save. Try again.' : 'You solved all six patterns. Your progress is saved.'}</p>
          {result?.finalRule && <p className="pattern-focus-explanation">{result.finalRule}</p>}
          <div className="focus-game-actions mt-4">
            {result && !result.persisted
              ? <button type="button" className="focus-game-button is-primary" onClick={retryChapterSave}>Retry saving chapter</button>
              : <>
                {nextChapter && isPatternChapterUnlocked(progress, liveChapterIndex + 1) && <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={() => startChapter(liveChapterIndex + 1)}>Next: {nextChapter.title}</button>}
                <button type="button" className="focus-game-button" onClick={openOptions}><Cue kind="options">Options</Cue></button>
                <button type="button" className="focus-game-button" onClick={leave}>Finish</button>
              </>}
          </div>
        </>}
      </>}
    </main>
  </div>;
};

export default function PatternParade(props){
  return <PatternSession key={props.playerId} {...props}/>;
}
