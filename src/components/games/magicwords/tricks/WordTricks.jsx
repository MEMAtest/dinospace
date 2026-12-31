import { useCallback, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import JobShow from '../../jobs/JobShow.jsx';
import { ROUNDS, planTrick, readTricks, saveTricks, trickDone, trickOf } from './trickPlan.js';
import { TRICK_LINES, TRICK_PIC } from './trickWords.js';
import { createTrickWorld } from './trickWorld.js';
import { luckOf, newSeed } from '../../../../data/luck.js';
import './wordTricks.css';

const phaseOf = ({ open, round, at }) => `${open ? 'ask' : 'wait'}${round}-${at}`,
  isOpen = (phase) => phase.startsWith('ask');

// One trick between the words. `onNext()`: back to his magic meadow.
export default function WordTricks({
  playerId,
  bigKid,
  soundOn,
  onToggleSound,
  cancelNarration,
  playSfx,
  onBack,
  onCelebrate,
  onGameEvent,
  onNext,
}) {
  const little = !bigKid,
    [round, setRound] = useState(0),
    [plan] = useState(() => {
      const tricks = readTricks(playerId),
        kind = trickOf(tricks.n, luckOf(playerId, 'tricks'));
      return { tricks, ...planTrick(kind, { little, level: tricks.level, seed: newSeed() }) };
    });
  const seen = useCallback((n) => setRound(n), []);
  const done = (misses) => {
    saveTricks(playerId, trickDone(plan.tricks, misses));
    setRound(ROUNDS);
    onGameEvent?.('magicwords', 'answer_correct', {
      correct: true,
      item: `trick-${plan.kind}`,
      firstAttempt: !misses,
      masteryEligible: false,
    });
    onGameEvent?.('magicwords', 'level_completed');
    onCelebrate?.('Word wizard!', 3, 0, 'magicwords', {
      quiet: true,
      rewardToken: rewardClaimToken('magicwords', `trick-${plan.tricks.n}`),
    });
  };
  return (
    <div className="mw-game wt-game" data-board-focus="" data-trick={plan.kind}>
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={onBack} />
        <h1 className="sr-only">Magic Words</h1>
        <p className="wt-dots" aria-label={`${round} of ${ROUNDS} done`}>
          {Array.from({ length: ROUNDS }, (_, i) => (
            <i key={i} data-on={i < round || undefined} data-now={i === round || undefined} aria-hidden="true">
              ⭐
            </i>
          ))}
        </p>
        <button
          type="button"
          className="mw-top"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <b aria-hidden="true">Sound</b>
        </button>
      </header>
      <JobShow
        plan={plan}
        makeWorld={createTrickWorld}
        lines={TRICK_LINES}
        picture={TRICK_PIC[plan.kind]}
        label="A trick with words"
        nextLabel="More words"
        little={little}
        soundOn={soundOn}
        phaseOf={phaseOf}
        isOpen={isOpen}
        playSfx={playSfx}
        onMissed={() => onGameEvent?.('magicwords', 'answer_incorrect', { correct: false, masteryEligible: false })}
        onDone={done}
        onRound={seen}
        onNext={onNext}
      />
    </div>
  );
}
