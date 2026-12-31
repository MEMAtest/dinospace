import { useState } from 'react';
import { luckOf, newSeed } from '../../../../data/luck.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import JobShow from '../../jobs/JobShow.jsx';
import { ROUNDS, planTrick, readShow, saveShow, trickDone, trickOf } from './showPlan.js';
import { FACE, SHOW_LINES, TRICK_PIC } from './showWords.js';
import { createShowWorld } from './showWorld.js';

const phaseOf = ({ phase, round }) => `${phase}${round}`,
  faceOf = ({ who }) => FACE[who],
  isOpen = (phase) => /^(bell|ask)/.test(phase);

// One trick on the stage. `onNext()`: back to the cards.
export default function MemoryShow({ playerId, little, soundOn, playSfx, onCelebrate, onGameEvent, onRound, onNext }) {
  const [plan] = useState(() => {
    const show = readShow(playerId),
      kind = trickOf(show.n, luckOf(playerId, 'show'));
    return { show, ...planTrick(kind, { little, level: show.level, seed: newSeed() }) };
  });
  const done = (misses) => {
    saveShow(playerId, trickDone(plan.show, misses));
    onRound?.(ROUNDS);
    onGameEvent?.('memory', 'answer_correct', {
      correct: true,
      item: `show-${plan.kind}`,
      firstAttempt: !misses,
      masteryEligible: false,
    });
    onCelebrate?.('What a memory!', 1, 0, 'memory', {
      quiet: true,
      rewardToken: rewardClaimToken('memory', `show-${plan.show.n}`),
    });
  };
  return (
    <JobShow
      plan={plan}
      makeWorld={createShowWorld}
      lines={SHOW_LINES}
      picture={TRICK_PIC[plan.kind]}
      label="The memory show"
      nextLabel="Next cards"
      little={little}
      soundOn={soundOn}
      phaseOf={phaseOf}
      isOpen={isOpen}
      faceOf={faceOf}
      playSfx={playSfx}
      onMissed={() => onGameEvent?.('memory', 'answer_incorrect', { correct: false, masteryEligible: false })}
      onDone={done}
      onRound={onRound}
      onNext={onNext}
    />
  );
}
