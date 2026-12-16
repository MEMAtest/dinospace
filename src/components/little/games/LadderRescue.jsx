import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import LittleGameShell from '../LittleGameShell.jsx';
import HandHint from '../HandHint.jsx';
import { FireTruck } from '../VehicleArt.jsx';
import { useRoundHint } from '../useRoundHint.js';
import {
  LITTLE_LINES, RESCUE_ANIMALS, rescueDone, rescueFloorPrompt, rescuePrompt,
} from '../../../data/littleGames.js';
import { getOfflineVoiceClip } from '../../../data/offlineVoice.js';
import { pairRoundAttribution } from './pairAttemptAttribution.js';
import { buildLadderMissionTargets } from './rescueMissionLogic.js';

import { rescueVillage } from './rescueVillage.js';
import { towerLayout, floorAt, ladderTip } from './adventureMotion.js';
import './ladderVillage.css';

// Public sprites are intentionally lazy and local to this game. If an image is
// unavailable, the original emoji/SVG scene remains complete and playable.
const Animal = ({ animal, className = '', fixed = false }) => {
  const [failed, setFailed] = useState(false);
  const src = animal?.id ? `/art/rescue-animals-v2/animal-${animal.id}.webp` : '';
  return src && !failed
    ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className={`object-contain ${fixed ? (className || 'h-full w-full') : `h-[85%] w-auto ${className}`}`} draggable={false} />
    : <span className={className} aria-hidden="true">{animal?.emoji || '🐾'}</span>;
};

const LadderTruckArt = ({ className = '', title }) => {
  const [failed, setFailed] = useState(false);
  return !failed
    ? <img src="/art/rescue-animals-v2/ladder-truck.webp" alt={title || ''} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`object-contain ${className}`} draggable={false} />
    : <FireTruck className={className} title={title} showLadder={false} />;
};

function Tower({layout, tip}) {
  const canvas = useRef(null);
  const village = useRef(null);
  useLayoutEffect(() => {
    const el = canvas.current;
    const fallback = () => { delete el.dataset.ready; };
    try {
      village.current = rescueVillage(el,layout,'#ffb665');
      el.dataset.ready = 'true';
    } catch { fallback(); }
    el.addEventListener('webglcontextlost',fallback);
    return () => {
      el.removeEventListener('webglcontextlost',fallback);
      village.current?.dispose();
      village.current = null;
    };
  },[layout]);
  useLayoutEffect(() => { village.current?.aim(tip); },[layout,tip]);
  const {x,bottom,w,h,truck,truckX,truckY,nozzle}=layout;
  return <>
    <canvas className="absolute inset-0 h-full w-full" ref={canvas} data-ladder-village="" aria-hidden="true"/>
    <div className="tower-fallback" aria-hidden="true">
      <div style={{left:x-w/2,top:bottom-h,width:w,height:h}}/>
      <div style={{left:truckX-truck/2,bottom:layout.height-truckY,width:truck}}><LadderTruckArt className="w-full"/></div>
      <svg width="100%" height="100%"><line x1={nozzle.x} y1={nozzle.y} x2={tip.x} y2={tip.y} stroke="#ffcc42" strokeWidth="12" /></svg>
    </div>
  </>;
}

