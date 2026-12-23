import { speakOut, stopSpeaking } from '../../data/speakOut.js';
import Cue from '../shared/Cue.jsx';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dinoFoundNarration } from '../../data/batch3Narration.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import DinoIcon from '../shared/DinoIcon.jsx';
import { DinoSticker } from '../shared/StickerArt.jsx';
import dinoPark from '../../assets/puzzle-pop/dino-park.jpg';
import {
  DINO_DETECTIVE_NARRATION,
  DINO_DETECTIVE_WORLDS,
  DINO_SEARCH_SPOTS,
  createDinoDetectiveRun,
  createDinoRunSeed,
  getDinoCluePlan,
} from '../../data/dinoDetectiveBatch3.js';
import {
  readDinoDetectiveProgress,
  commitDinoDetectiveCompletion,
  rememberDinoDetectiveRun,
  recentDinoRunSignatures,
  createDinoDetectiveTransactionId,
  dinoRewardReceiptsToReconcile,
} from '../../data/dinoDetectiveProgress.js';

import FieldSearch, { Walker } from './FieldSearch.jsx';
import { caseFile, trailPoint, discoveries, bookmark, restoreTrail, checkedPlaces } from './trackClues.js';
import './trackGrove.css';

const isCompleted = (progress, world) => progress.completedWorldIds.includes(world.id);
const phaseName = (phase) => (phase === 'active' ? 'play' : phase === 'collection' ? 'map' : phase);
const DinoDetective = ({
  onBack,
  backLabel = 'Back to Explore & Languages',
  playSfx = () => {},
  speak = () => {},
  cancelNarration = () => {},
  soundOn,
  onToggleSound,
  onCelebrate = () => {},
  onGameEvent,
  onPhaseChange,
  playerId = 'amari',
}) => {
  const [progressState, setProgressState] = useState(() => readDinoDetectiveProgress(playerId));
  const progress = progressState.progress;
  const [phase, setPhase] = useState('map');
  const [worldIndex, setWorldIndex] = useState(0);
  const [run, setRun] = useState(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [found, setFound] = useState(false);
  const [identify, setIdentify] = useState(false);
  const [miss, setMiss] = useState('');
  const [hintStage, setHintStage] = useState(0);
  const [checked,setChecked] = useState([]);
  const wrongSpot=checked.at(-1);
  const [recall,setRecall] = useState(null);
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [pendingRewardReceipt, setPendingRewardReceipt] = useState(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [roundHadMistake, setRoundHadMistake] = useState(false);
  const [feedback, setFeedback] = useState(DINO_DETECTIVE_NARRATION.instruction);
  const nextLockRef = useRef(false);
  const finishLockRef = useRef(false);
  const completionTransactionRef = useRef(null);
  const reconciledRewardTokensRef = useRef(new Set());
  const world = DINO_DETECTIVE_WORLDS[worldIndex];
  const round = run?.rounds[roundIndex];
  const targetSpot = round && DINO_SEARCH_SPOTS.find(({ id }) => id === round.targetSpotId);
  const cluePlan = round && getDinoCluePlan(world.bandIndex, hintStage, round);
  const trailLength = cluePlan?.trail === 'full' ? 1 : 0.58;
  const tracks =
    targetSpot && Array.from({ length: 41 }, (_, i) => trailPoint(targetSpot, (trailLength * i) / 40));
  const visiblePaws = tracks?.filter((_, i) => i > 0 && i < 40 && i % (targetSpot.y > 50 ? 10 : 5) === 0);
  const notes = discoveries(world);
  const previousRuns = useRef([]);
  const resume = phase === 'map' && restoreTrail(playerId, progress);

  useEffect(() => {
    if (phase === 'active' && (roundIndex > 0 || checked.length || hintStage) && run && !found)
      bookmark(playerId, {
        index: worldIndex,
        seed: run.seed,
        recent: previousRuns.current,
        step: roundIndex,
        checked,
        mistakes,
        hints,
        hintStage,
        roundHadMistake,
      });
  }, [phase, playerId, worldIndex, run, roundIndex, mistakes, hints, hintStage, roundHadMistake, found, checked]);
  useEffect(() => {
    onPhaseChange?.(phaseName(phase));
  }, [onPhaseChange, phase]);
  const stopVoice = useCallback(() => {
    cancelNarration();
    stopSpeaking();
  }, [cancelNarration]);
  useEffect(() => {
    if (!soundOn || optionsOpen) stopVoice();
    return stopVoice;
  }, [soundOn, optionsOpen, stopVoice]);
  useEffect(() => {
    nextLockRef.current = false;
  }, [roundIndex]);

  const claimRewardReceipt = useCallback(
    (receipt, quiet = true) => {
      if (!receipt?.id || !Number.isInteger(receipt.awardedStars) || receipt.awardedStars <= 0) return true;
      const rewardToken = `dino:${receipt.id}`;
      if (reconciledRewardTokensRef.current.has(rewardToken)) return true;
      const claim = onCelebrate('Dinosaur world reward earned!', receipt.awardedStars * 4, 0, 'dino', {
        quiet,
        rewardToken,
      });
      if (!claim?.persisted) {
        setPendingRewardReceipt(receipt);
        setSaveError(
          'Your dinosaur facts are saved, but the reward is not confirmed yet. Retry before leaving this world.',
        );
        return false;
      }
      reconciledRewardTokensRef.current.add(rewardToken);
      setPendingRewardReceipt((current) => (current?.id === receipt.id ? null : current));
      setSaveError('');
      return true;
    },
    [onCelebrate],
  );

  useEffect(() => {
    if (phase !== 'map' || !progressState.ok) return;
    for (const receipt of dinoRewardReceiptsToReconcile(progressState.progress)) {
      if (reconciledRewardTokensRef.current.has(`dino:${receipt.id}`)) continue;
      if (!claimRewardReceipt(receipt, true)) break;
    }
  }, [claimRewardReceipt, phase, progressState]);

  const startWorld = (index) => {
    const currentRead = readDinoDetectiveProgress(playerId);
    const currentProgress = currentRead.ok ? currentRead.progress : progress;
    if (index > currentProgress.unlockedWorldIndex) return;
    stopVoice();
    const selected = DINO_DETECTIVE_WORLDS[index];
    const seed = createDinoRunSeed();
    const recent = currentRead.ok
      ? recentDinoRunSignatures(playerId, selected.id)
      : currentProgress.recentRunSignatures[selected.id] || [];
    previousRuns.current = recent;
    const nextRun = createDinoDetectiveRun(index, seed, recent);
    if (!nextRun) return;
    const remembered = rememberDinoDetectiveRun(playerId, selected.id, nextRun.signature);
    if (remembered?.ok) {
      const verified = readDinoDetectiveProgress(playerId);
      if (verified.ok) setProgressState(verified);
      setSaveError('');
    } else if (!remembered?.ok) {
      setSaveError(
        'Saved progress is unavailable. You can practise this world, but new progress will stay unsaved until it can be saved safely.',
      );
    }
    setIdentify(false);
    setMiss('');
    setWorldIndex(index);
    setRun(nextRun);
    setRoundIndex(0);
    setFound(false);
    setHintStage(0);
    setChecked([]);
    setRecall(null);
    setResult(null);
    setMistakes(0);
    setHints(0);
    setRoundHadMistake(false);
    nextLockRef.current = false;
    finishLockRef.current = false;
    completionTransactionRef.current = null;
    setSavingProgress(false);
    setFeedback(DINO_DETECTIVE_NARRATION.instruction);
    setPhase('active');
    if (isCompleted(currentProgress, selected))
      onGameEvent?.('dino', 'replay', { level: index, round: 0, seed, difficulty: selected.bandId });
    onGameEvent?.('dino', 'start', { level: index, round: 0, seed, difficulty: selected.bandId });
    onGameEvent?.('dino', 'question', { level: index, round: 1, seed, difficulty: selected.bandId });
    speak(DINO_DETECTIVE_NARRATION.instruction, {
      premium: false,
      segments: [DINO_DETECTIVE_NARRATION.instruction],
    });
    playSfx('launch');
  };

  const continueHunt = () => {
    stopVoice();
    setWorldIndex(resume.index);
    setRun(resume.run);
    setRoundIndex(resume.step);
    previousRuns.current = resume.recent;
    setHints(resume.hints);
    setHintStage(resume.hintStage);
    setMistakes(resume.mistakes);
    setRoundHadMistake(Boolean(resume.roundHadMistake));
    setFound(false);
    setChecked(checkedPlaces(resume.run.rounds,resume.step,resume.checked));
    setRecall(null);
    setIdentify(false);
    setMiss('');
    setFeedback(DINO_DETECTIVE_NARRATION.instruction);
    setPhase('active');
    nextLockRef.current = false;
    finishLockRef.current = false;
    completionTransactionRef.current = null;
  };
  const canReadNote = typeof window !== 'undefined';
  const sayNote = (text) => {
    if (!soundOn || !canReadNote) return;
    stopVoice();
    speakOut(text);
  };

  const chooseSpot = (spotId, species) => {
    if (phase !== 'active' || found || !round || (identify && !species)) return;
    const previous=run.rounds.slice(0,roundIndex).findIndex(r=>r.targetSpotId===spotId);
    if(previous>=0){
      setRecall(previous);
      sayNote(notes[previous]);
      return;
    }
    setRecall(null);
    if (spotId !== round.targetSpotId) {
      if(checked.includes(spotId))return;
      stopVoice();
      setChecked(old=>[...old,spotId]);
      setMistakes((value) => value + 1);
      setRoundHadMistake(true);
      setFeedback(DINO_DETECTIVE_NARRATION.wrong);
      speak(DINO_DETECTIVE_NARRATION.wrong, { premium: false, segments: [DINO_DETECTIVE_NARRATION.wrong] });
      onGameEvent?.('dino', 'answer_attempt', {
        level: worldIndex,
        round: roundIndex + 1,
        seed: run.seed,
        correct: false,
        firstAttempt: !roundHadMistake,
        independent: false,
        hints: hintStage,
        difficulty: world.bandId,
      });
      playSfx('wrong');
      return;
    }
    if (roundIndex === 4 && !species) {
      stopVoice();
      setIdentify(true);
      playSfx('pop');
      return;
    }
    if (species && species !== world.targetSpecies) {
      setMiss(species);
      setRoundHadMistake(true);
      setMistakes((value) => value + 1);
      onGameEvent?.('dino', 'answer_attempt', {
        level: worldIndex,
        round: roundIndex + 1,
        seed: run.seed,
        correct: false,
        firstAttempt: !roundHadMistake,
        independent: false,
        hints: hintStage,
        difficulty: world.bandId,
      });
      playSfx('pop');
      return;
    }
    setIdentify(false);
    setChecked([]);
    setRecall(null);
    stopVoice();
    if (roundIndex < 4) {
      setRoundIndex(roundIndex + 1);
      setHintStage(0);
      setRoundHadMistake(false);
      setFeedback(DINO_DETECTIVE_NARRATION.instruction);
      sayNote(notes[roundIndex]);
    } else {
      setFound(true);
      const narration = dinoFoundNarration(world);
      speak(narration.text, { premium: false, segments: narration.segments });
    }
    const independent = !roundHadMistake && hintStage === 0;
    onGameEvent?.('dino', 'answer_attempt', {
      level: worldIndex,
      round: roundIndex + 1,
      seed: run.seed,
      correct: true,
      firstAttempt: !roundHadMistake,
      independent,
      hints: hintStage,
      difficulty: world.bandId,
    });
    onGameEvent?.('dino', 'answer_correct', {
      level: worldIndex,
      round: roundIndex + 1,
      seed: run.seed,
      firstAttempt: !roundHadMistake,
      independent,
      hints: hintStage,
      difficulty: world.bandId,
    });
    if (roundIndex < 4)
      onGameEvent?.('dino', 'question', {
        level: worldIndex,
        round: roundIndex + 2,
        seed: run.seed,
        difficulty: world.bandId,
      });
    playSfx('success');
  };

  const showClue = () => {
    if (phase !== 'active' || found || !cluePlan || cluePlan.step >= cluePlan.maxStep) return;
    stopVoice();
    const nextStep = cluePlan.step + 1;
    const nextPlan = getDinoCluePlan(world.bandIndex, nextStep, round);
    setRecall(null);
    setHintStage(nextStep);
    setHints((value) => value + 1);
    setFeedback(nextPlan.exactText || nextPlan.regionText);
    if (nextPlan.exactText) speak(nextPlan.exactText, { premium: false, segments: [nextPlan.exactText] });
    onGameEvent?.('dino', 'hint', {
      level: worldIndex,
      round: roundIndex + 1,
      seed: run.seed,
      hints: nextStep,
      difficulty: world.bandId,
    });
  };

  const next = () => {
    if (!found || !run || nextLockRef.current) return;
    nextLockRef.current = true;
    stopVoice();
    if (finishLockRef.current) {
      nextLockRef.current = false;
      return;
    }
    finishLockRef.current = true;
    setSavingProgress(true);
    const stars = mistakes === 0 && hints === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    completionTransactionRef.current ||= createDinoDetectiveTransactionId();
    const completion = commitDinoDetectiveCompletion(
      playerId,
      world.id,
      stars,
      run.rounds.map(({ id }) => id),
      undefined,
      completionTransactionRef.current,
    );
    if (!completion.ok) {
      finishLockRef.current = false;
      nextLockRef.current = false;
      setSavingProgress(false);
      setSaveError(
        'This world is not saved yet. Your facts are still here. Retry saving when storage is available.',
      );
      setFeedback('Progress could not be saved. Your dinosaur facts are still here; retry saving this world.');
      return;
    }
    setProgressState({ ok: true, progress: completion.progress });
    setSavingProgress(false);
    if (
      completion.awardedStars > 0 &&
      !claimRewardReceipt(
        {
          id: completion.transactionId,
          worldId: world.id,
          awardedStars: completion.awardedStars,
        },
        false,
      )
    ) {
      finishLockRef.current = false;
      nextLockRef.current = false;
      setSaveError('Your dinosaur facts are saved, but the reward is not confirmed yet. Retry this result.');
      setFeedback('The world is saved. Retry to confirm its reward; your dinosaur facts are still here.');
      return;
    }
    setSaveError('');
    bookmark(playerId, null);
    setResult(completion);
    onGameEvent?.('dino', 'level_complete', {
      level: worldIndex,
      round: run.rounds.length,
      seed: run.seed,
      firstAttempt: mistakes === 0,
      independent: mistakes === 0 && hints === 0,
      hints,
      difficulty: world.bandId,
    });
    onGameEvent?.('dino', 'level_completed', {
      level: worldIndex,
      round: run.rounds.length,
      seed: run.seed,
      firstAttempt: mistakes === 0,
      independent: mistakes === 0 && hints === 0,
      hints,
      difficulty: world.bandId,
    });
    setPhase('complete');
    setFeedback(DINO_DETECTIVE_NARRATION.complete);
    speak(DINO_DETECTIVE_NARRATION.complete, { premium: false, segments: [DINO_DETECTIVE_NARRATION.complete] });
  };

  const back = () => {
    stopVoice();
    if (run && phase === 'active')
      onGameEvent?.('dino', 'leave', {
        level: worldIndex,
        round: roundIndex + 1,
        seed: run.seed,
        hints,
        difficulty: world.bandId,
      });
    onBack?.();
  };

  const closeOptions = () => setOptionsOpen(false);
  const showMap = () => {
    stopVoice();
    closeOptions();
    setPhase('map');
  };
  const showCollection = () => {
    stopVoice();
    closeOptions();
    setPhase('collection');
  };
  const startSelected = (index) => {
    closeOptions();
    startWorld(index);
  };
  const sayInstruction = () =>
    speak(DINO_DETECTIVE_NARRATION.instruction, {
      premium: false,
      segments: [DINO_DETECTIVE_NARRATION.instruction],
    });
  const showWrittenClue = () => {
    setFeedback(world.hint);
    speak(world.hint, { premium: false, segments: [world.hint] });
  };
  const readFoundFacts = () => {
    const narration = dinoFoundNarration(world);
    speak(narration.text, { premium: false, segments: narration.segments });
  };
  const newestWorld = DINO_DETECTIVE_WORLDS[progress.unlockedWorldIndex];
  const following = DINO_DETECTIVE_WORLDS[(worldIndex + 1) % DINO_DETECTIVE_WORLDS.length];
  const firstAction =
    phase === 'complete' && following.index <= progress.unlockedWorldIndex ? following : newestWorld;
  const options = [
    ...(phase === 'active'
      ? [
          ...(!found && !identify && soundOn
            ? [
                {
                  label: 'Hear instructions',
                  action: () => {
                    closeOptions();
                    sayInstruction();
                  },
                },
              ]
            : []),
          ...(!found && !identify
            ? [
                {
                  label: 'Read a clue',
                  action: () => {
                    closeOptions();
                    showWrittenClue();
                  },
                },
              ]
            : []),
          { label: 'Back to worlds', disabled: found && Boolean(saveError), action: showMap },
        ]
      : DINO_DETECTIVE_WORLDS.map((entry) => ({
          label: entry.name,
          description: entry.targetName,
          disabled: entry.index > progress.unlockedWorldIndex,
          button: isCompleted(progress, entry) ? 'Replay world' : 'Explore world',
          action: () => startSelected(entry.index),
        }))),
    {
      label: 'World sticker book',
      disabled: found && phase === 'active' && Boolean(saveError),
      action: showCollection,
    },
    {
      label: soundOn ? 'Turn sound off' : 'Turn sound on',
      action: () => {
        if (soundOn) cancelNarration();
        onToggleSound?.();
        closeOptions();
      },
    },
    { label: backLabel, action: back },
  ];

  if (!optionsOpen && (phase === 'map' || phase === 'complete')) {
    const complete = phase === 'complete';
    const display = complete ? world : resume ? DINO_DETECTIVE_WORLDS[resume.index] : firstAction;
    return (
      <div data-board-focus="" className="case-game case-start" style={{ '--park': 'url(' + dinoPark + ')' }}>
        <h1>{complete ? world.name + ' complete!' : 'Dino Detective'}</h1>
        <p>
          {complete
            ? result?.newlyEarnedSticker
              ? 'You earned a world sticker!'
              : 'Your best result is saved.'
            : resume
              ? display.targetName + ' · ' + resume.step + '/5 found'
              : 'Track ' + display.targetName + ' · 5 finds'}
        </p>
        <Walker world={display} />
        {complete && (
          <div className="case-prize">
            <DinoSticker species={world.targetSpecies} size={70} />
            {world.stickerName}
          </div>
        )}
        {!progressState.ok && <p role="alert">Saved progress unavailable. You can practise here.</p>}
        <footer>
          {pendingRewardReceipt ? (
            <button className="case-go" onClick={() => claimRewardReceipt(pendingRewardReceipt, true)}>
              Retry reward
            </button>
          ) : resume ? (
            <button data-keep-going="cover" className="case-go" onClick={continueHunt}>
              Continue: {display.name}
            </button>
          ) : (
            <button data-keep-going={complete ? '' : 'cover'} className="case-go" onClick={() => startSelected(firstAction.index)}>
              {isCompleted(progress, firstAction) ? 'Replay' : complete ? 'Next' : 'Explore'}: {firstAction.name}
            </button>
          )}
          <button onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
          {complete && <button onClick={showMap}>Back to worlds</button>}
        </footer>
      </div>
    );
  }
  if (optionsOpen || phase === 'collection')
    return (
      <div className="focus-game dino-focus" data-board-focus="">
        <main className={`focus-game-body${phase === 'collection' && !optionsOpen ? '' : ' is-menu'}`}>
          <header className="focus-game-heading">
            <h1>{optionsOpen ? 'Dino Detective' : 'World sticker book'}</h1>
          </header>
          {optionsOpen ? (
            <FocusMenu choices={options} onBack={closeOptions} />
          ) : (
            <>
              <p className="focus-game-message">
                {progress.earnedWorldStickerIds.length} of {DINO_DETECTIVE_WORLDS.length} world stickers
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DINO_DETECTIVE_WORLDS.map((entry) => {
                  const earned = progress.earnedWorldStickerIds.includes(entry.stickerId);
                  return (
                    <div key={entry.stickerId} className="rounded-xl bg-white p-3 text-center">
                      <div className="flex h-[60px] items-center justify-center">
                        {earned ? (
                          <DinoSticker species={entry.targetSpecies} size={56} />
                        ) : (
                          <span aria-hidden="true">🔒</span>
                        )}
                      </div>
                      <p className="font-bold">{entry.stickerName}</p>
                      <p className="text-sm">{earned ? 'Earned' : 'Locked'}</p>
                    </div>
                  );
                })}
              </div>
              <button type="button" className="focus-game-button mt-3" onClick={showMap}>
                Back to worlds
              </button>
            </>
          )}
        </main>
      </div>
    );

  const evidence = caseFile(world.targetSpecies, run.seed);
  const instruction =
    cluePlan.baselineText ||
    (cluePlan.trail === 'full'
      ? 'Follow the tracks. Tap or drag the lens!'
      : 'Follow the trail. Tap or drag the lens!');
  return (
    <div
      className="case-game"
      data-board-focus=""
      data-dino-world={world.id}
      style={{ '--park': 'url(' + dinoPark + ')' }}
    >
      <header>
        <div>
          <p>{world.name}</p>
          <h1>
            {identify
              ? 'Who left the tracks?'
              : found
                ? 'You found ' + world.targetName + '!'
                : 'Find ' + world.targetName}
          </h1>
        </div>
        {!found && !identify && roundIndex === 0 && <DinoIcon species={world.targetSpecies} size={52} />}
        <strong data-dino-finds="" aria-label="Finds">
          {roundIndex + Number(found)}/5
        </strong>
      </header>
      {identify ? (
        <section className="case-suspects">
          <h2>{evidence.clue}</h2>
          <div>
            {evidence.choices.map((w) => (
              <button
                key={w.id}
                data-suspect={w.targetSpecies}
                aria-label={w.targetName}
                data-miss={miss === w.targetSpecies}
                onClick={() => chooseSpot(round.targetSpotId, w.targetSpecies)}
              >
                <DinoIcon species={w.targetSpecies} size={156} />
                {w.targetName}
              </button>
            ))}
          </div>
          <p role="status">{miss ? 'Look again. Try another dinosaur.' : 'Tap the dinosaur that matches.'}</p>
        </section>
      ) : found ? (
        <section className="case-review">
          <Walker world={world} />
          <div role="status">
            <h2>{evidence.clue}</h2>
            <p>{world.targetFact}</p>
            <p>{world.sceneFact}</p>
            <small>Drag to turn the dinosaur.</small>
          </div>
        </section>
      ) : (
        <>
          {roundIndex > 0 && (
            <section className="case-discovery">
              <Walker world={world} />
              <div>
                <b>
                  Clue {(recall ?? (roundIndex - 1)) + 1} · {world.targetName}
                </b>
                <p data-track-fact="" aria-live="polite">
                  {notes[recall ?? (roundIndex - 1)]}
                </p>
              </div>
            </section>
          )}
          <p className="case-cue" role="status">
            {feedback === DINO_DETECTIVE_NARRATION.instruction
              ? instruction
              : wrongSpot && feedback === DINO_DETECTIVE_NARRATION.wrong
                ? 'Keep looking! Try another hiding place.'
                : feedback}
          </p>
          <FieldSearch
            world={world}
            round={round}
            cluePlan={cluePlan}
            checked={checked}
            discoveries={run.rounds.slice(0,roundIndex).map(r=>r.targetSpotId)}
            recall={recall}
            paws={visiblePaws}
            chooseSpot={chooseSpot}
          >
            {targetSpot && cluePlan?.trail !== 'none' && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <path
                  d={'M ' + tracks.map((p) => p.x + ' ' + p.y).join(' L ')}
                  fill="none"
                  stroke="#72522e"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={world.bandIndex === 0 ? 6 : 4}
                  strokeDasharray="2 10" opacity={0.55}
                />
              </svg>
            )}
            {cluePlan.trail !== 'none' &&
              visiblePaws.map((point, i) => (
                <span
                  className="case-track"
                  aria-hidden="true"
                  key={roundIndex + '-' + i}
                  style={{ left: point.x + '%', top: point.y + '%', '--turn': (targetSpot.y > 50 ? targetSpot.x < 50 ? '-45deg' : '45deg' : '0deg'), '--delay': i * 85 + 'ms' }}
                >
                  <svg viewBox="0 0 32 32">
                    <path d="M14 12Q15 -9 19 11L20 15Q35 0 26 18L22 25Q16 31 10 25L6 18Q-3 0 12 15Z" />
                  </svg>
                </span>
              ))}
          </FieldSearch>
        </>
      )}
      {saveError && <p role="alert">{saveError}</p>}
      <footer>
        {found ? (
          <>
            <button data-keep-going="round" className="case-go" type="button" onClick={next} disabled={savingProgress}>
              {savingProgress
                ? 'Saving world…'
                : pendingRewardReceipt
                  ? 'Retry reward'
                  : saveError
                    ? 'Retry saving world'
                    : 'Finish world'}
            </button>
            {soundOn && (
              <button type="button" onClick={readFoundFacts}><Cue kind="hear">Hear the facts</Cue></button>
            )}
          </>
        ) : (
          !identify &&
          cluePlan.step < cluePlan.maxStep && (
            <button type="button" className="case-go" onClick={showClue}>
              {cluePlan.buttonLabel}
            </button>
          )
        )}
        {roundIndex > 0 && !found && !identify && soundOn && canReadNote && (
          <button onClick={() => sayNote(notes[recall ?? (roundIndex - 1)])}><Cue kind="hear">Hear fact</Cue></button>
        )}
        <button type="button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
      </footer>
    </div>
  );
};

export default DinoDetective;
