// Code Cadets: build a programme, then press Run to see what Pip does. Four ways to play, and one game:
// every finished mission charges one of the machines on Pip's islands.
import { useEffect, useMemo, useRef, useState } from 'react';
import { keepVoices } from '../../../data/keepVoices.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { useTalk } from '../dinos/useTalk.js';
import CadetHome, { MODE_WORDS } from './CadetHome.jsx';
import CadetIslands from './CadetIslands.jsx';
import CadetMaze from './CadetMaze.jsx';
import CadetPicker from './CadetPicker.jsx';
import CadetPlay from './CadetPlay.jsx';
import { Top } from './CadetTop.jsx';
import { READY, buildsFor } from './cadetBuilds.js';
import { brought, taken } from './cadetDoor.js';
import { Icon } from './cadetIcons.jsx';
import { SET } from './cadetMissions.js';
import { charge, choose, finish, keepWork, missionOf, readCadet, writeCadet } from './cadetSave.js';
import { EACH, ISLES, mazePuzzle, newMaze, nextHat, nextIsle, readPip, runs, writePip } from './pipPlan.js';
import { PIP_LINES, SAY } from './pipWords.js';
import './codeCadets.css';

const GAME = 'codecadets';
const MILL = READY.find((one) => one.id === 'start:windmill').make();
let made = 0; // so that every mission on the screen is a new one

// What he has chosen to program, or the ready-made rover.
const chosen = (builds, id) => builds.find((one) => one.id === id) ?? builds.find((one) => one.id === 'start:rover');
function jobFor(cadet, pip, mode, little, builds) {
  const mine = mode === 'make' ? chosen(builds, cadet.build) : null,
    { mission, program } = missionOf(cadet, mode, little, mine?.works);
  made += 1;
  return {
    id: made,
    mission,
    program,
    isle: nextIsle(pip) ?? cadet.done[mode] % ISLES.length,
    hat: pip.hat,
    // A machine stays where it is, and Pip drives up to it. A vehicle starts a ready-made one.
    blocks: mine && !mine.still ? mine.blocks : null,
    machine: mine?.still ? mine.blocks : MILL,
  };
}

