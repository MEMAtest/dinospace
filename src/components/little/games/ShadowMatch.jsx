import Cue from '../../shared/Cue.jsx';
import {newShadows} from '../../../data/matchingSession.js';
import MissionFlow from '../../games/MissionFlow.jsx';
import './shadowPlay.css';
import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import LittleGameShell from '../LittleGameShell.jsx';
import DragItem from '../DragItem.jsx';
import HandHint from '../HandHint.jsx';
import Dino from '../ShadowDino.jsx';
import { useRoundHint } from '../useRoundHint.js';
import { pointInRect } from '../littleKit.js';
import { LITTLE_LINES } from '../../../data/littleGames.js';
import { SHADOW_DINO_KINDS, SHADOW_DINO_NAMES, SHADOW_FACTS, SHADOW_FEATURES, shadowSpokenLine } from '../../../data/shadowMatchProgression.js';

const ShadowRound = ({ target, shadows, last, paused, mirror, similar, complete, mistake, speak, playSfx, firstRound, onTarget }) => {
  const count = shadows.length;
  const [matched, setMatched] = useState(false);
  const [missed,setMissed]=useState(null);
  const [wrong, setWrong] = useState(null);
  const [manualHint, setManualHint] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [usedTurn, setUsedTurn] = useState(false);
  const shadowRefs = useRef({});
  const dinoRef = useRef(null);
  const wrongTimer = useRef(null);
  const hint = useRoundHint({ demo: firstRound && !similar });
  const sayCreature = () => speak?.(shadowSpokenLine(target), { segments: [shadowSpokenLine(target)] });

  useEffect(() => { onTarget(target); }, [onTarget, target]);
  useEffect(() => () => clearTimeout(wrongTimer.current), []);
  useEffect(() => {
    const line = firstRound && !similar ? LITTLE_LINES.shadowIntro : shadowSpokenLine(target);
    speak?.(line, { segments: [line] });
  }, [firstRound, similar, speak, target]);

  const choose = (kind) => {
    if (matched) return false;
    hint.touch();
    if (kind !== target) {
      playSfx?.('oops');
      setWrong(kind);setMissed(kind);
      speak?.(LITTLE_LINES.shadowWrong, { segments: [LITTLE_LINES.shadowWrong] });
      hint.mistake();
      mistake();
      clearTimeout(wrongTimer.current);
      wrongTimer.current = setTimeout(() => setWrong(null), 450);
      return false;
    }
    setMatched(true);
    playSfx?.('roar');
    sayCreature();
    return true;
  };
  const [replays,setReplays] = useState(0);
  const assisted = manualHint || usedTurn || hint.strongHint;
  const next = () => complete({ praise: false, delay: 0, firstAttempt: hint.mistakes === 0 && !assisted, independent: hint.mistakes === 0 && !assisted, hints: assisted || hint.strongHint ? 1 : 0, art: <Dino kind={target} className="mx-auto w-4/5" />, review: <div className="rounded-2xl bg-sky-50 p-3 text-left"><h3 className="font-black text-indigo-950">{SHADOW_DINO_NAMES[target]}</h3><p className="mt-1 text-sm font-bold text-indigo-950">{SHADOW_FACTS[target]}</p><button type="button" onClick={sayCreature} className="mt-2 min-h-12 rounded-full bg-white px-4 font-black text-sky-950"><Cue kind="hear">Hear the fact again</Cue></button></div> });
  const shadowAt = point => shadows.find(kind => pointInRect(point, shadowRefs.current[kind]?.getBoundingClientRect(), 0));

  return (
    <div data-shadow-board data-solved={matched}>
      <h2 className="shadow-goal">{matched ? 'A perfect fit!' : 'Find my shadow'}</h2>
      <div className="shadow-habitat" ref={dinoRef} data-shadow-pieces>
        <DragItem label={SHADOW_DINO_NAMES[target]+' — drag to its shadow'} data={{creature:target}}
          onPickUp={hint.touch} onTap={sayCreature} onDrop={point=>{const kind=shadowAt(point);return kind?choose(kind):false}}>
          <Dino kind={target} flip={flipped} className="pointer-events-none"/>
        </DragItem>
        <strong>{SHADOW_DINO_NAMES[target]}</strong>
      </div>
      <p className="shadow-instruction" role="status" data-shadow-cue={missed?'retry':manualHint?'clue':'look'}>
        <span className={matched||manualHint||missed||mirror?undefined:'said'}>{matched ? SHADOW_FACTS[target] : manualHint ? 'Try the golden outline.' :
          (missed?'Try again. ':mirror?'Look the other way! ':'Tap or drag. ')+SHADOW_FEATURES[target]}</span>
      </p>
      <div data-shadow-pieces className="shadow-choices" data-count={count}>
        {shadows.map((kind,index)=><button key={kind} type="button" ref={el=>{shadowRefs.current[kind]=el}}
          data-kind={kind} disabled={matched} onClick={()=>choose(kind)} aria-label={'Shadow option '+(index+1)}
          data-state={matched && kind===target?'won':wrong===kind?'wrong':kind===target&&(manualHint||hint.strongHint)?'hint':''}>
          <Dino kind={kind} silhouette={!matched||kind!==target} flip={mirror} className="pointer-events-none"/>
        </button>)}
      </div>
      <div className="shadow-actions">
        {!matched ? <>
          {mirror && <button type="button" aria-pressed={flipped} onClick={() => { setFlipped(value => !value); setUsedTurn(true); hint.touch(); }} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-white bg-white/80 px-4 font-black text-indigo-950 aria-pressed:bg-indigo-800 aria-pressed:text-white">
            <RotateCcw size={20} aria-hidden="true" /> Turn picture
          </button>}
          <button type="button" aria-pressed={manualHint} onClick={() => { setManualHint(true); hint.touch(); }} className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-white bg-white/80 px-4 font-black text-indigo-950">
            <Cue kind="hint">Show me a clue</Cue>
          </button>
        </> : <>
          <button type="button" onClick={()=>{setReplays(n=>n+1);sayCreature()}}><Cue kind="hear">Hear again</Cue></button>
          <MissionFlow key={replays} locked={!paused} last={last} next={next} speechDone delay={replays ? 7000 : 3200}/>
          <button type="button" className="shadow-next" onClick={next}>Next match →</button>
        </>}
      </div>
      <HandHint show={(hint.showHint && (!similar || hint.mistakes >= 2) || manualHint) && !matched && !paused}
        from={()=>dinoRef.current?.querySelector('button')} to={()=>shadowRefs.current[target]} mode="drag"/>
    </div>
  );
};

