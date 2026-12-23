import Cue from '../shared/Cue.jsx';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import MissionFlow from './MissionFlow.jsx';
import { readHangmanBookmark, rescueKeys, SHIELDS as MAX_MISTAKES } from '../../data/hangmanBookmark.js';
import { storeBookmark } from '../../data/mathsBookmark.js';
import { learningPictureFor } from '../learning/pictureClues.js';
import { SPELLING_WORD_ART } from '../../data/spellingStudio.js';
import { WordCell } from './WordCell.jsx';
import './rescueTrail.css';
import { Shield, Volume2, ZoomIn, ZoomOut } from 'lucide-react';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import rescueDinoArt from '../../assets/little/detective-trex.webp';
import { getTaughtGraphemes, makeLearningEvent } from '../../data/literacy.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import { HANGMAN_LEVELS, hangmanWordsForLevel, makeHangmanQueue, makeHangmanSeed, markHangmanWordRescued, nextHangmanWordIndex } from '../../data/hangmanLevels.js';
import { commitHangmanLevel, hangmanPointsForRun, isHangmanLevelUnlocked, positiveHangmanRewardTransactions, readHangmanProgress, rememberHangmanWord } from '../../data/hangmanProgress.js';

function Picture({ word }) {
  const art = SPELLING_WORD_ART[word.word] || learningPictureFor(word.word);
  if (art) return <img alt="" src={art.src} />;
  return <WordCell word={word.word} fallback={<span>{word.emoji}</span>} />;
}

const freshRound = () => ({ guessedLetters: [], roundState: 'playing', hintsUsed: 0, hadMistake: false, repeated: false });

