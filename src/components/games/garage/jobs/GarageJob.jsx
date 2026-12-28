import { useCallback, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import JobShow from '../../jobs/JobShow.jsx';
import { factsOf } from '../garagePlan.js';
import { ROUNDS, finishJob, jobOf, planJob } from './jobPlan.js';
import { JOB_LINES, JOB_PIC } from './jobWords.js';
import { createJobWorld } from './jobWorld.js';
import './garageJob.css';

const phaseOf = ({ open, round, at }) => `${open ? 'ask' : 'wait'}${round}-${at}`,
  // Where he is driving to.
  faceOf = ({ to }) => to && factsOf(to).pic,
  isOpen = (phase) => phase.startsWith('ask');

// One job for the town, with German words. `onHome(done)`: back to the garage.
export default function GarageJob({ game, save, store, car, onHome }) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onCelebrate, onGameEvent } = game,
    little = !bigKid,
    [round, setRound] = useState(0),
    [plan] = useState(() =>
      planJob(jobOf(save.jobs), { little, level: save.skill, seed: save.jobs * 7919 + (little ? 13 : 7), words: save.words }),
    ),
    // Which words he heard here, and which of them he got at once.
    learned = useRef({});
  const house = useMemo(
      () => ({
        car,
        driver: playerId === 'askia' ? 'askia' : 'amari',
        met: (word) => Boolean(save.words[word]) || word in learned.current,
        heard: (word, ok) => {
          if (!(word in learned.current)) learned.current[word] = ok;
        },
      }),
      // The words are those from before this job.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    ),
    makeWorld = useCallback((canvas, options) => createJobWorld(canvas, { ...options, house }), [house]),
    seen = useCallback((n) => setRound(n), []);
  const done = (misses) => {
    const next = finishJob(save, misses, learned.current);
    store(next);
    setRound(ROUNDS);
    onGameEvent?.('german', 'level_completed', { level: next.jobs });
    onCelebrate?.('You helped the town!', 2, 0, 'german', {
      quiet: true,
      rewardToken: rewardClaimToken('german', `job-${next.jobs}`),
    });
  };
  return (
    <div className="wp-game gg-game gj-game" data-board-focus="" data-job={plan.kind}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={() => onHome(false)} label="Back to your cars" />
        <h1 className="sr-only">Help the town</h1>
        <p className="gj-dots" aria-label={`${round} of ${ROUNDS} done`}>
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
        picture={JOB_PIC[plan.kind]}
        label="A job for the town"
        nextLabel="Back to the garage"
        little={little}
        soundOn={soundOn}
        phaseOf={phaseOf}
        isOpen={isOpen}
        faceOf={faceOf}
        playSfx={playSfx}
        onMissed={() => onGameEvent?.('german', 'answer_incorrect', { correct: false, masteryEligible: false })}
        onDone={done}
        onRound={seen}
        onNext={() => onHome(true)}
      />
    </div>
  );
}
