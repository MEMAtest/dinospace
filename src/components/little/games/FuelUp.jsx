import Cue from '../../shared/Cue.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Rocket as RocketIcon } from 'lucide-react';
import LittleGameShell from '../LittleGameShell.jsx';
import DragItem from '../DragItem.jsx';
import HandHint from '../HandHint.jsx';
import { FuelCan } from '../VehicleArt.jsx';
import { useRoundHint } from '../useRoundHint.js';
import { LITTLE_LINES, fuelPrompt } from '../../../data/littleGames.js';
import { getOfflineVoiceClip } from '../../../data/offlineVoice.js';
import { artUrl } from '../littleArt.js';
import { buildFuelTargetOrder } from './fuelUpLogic.js';
import { pairRoundAttribution } from './pairAttemptAttribution.js';

import { toolkit } from '../../shared/toyParts.js';
import ToyStage from '../../shared/ToyStage.jsx';
import { readDesign } from './rocketWorkshop.js';
import { rocketModel } from './rocketModel.js';
import { climb, hitsRocket, rocketLift } from './adventureMotion.js';
import './fuelFlight.css';

const ROCKET_ART = artUrl('fuel-rocket');

// Levels 1–2: the tank has exactly the right number of spaces and launches
// by itself when full. From level 3 the tank is bigger than the number, so
// the child must count and stop, then press the launch button.
function Flight({ playerId, launched, filled }) {
  const makeShip = useMemo(() => () => {
    const design = readDesign(playerId);
    const ship = rocketModel(design && !design.includes(null) ? design : [0,0,0,0,0,0], 'build');
    const parked = ship.pose;
    ship.width = 4.9;
    ship.height = 6.6;
    ship.root.position.y = rocketLift;
    const sky = toolkit();
    ship.root.add(sky.root);
    sky.root.visible = false;
    // Fly past successive banks of clouds, then a ringed planet.
    for (let i=0;i<5;i++) {
      const x = i%2 ? -1.94 : 1.94;
      for (let j=-1;j<=1;j++) {
        sky.ball(sky.group,0xfffaff,x+j*.52,i*2.5+.37-(j?.19:0),-1.4,.58,j?.3:.54,.44);
      }
    }
    sky.ball(sky.group,0xeeba77,-1.48,14.6,-1.7,.79);
    const rings = sky.ring(sky.group,0xffd984,14.6,1.12,.092);
    rings.position.x = -1.48;
    rings.position.z = -1.7;
    rings.rotation.set(1.17,-.34,0);
    ship.pose = (ms, reduced, aspect, fuel) => {
      if (!fuel) return parked(ms, reduced);
      const {distance, progress} = climb(fuel, reduced ? 2250 : ms);
      ship.fly(ms, reduced, reduced ? 0 : -.22 * Math.sin(progress * Math.PI), 3.4);
      sky.root.visible = true;
      sky.root.position.y = 2.7 - distance*1.87;
      ship.group.position.y = -.35 + distance * .154;
      ship.group.scale.setScalar(.8 - progress * .26);
      return progress < 1;
    };
    return ship;
  }, [playerId]);
  return <>
    <ToyStage name="fuel-flight" model={makeShip} state={launched ? filled : 0}
      label={launched ? 'Rocket flying' : 'Rocket waiting for fuel'} turnable />
    <img className="fuel-fallback" alt="Rocket" src={ROCKET_ART} draggable={false}/>
  </>;
}

