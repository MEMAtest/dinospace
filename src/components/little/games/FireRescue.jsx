import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import LittleGameShell from '../LittleGameShell.jsx';
import HandHint from '../HandHint.jsx';
import { Check, Droplets } from 'lucide-react';
import { rescueVillage } from './rescueVillage.js';
import { rescueLayout, sprayTarget } from './rescueLayout.js';
import './fireRescue.css';
import { artUrl } from '../littleArt.js';
import { useRoundHint } from '../useRoundHint.js';
import { LITTLE_LINES } from '../../../data/littleGames.js';
import { getOfflineVoiceClip } from '../../../data/offlineVoice.js';
import { pairRoundAttribution } from './pairAttemptAttribution.js';
import { bindRescuePauseCancellation, buildFireMissionTargets, exactRescueSegments } from './rescueMissionLogic.js';

const FIRE_SPOTS = Array.from({length:6}, (_,slot)=>({slot}));
const HOUSE_COLOURS = ['#fca5a5', '#fde68a', '#bfdbfe', '#c4b5fd', '#bbf7d0'];
const SPRAY_MS = 1200;
const EMPTY_AIM_GUIDANCE_MS = 650;
const RESCUE_TRUCK = artUrl('rescue-firetruck');
const RESCUE_FLAME = artUrl('rescue-flame');

const RescueTruck = ({ className = '' }) => <img src={RESCUE_TRUCK} alt="Fire truck" className={`object-contain ${className}`} draggable={false} />;
const RescueFlame = ({ className = '', style }) => <img src={RESCUE_FLAME} fetchPriority="high" alt="" className={`object-contain ${className}`} style={style} draggable={false} />;

function Village({layout, colour, aim, destination}) {
  const ref = useRef(null);
  const village = useRef(null);
  const [fallback, setFallback] = useState(false);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const lose = () => setFallback(true);
    try {
      village.current = rescueVillage(canvas, layout, colour);
      canvas.dataset.ready = 'true';
    } catch { lose(); }
    canvas.addEventListener('webglcontextlost', lose);
    return () => {
      canvas.removeEventListener('webglcontextlost', lose);
      village.current?.dispose();
      village.current = null;
    };
  }, [layout, colour]);
  useLayoutEffect(() => {
    village.current?.aim(aim || destination || layout.windows[0]);
  }, [aim, destination, layout]);
  return <>
    <canvas className="absolute inset-0 h-full w-full" aria-hidden="true" ref={ref} data-rescue-village="" hidden={fallback}/>
    {fallback && <>
      <div className="rescue-house" style={{background:colour,width:layout.w,height:layout.h-layout.roof,left:layout.x-layout.w/2,top:layout.bottom-layout.h+layout.roof}}/>
      {layout.windows.map(({x,y},i)=><div key={i} className="rescue-window" style={{left:x,top:y,width:layout.size}}/>)}
      <div className="absolute" style={{width:layout.truck,left:layout.truckX-layout.truck/2,bottom:layout.height-layout.truckY}}><RescueTruck className="w-full"/></div>
    </>}
  </>;
}

function Water({layout, aim}) {
  const {nozzle,truck}=layout;
  const dx=aim.x-nozzle.x, dy=aim.y-nozzle.y;
  const length=Math.hypot(dx,dy);
  const offset=Math.min(.2*truck, length)/Math.max(length,1);
  const x=nozzle.x+dx*offset, y=nozzle.y+dy*offset;
  const arc=Math.min(length*.17,layout.height*.09);
  const d=`M${x} ${y} Q${(x+aim.x)/2} ${(y+aim.y)/2-arc} ${aim.x} ${aim.y}`;
  const r=Math.max(6,layout.size*.105);
  return <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
    <path d={d} stroke="#126fbe" strokeWidth={r*1.72} strokeLinecap="round" fill="none"/>
    <path d={d} stroke="#58eaff" strokeWidth={r*1.32} strokeLinecap="round" fill="none"/>
    <path d={d} stroke="white" strokeWidth={r*.54} strokeLinecap="round" strokeDasharray="16 12" fill="none" className="rescue-rush"/>
    <circle cx={aim.x} cy={aim.y} r={r*1.35} fill="#c1f7ff" stroke="white" strokeWidth="2"/>
    {Array.from({length:8},(_,i)=><g key={i} transform={`translate(${aim.x} ${aim.y}) rotate(${i*45})`}>
      <ellipse cy={r*2.1} rx={r*.32} ry={r*.61} fill={i%2?'#78eaff':'white'} className="rescue-drop" style={{animationDelay:i%2?'-.22s':'0s'}}/>
    </g>)}
  </svg>;
}

