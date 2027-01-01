import { useCallback, useEffect, useRef, useState } from 'react';
import Shelf from './Shelf.jsx';
import Puzzle from './Puzzle.jsx';
import { SIZES, STARS } from './jigsawShape.js';
import { finishPuzzle, oldDone, openPuzzle, puzzleKey, readSave, updatePuzzle, writeSave } from './jigsawStore.js';
import { nextPicture, pictureById, PICTURES } from './pictures.js';
import { SAY, SIZE_LINES } from './jigsawWords.js';
import { PUZZLE_POP_CHAPTERS } from '../../../../data/puzzlePopBatch2.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import './jigsaw.css';

// Only a page that was reloaded inside the game goes straight back to the
// puzzle; opening the game from a picture always shows the shelf first.
let resumeAfterReload = typeof location !== 'undefined' && /^#\/play\/(jigsaws|dinojigsaw|puzzle)\b/.test(location.hash)
  && globalThis.performance?.getEntriesByType?.('navigation')[0]?.type === 'reload';
const newSeed = () => Math.floor(Math.random() * 0xfffffffe) + 1;

export default function Jigsaws({ playerId, bigKid, speak, playSfx, soundOn, onToggleSound, onBack, cancelNarration, onCelebrate, onGameEvent, onPhaseChange }) {
  const [save, setSave] = useState(() => readSave(playerId, bigKid));
  const [old] = useState(() => oldDone(playerId, PUZZLE_POP_CHAPTERS));
  // A finished puzzle leaves the save, so keep it here while it is celebrated.
  const [open, setOpen] = useState(() => (resumeAfterReload && save.current ? { key: save.current, run: save.progress[save.current] } : null));
  const [reward, setReward] = useState(null);
  const now = useRef(save);
  const said = useRef(false);

  const store = useCallback((next) => { now.current = next; writeSave(playerId, next); setSave(next); }, [playerId]);

  useEffect(() => { resumeAfterReload = false; }, []);
  useEffect(() => () => cancelNarration?.(), [cancelNarration]);
  useEffect(() => { onPhaseChange?.(open ? 'saved' : 'intro'); }, [onPhaseChange, open]);
  useEffect(() => {
    if (open || said.current) return;
    said.current = true;
    speak?.(SAY.pick);
  }, [open, speak]);

  const start = useCallback((pictureId, size) => {
    const next = openPuzzle(now.current, pictureId, size, newSeed());
    const key = puzzleKey(pictureId, size);
    store(next);
    setReward(null);
    setOpen({ key, run: next.progress[key] });
  }, [store]);
  const toShelf = () => {
    store({ ...now.current, current: null });
    setOpen(null);
  };
  const chooseSize = (size) => {
    playSfx?.('tap');
    store({ ...now.current, size });
    speak?.(SIZE_LINES[size]);
  };
  const openFromShelf = useCallback((pictureId) => { playSfx?.('click'); start(pictureId, now.current.size); }, [playSfx, start]);

  const change = useCallback((key, patch) => {
    store(updatePuzzle(now.current, key, patch));
    setOpen((current) => (current?.key === key ? { key, run: { ...current.run, ...patch } } : current));
  }, [store]);
  const restart = (key) => change(key, { seed: newSeed(), placed: [], edges: false });

  // Stars are saved before the unfinished puzzle is put away. The receipt is
  // tied to this attempt, so a reload here never pays twice.
  const finished = useCallback((key, seed) => {
    const [pictureId, size] = key.split(':');
    const stars = STARS[size];
    const result = onCelebrate?.('You built it!', stars, 0, 'jigsaws', { rewardToken: rewardClaimToken('jigsaws', `${pictureId}-${size}-${seed}`) });
    if (result?.persisted === false) { setReward({ key, seed, saved: false }); return; }
    setReward({ key, seed, saved: true, stars });
    if (now.current.progress[key]) {
      store(finishPuzzle(now.current, key));
      onGameEvent?.('jigsaws', 'level_completed', { level: Number(size), seed });
    }
  }, [onCelebrate, onGameEvent, store]);

  if (!open) return <div className="jg" data-board-focus="" data-little-game="jigsaws">
    <Shelf save={save} old={old} onSize={chooseSize} onOpen={openFromShelf} onBack={onBack} soundOn={soundOn} onToggleSound={onToggleSound} />
  </div>;

  const [pictureId, size] = open.key.split(':');
  const picture = pictureById(pictureId);
  const harder = SIZES[SIZES.indexOf(Number(size)) + 1];
  return <div className="jg" data-board-focus="" data-little-game="jigsaws">
    <Puzzle key={`${open.key}:${open.run.seed}`} picture={picture ?? PICTURES[0]} size={Number(size)} run={open.run}
      onChange={(patch) => change(open.key, patch)} onRestart={() => restart(open.key)} onShelf={toShelf}
      onFinished={() => finished(open.key, open.run.seed)} reward={reward?.key === open.key && reward.seed === open.run.seed ? reward : null}
      onNext={() => start(nextPicture(pictureId, (id) => now.current.done[id]?.includes(Number(size))).id, Number(size))}
      onHarder={harder ? () => start(pictureId, harder) : null} onAgain={() => start(pictureId, Number(size))} harder={harder}
      speak={speak} playSfx={playSfx} />
  </div>;
}