const FuelRound = ({ playerId, target, exact, tankSize, complete, mistake, speak, playSfx, firstRound }) => {
  const [launched, setLaunched] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [cans] = useState(() => Array.from({ length: Math.min(10, tankSize + 2) }, (_, index) => index));
  const [used, setUsed] = useState([]);
  const filled = used.length;
  const tankRef = useRef(null);
  const rocketRef = useRef(null);
  const cansRef = useRef(null);
  const launchRef = useRef(null);
  const autoLaunchTimer = useRef(null);
  const wrongAnimationTimer = useRef(null);
  const launchTimer = useRef(null);
  const hintExposedRef = useRef(false);
  const markHintShown = useCallback(() => { hintExposedRef.current = true; }, []);
  const hint = useRoundHint({ demo: firstRound });
  const size = exact ? target : tankSize;
  const prompt = fuelPrompt(target);

  useEffect(() => { speak?.(prompt); }, [prompt, speak]);

  useEffect(() => () => {
    clearTimeout(autoLaunchTimer.current);
    clearTimeout(wrongAnimationTimer.current);
    clearTimeout(launchTimer.current);
  }, []);

  const latest = useRef({ complete, speak, playSfx, mistakes: hint.mistakes });
  useEffect(() => { latest.current = { complete, speak, playSfx, mistakes: hint.mistakes }; });

  useEffect(() => {
    if (!launched) return undefined;
    latest.current.speak?.(filled === size ? LITTLE_LINES.fuelFull : LITTLE_LINES.countdown[3]);
    latest.current.playSfx?.('launch');
    launchTimer.current = setTimeout(() => {
      launchTimer.current = null;
      latest.current.complete({
        praise: false,
        delay: 200,
        art: <img src={ROCKET_ART} alt="Launched rocket" className="mx-auto h-56 w-auto object-contain" />,
        ...pairRoundAttribution({ mistakes: latest.current.mistakes, hintExposed: hintExposedRef.current }),
        review: (
          <div className="mx-auto max-w-xs rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-3 text-indigo-950">
            <p className="text-lg font-black">Target: {target} fuel {target === 1 ? 'can' : 'cans'}</p>
            <div className="my-2 flex flex-wrap justify-center gap-1" aria-hidden="true">
              {used.map((canId) => <FuelCan key={canId} className="h-10 w-9" />)}
            </div>
            <p className="font-bold">{filled} {filled === 1 ? 'can' : 'cans'} took us to {filled > 6 ? 'space' : 'the ' + climb(filled, 2250).destination.toLowerCase()}!</p>
            {getOfflineVoiceClip(String(filled)) && (
              <button type="button" onClick={() => latest.current.speak?.(String(filled))} aria-label={`Hear the number ${filled} again`} className="mt-2 min-h-12 rounded-full border-2 border-indigo-700 bg-white px-4 font-black text-indigo-950">
                🔊 Hear the number {filled}
              </button>
            )}
          </div>
        ),
      });
    }, 3000);
    return () => clearTimeout(launchTimer.current);
  }, [filled, launched, size, target, used]);

  const addFuel = (canId, point) => {
    if (launched || used.includes(canId) || filled >= size) return true;
    if (point && !hitsRocket(point, rocketRef.current?.getBoundingClientRect())) {
      const r = tankRef.current?.getBoundingClientRect();
      if (!r || point.x < r.left || point.x > r.right || point.y < r.top || point.y > r.bottom) {
        setFeedback('Drop on the rocket or tap a can.');
        return false;
      }
    }
    clearTimeout(autoLaunchTimer.current);
    autoLaunchTimer.current = null;
    const next = filled + 1;
    hint.touch();

    setUsed((current) => [...current, canId]);
    setFeedback('');
    playSfx?.('pop');
    speak?.(String(next));
    if (exact && next >= target) {
      autoLaunchTimer.current = setTimeout(() => {
        autoLaunchTimer.current = null;
        setLaunched(true);
      }, 800);
    }
    return true;
  };

  const undoLastCan = () => {
    if (launched || used.length === 0) return;
    clearTimeout(autoLaunchTimer.current);
    autoLaunchTimer.current = null;
    const nextUsed = used.slice(0, -1);
    const nextFilled = Math.max(0, filled - 1);
    setUsed(nextUsed);

    setFeedback('');
    setWrong(false);
    hint.touch();
    speak?.(String(nextFilled));
  };

  const tryLaunch = () => {
    if (launched) return;
    if (filled === target) {
      setLaunched(true);
      return;
    }
    // Keep the child's count visible and let them correct one can at a time.
    playSfx?.('oops');
    speak?.(LITTLE_LINES.fuelRecount);
    hint.mistake();
    mistake();
    setWrong(true);
    clearTimeout(wrongAnimationTimer.current);
    wrongAnimationTimer.current = setTimeout(() => {
      wrongAnimationTimer.current = null;
      setWrong(false);
    }, 450);
    const difference = target - filled;
    setFeedback(difference > 0
      ? `Add ${difference} more ${difference === 1 ? 'can' : 'cans'} before launching.`
      : `Take out ${Math.abs(difference)} ${Math.abs(difference) === 1 ? 'can' : 'cans'} with Undo.`);
  };

  const undoRef = useRef(null);
  const nextCan = cans.find((id) => !used.includes(id));
  const hintOnLaunch = !exact && filled === target;
  const fillState = filled === target ? 'ready' : filled > target ? 'over' : 'filling';
  const nextStep = launched ? 'Lift-off!' : filled < target ? 'Tap a can'
    : filled > target ? 'Tap Undo' : exact ? 'Ready to lift off' : 'Tap Launch';

  const destination = climb(target, 2250).destination;
  return (
    <div className="fuel-adventure" data-launch={launched ? destination : 'pad'}>
      <div className="fuel-sky">
        <div className="fuel-stars" aria-hidden="true" />
        <div className="fuel-focus-goal" aria-label={`Put ${target} fuel ${target === 1 ? 'can' : 'cans'} in the rocket`}>
          <strong>{target}</strong>
          <span>{launched ? `Off to ${destination === 'Space' ? 'space' : 'the ' + destination.toLowerCase()}!` :
            `Put ${target} fuel ${target === 1 ? 'can' : 'cans'} in the rocket`}</span>
        </div>
        <div className="fuel-flight-path" aria-hidden="true">
          {Array.from({length:target},(_,i)=>
            <i key={i} data-lit={i<filled} style={{animationDelay:`${i * 2000 / target}ms`}}>{i+1}</i>)}
        </div>
        <div ref={rocketRef} data-fuel-rocket="" className={wrong ? 'animate-shake' : ''}>
          <Flight playerId={playerId} launched={launched} filled={filled}/>
        </div>
        <div ref={tankRef} className="fuel-tower" role="progressbar" aria-label="Fuel tank" aria-valuemin={0} aria-valuemax={size} aria-valuenow={filled}>
          {Array.from({length:size},(_,i)=><i key={i} data-goal={i===target-1} data-filled={i<filled} data-over={i>=target && i<filled}/>)}
        </div>
      </div>
      <div ref={cansRef} className="fuel-depot">
        <p className="fuel-loading-count" data-fuel-state={fillState} aria-live="polite">
          <strong data-fuel-fill><span className="sr-only">Fuel cans </span>{filled}<span aria-hidden="true">/</span><span className="sr-only"> of </span>{target}</strong>
          {feedback ? <span role="alert">{feedback}</span> : <span>{nextStep}</span>}
        </p>
        <div className="fuel-rack">
          {cans.map(canId => (
            <DragItem key={canId} label={`Fuel can ${canId+1}`} data={{can:canId}}
              disabled={launched || filled>=size || used.includes(canId)}
              onTap={() => addFuel(canId)} onDrop={point=>addFuel(canId,point)}
              className={used.includes(canId) ? 'fuel-used' : ''}>
              <FuelCan />
            </DragItem>
          ))}
        </div>
        <div className="fuel-actions">
          <button ref={undoRef} type="button" onClick={undoLastCan} disabled={!filled || launched} aria-label="Undo last fuel can"><Cue kind="undo">Undo</Cue></button>
          {!exact && <button ref={launchRef} type="button" onClick={tryLaunch} aria-label="Launch the rocket" disabled={!filled || launched} data-ready={hintOnLaunch}>
            <RocketIcon size={23} /> Launch!
          </button>}
        </div>
      </div>
      <HandHint
        show={hint.showHint && !launched && (filled > target || hintOnLaunch || (nextCan != null && filled < target))}
        onShown={markHintShown}
        from={() => (filled > target ? undoRef.current : hintOnLaunch ? launchRef.current : cansRef.current?.querySelector(`[data-can="${nextCan}"]`))}
        mode="tap"
      />
    </div>
  );
};