const FireRound = ({ count, targetSpots, houseColour, complete, speak, playSfx, firstRound, paused, focusFirstTarget }) => {
  const hint = useRoundHint({ demo: firstRound });
  const [initialFires] = useState(() => targetSpots.map((spot, id) => ({ ...spot, id, health: 1 })));
  const [fires, setFires] = useState(initialFires);
  // The RAF loop owns the current health values; React state is its render mirror.
  const firesRef = useRef(initialFires);
  const [aim, setAim] = useState(null);
  const [guidance, setGuidance] = useState('Hold the water on a flame to put it out.');
  const sceneRef = useRef(null);
  const [layout,setLayout] = useState(null);
  const aimRef = useRef(null);
  const inputRef = useRef(null);
  const finishedKeyboardTargetRef = useRef(null);
  const focusReviewRef = useRef(false);
  const emptyAimSinceRef = useRef(null);
  const outCountRef = useRef(0);
  const hintExposedRef = useRef(false);
  const emptyAimGuidanceRef = useRef(false);
  const completedRef = useRef(false);
  const latest = useRef({ complete, speak, playSfx });
  useEffect(() => { latest.current = { complete, speak, playSfx }; });

  const allOut = fires.length > 0 && fires.every((fire) => fire.health <= 0);
  const firesLeft = fires.filter((fire) => fire.health > 0).length;

  const spraying = Boolean(aim);
  const stopSpray = useCallback(() => {
    inputRef.current = null;
    emptyAimSinceRef.current = null;
    aimRef.current = null;
    setAim(null);
  }, []);

  useLayoutEffect(() => {
    const scene=sceneRef.current;
    const resize=()=>{
      const {width,height}=scene.getBoundingClientRect();
      if(!width || !height)return;
      stopSpray();
      setLayout(prev=>prev?.width===width && prev?.height===height?prev:rescueLayout(width,height));
    };
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(scene);
    return ()=>observer.disconnect();
  },[stopSpray]);

  const exposeGuidance = useCallback(() => {
    if (emptyAimGuidanceRef.current) return;
    emptyAimGuidanceRef.current = true;
    hintExposedRef.current = true;
  }, []);

  useEffect(() => {
    speak?.(firstRound ? LITTLE_LINES.fireIntro : LITTLE_LINES.fireStart);
  }, [firstRound, speak]);

  useEffect(() => {
    const unbind = bindRescuePauseCancellation(document, window, stopSpray);
    return () => { unbind(); stopSpray(); };
  }, [stopSpray]);

  useEffect(() => {
    if (paused) {
      // Discard the held input before the menu can close.
      inputRef.current=null;
      aimRef.current=null;
      const clear=requestAnimationFrame(stopSpray);
      return ()=>cancelAnimationFrame(clear);
    }
  }, [paused, stopSpray]);

  useEffect(() => {
    if (focusFirstTarget && layout) sceneRef.current?.querySelector('[data-fire-keyboard-target]')?.focus();
  }, [focusFirstTarget,layout]);

  useEffect(() => {
    if (finishedKeyboardTargetRef.current == null) return;
    finishedKeyboardTargetRef.current = null;
    // The extinguished button has been removed. Keep keyboard play in the
    // scene unless the user deliberately moved focus outside it.
    if (document.activeElement !== document.body && !sceneRef.current?.contains(document.activeElement)) return;
    const nextTarget = sceneRef.current?.querySelector('[data-fire-keyboard-target]');
    if (nextTarget) nextTarget.focus();
    else focusReviewRef.current = true;
  }, [fires, stopSpray]);

  useEffect(() => {
    if (!allOut || completedRef.current) return undefined;
    const timer = setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      latest.current.speak?.(`${count} ${LITTLE_LINES.fireDone}`, {
        premium: false,
        segments: [String(count), LITTLE_LINES.fireDone],
      });
      latest.current.complete({
        praise: false,
        delay: 1800,
        focusNext: focusReviewRef.current,
        art: <RescueTruck className="mx-auto w-full max-w-xs" />,
        ...pairRoundAttribution({ mistakes: hint.mistakes, hintExposed: hintExposedRef.current }),
        review: (
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-orange-200 bg-orange-50 p-3 text-orange-950">
            <p className="text-lg font-black">{count === 1 ? 'You put out the fire!' : `You put out all ${count} fires!`}</p>
            <p className="mt-1 font-bold">You held the water on each flame until it went out.</p>
          </div>
        ),
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [allOut, count, hint.mistakes]);

  useEffect(() => {
    if (!layout || !spraying || paused || allOut) return;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      // A suspended tab must not count its entire hidden interval as spray.
      const dt = Math.min(50, Math.max(0, now - last));
      last = now;
      const target = aimRef.current;
      if (inputRef.current && target) {
        const hit = sprayTarget(layout,firesRef.current,target);

        const next = firesRef.current.map((fire) => {
          if (fire.id !== hit) return fire;
          const health = Math.max(0, fire.health - dt / SPRAY_MS);
          if (health === 0) {
            if (inputRef.current.type === 'keyboard' && inputRef.current.fireId === fire.id) {
              finishedKeyboardTargetRef.current = fire.id;
            }
            outCountRef.current += 1;
            latest.current.playSfx?.('splash');
            if (outCountRef.current < count) latest.current.speak?.(String(outCountRef.current));
          }
          return { ...fire, health };
        });
        if (hit !== null) {
          emptyAimSinceRef.current = null;
          setGuidance('Keep holding!');
          firesRef.current = next;
          setFires(next);
          if(finishedKeyboardTargetRef.current !== null || outCountRef.current === count) stopSpray();
        } else {
          if (emptyAimSinceRef.current == null) emptyAimSinceRef.current = now;
          if (now - emptyAimSinceRef.current >= EMPTY_AIM_GUIDANCE_MS) {
            exposeGuidance();
            setGuidance('Move the water to a flame!');
          } else setGuidance('Aim at a flame.');
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [count, exposeGuidance, layout, spraying, paused, allOut, stopSpray]);

  const toScene = (event) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    if (!rect?.width || !rect?.height) return null;
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const beginSpray = (point, input) => {
    setGuidance('Aim at a flame.');
    inputRef.current = input;
    hint.touch();
    aimRef.current = point;
    setAim(point);
    playSfx?.('swish');
  };

  const startPointerSpray = (event) => {
    if (!layout || paused || allOut || inputRef.current || (event.button != null && event.button !== 0)) return;
    const point = toScene(event);
    if (!point) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    beginSpray(point, { type: 'pointer', pointerId: event.pointerId });
  };

  const ownsPointer = (event) => inputRef.current?.type === 'pointer' && inputRef.current.pointerId === event.pointerId;

  const moveSpray = (event) => {
    if (!ownsPointer(event)) return;
    const point = toScene(event);
    if (!point || point.x < 0 || point.x > layout.width || point.y < 0 || point.y > layout.height) return stopSpray();
    aimRef.current = point;
    setAim(point);
  };

  const stopPointerSpray = (event) => {
    if (ownsPointer(event)) stopSpray();
  };

  const startKeyboardSpray = (event, fire) => {
    if (![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (paused || allOut || inputRef.current || event.repeat) return;
    beginSpray(layout.windows[fire.slot], { type: 'keyboard', key: event.key, fireId: fire.id });
  };

  const stopKeyboardSpray = (event, fire) => {
    if (![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (inputRef.current?.type === 'keyboard' && inputRef.current.fireId === fire.id && inputRef.current.key === event.key) stopSpray();
  };

  return (
    <div className="rescue-stage">
      <div
        ref={sceneRef}
        onPointerDown={startPointerSpray}
        onPointerMove={moveSpray}
        onPointerLeave={stopPointerSpray}
        onPointerUp={stopPointerSpray}
        onPointerCancel={stopPointerSpray}
        onLostPointerCapture={stopPointerSpray}
        onContextMenu={(event) => event.preventDefault()}
        role="application"
        aria-label="Hold and aim water at the flames. Keyboard users can focus a flame and hold Space or Enter."
        className="rescue-town"
      >
        <p className="fire-focus-count" data-all-out={allOut || undefined} role="status"><strong data-fires-left>{firesLeft}</strong> {firesLeft === 1 ? 'fire' : 'fires'} left</p>
        <div role="status" aria-live="polite" className="pointer-events-none fire-focus-guidance" data-spraying={aim ? true : undefined}>
          <Droplets aria-hidden="true"/>
          {allOut ? 'The house is safe!' : aim ? guidance : 'Hold a flame to spray!'}
        </div>
        {layout && <>
          <Village layout={layout} colour={houseColour} aim={aim} destination={layout.windows[fires.find(f=>f.health>0)?.slot]}/>
          {fires.map(fire=>{
            const {x,y}=layout.windows[fire.slot];
            return <div key={fire.id} data-fire={fire.health>0?'burning':'out'} className="rescue-spot" style={{left:x,top:y,width:layout.size}}>
              {fire.health>0
                ? <RescueFlame className="rescue-flame" style={{ transform: `scale(${0.32+fire.health*.68})` }}/>
                : <Check className="rescue-check" strokeWidth={4} aria-hidden="true"/>}
              <div className="rescue-meter" role="progressbar" aria-label={`Fire ${fire.id + 1} spray progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((1 - fire.health) * 100)}>
                <div style={{width:`${(1-fire.health)*100}%`}}/>
              </div>
            </div>;
          })}
          {fires.filter(f=>f.health>0).map(fire=>{
            const {x,y}=layout.windows[fire.slot];
            return <button key={fire.id} type="button" data-fire-keyboard-target=""
              aria-label={`Hold Space or Enter to spray fire ${fire.id+1}`}
              onKeyDown={event=>startKeyboardSpray(event,fire)}
              onKeyUp={event=>stopKeyboardSpray(event,fire)}
              onBlur={()=>{if(inputRef.current?.type==='keyboard')stopSpray();}}
              className="rescue-target" style={{left:x,top:y,width:Math.max(44,layout.size)}}/>;
          })}
          {aim && <Water layout={layout} aim={aim}/>}
        </>}
      </div>
      <HandHint
        show={Boolean(layout) && hint.showHint && !paused && !allOut}
        onShown={() => { hintExposedRef.current = true; }}
        from={() => sceneRef.current?.querySelector('[data-fire="burning"]')}
        mode="hold"
      />
    </div>
  );
};

const FireRescue = (props) => {
  const { speak, playSfx, soundOn } = props;
  const speechRef = useRef({ speak, soundOn });
  useEffect(() => { speechRef.current = { speak, soundOn }; }, [soundOn, speak]);
  const speakPackaged = useCallback((text, options = {}) => {
    const current = speechRef.current;
    const segments = exactRescueSegments(text, options, (segment) => Boolean(getOfflineVoiceClip(segment)));
    if (current.soundOn === false || !segments) return;
    current.speak?.(text, { ...options, premium: false, segments });
  }, []);

  return (
    <LittleGameShell
      {...props}
      gameId="firerescue"
      title="Fire Truck Rescue"
      pairSafeProgress
      compactStart
      compactDone
      focusedControls
      visibleBack
      manualNext
      manualNextPrompt="Ready for the next rescue?"
      manualNextReviewLabel="Fire rescue review"
      intro={LITTLE_LINES.fireIntro}
      background="from-rose-400 via-orange-300 to-amber-200"
      backgroundArtName="fire-house"
      playFullBleed
      speak={speakPackaged}
      startArt={<RescueTruck className="mx-auto h-full w-full max-w-sm" />}
      renderUnlock={(config) => (
        <div className="flex h-full w-full items-end justify-center">
          {Array.from({ length: Math.max(...config.fires) }, (_, index) => <RescueFlame key={index} className="h-10 w-6" />)}
        </div>
      )}
    >
      {({ round, complete, playId, playOrdinal, config, paused, focusFirstTarget }) => {
        const missions = buildFireMissionTargets(FIRE_SPOTS, config.fires, playOrdinal);
        const targetSpots = missions[round] || [];
        return (
          <FireRound
            key={`${playId}-${round}`}
            count={config.fires[round]}
            targetSpots={targetSpots}
            houseColour={HOUSE_COLOURS[round % HOUSE_COLOURS.length]}
            complete={complete}
            speak={speakPackaged}
            playSfx={playSfx}
            firstRound={round === 0}
            paused={paused}
            focusFirstTarget={focusFirstTarget}
          />
        );
      }}
    </LittleGameShell>
  );
};

export default FireRescue;