const LadderRound = ({ paused, animals, targetFloor, byFloorNumber, complete, mistake, speak, cancelNarration, playSfx, firstRound }) => {
  const [wrongFloor, setWrongFloor] = useState(null);
  const [ladder, setLadder] = useState(0);
  const [rescued, setRescued] = useState(false);
  const [rescueStarted, setRescueStarted] = useState(false);
  const [feedback, setFeedback] = useState('');
  const windowRefs = useRef({});
  const timersRef = useRef(new Set());
  const rafRef = useRef(null);
  const rescueStartedRef = useRef(false);
  const mountedRef = useRef(true);
  const wrongAttemptsRef = useRef(0);
  const hintExposedRef = useRef(false);
  const hint = useRoundHint({ demo: firstRound });
  const target = animals[targetFloor - 1];
  const prompt = byFloorNumber ? rescueFloorPrompt(targetFloor) : rescuePrompt(target);
  const board = useRef(null);
  const [layout, setLayout] = useState(null);
  const [drag, setDrag] = useState(null);
  const pointer = useRef(null);
  const cancelDrag = useCallback(() => {
    pointer.current = null;
    setDrag(null);
  }, []);
  useLayoutEffect(() => {
    const el = board.current;
    const resize = () => {
      const {width,height} = el.getBoundingClientRect();
      if (!width || !height) return;
      cancelDrag();
      setLayout(prev => prev?.width===width && prev?.height===height ? prev : towerLayout(width,height,animals.length));
    };
    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(el);
    window.addEventListener('blur', cancelDrag);
    return () => {
      observer.disconnect();
      window.removeEventListener('blur',cancelDrag);
    };
  },[animals.length,cancelDrag]);
  const localPoint = event => {
    const {left,top} = board.current.getBoundingClientRect();
    return {x:event.clientX-left,y:event.clientY-top};
  };

  const schedule = useCallback((callback, delay) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      if (mountedRef.current) callback();
    }, delay);
    timersRef.current.add(timer);
    return timer;
  }, []);
  const clearScheduled = useCallback((timer) => {
    if (timer == null) return;
    clearTimeout(timer);
    timersRef.current.delete(timer);
  }, []);
  const introTimerRef = useRef(null);
  const wrongReplayTimerRef = useRef(null);
  const wrongResetTimerRef = useRef(null);
  const completionTimerRef = useRef(null);
  const successSpeechTimerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    if (firstRound) {
      cancelNarration?.();
      speak?.(LITTLE_LINES.ladderIntro);
      introTimerRef.current = schedule(() => {
        if (!rescueStartedRef.current) speak?.(prompt);
      }, 3200);
    } else {
      cancelNarration?.();
      speak?.(prompt);
    }
    const activeTimers = timersRef.current;
    return () => {
      mountedRef.current = false;
      for (const timer of activeTimers) clearTimeout(timer);
      activeTimers.clear();
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [cancelNarration, firstRound, prompt, schedule, speak]);

  const raiseLadder = useCallback((from) => {
    const startedAt = performance.now();
    const step = (now) => {
      if (!mountedRef.current || !rescueStartedRef.current) return;
      const elapsed = now - startedAt;
      const outward = from ? 1 : Math.min(1,elapsed/1000);
      const home = Math.max(0,Math.min(1,(elapsed-1150)/950));
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setLadder(reduced ? (home > .5 ? 0 : 1) : (1-(1-outward)**3)*(1-home*home*(3-2*home)));
      if (home < 1) rafRef.current = requestAnimationFrame(step);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const tapFloor = useCallback((floor, fromDrag = false) => {
    if (rescueStartedRef.current) return;
    clearScheduled(introTimerRef.current);
    hint.touch();
    if (floor !== targetFloor) {
      wrongAttemptsRef.current += 1;
      mistake?.();
      hint.mistake();
      clearScheduled(wrongReplayTimerRef.current);
      clearScheduled(wrongResetTimerRef.current);
      cancelNarration?.();
      playSfx?.('oops');
      setWrongFloor(floor);
      setFeedback(byFloorNumber
        ? `Floor ${floor}. Try again!`
        : `That’s the ${animals[floor-1].name}. Try again!`);
      speak?.(LITTLE_LINES.ladderWrong);
      wrongResetTimerRef.current = schedule(() => setWrongFloor(null), 450);
      wrongReplayTimerRef.current = schedule(() => {
        if (!rescueStartedRef.current) speak?.(prompt);
      }, 1450);
      return;
    }

    // Lock synchronously before any state update or animation frame can run.
    rescueStartedRef.current = true;
    setRescueStarted(true);
    clearScheduled(introTimerRef.current);
    clearScheduled(wrongReplayTimerRef.current);
    clearScheduled(wrongResetTimerRef.current);
    setWrongFloor(null);
    setFeedback(`Here comes the ${target.name}!`);
    cancelNarration?.();
    hint.touch();
    playSfx?.('whoosh');
    if(fromDrag)setLadder(1);
    raiseLadder(fromDrag);
    successSpeechTimerRef.current = schedule(() => {
      if (!mountedRef.current || !rescueStartedRef.current) return;
      setRescued(true);
      playSfx?.('pop');
      speak?.(rescueDone(target));
    }, 1100);
    completionTimerRef.current = schedule(() => {
      if (!mountedRef.current || !rescueStartedRef.current) return;
      complete?.({
        praise: false,
        delay: 0,
        art: <div className="relative mx-auto max-w-xs"><LadderTruckArt className="w-full" /><Animal animal={target} fixed className="absolute -top-8 right-10 h-20 w-20" /></div>,
        review: (
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-orange-200 bg-orange-50 p-3 text-orange-950">
            <p className="text-lg font-black">You rescued the {target.name} from floor {targetFloor}.</p>
            <p className="mt-1 font-bold">You matched the clue to the right window.</p>
          </div>
        ),
        ...pairRoundAttribution({ mistakes: wrongAttemptsRef.current, hintExposed: hintExposedRef.current }),
      });
    }, 2300);
  }, [animals, byFloorNumber, cancelNarration, clearScheduled, complete, hint, mistake, playSfx, prompt, raiseLadder, schedule, speak, target, targetFloor]);

  const resting = layout && { x:layout.nozzle.x+layout.truck*.17, y:layout.nozzle.y-layout.truck*.22 };
  const tip = layout && (rescueStarted ? ladderTip(layout,targetFloor,ladder) : drag || resting);
  const hover = layout && floorAt(layout,drag);
  return (
    <div ref={board} data-ladder-board="" data-rescue-stage={rescued?'safe':rescueStarted?'climbing':'choosing'} className="ladder-village">
      <button type="button" onClick={()=>{
        if(rescueStartedRef.current)return;
        clearScheduled(introTimerRef.current);
        cancelNarration?.();
        speak?.(prompt);
      }} className="ladder-focus-prompt" aria-label={`Hear again: ${prompt}`} disabled={rescueStarted}>
        <span aria-hidden="true">🔊</span>
        {byFloorNumber ? <>Tap floor <strong>{targetFloor}</strong></> :
          <>Find the {target.name} <Animal animal={target} fixed className="tower-clue"/></>}
      </button>
      {layout && <>
        <Tower layout={layout} tip={tip}/>
        {animals.map((animal,index)=>{
          const floor=index+1;
          const {x,y}=layout.windows[index];
          return <button type="button" key={animal.id}
            className={`tower-floor ${wrongFloor===floor?'animate-shake':''}`}
            data-highlight={hover===floor || (hint.strongHint && floor===targetFloor)}
            ref={el=>{windowRefs.current[floor]=el;}}
            onClick={()=>tapFloor(floor)} disabled={rescueStarted}
            style={{left:layout.x-layout.w*.425,top:y-layout.step*.475,width:layout.w*.85,height:layout.step*.95}}
            aria-label={byFloorNumber?`Floor ${floor}`:`Floor ${floor}, the ${animal.name}`}>
            <span className="ladder-floor-number" style={{fontSize:Math.min(44,layout.w*.135,layout.step*.42)}}>{floor}</span>
            <span className="tower-pet" style={{left:x-layout.x+layout.w*.425,width:layout.size}}>
              {!(rescued && floor===targetFloor) && <Animal animal={animal} fixed/>}
            </span>
          </button>;
        })}
        <div data-ladder-handle="" aria-hidden="true" className="tower-handle"
          style={{left:layout.truckX-layout.truck/2,top:resting.y-30,width:layout.truck,height:layout.truckY-resting.y+30}}
          onPointerDown={e=>{
            if(paused || rescueStartedRef.current || pointer.current!==null || !e.isPrimary || e.button!==0)return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current=e.pointerId;
            hint.touch();
          }}
          onPointerMove={e=>{if(pointer.current===e.pointerId && !paused)setDrag(localPoint(e));}}
          onPointerUp={e=>{
            if(pointer.current!==e.pointerId)return;
            const floor=floorAt(layout,localPoint(e));
            cancelDrag();
            if(floor && !paused)tapFloor(floor,true);
          }}
          onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}>
          {!drag && !rescueStarted && <span style={{left:resting.x-layout.truckX+layout.truck/2}}>↗</span>}
        </div>
        {rescued && <div className="tower-passenger" aria-hidden="true" style={{left:tip.x,top:tip.y,width:Math.min(layout.truck*.38,layout.size)}}><Animal animal={target} fixed/></div>}
        <div className="tower-message" role={feedback && !rescueStarted?'alert':'status'}>
          {feedback || (drag ? 'Let go at the window' : 'Drag the ladder or tap a window')}
        </div>
      </>}
      <HandHint
        show={hint.showHint && !rescueStarted}
        onShown={() => { hintExposedRef.current = true; }}
        from={() => windowRefs.current[targetFloor]}
        mode="tap"
      />
    </div>
  );
};

const LadderRun = ({ paused, config, round, complete, mistake, speak, cancelNarration, playSfx, firstRound, playOrdinal, playId }) => {
  const missions = useMemo(
    () => buildLadderMissionTargets(RESCUE_ANIMALS, config.floors, config.rounds, playOrdinal),
    [config.floors, config.rounds, playOrdinal],
  );
  const mission = missions[round];
  if (!mission) return null;
  return (
    <LadderRound
      key={`${playId}-${round}`}
      paused={paused}
      animals={mission.animals}
      targetFloor={mission.targetFloor}
      byFloorNumber={Boolean(config.numbers) && round % 2 === 1}
      complete={complete}
      mistake={mistake}
      speak={speak}
      cancelNarration={cancelNarration}
      playSfx={playSfx}
      firstRound={firstRound}
    />
  );
};

const LadderRescue = (props) => {
  const { speak, playSfx, soundOn, cancelNarration, onToggleSound } = props;
  const speechRef = useRef({ speak, soundOn, cancelNarration });
  useEffect(() => { speechRef.current = { speak, soundOn, cancelNarration }; }, [cancelNarration, soundOn, speak]);
  const speakPackaged = useCallback((text) => {
    const current = speechRef.current;
    if (current.soundOn === false || !getOfflineVoiceClip(text, 'en-US')) return false;
    current.speak?.(text, { premium: false, segments: [text] });
    return true;
  }, []);
  const toggleSound = useCallback(() => {
    speechRef.current.cancelNarration?.();
    onToggleSound?.();
  }, [onToggleSound]);

  return (
    <LittleGameShell
      {...props}
      gameId="ladder"
      title="Ladder Rescue"
      pairSafeProgress
      compactStart
      compactDone
      focusedControls
      visibleBack
      playFullBleed
      relatedGame={{id: 'firerescue', title: 'Fire Truck Rescue'}}
      manualNext
      manualNextPrompt="Next rescue"
      manualNextReviewLabel="Ladder rescue review"
      intro={LITTLE_LINES.ladderIntro}
      background="from-red-400 via-rose-300 to-sky-200"
      backgroundArtName="fire-house"
      speak={speakPackaged}
      onToggleSound={toggleSound}
      startArt={<div className="relative mx-auto h-full w-full max-w-sm"><LadderTruckArt className="h-full w-full object-contain" title="Fire truck" /><span className="absolute right-6 top-0 h-16 w-16" aria-hidden="true"><Animal animal={RESCUE_ANIMALS[0]} fixed /></span></div>}
      renderUnlock={(config) => (
        <div className="grid h-full w-full place-items-center rounded-xl bg-orange-200 text-3xl font-black text-slate-800">
          {config.unlock === 'numbers' ? '1 2 3' : `${config.floors} 🏢`}
        </div>
      )}
    >
      {({ paused, round, complete, mistake, playId, playOrdinal, config, firstRound }) => (
        <LadderRun
          paused={paused}
          round={round}
          complete={complete}
          mistake={mistake}
          playId={playId}
          playOrdinal={playOrdinal}
          config={config}
          firstRound={firstRound}
          speak={speakPackaged}
          cancelNarration={cancelNarration}
          playSfx={playSfx}
        />
      )}
    </LittleGameShell>
  );
};

export default LadderRescue;
