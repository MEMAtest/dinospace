import { speakOut, stopSpeaking } from '../data/speakOut.js';
import { LESSONS } from './pipAdventure.js';
import Cue from '../components/shared/Cue.jsx';
import PipRover from './PipRover.jsx';
import { useEffect, useRef, useState } from 'react';
import {
  ARROWS,
  MODES,
  NAMES,
  ROUTES,
  WORLDS,
  adjacent,
  groupCode,
  hintDirection,
  trace,
  walkTo,
  readStars,
  saveMission,
} from './pipAdventure.js';

import './pipAdventure.css';

function Sprite({kind}) {
  return <span aria-hidden="true" className={'pip-sprite pip-sprite-' + kind} />;
}
const SYMBOL = { left: '↶', right: '↷', go: '⬆', ...ARROWS };
const say = speakOut;

function Mission({
  player,
  mode,
  index,
  leave,
  next,
  soundOn = true,
  onToggleSound,
  playSfx,
  onCelebrate,
  onPhaseChange,
}) {
  const map = ROUTES[index];
  const [earned] = useState(() => readStars(player, mode));
  const world = WORLDS[Math.floor(index / 3)];
  const [code, setCode] = useState([]);
  const [history, setHistory] = useState([]);
  const [hint, setHint] = useState(mode === 0 && index < 2);
  const [notice, setNotice] = useState('');
  const [bounce, setBounce] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [won, setWon] = useState(false);
  const [failed, setFailed] = useState(false);
  const [prize, setPrize] = useState(false);
  const strip = useRef(null);
  const plan = mode === 2 || (mode===1 && map.plan);
  const [steps,setSteps]=useState([]);
  const walking=steps.length>0;
  const running = cursor !== null;
  const preview = trace(map, code);
  const pip = running ? trace(map, code.slice(0, cursor)) : preview;
  const guide = hintDirection(map, pip);
  const turn = (guide - pip.facing + 4) % 4;
  const hintText =
    mode === 2 && turn
      ? turn === 3
        ? 'Turn left.'
        : 'Turn right.'
      : NAMES[guide] && 'Move ' + NAMES[guide].toLowerCase() + '.';
  const instruction = (mode===0 ? (!pip.got ? 'Collect the treasure first.' : 'Help Pip reach the star!') : map.prompt) + ' ' + LESSONS[mode] + (plan ? ' Plan first, then press Run.' : '');
  const phase = won ? 'finish' : 'play';
  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);
  useEffect(() => {
    if (soundOn && !won) say(instruction);
    return () => stopSpeaking();
  }, [instruction, soundOn, won]);
  useEffect(() => {
    if (strip.current) strip.current.scrollLeft = strip.current.scrollWidth;
    if (running || won || failed || index >= 10) return;
    const timer = setTimeout(() => setHint(true), 8500);
    return () => clearTimeout(timer);
  }, [code, running, won, failed, index]);

  function finish(solution = code) {
    const result = saveMission(player, mode, index, solution);
    if (result === 'failed') {
      setFailed(true);
      return;
    }
    if (result === 'earned') {
      onCelebrate?.('Pip earned a star!', 4, 0, 'codecadets', { quiet: true });
      setPrize((index + 1) % 3 === 0);
    }
    setFailed(false);
    stopSpeaking();
    setWon(true);
    if (soundOn) playSfx?.('success');
  }
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });
  useEffect(() => {
    if (cursor === null) return;
    const timer = setTimeout(() => {
      if (cursor < code.length) setCursor(cursor + 1);
      else {
        setCursor(null);
        if (preview.won) finishRef.current();
        else setNotice('Keep building from here.');
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [cursor, code.length, preview.won]);

  function change(next) {
    setCode(next);
    setNotice('');
    setHint(mode === 0 && index < 2);
    setRepeat(false);
    setBounce(0);
  }
  function add(op) {
    if (running || won || failed) return;
    const times = repeat && !['left', 'right'].includes(op) ? 3 : 1;
    const result = [...code, ...Array(times).fill(op)];
    if (result.length > 72) {
      setNotice('Undo a move or reset the route.');
      return;
    }
    const end = trace(map, result);
    if (!end) {
      setBounce((n) => n + 1);
      setHint(true);
      setNotice(times === 3 ? 'Try a shorter move.' : 'Try another way!');
      setRepeat(false);
      return;
    }
    setHistory([...history, code.length]);
    change(result);
    if (soundOn) playSfx?.('click');
    if (!pip.got && end.got) setNotice(map.gate != null ? 'Rainbow gate open!' : 'Found it! Now reach the star.');
    if (end.pos === map.goal && !end.got)
      setNotice('Pick up the ' + (map.item != null ? world.item : '') + ' first.');
    if (end.won && !plan) finish(result);
  }
  const walkRef=useRef();
  useEffect(()=>{
    walkRef.current=()=>{
      setSteps(steps.slice(1));
      add(steps[0]);
    };
  });
  useEffect(()=>{
    if (!walking) return;
    const timer=setTimeout(()=>walkRef.current(),340);
    return ()=>clearTimeout(timer);
  },[walking,steps]);
  const ahead=new Map();
  let square=pip.pos;
  for(const direction of steps){
    square=adjacent(square,direction);
    ahead.set(square,direction);
  }
  function pick(cell) {
    if (won || failed || running) return;
    const path=walkTo(map,pip,cell);
    setSteps([]);
    if(!path){
      setNotice(!pip.got && (cell===map.goal || cell===map.gate)
        ? 'Find '+world.item+' first!' : 'That way is blocked. Tap a clear tile.');
      setBounce(n=>n+1);
      setHint(true);
      return;
    }
    if(path.length===0){setNotice('Tap a new spot!');return;}
    if(code.length+path.length>72){setNotice('Reset to start a new trail.');return;}
    add(path[0]);
    setSteps(path.slice(1));
  }
  const status = walking ? 'Follow Pip’s arrows!' : running
    ? 'Watch Pip follow your code!'
    : plan && pip.won
      ? 'Press Run to try your route.'
      : notice ||
        (mode===0 ? (!pip.got ? 'Tap '+world.item+' to collect it!' : 'Tap the star or choose a path!') : hint && hintText) ||
        (repeat ? 'Choose a direction for three steps.' : plan ? 'Plan your path, then press Run.' : LESSONS[mode]);
  const Cell = mode === 0 ? 'button' : 'span';
  const controls =
    mode === 2
      ? [
          ['left', 'Turn left'],
          ['go', 'Ahead'],
          ['right', 'Turn right'],
        ]
      : ARROWS.map((_, dir) => [dir, NAMES[dir]]);
  return (
    <section
      className="pip-trip"
      data-pip-mode={mode}
      data-mission={index + 1}
      data-world={Math.floor(index / 3)}
      data-code-phase={phase}
    >
      <header>
        <button type="button" onClick={leave} aria-label="Choose difficulty">
          ‹ {MODES[mode][0]}
        </button>
        <b className="pip-mission">Mission {index + 1} of 12
          <span aria-hidden="true">{[0,1,2].map(n => <i key={n} data-earned={earned > Math.floor(index/3)*3+n}>★</i>)}</span>
        </b>
        <button type="button" aria-label={soundOn ? 'Mute Pip' : 'Hear Pip'} onClick={onToggleSound}>
          {soundOn ? '🔊' : '🔇'}
        </button>
      </header>
      <div className="pip-layout">
        <div className="pip-map" aria-label={world.title}>
          <PipRover map={map} world={Math.floor(index/3)} got={pip.got} pos={pip.pos} facing={pip.facing} bounce={bounce} won={won} rewind={cursor === 0 || (!code.length && !bounce)} />
          <div className="pip-plane">
          {Array.from({ length: 25 }, (_, cell) => {
            const wall = map.walls.includes(cell);
            const locked = cell === map.gate && !pip.got;
            const here = cell === pip.pos;
            const neighbour = ARROWS.some((_, i) => adjacent(pip.pos, i) === cell);
            const visit = pip.trail.lastIndexOf(cell);
            const cue = !won && !running && hint && cell === adjacent(pip.pos, guide);
            const token = wall
              ? world.wall
              : locked
                ? '🔒'
                : cell === map.item && !pip.got
                  ? world.item
                  : cell === map.goal
                    ? '⭐'
                    : cell === map.gate
                      ? '🌈'
                      : '';
            return (
              <Cell
                key={cell}
                className="pip-tile"
                data-cell={cell}
                data-model={token && !here && token !== "🌈" ? true : undefined}
                data-obstacle={wall || undefined}
                data-visited={visit >= 0 || undefined}
                data-route={ahead.has(cell)||undefined}
                data-near={(mode === 0 && neighbour && !wall && !locked && !won) || undefined}
                data-hint={cue || undefined}
                aria-label={
                  'Row ' +
                  (Math.floor(cell / 5) + 1) +
                  ', column ' +
                  ((cell % 5) + 1) +
                  (here ? ', Pip facing ' + NAMES[pip.facing] : token ? ' ' + token : '') +
                  (cue ? ', hint' : '')
                }
                {...(mode === 0
                  ? { type: 'button', onClick: () => pick(cell), disabled: won || running || failed }
                  : {})}
              >
                {here ? (
                  <span key={bounce} className={'pip-bot ' + (won ? 'dancing' : bounce ? 'bump' : '')}>
                    <Sprite kind="robot" />
                    <b>{won ? '⭐' : ARROWS[pip.facing]}</b>
                    {earned >= 6 && <i>🦖</i>}
                  </span>
                ) : (
                  token === '⭐' ? <Sprite kind="star" /> : token === '🪨' ? <Sprite kind="rock" /> :
                  token || (ahead.has(cell) ? <small>{ARROWS[ahead.get(cell)]}</small> : cue ? <small>{ARROWS[guide]}</small> : visit >= 0 ? <small>{ARROWS[[-5,1,5,-1].indexOf(pip.trail[visit+1] - cell)]}</small> : null)
                )}
              </Cell>
            );
          })}
          </div>
        </div>
        <div className="pip-console">
          {mode===0&&<strong className="pip-location">{world.title}</strong>}
          <h1><Sprite kind="dino" />{won ? 'You did it!' : mode===0 ? (!pip.got ? 'Find the '+['moon','egg','gem','paint'][Math.floor(index/3)]+'!' : 'Take Pip to the star!') : map.prompt}</h1>
          {won ? (
            <div className="pip-won" role="status">
              <strong>⭐ {prize ? world.prize + ' ' + world.name + ' unlocked!' : 'Mission complete!'}</strong>
              <button className="pip-run" type="button" data-keep-going={index === 11 ? undefined : 'round'} onClick={next}>
                {index === 11 ? 'Choose an adventure' : 'Next mission →'}
              </button>
              {Array.from({ length: 18 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 29) % 100) + '%',
                    animationDelay: (i % 6) * 0.08 + 's',
                    background: ['#ffb100', '#28efcb', '#f45ab8'][i % 3],
                  }}
                />
              ))}
            </div>
          ) : failed ? (
            <div role="alert">
              Your star could not be saved.{' '}
              <button type="button" onClick={() => finish()}>
                Try saving again
              </button>
            </div>
          ) : (
            <>
              <p role="status">{status}</p>
              <div className="pip-code" ref={strip} aria-label="My code">
                <b>My code · {code.length}</b>
                {groupCode(code).map(({ op, count }, i) => (
                  <span key={i}>
                    {count > 1 ? count + '×' : ''}
                    {SYMBOL[op]}
                  </span>
                ))}
                {!code.length && <small>{mode === 0 ? 'Tap a destination' : 'Choose a move'}</small>}
              </div>
              {mode !== 0 && (
                <div className="pip-pad">
                  {controls.map(([op, name]) => (
                    <button
                      type="button"
                      key={op}
                      disabled={running}
                      onClick={() => add(op)}
                      aria-label={name}
                      data-direction={op}
                    >
                      {SYMBOL[op]}
                      {mode === 2 && <small>{name}</small>}
                    </button>
                  ))}
                </div>
              )}
              <div className="pip-tools">
                <button
                  type="button"
                  disabled={running}
                  onClick={() => {
                    setSteps([]);
                    setHint(true);
                    setNotice('');
                    if (soundOn) say(hintText || status);
                  }}
                >
                  💡 Hint
                </button>
                <button
                  type="button"
                  disabled={!history.length || running}
                  onClick={() => {
                    setSteps([]);
                    change(code.slice(0, history.at(-1)));
                    setHistory(history.slice(0, -1));
                  }}
                ><Cue kind="undo">Undo</Cue></button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => {
                    setSteps([]);
                    change([]);
                    setHistory([]);
                  }}
                >
                  Reset
                </button>
              </div>
              {(plan || (index >= 8 && mode === 1)) && (
                <div className="pip-tools">
                  {index >= 8 && mode !== 0 && (
                    <button
                      type="button"
                      disabled={running}
                      aria-pressed={repeat}
                      onClick={() => {
                        setRepeat(!repeat);
                        setNotice('');
                        setHint(false);
                      }}
                    >
                      3× Repeat
                    </button>
                  )}
                  {plan && (
                    <button
                      type="button"
                      className="pip-run"
                      disabled={!code.length || running}
                      onClick={() => setCursor(0)}
                    >
                      ▶ Run
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function PipAdventure(props) {
  const { player, openClassic, openSprint, onPhaseChange } = props;
  const [localSound, setLocalSound] = useState(true);
  const [mode, setMode] = useState(null);
  const [index, setIndex] = useState(0);
  const leave = () => setMode(null);
  useEffect(() => {
    if (mode === null) onPhaseChange?.('intro');
  }, [mode, onPhaseChange]);
  if (mode !== null)
    return (
      <Mission
        key={mode + '-' + index}
        {...props}
        soundOn={props.onToggleSound ? props.soundOn : localSound}
        onToggleSound={props.onToggleSound ?? (() => setLocalSound((v) => !v))}
        mode={mode}
        index={index}
        leave={leave}
        next={() => (index === 11 ? leave() : setIndex(index + 1))}
      />
    );
  return (
    <section className="pip-intro" aria-label="Code Cadets">
      <div className="pip-friends"><Sprite kind="robot" /><Sprite kind="dino" /></div>
      <h1>Code Cadets</h1>
      <p>How will you guide Pip?</p>
      {openSprint && (
        <button
          type="button"
          data-pip-sprint="true"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #0ea5e9)', color: '#fff', borderColor: '#fde047' }}
          onClick={openSprint}
        >
          <span>🏎️</span>
          <b>
            Astro Sprint (3D!)
            <small className="said" style={{ color: '#e0f2fe' }}>Drive, jump and hover to collect Dino Eggs, Stars and Gems!</small>
          </b>
          <strong style={{ color: '#fef08a' }}>
            NEW!
            <small>🥚⭐💎</small>
          </strong>
        </button>
      )}
      {MODES.map(([title, description], i) => {
        const stars = readStars(player, i) ?? 0;
        return (
          <button
            key={title}
            type="button"
            data-pip-mode={i}
            onClick={() => {
              setMode(i);
              setIndex(stars % 12);
            }}
          >
            <span>{['👆', '➜', '↻'][i]}</span>
            <b>
              {title}
              <small className="said">{description}</small>
            </b>
            <strong>
              ⭐ {stars}/12
              <small>
                {WORLDS.slice(0, Math.floor(stars / 3))
                  .map((w) => w.prize)
                  .join('')}
              </small>
            </strong>
          </button>
        );
      })}
      <button type="button" className="pip-classic" onClick={openClassic}>
        Original missions &amp; saved programs
      </button>
    </section>
  );
}