const HangmanExperience = ({ onBack, onNextGame, onPhaseChange, playSfx = () => {}, soundOn = true, onToggleSound = () => {}, cancelNarration = () => {}, onCelebrate = () => {}, onGameEvent = () => {}, playerId = 'amari' }) => {
  const [progress, setProgress] = useState(() => readHangmanProgress(playerId));
  const taughtSounds = useMemo(() => getTaughtGraphemes(), []);
  const [draft] = useState(() => readHangmanBookmark(playerId, progress, taughtSounds));
  const [recentWords, setRecentWords] = useState(() => draft?.recent ?? progress.recentWordsByLevel[progress.currentLevel] ?? []);
  const [speaking, setSpeaking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draftFailed, setDraftFailed] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [phase, setPhase] = useState('play');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(() => draft?.level ?? progress.currentLevel);
  const [clueOnly, setClueOnly] = useState(draft?.clueOnly ?? false);
  useLayoutEffect(() => { window.scrollTo(0, 0); }, [phase, selectedLevel]);
  const [runSeed, setRunSeed] = useState(() => draft?.seed ?? makeHangmanSeed());
  const [wordIndex, setWordIndex] = useState(draft?.index ?? 0);
  const [round, setRound] = useState(() => draft?.round ?? freshRound());
  const [runStats, setRunStats] = useState({ rescued: draft?.saved.length ?? 0, firstTry: draft?.firstTry ?? 0 });
  const [awaitingLevelFinish, setAwaitingLevelFinish] = useState(draft?.saved.length === HANGMAN_LEVELS[selectedLevel].target);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [hintFeedback, setHintFeedback] = useState('');
  const [lastRewardDelta, setLastRewardDelta] = useState(null);
  const [pendingReward, setPendingReward] = useState(null);

  const completedWordRef = useRef('');
  const rescuedWordIdsRef = useRef(new Set(draft?.saved));
  const audioRef = useRef(null);
  const cancelNarrationRef = useRef(cancelNarration);
  const successRef = useRef(null);
  const runAttemptIdRef = useRef(HANGMAN_LEVELS[selectedLevel].id + '-' + runSeed);
  const finishingRef = useRef(false);
  const completionEventsRef = useRef(new Set());
  useEffect(() => { cancelNarrationRef.current = cancelNarration; }, [cancelNarration]);
  const stopWordAudio = useCallback(() => {
    setSpeaking(false);
    const audio = audioRef.current;
    if (audio) { audio.onended = null; audio.pause?.(); audioRef.current = null; }
    cancelNarrationRef.current();
  }, []);

  const level = HANGMAN_LEVELS[selectedLevel];
  const practiceWords = useMemo(() => makeHangmanQueue(selectedLevel, taughtSounds, { seed: runSeed, recent: recentWords }), [selectedLevel, runSeed, taughtSounds, recentWords]);
  const word = practiceWords[wordIndex] || { id: '', word: '', family: '', category: '', clue: '', emoji: '🔒' };
  const wordLetters = useMemo(() => [...new Set(word.word.split(''))], [word.word]);
  const guessedLetters = round.guessedLetters;
  const wrongLetters = useMemo(() => guessedLetters.filter((letter) => !word.word.includes(letter)), [guessedLetters, word.word]);
  const shieldsLeft = MAX_MISTAKES - wrongLetters.length;
  const isRoundOver = round.roundState !== 'playing';
  const wordAudio = useMemo(() => word.word ? getOfflineVoiceClip(word.word, 'en-US') : null, [word.word]);
  const keyboardLetters = useMemo(() => rescueKeys(word.word, selectedLevel, runSeed, wordIndex), [word.word, selectedLevel, runSeed, wordIndex]);
  useEffect(() => {
    if (phase !== 'play' || !word.id || !progress.persistenceSafe || saveFailed) return;
    setDraftFailed(!storeBookmark(playerId, 'hangman', {
      level: selectedLevel, seed: runSeed, recent: recentWords, index: wordIndex, id: word.id,
      saved: [...rescuedWordIdsRef.current], firstTry: runStats.firstTry, guesses: round.guessedLetters,
      helped: Boolean(round.hintsUsed), retried: round.hadMistake, clueOnly,
    }));
  }, [phase, word.id, playerId, selectedLevel, runSeed, recentWords, wordIndex, runStats, round, clueOnly, progress.persistenceSafe, saveFailed]);
  const poolForLevel = (index) => hangmanWordsForLevel(index, getTaughtGraphemes());
  const unlocked = (index) => isHangmanLevelUnlocked(progress, index);
  const completed = (index) => progress.completedLevels.includes(index);

  useEffect(() => { onPhaseChange?.(phase); }, [onPhaseChange, phase]);
  useEffect(() => { if (phase === 'finish') successRef.current?.focus({ preventScroll: true }); }, [phase]);
  useEffect(() => {
    if (!soundOn) {
      audioRef.current?.pause?.();
      audioRef.current = null;
      cancelNarrationRef.current();
    }
  }, [soundOn]);
  useEffect(() => () => { audioRef.current?.pause?.(); audioRef.current && (audioRef.current.onended = null); audioRef.current = null; cancelNarrationRef.current(); }, []);

  const claimReward = useCallback((transactionId, rewardDelta) => onCelebrate('Dino level saved!', rewardDelta * 4, 0, 'hangman', { quiet: true, rewardToken: `hangman:${transactionId}` }), [onCelebrate]);
  const reconcileSavedRewards = useCallback((savedProgress) => {
    for (const transaction of positiveHangmanRewardTransactions(savedProgress)) {
      const receipt = claimReward(transaction.transactionId, transaction.rewardDelta);
      if (!receipt?.persisted) {
        setPendingReward(transaction);
        return false;
      }
    }
    setPendingReward(null);
    return true;
  }, [claimReward]);
  useEffect(() => {
    const savedProgress = readHangmanProgress(playerId);
    const timer = setTimeout(() => reconcileSavedRewards(savedProgress), 0);
    return () => clearTimeout(timer);
  }, [playerId, reconcileSavedRewards]);

  const playWordAudio = useCallback(() => {
    stopWordAudio();
    if (!soundOn || !wordAudio) return;
    const audio = new Audio(wordAudio);
    audioRef.current = audio;
    setSpeaking(true);
    setAudioFailed(false);
    audio.onended = () => { if (audioRef.current === audio) { setSpeaking(false); audioRef.current = null; } };
    const fail = () => { if (audioRef.current === audio) { setSpeaking(false); setAudioFailed(true); audioRef.current = null; } };
    audio.onerror = fail;
    audio.play().catch(fail);
  }, [soundOn, stopWordAudio, wordAudio]);

  useEffect(() => {
    if (phase !== 'play' || clueOnly || !wordAudio || !soundOn) return;
    const timer = setTimeout(() => { if (!audioRef.current) playWordAudio(); }, 150);
    return () => clearTimeout(timer);
  }, [word.id, runSeed, phase, clueOnly, playWordAudio, wordAudio, soundOn]);

  const startLevel = (index, nextProgress = readHangmanProgress(playerId)) => {
    const nextLevel = HANGMAN_LEVELS[index];
    const nextWords = poolForLevel(index);
    if (!nextLevel || !isHangmanLevelUnlocked(nextProgress, index) || nextWords.length < nextLevel.target) return;
    stopWordAudio();
    window.scrollTo(0, 0);
    const seed = makeHangmanSeed();
    setExpanded(false); setAudioFailed(false); setHintFeedback('');
    completedWordRef.current = '';
    setRecentWords(nextProgress.recentWordsByLevel[index] || []);
    setProgress(nextProgress); setSelectedLevel(index); setRunSeed(seed); setWordIndex(0);
    rescuedWordIdsRef.current = new Set();
    setRound(freshRound()); setRunStats({ rescued: 0, firstTry: 0 }); setAwaitingLevelFinish(false); setSaveFailed(false); setSaveStatus(''); setLastRewardDelta(null); finishingRef.current = false;
    runAttemptIdRef.current = `${nextLevel.id}-${seed}`;
    setPhase('play');
  };

  const goToLevelMap = () => {
    window.scrollTo(0, 0);
    stopWordAudio(); setPhase('intro'); setAwaitingLevelFinish(false); setSaveFailed(false);
    const savedProgress = readHangmanProgress(playerId);
    setProgress(savedProgress);
    reconcileSavedRewards(savedProgress);
  };

  const startNextWord = () => {
    if (!practiceWords.length || awaitingLevelFinish) return;
    stopWordAudio();
    if (word.word) {
      const recent = rememberHangmanWord(playerId, selectedLevel, word.word);
      if (recent.persisted) setProgress(recent);
    }
    completedWordRef.current = '';
    setHintFeedback(''); setExpanded(false); setAudioFailed(false);
    setRound(freshRound());
    setWordIndex((index) => nextHangmanWordIndex(practiceWords, index, rescuedWordIdsRef.current));
    if (soundOn) playSfx('swish');
  };

  const retryWord = () => {
    if (round.roundState !== 'lost') return;
    stopWordAudio(); completedWordRef.current = '';
    setRound({ ...freshRound(), hadMistake: true, guessedLetters: [word.word[0]], hintsUsed: 1 });
    setHintFeedback('Here is the first letter. Find the others!');
    if (!clueOnly) playWordAudio();
    if (soundOn) playSfx('launch');
  };

  const finishLevel = () => {
    if (!awaitingLevelFinish || finishingRef.current) return;
    finishingRef.current = true;
    stopWordAudio();
    const points = hangmanPointsForRun(runStats.firstTry, level.target);
    const result = commitHangmanLevel(playerId, selectedLevel, points, undefined, runAttemptIdRef.current);
    if (!result.persisted) {
      finishingRef.current = false; setSaveFailed(true); setSaveStatus(result.error || 'Progress could not be verified. Retry before finishing this level.');
      return;
    }
    if (result.rewardDelta > 0) {
      const receipt = claimReward(runAttemptIdRef.current, result.rewardDelta);
      if (!receipt?.persisted) {
        finishingRef.current = false;
        setPendingReward({ transactionId: runAttemptIdRef.current, levelIndex: selectedLevel, rewardDelta: result.rewardDelta });
        setSaveFailed(true); setSaveStatus('The level result is saved, but its reward could not be confirmed. Retry before leaving this result.');
        return;
      }
    }
    setPendingReward(null);
    setProgress(result); setSaveFailed(false); setSaveStatus(result.rewardDelta > 0 ? 'Level and reward saved. Your best score is recorded.' : 'Level saved. Your previous best stays in place.');
    storeBookmark(playerId, 'hangman', null);
    setLastRewardDelta(result.rewardDelta); setAwaitingLevelFinish(false); setPhase('finish');
    if (!completionEventsRef.current.has(runAttemptIdRef.current)) {
      completionEventsRef.current.add(runAttemptIdRef.current);
      onGameEvent?.('hangman', 'level_completed', { levelId: level.id, levelIndex: selectedLevel, attemptId: runAttemptIdRef.current, rescued: runStats.rescued, firstTryRescues: runStats.firstTry, points, replay: !result.newlyCompleted, rewardDelta: result.rewardDelta });
    }
    if (nextLevel && poolForLevel(selectedLevel + 1).length >= nextLevel.target) startLevel(selectedLevel + 1, result);
  };

  const retryPendingReward = () => {
    if (!pendingReward) return;
    const receipt = claimReward(pendingReward.transactionId, pendingReward.rewardDelta);
    if (receipt?.persisted) {
      setPendingReward(null);
      setSaveFailed(false);
      setSaveStatus('Saved reward confirmed.');
      if (phase === 'play' && awaitingLevelFinish) finishLevel();
    } else {
      setSaveStatus('Saved level is safe. Reward storage still needs a successful Retry.');
    }
  };

  const chooseLetter = (letter, { fromHint = false } = {}) => {
    if (round.roundState !== 'playing' || guessedLetters.includes(letter) || !word.word) return;
    if (!fromHint) setHintFeedback(word.word.includes(letter) ? '' : 'Try another letter!');
    const nextGuessed = [...guessedLetters, letter];
    setRound((current) => ({ ...current, guessedLetters: nextGuessed }));
    if (word.word.includes(letter)) {
      const solved = wordLetters.every((wordLetter) => nextGuessed.includes(wordLetter));
      if (solved && completedWordRef.current !== word.id) {
        completedWordRef.current = word.id;
        const firstTry = wrongLetters.length === 0 && round.hintsUsed === 0 && !fromHint && !round.hadMistake;
        const hints = round.hintsUsed || fromHint ? 1 : 0;
        const rescue = markHangmanWordRescued(rescuedWordIdsRef.current, word.id);
        rescuedWordIdsRef.current = rescue.rescuedWordIds;
        if (rescue.alreadyRescued) {
          setRound((current) => ({ ...current, roundState: 'won', repeated: true }));
          if (soundOn) playSfx('click');
          playWordAudio();
          const replay = progress.completedLevels.includes(selectedLevel);
          onGameEvent('hangman', 'word_repeated', { levelId: level.id, levelIndex: selectedLevel, attemptId: runAttemptIdRef.current, wordId: word.id, firstAttempt: firstTry, hints, replay, masteryEligible: false });
          onGameEvent('hangman', 'learning_attempt', makeLearningEvent({
            skill: 'known-word-consolidation', item: word.word, response: word.word, correct: true,
            firstTry, hints, difficulty: 'practice',
            extra: { masteryEligible: false, rescuedThisRun: false, family: word.family, levelId: level.id, category: word.category },
          }));
          return;
        }
        const nextStats = { rescued: runStats.rescued + 1, firstTry: runStats.firstTry + (firstTry ? 1 : 0) };
        setRunStats(nextStats); setRound((current) => ({ ...current, roundState: 'won' }));
        if (soundOn) playSfx('complete');
        playWordAudio();
        const replay = progress.completedLevels.includes(selectedLevel);
        onGameEvent('hangman', 'word_completed', { levelId: level.id, levelIndex: selectedLevel, attemptId: runAttemptIdRef.current, wordId: word.id, rescued: nextStats.rescued, firstAttempt: firstTry, hints, replay, masteryEligible: false });
        onGameEvent('hangman', 'learning_attempt', makeLearningEvent({
          skill: 'known-word-consolidation', item: word.word, response: word.word, correct: true,
          firstTry, hints, difficulty: 'practice',
          extra: { masteryEligible: false, family: word.family, levelId: level.id, category: word.category },
        }));
        if (nextStats.rescued >= level.target) setAwaitingLevelFinish(true);
      } else if (!solved) {
        if (soundOn) playSfx(fromHint ? 'sparkle' : 'pop');
      }
      return;
    }
    const nextMistakes = nextGuessed.filter((guess) => !word.word.includes(guess)).length;
    if (nextMistakes >= MAX_MISTAKES) {
      setRound((current) => ({ ...current, guessedLetters: nextGuessed, roundState: 'lost', hadMistake: true }));
      if (soundOn) playSfx('oops');
      playWordAudio();
      onGameEvent('hangman', 'word_missed', { levelId: level.id, levelIndex: selectedLevel, attemptId: runAttemptIdRef.current, wordId: word.id, mistakes: nextMistakes, hints: round.hintsUsed, masteryEligible: false });
    } else {
      setRound((current) => ({ ...current, hadMistake: true }));
      if (soundOn) playSfx('oops');
    }
  };

  const revealHint = () => {
    if (round.roundState !== 'playing' || round.hintsUsed >= 1) return;
    const letterToReveal = wordLetters.find((letter) => !guessedLetters.includes(letter));
    if (!letterToReveal) return;
    setRound((current) => ({ ...current, hintsUsed: 1 }));
    setHintFeedback('One letter found!');
    if (soundOn) playSfx('sparkle');
    chooseLetter(letterToReveal, { fromHint: true });
  };

  useEffect(() => {
    if (phase !== 'play' || optionsOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const letter = event.key.toUpperCase();
      if (/^[A-Z]$/.test(letter) && keyboardLetters.includes(letter)) {
        event.preventDefault(); chooseLetter(letter);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const closeOptions = () => setOptionsOpen(false);
  const nextLevel = HANGMAN_LEVELS[selectedLevel + 1];
  const canStart = index => unlocked(index) && poolForLevel(index).length >= HANGMAN_LEVELS[index].target;
  const openLevel = index => { closeOptions(); startLevel(index); };
  const audioAvailable = Boolean(wordAudio && soundOn && (!clueOnly || isRoundOver));
  const options = [
    ...(phase === 'intro' ? HANGMAN_LEVELS.map((item, index) => ({
      label: item.name, description: completed(index) ? 'Level saved. Replay these words.' : item.description,
      disabled: !canStart(index), button: 'Start rescue', action: () => openLevel(index),
    })) : []),
    ...(phase !== 'finish' ? [
      { label: clueOnly ? 'Turn clue-only mode off' : 'Turn clue-only mode on', description: 'In clue-only mode, listen to the recording after answering.', action: () => { setClueOnly(value => !value); closeOptions(); } },
    ] : []),
    ...(phase === 'play' && !isRoundOver ? [
      { label: 'Skip word', action: () => { closeOptions(); startNextWord(); } },
    ] : []),
    ...(phase === 'play' && round.roundState === 'lost' ? [{ label: 'Next word', action: () => { closeOptions(); startNextWord(); } }] : []),
    ...(phase === 'finish' ? [{ label: 'Replay level', action: () => openLevel(selectedLevel) }] : []),
    ...(phase !== 'intro' ? [{ label: 'Choose a level', action: () => { closeOptions(); goToLevelMap(); } }] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); closeOptions(); } },
    { label: 'Back to Read & Write', action: onBack },
  ];

  const advance = round.roundState === 'lost' ? retryWord : awaitingLevelFinish ? finishLevel : startNextWord;
  if (phase !== 'play' || optionsOpen || !practiceWords.length || practiceWords.length < level.target) return <div className="focus-game hangman-focus" data-board-focus="" data-hangman-level={level.id} data-hangman-phase={phase}>
    <main className="focus-game-body is-menu" tabIndex={phase === 'finish' ? -1 : undefined} ref={phase === 'finish' ? successRef : undefined}>
      <header className="focus-game-heading"><h1>{phase === 'finish' && !optionsOpen ? `${level.name} complete!` : 'Dino Hangman'}</h1></header>
      {optionsOpen ? <FocusMenu key={phase} choices={options} onBack={closeOptions} /> : phase === 'intro' ? <>
        <p className="focus-game-message">Read the clue. Choose letters to rescue the word.</p>
        {!progress.persistenceSafe && <p role="status" className="focus-game-message">Saved progress is unavailable. You can still practise the first level.</p>}
        {pendingReward && <p role="alert" className="focus-game-message">A saved level reward needs confirmation.</p>}
        <div className="focus-game-actions">
          {pendingReward ? <button type="button" className="focus-game-button is-primary" onClick={retryPendingReward}>Retry saved reward</button>
            : <button data-keep-going="cover" type="button" className="focus-game-button is-primary" disabled={!canStart(selectedLevel)} onClick={() => openLevel(selectedLevel)}>Start: {level.name}</button>}
          <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
        </div>
      </> : phase === 'finish' ? <>
        <p className="focus-game-message">{saveStatus || 'Your rescue level is saved.'} You rescued {runStats.rescued} words.</p>
        {lastRewardDelta > 0 && <p className="focus-game-message">{lastRewardDelta} reward points added.</p>}
        <div className="focus-game-actions">
          {nextLevel && canStart(selectedLevel + 1) ? <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={() => openLevel(selectedLevel + 1)}>Next: {nextLevel.name}</button>
            : !nextLevel && onNextGame && <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={onNextGame}>Next game</button>}
          <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>
          <button type="button" className="focus-game-button" onClick={onBack}>Finish</button>
        </div>
      </> : <>
        <p className="focus-game-message">Choose an earlier level or add taught sounds in Grown-ups.</p>
        <button type="button" className="focus-game-button" onClick={goToLevelMap}>Back to levels</button>
      </>}
    </main>
  </div>;

  return <div className="focus-game hangman-focus" data-board-focus="" data-hangman-level={level.id} data-hangman-phase="play" data-rescue-state={round.roundState} data-hangman-seed={runSeed}>
    <main className="focus-game-body">
      <header className="focus-game-heading">
        <p>{level.name}</p>
        <h1>{round.roundState === 'won' ? 'Word rescued!' : round.roundState === 'lost' ? 'Let’s try together!' : 'Tap the missing letters'}</h1>
      </header>
      <div className="hangman-rescue-counters">
        <p><span className="said">Rescued </span><span aria-hidden="true">🦕 </span><strong>{runStats.rescued}/{level.target}</strong></p>
        <div className="hangman-shields">
          <p aria-live="polite"><span className="said">Shields </span><span aria-hidden="true">🛡️ </span><strong data-shields-left>{shieldsLeft}</strong></p>
          <div aria-hidden="true">
            {Array.from({ length: MAX_MISTAKES }, (_, index) => <Shield key={index} data-ready={index < shieldsLeft || undefined} />)}
          </div>
        </div>
      </div>
      <div className="hangman-focus-clue" data-expanded={expanded}>
        <button type="button" className="rescue-picture" aria-label={audioAvailable ? 'Hear the word' : expanded ? 'Shrink picture' : 'Zoom picture'}
          onClick={() => { if (audioAvailable) playWordAudio(); else setExpanded(value => !value); }}>
          <Picture word={word} />
          <b aria-hidden="true">{audioAvailable ? <Volume2/> : expanded ? <ZoomOut/> : <ZoomIn/>}</b>
        </button>
        <img className="rescue-rex" src={rescueDinoArt} alt="" />
        <p>{word.clue}</p>
      </div>
      {isRoundOver ? <p role="status" className="rescue-note">{round.roundState === 'lost' ? 'Look at the letters in ' : 'You found '}{word.word}!</p>
        : hintFeedback && <p className="rescue-note" role="status">{hintFeedback}</p>}
      {audioFailed && <p role="status" className="rescue-note">Use the picture clue.</p>}
      {(!progress.persistenceSafe || draftFailed) && <p role="status" className="rescue-note">Practice only · saving unavailable</p>}
      {pendingReward && !saveFailed && <button className="focus-game-button" onClick={retryPendingReward}>Retry saved reward</button>}
      <div className="spelling-focus-spaces" aria-label={`Word has ${word.word.length} letters`}>
        {word.word.split('').map((letter, index) => {
          const visible = guessedLetters.includes(letter) || isRoundOver;
          return <span key={index} data-filled={visible} aria-label={visible ? `Letter ${letter}` : `Letter ${index + 1}, hidden`}>{visible ? letter : '•'}</span>;
        })}
      </div>
      {!isRoundOver && <div className="hangman-focus-keyboard" data-count={keyboardLetters.length} aria-label="Letter keyboard">
        {keyboardLetters.map(letter => {
          const guessed = guessedLetters.includes(letter);
          const correct = guessed && word.word.includes(letter);
          return <button key={letter} type="button" onClick={() => chooseLetter(letter)} disabled={guessed || awaitingLevelFinish}
            data-guess={guessed ? correct ? 'correct' : 'wrong' : undefined}
            aria-label={`${letter}${guessed ? correct ? ', correct letter' : ', not in the word' : ''}`}>{letter}</button>;
        })}
      </div>}
      {saveFailed && <p className="focus-game-message" role="alert">{saveStatus}</p>}
      <div className="focus-game-actions">
        {round.roundState === 'lost' && <button type="button" className="focus-game-button is-primary" onClick={retryWord}>Try this word again</button>}
        {round.roundState === 'won' && (awaitingLevelFinish
          ? <button data-keep-going="round" type="button" className="focus-game-button is-primary" onClick={finishLevel}>{saveFailed ? 'Retry save level' : 'Finish level'}</button>
          : <button data-keep-going="round" type="button" className="focus-game-button is-primary" onClick={startNextWord}>Next word</button>)}
        {isRoundOver && !saveFailed && <MissionFlow key={word.id} locked speechDone={!soundOn || !speaking} next={advance} delay={round.roundState === 'lost' ? 3200 : 2000} />}
        {!isRoundOver && round.hintsUsed < 1 && <button type="button" className="focus-game-button literacy-clue-button" onClick={revealHint}><Cue kind="hint">Hint</Cue></button>}
        <button type="button" className="focus-game-button" onClick={() => { stopWordAudio(); setOptionsOpen(true); }}><Cue kind="options">Options</Cue></button>
      </div>
    </main>
  </div>;
};

const DinoHangman = props => <HangmanExperience key={props.playerId || 'amari'} {...props} />;

export default DinoHangman;