const ShadowRun = ({config,previous,round,shadowDraft,rememberShadow,...props})=>{
  const [boards]=useState(()=>shadowDraft?.boards ?? newShadows(config,previous));
  const {target,choices}=boards[round];
  const remember=()=>rememberShadow({boards,round,kinds:config.kinds});
  useEffect(()=>{remember()});
  return <ShadowRound key={round} {...props} target={target} shadows={choices}
    mistake={()=>{props.mistake();remember()}} last={round===boards.length-1}
    mirror={Boolean(config.mirror)} similar={Boolean(config.similar)} firstRound={round===0}/>;
};

const ShadowMatch = props => {
  const previousRef = useRef(null);
  return <LittleGameShell {...props} gameId="shadowmatch" title="Shadow Match" intro={LITTLE_LINES.shadowIntro} background="from-violet-400 via-indigo-300 to-sky-200" pairSafeProgress compactStart compactDone focusedControls visibleBack={!props.bigKid} startArt={<div className="flex items-center justify-center gap-2"><Dino kind="trike" className="w-1/2" /><Dino kind="trike" silhouette className="w-1/2 opacity-80" /></div>} renderUnlock={config => config.unlock === 'dino' ? <Dino kind={SHADOW_DINO_KINDS[config.kinds - 1]} className="h-full w-full" /> : null}>
    {({ round, complete, mistake, playId, config, shadowDraft, rememberShadow, paused }) => <ShadowRun shadowDraft={shadowDraft} rememberShadow={rememberShadow} paused={paused} key={`${playId}-${config.kinds}`} config={config} previous={previousRef.current} round={round} complete={complete} mistake={mistake} speak={props.speak} playSfx={props.playSfx} onTarget={kind => { previousRef.current = kind; }} />}
  </LittleGameShell>;
};
export default ShadowMatch;
