import Cue from '../shared/Cue.jsx';
import { WordCell } from './WordCell.jsx';
import { useTileDrop } from './useTileDrop.js';
import MissionFlow from './MissionFlow.jsx';
import Refresh from '../shared/Refresh.jsx';
import { storeBookmark } from '../../data/mathsBookmark.js';
import './wordTrail.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getPraise, saveSafe, shuffle } from '../../utils.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import { DECODABLE_CAPTIONS, getTaughtGraphemes, LITERACY_PROFILE_KEY, makeLearningEvent } from '../../data/literacy.js';
import { appendSpellingRecent, decodableSpellingWords, spellingLevelWords, makeSpellingQueue, qualifiesForIndependentSpelling, spellingAttemptAttribution, spellingCaptionSegments, spellingSessionMode, SPELLING_PREANSWER_CUES, SPELLING_RECENT_KEY, SPELLING_WORD_ART, spellingTrickyWordsForPhase } from '../../data/spellingStudio.js';
import { commitSpellingAttempt, commitSpellingWritingSample, readSpellingProgress } from '../../data/spellingProgress.js';
import { useGameDifficulty } from '../../hooks/useGameDifficulty.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { GameBackButton } from '../shared/Navigation.jsx';
import { learningPictureFor } from '../learning/pictureClues.js';

const LETTER_BANK = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o', 'c', 'k', 'e', 'u', 'r', 'h', 'b', 'f', 'l', 'sh', 'ch', 'th', 'ai', 'ee', 'oa', 'oo'];

const speakPackaged = (speak, text, segments = [text]) => {
  if (typeof speak !== 'function' || !text || !Array.isArray(segments) || segments.length === 0
    || segments.some((segment) => !getOfflineVoiceClip(segment, 'en-US'))
    || segments.join(' ') !== text) return false;
  speak(text, { premium: false, segments });
  return true;
};