const FuelUp = (props) => {
  const { speak, playSfx, soundOn } = props;
  const [seed] = useState(() => Math.floor(Math.random() * 100000));
  const speechRef = useRef({ speak, soundOn });
  useEffect(() => { speechRef.current = { speak, soundOn }; }, [soundOn, speak]);
  const speakPackaged = useCallback((text) => {
    const current = speechRef.current;
    if (current.soundOn === false || !getOfflineVoiceClip(text)) return;
    current.speak?.(text, { premium: false, segments: [text] });
  }, []);

  return (
    <LittleGameShell
      {...props}
      gameId="fuelup"
      title="Fuel Up"
      pairSafeProgress
      compactStart
      compactDone
      focusedControls
      visibleBack
      relatedGame={{id: 'rocketbuilder', title: 'Rocket Builder'}}
      intro={LITTLE_LINES.fuelIntro}
      background="from-sky-500 via-indigo-300 to-violet-200"
      playFullBleed
      manualNext
      speak={speakPackaged}
      startArt={<img src={ROCKET_ART} alt="Rocket" className="mx-auto h-full max-h-full w-auto object-contain drop-shadow-2xl" />}
      renderUnlock={(config) => (
        <div className="grid h-full w-full place-items-center rounded-xl bg-indigo-100 text-5xl font-black text-indigo-700">{Math.max(...config.numbers)}</div>
      )}
    >
      {({ round, complete, mistake, playId, playOrdinal, config, level }) => {
        const order = buildFuelTargetOrder(config.numbers, config.rounds, playOrdinal, seed);
        const target = order[round % order.length];
        const tankSize = Math.max(...config.numbers) <= 5 ? 5 : 10;
        return (
          <FuelRound
            key={`${playId}-${round}`}
            playerId={props.playerId}
            target={target}
            exact={level < 2}
            tankSize={tankSize}
            complete={complete}
            mistake={mistake}
            speak={speakPackaged}
            playSfx={playSfx}
            firstRound={round === 0}
          />
        );
      }}
    </LittleGameShell>
  );
};

export default FuelUp;
