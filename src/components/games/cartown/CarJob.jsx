import { useCallback, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { GameBackButton } from '../../shared/Navigation.jsx';
import JobShow from '../jobs/JobShow.jsx';
import { jobDone, skillOf } from './carPlan.js';
import { STOP_NAME } from './carWords.js';
import { ROUNDS, planJob } from './jobs/jobPlan.js';
import { JOB_LINES } from './jobs/jobWords.js';
import { createJobWorld } from './jobs/jobYard.js';
import StopPic from './StopPic.jsx';
import { stopOf } from './streets.js';

const phaseOf = ({ open, round, at }) => `${open ? 'ask' : 'wait'}${round}-${at}`,
  isOpen = (phase) => phase.startsWith('ask');

// What there is to do at a stop. `onHome(news)`: back to his car.
export default function CarJob({ game, save, store, stop, onHome }) {
  const { bigKid, playerId, soundOn, onToggleSound, playSfx, cancelNarration, onCelebrate, onGameEvent } = game,
    little = !bigKid,
    { job } = stopOf(stop),
    [round, setRound] = useState(0),
    news = useRef(null),
    [plan] = useState(() => {
      const { n, skill } = skillOf(save, job);
      return planJob(job, { little, level: skill, seed: n * 7919 + stop.length * 31 + (little ? 13 : 7) });
    }),
    [car] = useState(save.car),
    makeWorld = useCallback(
      (canvas, options) => createJobWorld(canvas, { ...options, car, driver: playerId === 'askia' ? 'askia' : 'amari' }),
      [car, playerId],
    ),
    picture = useMemo(() => <StopPic id={stop} />, [stop]);
  const done = (misses) => {
    const now = jobDone(save, stop, misses),
      { n } = skillOf(now.save, job);
    store(now.save);
    setRound(ROUNDS);
    news.current = now.all ? 'all' : now.first ? 'stamp' : 'quiet';
    onGameEvent?.('racer', 'level_completed', { level: n });
    onCelebrate?.('You did it, driver!', now.first ? 3 : 2, 0, 'racer', {
      quiet: true,
      rewardToken: rewardClaimToken('racer', `town-${job}-${n}`),
    });
  };
  return (
    <div className="wp-game br-game br-job" data-board-focus="" data-little-game="racer" data-job={job}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={() => onHome(news.current)} label="Back to your car" />
        <h1 className="sr-only">{STOP_NAME[stop]}</h1>
        <p className="br-dots" aria-label={`${round} of ${ROUNDS} done`}>
          {Array.from({ length: ROUNDS }, (_, i) => (
            <i key={i} data-on={i < round || undefined} data-now={i === round || undefined} aria-hidden="true">
              ⭐
            </i>
          ))}
        </p>
        <button
          type="button"
          className="wp-sound"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <JobShow
        plan={plan}
        makeWorld={makeWorld}
        lines={JOB_LINES}
        picture={picture}
        label={STOP_NAME[stop]}
        nextLabel="Back to your car"
        little={little}
        recall
        soundOn={soundOn}
        phaseOf={phaseOf}
        isOpen={isOpen}
        playSfx={playSfx}
        onMissed={() => onGameEvent?.('racer', 'answer_incorrect', { correct: false, masteryEligible: false })}
        onDone={done}
        onRound={setRound}
        onNext={() => onHome(news.current)}
      />
    </div>
  );
}