function Game(props) {
  const {
      playerId,
      bigKid,
      soundOn,
      onToggleSound,
      playSfx,
      cancelNarration,
      onBack,
      onCelebrate,
      onGameEvent,
      onPhaseChange,
      onLaunchGame,
    } = props,
    little = !bigKid,
    other = playerId === 'askia' ? 'amari' : 'askia';
  const talk = useTalk(soundOn);
  // One that he brought along from the Block Builder is chosen already, and his mission waits.
  const [want] = useState(brought),
    [builds] = useState(() => buildsFor(playerId, bigKid, { want })),
    has = Boolean(want && builds.some((one) => one.id === want));
  const [cadet, setCadet] = useState(() => (has ? choose(readCadet(playerId), want) : readCadet(playerId))),
    [pip, setPip] = useState(() => readPip(playerId)),
    [screen, setScreen] = useState(has ? { name: 'play', mode: 'make' } : { name: 'home' }),
    [job, setJob] = useState(() => (has ? jobFor(cadet, pip, 'make', little, builds) : null)),
    [result, setResult] = useState(null);
  const cadetRef = useRef(cadet),
    pipRef = useRef(pip);

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  useEffect(() => keepVoices(PIP_LINES), []);
  const { say, stop } = talk;
  useEffect(() => {
    if (screen.name === 'home') say(SAY.hello);
  }, [screen.name, say]);

  useEffect(() => {
    if (!has) return;
    taken();
    writeCadet(playerId, cadetRef.current);
  }, [has, playerId]);
  const rover = useMemo(() => [chosen(builds, cadet.build)], [builds, cadet.build]);
  const hisMaze = () => {
    const theirs = readPip(other);
    return theirs.mazeOk ? mazePuzzle(theirs.maze, little) : null;
  };

  const keepCadet = (next) => {
    cadetRef.current = next;
    writeCadet(playerId, next);
    setCadet(next);
  };
  const keepPip = (next) => {
    pipRef.current = next;
    writePip(playerId, next);
    setPip(next);
  };

  // ---- which mission ------------------------------------------------------------------------------------------
  const mission = (mode) => {
    setResult(null);
    setJob(jobFor(cadetRef.current, pipRef.current, mode, little, builds));
    setScreen({ name: 'play', mode });
  };
  const maze = (theirs) => {
    const found = theirs ? hisMaze() : mazePuzzle(pipRef.current.maze ?? newMaze());
    if (!found) return;
    const one = { ...found, theirs };
    made += 1;
    setResult(null);
    setJob({ id: made, mission: one, program: [], isle: 2, theirs, hat: pipRef.current.hat, blocks: null });
    setScreen({ name: 'play', mode: 'maze' });
  };
  const home = () => {
    stop();
    playSfx?.('tap');
    setScreen({ name: 'home' });
    setResult(null);
  };
  const open = (mode) => {
    stop();
    playSfx?.('whoosh');
    if (mode === 'make') setScreen({ name: 'picker' });
    else mission(mode);
  };

  // ---- what happens in a mission ------------------------------------------------------------------------------
  const won = ({ slips, say: praise }) => {
    const { mode } = job.mission;
    onGameEvent?.(GAME, 'answer_correct', { firstAttempt: slips === 0, correct: true });
    if (mode === 'maze') {
      const line = job.theirs ? SAY.mazeWon : SAY.mazeDone;
      if (!job.theirs) keepPip({ ...pipRef.current, mazeOk: true });
      say(line);
      setResult({ title: job.theirs ? 'You did it!' : 'Your maze works!', total: EACH, isle: null, woke: false });
      return;
    }
    // Kept at once, and his reward too: if he leaves now, it still counts.
    const done = cadetRef.current.done[mode] + 1,
      reward = charge(pipRef.current),
      setDone = done % SET === 0;
    keepCadet(finish(cadetRef.current, mode));
    keepPip(reward.pip);
    onGameEvent?.(GAME, 'round_completed', { level: reward.pip.games });
    if (reward.woke) {
      onGameEvent?.(GAME, 'level_completed', { level: reward.isle + 1 });
      onCelebrate?.('The machine is running!', 1, 0, GAME, {
        quiet: true,
        rewardToken: rewardClaimToken(GAME, `isle-${reward.isle}-0`),
      });
    }
    say(praise, reward.woke || reward.isle === null ? null : reward.total === EACH - 1 ? SAY.more1 : SAY.more2);
    setResult({
      title: setDone ? 'Four missions done!' : 'You did it!',
      total: reward.total,
      isle: reward.isle,
      woke: reward.woke,
      setDone,
      done,
    });
  };
  const hooks = {
    onChange: (program) => {
      const { mode } = job.mission;
      if (mode !== 'maze' && !result) keepCadet(keepWork(cadetRef.current, mode, program));
    },
    onWon: won,
    onWrong: () => onGameEvent?.(GAME, 'answer_wrong', { correct: false }),
  };
  const next = () => {
    stop();
    playSfx?.('pop');
    const { mode } = job.mission;
    if (mode === 'maze') setScreen({ name: 'maze' });
    else if (result?.woke) setScreen({ name: 'islands', wake: result.isle, mode });
    else mission(mode);
  };

  const sound = () => {
    cancelNarration?.();
    onToggleSound?.();
  };
  const shared = { soundOn, onSound: sound };

  let view = null;
  if (screen.name === 'home')
    view = (
      <CadetHome
        done={cadet.done}
        rover={rover}
        woken={ISLES.filter((_, i) => runs(pip, i)).length}
        onMode={open}
        onIslands={() => {
          playSfx?.('whoosh');
          setScreen({ name: 'islands', wake: null });
        }}
        onMaze={() => {
          playSfx?.('whoosh');
          setScreen({ name: 'maze' });
        }}
        onBack={onBack}
        {...shared}
      />
    );
  else if (screen.name === 'picker')
    view = (
      <CadetPicker
        builds={builds}
        chosen={cadet.build}
        onPick={(id) => {
          playSfx?.('launch');
          keepCadet(choose(cadetRef.current, id));
          mission('make');
        }}
        onBuild={() => {
          playSfx?.('whoosh');
          onLaunchGame?.('blockbuilder');
        }}
        onBack={home}
        {...shared}
      />
    );
  else if (screen.name === 'islands')
    view = (
      <CadetIslands
        pip={pip}
        wake={screen.wake}
        talk={talk}
        playSfx={playSfx}
        onHat={() => {
          const now = nextHat(pipRef.current);
          keepPip(now);
          return now.hat;
        }}
        onMaze={() => {
          playSfx?.('whoosh');
          setScreen({ name: 'maze' });
        }}
        onDone={() => mission(screen.mode)}
        onBack={home}
        {...shared}
      />
    );
  else if (screen.name === 'maze')
    view = (
      <CadetMaze
        maze={pip.maze}
        hat={pip.hat}
        mate={Boolean(hisMaze())}
        talk={talk}
        playSfx={playSfx}
        onPaint={(one) => keepPip({ ...pipRef.current, maze: one, mazeOk: false })}
        onPlay={() => maze(false)}
        onVisit={() => maze(true)}
        onBack={home}
        {...shared}
      />
    );
  else {
    const mode = job.mission.mode,
      done = mode === 'maze' ? 0 : cadet.done[mode] - (result ? 1 : 0),
      title = mode === 'maze' ? (job.theirs ? 'Brother’s maze' : 'My maze') : MODE_WORDS[mode].title;
    view = (
      <div className="cc-screen">
        <Top
          title={title}
          dots={mode === 'maze' ? null : { at: (done % SET) + 1, of: SET, done: (done % SET) + (result ? 1 : 0) }}
          onBack={mode === 'maze' ? () => setScreen({ name: 'maze' }) : home}
          {...shared}
        >
          {mode === 'make' && (
            <button
              type="button"
              className="cc-round"
              onClick={() => {
                stop();
                setScreen({ name: 'picker' });
              }}
              aria-label="Choose another creation"
            >
              <Icon name="swap" />
            </button>
          )}
        </Top>
        <CadetPlay job={job} little={little} talk={talk} playSfx={playSfx} result={result} onNext={next} hooks={hooks} />
      </div>
    );
  }
  return (
    <div className="cc-game" data-board-focus="" data-screen={screen.name} data-little={little || undefined}>
      <h2 className="sr-only">Code Cadets</h2>
      {!soundOn && talk.words && <p className="cc-words">{talk.words}</p>}
      {view}
    </div>
  );
}
export default function CodeCadets(props) {
  return <Game key={props.playerId} {...props} />;
}
