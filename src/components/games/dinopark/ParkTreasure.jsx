import { DINO_NAME } from '../dinorescue/rescueWords.js';
import { GIFTS, canDo } from './treasureList.js';

// What he sees at a treasure: the dinosaurs to choose from, the ring to tap, and what was in the chest.
export default function ParkTreasure({ one, pictures, glow, spot, onChoose, onTap }) {
  if (!one) return null;
  const { id, gift, step, choices, wrong, prize } = one;
  if (step === 'who' || step === 'gone')
    return (
      <div
        className="dr-tray dp-who"
        data-gift={gift}
        data-gone={step === 'gone' || undefined}
        role="group"
        aria-label="Which dinosaur can do it?"
      >
        {choices.map((dino) => (
          <button
            key={dino}
            type="button"
            className="dr-key"
            data-key={dino}
            data-can={canDo(gift, dino) || undefined}
            data-off={wrong.includes(dino) || undefined}
            data-right={glow === dino || undefined}
            disabled={step === 'gone' || wrong.includes(dino)}
            aria-label={DINO_NAME[dino]}
            onClick={() => onChoose(dino)}
          >
            {pictures[`dino:${dino}`] && <img src={pictures[`dino:${dino}`]} alt="" draggable={false} />}
          </button>
        ))}
      </div>
    );
  if (step === 'won')
    return (
      <div className="dp-won" role="status">
        {pictures[`prize:${prize}`] && <img src={pictures[`prize:${prize}`]} alt={prize} draggable={false} />}
      </div>
    );
  return (
    <button
      key={`${id}-${step}`}
      ref={spot}
      type="button"
      className="dp-tap"
      data-key="tap"
      data-id={id}
      data-chest={step === 'chest' || undefined}
      hidden
      aria-label={step === 'chest' ? 'Open the treasure chest' : `Tap ${GIFTS[gift].taps} times`}
      onClick={onTap}
    />
  );
}