const newSpellingAttemptId = () => {
  try { return globalThis.crypto?.randomUUID?.() || `spelling-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  catch { return `spelling-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
};

const MODES = [
  { id: 'copy', label: 'Learn it', short: 'See and build', icon: '👀' },
  { id: 'missing', label: 'Sound gap', short: 'Find one sound', icon: '👂' },
  { id: 'spell', label: 'Spell it', short: 'Hear and build', icon: '✍️' },
  { id: 'tricky', label: 'Tricky words', short: 'Remember by heart', icon: '⭐' },
  { id: 'caption', label: 'Write it', short: 'Copy a caption', icon: '📝' },
];

const makeTiles = (graphemes, distractors = 0, taught = getTaughtGraphemes()) => {
  const extras = shuffle(LETTER_BANK.filter((letter) => taught.has(letter) && !graphemes.includes(letter))).slice(0, distractors);
  return shuffle([...graphemes, ...extras].map((letter, index) => ({ letter, id: `${letter}-${index}` })));
};

const makeMissingOptions = (graphemes, missingIndex, taught = getTaughtGraphemes()) => {
  const answer = graphemes[missingIndex];
  const decoys = shuffle(LETTER_BANK.filter((letter) => taught.has(letter) && letter !== answer)).slice(0, 3);
  return shuffle([answer, ...decoys]);
};

const STAGE_NAMES = ['Copy the word', 'Find the missing sound', 'Build the whole word', 'Four-letter explorer', 'Five-letter builder', 'Long-word challenge'];
const WordBuilder = ({ playerId, replayCopy, onBack, playSfx, soundOn, onToggleSound, speak, onCelebrate, onGameEvent, sessionTarget = 0, sessionLevel = 0, onReviewComplete, sessionSaveError = '', sessionSaving = false, initialPracticeMode, hideOptionalPractice = false, suppressPracticeRewards = false }) => {
  const difficulty = useGameDifficulty('words');
  const [runDifficulty] = useState(difficulty);
  const [selectedMode, setSelectedMode] = useState(() => initialPracticeMode || (runDifficulty === 'challenge' ? 'spell' : runDifficulty === 'growing' ? 'missing' : 'copy'));
  const mode = sessionTarget > 0 ? spellingSessionMode(sessionLevel) : selectedMode;
  const [run] = useState(() => {
    const taught = getTaughtGraphemes();
    const seed = Math.floor(Math.random() * 0xFFFFFFFF);
    const eligible = sessionTarget > 0 ? spellingLevelWords(sessionLevel, taught) : decodableSpellingWords(taught);
    let recent = [];
    try {
      const savedRecent = JSON.parse(globalThis.localStorage?.getItem(SPELLING_RECENT_KEY) || '[]');
      recent = Array.isArray(savedRecent) ? savedRecent : [];
    } catch { /* start with no recent words */ }
    if (sessionTarget > 0) {
      try {
        const draft = JSON.parse(localStorage.getItem(playerId + '_words_bookmark_v1'));
        if (draft && draft.level === sessionLevel && draft.target === sessionTarget &&
          Number.isSafeInteger(draft.seed) && Array.isArray(draft.recent) && draft.recent.length <= 8 &&
          draft.sounds === JSON.stringify([...taught]) && Number.isInteger(draft.count) &&
          draft.count >= 0 && draft.count < sessionTarget && Number.isInteger(draft.first) &&
          draft.first >= 0 && draft.first <= draft.count && Array.isArray(draft.prefix) &&
          typeof draft.hint === 'boolean' && typeof draft.mistake === 'boolean') {
          const queue = makeSpellingQueue(eligible, draft);
          const item = queue[draft.count % queue.length];
          if (item && draft.prefix.length < item.graphemes.length &&
            draft.prefix.every((part, i) => part === item.graphemes[i]) && (mode !== 'missing' || !draft.prefix.length))
            return { taught, seed: draft.seed, queue, recent: draft.recent, draft };
        }
      } catch { /* A damaged draft cannot change earned levels. */ }
    }
    return { taught, seed, recent: recent.slice(-8), queue: makeSpellingQueue(eligible, { seed, recent }) };
  });
  const { taught, seed: runSeed, queue } = run;
  const [runActivePhase] = useState(() => {
    try { return Number(JSON.parse(globalThis.localStorage?.getItem(LITERACY_PROFILE_KEY) || '{}').activePhase) === 3 ? 3 : 2; }
    catch { return 2; }
  });
  const [optionalMode, setOptionalMode] = useState(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const { handlers, endDrag, targetRef } = useTileDrop();
  const [wordIndex, setWordIndex] = useState(run.draft ? run.draft.count % queue.length : 0);
  const [typed, setTyped] = useState(() => run.draft?.prefix.map((letter,i) => ({letter,id:letter+'-'+i})) ?? []);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [stageProgress, setStageProgress] = useState({ level: sessionLevel, count: run.draft?.count ?? 0, first: run.draft?.first ?? 0 });
  const [locked, setLocked] = useState(false);
  const [hadMistake, setHadMistake] = useState(run.draft?.mistake ?? false);
  const [usedTeachingHint, setUsedTeachingHint] = useState(run.draft?.hint ?? false);
  const [savedProgress, setSavedProgress] = useState(() => readSpellingProgress());
  const [pendingSave, setPendingSave] = useState(null);
  const pendingSaveRef = useRef(null);
  const finalizedAttemptRef = useRef(null);
  const [pendingCaptionSave, setPendingCaptionSave] = useState(null);
  const pendingCaptionSaveRef = useRef(null);
  const finalizedCaptionRef = useRef(null);
  const stageCount = stageProgress.level === sessionLevel ? stageProgress.count : 0;

  const regularWords = queue;
  const trickyWords = useMemo(() => spellingTrickyWordsForPhase(runActivePhase), [runActivePhase]);
  const words = mode === 'tricky' ? trickyWords : regularWords;
  const word = useMemo(() => words.length ? words[wordIndex % words.length] : { word: '', graphemes: [], emoji: '🔒', hint: '' }, [words, wordIndex]);
  const picture = SPELLING_WORD_ART[word.word] || learningPictureFor(word.word);
  const preAnswerCue = word.cue || SPELLING_PREANSWER_CUES[word.word] || 'Think about what you can hear and see.';
  const mayNameAnswer = mode === 'copy' || locked;
  const artworkDescription = mayNameAnswer
    ? (word.word === 'TAN' ? 'A light tan colour swatch' : picture?.alt || word.hint)
    : preAnswerCue;
  const missingIndex = word.graphemes.length ? wordIndex % word.graphemes.length : 0;
  const [tiles, setTiles] = useState(() => makeTiles(word.graphemes, ['spell', 'tricky'].includes(mode) ? 3 : 0, taught).filter(tile => !typed.some(t => t.id === tile.id)));
  const [captionText, setCaptionText] = useState('');
  const [captionSaved, setCaptionSaved] = useState(false);
  const captions = useMemo(() => {
    const eligible = DECODABLE_CAPTIONS.filter((caption) => caption.needs.every((sound) => taught.has(sound)));
    return eligible;
  }, [taught]);
  const caption = captions.length ? captions[wordIndex % captions.length] : null;
  const captionSegments = useMemo(
    () => caption ? spellingCaptionSegments(caption.text, (segment) => Boolean(getOfflineVoiceClip(segment, 'en-US'))) : null,
    [caption],
  );
  const missingOptions = useMemo(
    () => makeMissingOptions(word.graphemes, missingIndex, taught),
    [word.graphemes, missingIndex, taught],
  );
  const startedRef = useRef(false);
  const sceneRef = useRef('');


  useEffect(() => {
    if (!onGameEvent) return;
    const level = sessionTarget > 0 ? sessionLevel : 0;
    const round = stageCount + 1;
    const difficultyName = mode === 'copy' ? 'starter' : mode === 'missing' ? 'growing' : 'challenge';
    if (!startedRef.current) {
      if (run.draft) onGameEvent('words', 'resume_words', { done: run.draft.count, firstTries: run.draft.first });
      onGameEvent('words', 'start', { level, round, seed: runSeed, difficulty: difficultyName });
      startedRef.current = true;
    }
    const sceneKey = `${mode}:${wordIndex}`;
    if (sceneRef.current !== sceneKey) {
      onGameEvent('words', 'scene', { level, round, seed: runSeed, difficulty: difficultyName, scene: mode });
      onGameEvent('words', 'question', { level, round, seed: runSeed, difficulty: difficultyName });
      sceneRef.current = sceneKey;
    }
  }, [run, mode, onGameEvent, runSeed, sessionLevel, sessionTarget, stageCount, wordIndex]);

  useEffect(() => {
    if (!words.length) return;
    if (mode === 'caption' && caption && captionSegments) speakPackaged(speak, captionSegments.join(' '), captionSegments);
    else if (mode !== 'caption') speakPackaged(speak, word.word);
  }, [caption, captionSegments, mode, word.word, speak, words.length]);

  useEffect(() => {
    if (!sessionTarget || !word.word || pendingSave || stageCount >= sessionTarget) return;
    storeBookmark(playerId, 'words', {
      level: sessionLevel, target: sessionTarget, seed: runSeed, recent: run.recent,
      sounds: JSON.stringify([...taught]), count: stageCount, first: stageProgress.first,
      prefix: locked ? [] : typed.map(tile => tile.letter),
      mistake: !locked && hadMistake, hint: !locked && usedTeachingHint,
    });
  }, [word, run, sessionLevel, sessionTarget, stageCount, stageProgress.first, playerId, typed,
    hadMistake, usedTeachingHint, locked, pendingSave, taught, runSeed]);

  const resetRound = (nextIndex = wordIndex, nextMode = mode) => {
    const selectedWords = nextMode === 'tricky' ? trickyWords : regularWords;
    if (!selectedWords.length) return;
    const nextWord = selectedWords[nextIndex % selectedWords.length];
    setWordIndex(nextIndex % selectedWords.length);
    setTyped([]);
    setFeedback('');
    setLocked(false);
    setHadMistake(false);
    setUsedTeachingHint(false);
    setCaptionText('');
    setCaptionSaved(false);
    setTiles(makeTiles(nextWord.graphemes, ['spell', 'tricky'].includes(nextMode) ? 3 : 0, taught));
  };

  const chooseMode = (nextMode) => {
    if (sessionTarget > 0 || locked) return;
    setSelectedMode(nextMode);
    resetRound(0, nextMode);
    playSfx('click');
  };

  const rememberWord = (item) => {
    try {
      const recent = JSON.parse(globalThis.localStorage?.getItem(SPELLING_RECENT_KEY) || '[]');
      saveSafe(SPELLING_RECENT_KEY, appendSpellingRecent(Array.isArray(recent) ? recent : [], item.word));
    } catch { /* practice remains usable when storage is unavailable */ }
  };

  useEffect(() => { if (words.length && mode !== 'caption' && mode !== 'tricky') rememberWord(word); }, [mode, word, words.length]);

  const finishCommittedSuccess = (attempt, committedProgress) => {
    if (!attempt || finalizedAttemptRef.current === attempt.transactionId) return;
    finalizedAttemptRef.current = attempt.transactionId;
    pendingSaveRef.current = null;
    setPendingSave(null);
    setSavedProgress({ ok: true, progress: committedProgress, reason: null });
    const praise = getPraise();
    const teaching = attempt.mode === 'missing'
      ? `The missing sound is ${attempt.missingSound}. ${attempt.word.hint}`
      : `You built ${attempt.word.word.toLowerCase()} from ${attempt.word.graphemes.join(' · ')}. ${attempt.word.hint}`;
    setFeedback(attempt.independent ? `${praise} First try! ${teaching}` : `${praise} ${teaching}`);
    setScore((current) => current + 1);
    setStageProgress((current) => ({ level: sessionLevel, count: current.count + 1, first: current.first + Number(attempt.firstAttempt) }));
    setLocked(true);
    playSfx('success');
    speakPackaged(speak, 'Super!');
    if (sessionTarget === 0 && !suppressPracticeRewards) onCelebrate?.(praise, attempt.independent ? 5 : 4, 300);
    onGameEvent?.('words', 'answer_attempt', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: attempt.mode, correct: true, firstAttempt: attempt.firstAttempt });
    onGameEvent?.('words', 'answer_correct', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: attempt.mode, correct: true, firstAttempt: attempt.firstAttempt, deferFinish: sessionTarget > 0 && stageCount + 1 >= sessionTarget });
    const learningAttempt = makeLearningEvent({
      skill: attempt.mode === 'missing' ? 'phoneme-gap' : attempt.mode === 'copy' ? 'supported-spelling' : attempt.mode === 'tricky' ? 'tricky-word-spelling' : 'independent-spelling',
      item: attempt.word.word,
      response: attempt.word.word,
      correct: true,
      firstTry: attempt.firstAttempt,
      hints: attempt.usedTeachingHint ? 1 : 0,
      difficulty: attempt.mode === 'copy' ? 'starter' : attempt.mode === 'missing' ? 'growing' : 'challenge',
      extra: {
        family: attempt.word.family,
        phase: attempt.word.phase,
        wordLength: attempt.word.word.length,
        masteryEligible: spellingAttemptAttribution(attempt).masteryEligible,
      },
    });
    learningAttempt.independent = attempt.independent;
    onGameEvent?.('words', 'learning_attempt', learningAttempt);
  };

  const retrySpellingSave = () => {
    const attempt = pendingSaveRef.current;
    if (!attempt) return;
    const result = commitSpellingAttempt(undefined, { ...attempt, word: attempt.word.word });
    if (!result.ok) {
      setFeedback('Your answer is right, but the progress save still needs help. Keep this screen open and try again.');
      return;
    }
    finishCommittedSuccess(attempt, result.progress);
  };

  const recordSuccess = () => {
    if (pendingSaveRef.current) return;
    const firstAttempt = !hadMistake && !usedTeachingHint;
    const independent = qualifiesForIndependentSpelling({ mode, hadMistake, usedTeachingHint });
    const attempt = {
      word,
      mode,
      missingSound: word.graphemes[missingIndex],
      transactionId: newSpellingAttemptId(),
      independent,
      hadMistake,
      usedTeachingHint,
      firstAttempt,
      today: new Date().toISOString().slice(0, 10),
    };
    pendingSaveRef.current = attempt;
    setPendingSave(attempt);
    setLocked(true);
    const result = commitSpellingAttempt(undefined, { ...attempt, word: attempt.word.word });
    if (!result.ok) {
      setFeedback('Your answer is right, but the progress save could not be confirmed. Retry to keep this word and stage progress.');
      return;
    }
    finishCommittedSuccess(attempt, result.progress);
  };

  const showTeachingHint = () => {
    if (locked || usedTeachingHint) return;
    setUsedTeachingHint(true);
    setFeedback('Here is a clue. Try building the word from its sounds.');
    onGameEvent?.('words', 'hint', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode, hintType: 'meaning_cue' });
  };

  const handleLetterTap = (item) => {
    if (locked) return;
    const expected = word.graphemes[typed.length];
    if (item.letter !== expected) {
      onGameEvent?.('words', 'answer_attempt', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode, correct: false, firstAttempt: !hadMistake && !usedTeachingHint });
      setHadMistake(true);
      setFeedback(mode === 'copy' ? `The next letter is ${expected}` : 'Say the word slowly and listen for the next sound.');
      playSfx('wrong');
      speakPackaged(speak, mode === 'copy' ? expected : word.word);
      return;
    }

    const next = [...typed, item];
    setTyped(next);
    setTiles((previous) => previous.filter((tile) => tile.id !== item.id));
    setFeedback('');
    playSfx('tap');
    if (next.length === word.graphemes.length) recordSuccess();
  };

  const handleMissingSound = (letter) => {
    if (locked) return;
    if (letter !== word.graphemes[missingIndex]) {
      onGameEvent?.('words', 'answer_attempt', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode, correct: false, firstAttempt: !hadMistake && !usedTeachingHint });
      setHadMistake(true);
      setFeedback('Say the word slowly and listen again.');
      playSfx('wrong');
      speakPackaged(speak, word.word);
      return;
    }
    playSfx('tap');
    recordSuccess();
  };

  const handleUndo = () => {
    if (typed.length === 0 || locked) return;
    const last = typed[typed.length - 1];
    setTyped((previous) => previous.slice(0, -1));
    setTiles((previous) => shuffle([...previous, last]));
    playSfx('click');
  };

  const nextWord = () => {
    if (sessionTarget > 0 && stageCount >= sessionTarget) { onReviewComplete?.(); return; }
    const nextIndex = (wordIndex + 1) % words.length;
    rememberWord(words[nextIndex]);
    resetRound(nextIndex);
  };

  const finishCaptionSave = (sample) => {
    if (!sample || finalizedCaptionRef.current === sample.id) return;
    finalizedCaptionRef.current = sample.id;
    pendingCaptionSaveRef.current = null;
    setPendingCaptionSave(null);
    setCaptionSaved(true);
    setFeedback('Saved for your grown-up to see! This writing sample is not graded.');
    playSfx('success');
    if (sessionTarget === 0 && !suppressPracticeRewards) onCelebrate?.('Writing saved!', 3, 200);
    onGameEvent?.('words', 'learning_attempt', makeLearningEvent({
      skill: 'caption-writing', item: sample.prompt, response: sample.response, correct: null, firstTry: true,
      difficulty: caption?.phase === 2 ? 'growing' : 'challenge', extra: { savedForReview: true, masteryEligible: false },
    }));
  };

  const retryCaptionSave = () => {
    const sample = pendingCaptionSaveRef.current;
    if (!sample) return;
    const result = commitSpellingWritingSample(undefined, sample);
    if (!result.ok) {
      setFeedback('This writing sample is not saved yet. Keep it here and try again.');
      return;
    }
    finishCaptionSave(sample);
  };

  const saveWritingSample = () => {
    if (!caption) return;
    if (pendingCaptionSaveRef.current) return;
    const response = captionText.trim();
    if (!response) {
      setFeedback('Write something first. It does not need to be perfect.');
      return;
    }
    const sample = { id: newSpellingAttemptId(), prompt: caption.text, response, savedAt: new Date().toISOString(), reviewed: false };
    pendingCaptionSaveRef.current = sample;
    setPendingCaptionSave(sample);
    const result = commitSpellingWritingSample(undefined, sample);
    if (!result.ok) {
      setFeedback('This writing sample could not be confirmed as saved. Retry to keep this draft for your grown-up.');
      return;
    }
    finishCaptionSave(sample);
  };

  const leave = () => {
    onGameEvent?.('words', 'leave', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode });
    onBack?.();
  };

  const replayWord = () => {
    onGameEvent?.('words', 'hint', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode, hintType: 'replay_word' });
    speakPackaged(speak, word.word);
  };

  const replayCaption = () => {
    onGameEvent?.('words', 'hint', { level: sessionTarget > 0 ? sessionLevel : 0, round: stageCount + 1, seed: runSeed, difficulty: mode, hintType: 'replay_caption' });
    if (captionSegments) speakPackaged(speak, captionSegments.join(' '), captionSegments);
  };

  if (optionalMode) {
    return <WordBuilder
      onBack={() => setOptionalMode(null)} playSfx={playSfx} soundOn={soundOn} onToggleSound={onToggleSound}
      speak={speak} onCelebrate={onCelebrate} initialPracticeMode={optionalMode} hideOptionalPractice
      suppressPracticeRewards={suppressPracticeRewards || sessionTarget > 0}
    />;
  }

  const closeOptions = () => setOptionsOpen(false);
  const stageName = sessionTarget > 0 ? STAGE_NAMES[Math.min(sessionLevel, STAGE_NAMES.length - 1)] : MODES.find(item => item.id === mode)?.label;
  const nextLabel = sessionTarget > 0 && stageCount >= sessionTarget ? sessionSaveError ? 'Retry saving level' : 'Finish stage' : 'Next word';
  const backLabel = hideOptionalPractice ? 'Back to spelling stage' : 'Back to Read & Write';
  const canShowClue = mode !== 'caption' && mode !== 'copy' && !locked && !usedTeachingHint && words.length > 0;
  const menuOptions = [
    ...(replayCopy ? [{ label: 'Replay copy words', action: replayCopy }] : []),
    ...(sessionTarget === 0 && !hideOptionalPractice ? MODES.map(item => ({
      label: item.label, description: item.short, button: 'Start practice', disabled: locked,
      action: () => { chooseMode(item.id); closeOptions(); },
    })) : []),
    ...(sessionTarget > 0 && !hideOptionalPractice ? MODES.slice(3).map(item => ({
      label: item.label, description: item.short, button: 'Start practice', disabled: locked,
      action: () => { setOptionalMode(item.id); closeOptions(); },
    })) : []),
    ...(canShowClue && typed.length > 0 ? [{ label: 'Show a clue', action: () => { showTeachingHint(); closeOptions(); } }] : []),
    ...(mode === 'caption' && soundOn && captionSegments ? [{ label: 'Hear the caption', action: () => { replayCaption(); closeOptions(); } }] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { onToggleSound?.(); closeOptions(); } },
  ];

  return <div className="focus-game spelling-focus" data-board-focus="">
    <main className={`focus-game-body${optionsOpen ? ' is-menu' : ''}`} data-word-builder-stage={mode}>
      <div className="game-back-bar">
        <GameBackButton onClick={optionsOpen ? closeOptions : leave} label={optionsOpen ? 'Back to spelling' : backLabel} />
        {sessionTarget > 0 && <Refresh/>}
      </div>
      <header className="focus-game-heading">
        {!optionsOpen && <p>Spelling Studio{sessionTarget ? '' : ' · ' + stageName}{sessionTarget > 0 ? ` · ${stageCount} of ${sessionTarget} words` : ` · ${score} completed`}</p>}
        <h1>{optionsOpen ? 'Spelling Studio' : mode === 'caption' ? 'Copy the caption' : mode === 'missing' ? 'Find the missing sound' : mode === 'copy' ? 'Tap or drag the letters' : 'Listen and spell'}</h1>
      </header>
      {optionsOpen ? <FocusMenu choices={menuOptions} /> : <>
        {mode === 'caption' && !caption ? <p className="focus-game-message" role="status">Choose more taught sounds in Grown-ups to unlock a caption.</p>
          : !words.length && mode !== 'caption' ? <p className="focus-game-message" role="status">Choose more taught sounds in Grown-ups to unlock spelling words.</p>
          : mode === 'caption' ? <>
            <p className="spelling-focus-caption">{caption.text}</p>
            <textarea aria-label="My caption" value={captionText} onChange={event => { setCaptionText(event.target.value); setCaptionSaved(false); }} disabled={Boolean(pendingCaptionSave)} rows={5} placeholder="Type your caption here" className="spelling-focus-writing" />
            <p className="focus-game-message" aria-live="polite">{feedback || 'Your grown-up can read your saved writing.'}</p>
          </> : <>
            <div className="spelling-focus-cue">
              <div className="spelling-focus-art">
                {picture ? <img src={picture.src} alt={artworkDescription} /> : word.word === 'TAN'
                  ? <span role="img" aria-label={artworkDescription} className="block h-20 w-20 rounded-2xl" style={{ backgroundColor: '#d2b48c' }} />
                  : <WordCell word={word.word} label={artworkDescription} fallback={<span role="img" aria-label={artworkDescription}>{word.emoji}</span>}/>}
              </div>
              {mode === 'copy'
                ? <p aria-label={`Word to copy: ${word.word}`} className="spelling-focus-model">{word.word}</p>
                : <p className="focus-game-message">{usedTeachingHint ? preAnswerCue : soundOn ? 'Listen to the word, then choose a tile.' : canShowClue && typed.length > 0 ? 'Use the picture or find a clue in Options.' : 'Use the picture or tap Show a clue.'}</p>}
            </div>
            <div ref={targetRef} className="spelling-focus-spaces" aria-label="Word spaces">
              {word.graphemes.map((letter, index) => {
                const shown = mode === 'missing' ? index === missingIndex ? locked ? letter : '' : letter : typed[index]?.letter;
                const nextSpace = !locked && index === (mode === 'missing' ? missingIndex : typed.length);
                return <span key={index} data-filled={Boolean(shown)} data-next={nextSpace || undefined}>{shown || '•'}</span>;
              })}
            </div>
            {!locked && <div className="spelling-focus-tiles" aria-label={mode === 'missing' ? 'Choose the missing sound' : 'Letter tiles'}>
              {mode === 'missing'
                ? missingOptions.map(letter => <button type="button" key={letter} {...handlers} onPointerUp={e => endDrag(e, () => handleMissingSound(letter))} onClick={() => handleMissingSound(letter)}>{letter}</button>)
                : tiles.map(item => <button type="button" key={item.id} {...handlers} onPointerUp={e => endDrag(e, () => handleLetterTap(item))} onClick={() => handleLetterTap(item)}>{item.letter}</button>)}
            </div>}
            {feedback && <p className="focus-game-message spelling-result" data-complete={locked && !pendingSave || undefined} role="status">{feedback}</p>}
          </>}
        {sessionSaveError && <p role="alert" className="focus-game-message">{sessionSaveError}</p>}
        {!savedProgress.ok && <p role="status" className="text-sm">Saved word progress is unavailable.</p>}
        <div className="focus-game-actions mt-3">
          {mode === 'caption' && caption && (pendingCaptionSave ? <button type="button" className="focus-game-button is-primary" onClick={retryCaptionSave}>Retry saving writing</button>
            : !captionSaved && <button type="button" className="focus-game-button is-primary" onClick={saveWritingSample}>Save my writing</button>)}
          {mode !== 'caption' && words.length > 0 && (locked
            ? pendingSave
              ? <button type="button" className="focus-game-button is-primary" onClick={retrySpellingSave}>Retry saving word</button>
              : <button data-keep-going="round" type="button" className="focus-game-button is-primary" onClick={nextWord} disabled={sessionTarget > 0 && stageCount >= sessionTarget && sessionSaving}>{nextLabel}</button>
            : <>
              {soundOn && <button type="button" className="focus-game-button" onClick={replayWord}><Cue kind="hear">Hear the word</Cue></button>}
              {mode !== 'missing' && typed.length > 0 && <button type="button" className="focus-game-button" onClick={handleUndo}><Cue kind="undo">Undo</Cue></button>}
              {canShowClue && typed.length === 0 && <button type="button" className="focus-game-button literacy-clue-button" onClick={showTeachingHint}><Cue kind="hint">Show a clue</Cue></button>}
            </>)}
          {locked && !pendingSave && !sessionSaving && !sessionSaveError
            ? <MissionFlow locked next={nextWord} speechDone delay={2300}/>
            : <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>}
        </div>
      </>}
    </main>
  </div>;
};

export default WordBuilder;
