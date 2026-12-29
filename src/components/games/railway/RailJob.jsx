import { useCallback, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { GameBackButton } from '../../shared/Navigation.jsx';
import JobShow from '../jobs/JobShow.jsx';
import { ROUNDS, planJob } from './jobs/jobPlan.js';
import { JOB_LINES, JOB_PIC } from './jobs/jobWords.js';
import { createJobWorld } from './jobs/jobYard.js';
import StopPic from './StopPic.jsx';
import { stopOf } from './railMap.js';
import { jobDone, skillOf } from './railPlan.js';
import { STOP_NAME } from './railWords.js';

const phaseOf = ({ open, round, at }) => `${open ? 'ask' : 'wait'}${round}-${at}`,
  isOpen = (phase) => phase.startsWith('ask');

// What there is to do at a stop. `onHome(news)`: back to his train.
export default function RailJob({ game, save, store, stop, onHome }) {
  const { bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onCelebrate, onGameEvent } = game,
    little = !bigKid,
    { job } = stopOf(stop),
    [round, setRound] = useState(0),
    news = useRef(null),
    [plan] = useState(() => {
      const { n, skill } = skillOf(save, job);
      return planJob(job, { little, level: skill, seed: n * 7919 + stop.length * 31 + (little ? 13 : 7) });
    }),
    [colour] = useState(save.train.colour),
    makeWorld = useCallback((canvas, options) => createJobWorld(canvas, { ...options, colour }), [colour]),
    picture = useMemo(() => (job === 'bridge' ? <StopPic id="bridge" /> : JOB_PIC[job]), [job]);
  const done = (misses) => {
    const now = jobDone(save, stop, misses),
      { n } = skillOf(now.save, job);
    store(now.save);
    setRound(ROUNDS);
    news.current = now.all ? 'all' : now.first ? 'stamp' : 'quiet';
    onGameEvent?.('trainbuilder', 'level_completed', { level: n });
    onCelebrate?.('You did it, train driver!', now.first ? 3 : 2, 0, 'trainbuilder', {
      quiet: true,
      rewardToken: rewardClaimToken('trainbuilder', `rail-${job}-${n}`),
    });
  };
  return (
    <div className="wp-game br-game br-job" data-board-focus="" data-little-game="trainbuilder" data-job={job}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={() => onHome(news.current)} label="Back to your train" />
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
        nextLabel="Back to your train"
        little={little}
        recall
        soundOn={soundOn}
        phaseOf={phaseOf}
        isOpen={isOpen}
        playSfx={playSfx}
        onMissed={() => onGameEvent?.('trainbuilder', 'answer_incorrect', { correct: false, masteryEligible: false })}
        onDone={done}
        onRound={setRound}
        onNext={() => onHome(news.current)}
      />
    </div>
  );
}
