import Refresh from '../shared/Refresh.jsx';
import { storeBookmark } from '../../data/mathsBookmark.js';
import MissionFlow from './MissionFlow.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Play, RotateCcw, Settings, Star, Volume2, VolumeX } from 'lucide-react';
import { getPraise } from '../../utils.js';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { GameBackButton } from '../shared/Navigation.jsx';
import { makeLearningEvent, getTaughtGraphemes } from '../../data/literacy.js';
import { useGameDifficulty } from '../../hooks/useGameDifficulty.js';
import {
  letterLaunchChoices, buildLetterLaunchRound, letterLaunchClueCaption, letterLaunchExplanation,
  letterLaunchNextSoundPrompt, letterLaunchPromptFor, letterLaunchRandomFor,
  letterLaunchTargetForPlayer, restoreLetterTrail,
} from '../../data/letterLaunch.js';
import {
  commitLetterLaunchChapter, markLetterLaunchRewardClaimed,
  pendingLetterLaunchRewards, readLetterLaunchProgress,
} from '../../data/letterLaunchProgress.js';
import {
  inspectChapterBadges, saveChapterBadgeStrict,
} from '../../data/chapterBadges.js';
import { rewardClaimToken } from '../../data/playerRewards.js';
import { playerStorageKey } from '../../data/players.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import { learningPictureFor } from '../learning/pictureClues.js';
import rocketArt from '../../assets/little/fuel-rocket.webp';
import './letterLaunch.css';

const CHAPTERS = Object.freeze([
  { id: 'letters-sound-scout', title: 'Word sound finder', subtitle: 'Hear a word and find the letter at its start.', badge: 'Sound Scout' },
  { id: 'letters-first-sound-finder', title: 'New word explorer', subtitle: 'Find the first sound in a taught, decodable word.', badge: 'First Sound Finder' },
  { id: 'letters-letter-match-maker', title: 'Big and little letters', subtitle: 'Match a little letter to its capital shape.', badge: 'Letter Match Maker' },
  { id: 'letters-cvc-blender', title: 'Build and read a word', subtitle: 'Blend taught sounds, then try longer decodable words when ready.', badge: 'CVC Word Builder' },
]);
// Keep words whose emoji would name a different thing visually unambiguous.
function PictureToy({ word }) {
  return <svg className="ll-toy" viewBox="0 0 180 180" aria-hidden="true">
    <defs>
      <linearGradient id="ll-red"><stop stopColor="#a90943"/><stop offset=".45" stopColor="#ff5574"/><stop offset="1" stopColor="#c71541"/></linearGradient>
      <linearGradient id="ll-gold"><stop stopColor="#ff9106"/><stop offset=".45" stopColor="#fff685"/><stop offset="1" stopColor="#ec7605"/></linearGradient>
    </defs>
    <ellipse cx="90" cy="161" rx="59" ry="7" fill="#71459225"/>
    {word==='Top' && <g transform="rotate(12,90,120)">
      <path fill="#404880" d="M77 123h26l-9 34q-4 10-8 0Z"/>
      <path fill="url(#ll-red)" d="M22 87Q90 8 158 87Q90 196 22 87Z"/>
      <ellipse cx="90" cy="86" rx="69" ry="19" fill="url(#ll-gold)"/>
      <ellipse cx="90" cy="77" rx="57" ry="17" fill="#4876ff"/>
      <ellipse cx="90" cy="65" rx="43" ry="14" fill="url(#ll-red)"/>
      <rect x="81" y="22" width="18" height="43" rx="8" fill="url(#ll-gold)"/>
      <ellipse cx="90" cy="23" rx="21" ry="10" fill="#3777ec"/>
      <path d="M14 95q-6 17 42 22m96-59q41 23 2 39m-43 23q53-1 58-18" fill="none" stroke="#8e78d9" strokeWidth="4" strokeLinecap="round"/>
    </g>}
    {word==='Jam' && <>
      <rect x="31" y="42" width="118" height="115" rx="24" fill="url(#ll-red)" stroke="#dbe7ff" strokeWidth="6"/>
      <rect x="28" y="30" width="124" height="24" rx="9" fill="url(#ll-gold)"/>
      <rect x="35" y="73" width="110" height="60" rx="16" fill="#fff6d5"/>
      <text x="90" y="120" fontSize="48" textAnchor="middle">🍓</text>
      <path d="M46 62v63" stroke="#ffffff82" strokeWidth="7" strokeLinecap="round"/>
    </>}
    {word==='Queen'&&<text x="90" y="135" fontSize="122" textAnchor="middle">👸🏾</text>}
    {word==='Zip'&&<>
      <path d="M36 23L83 85v71M144 23L97 85v71" fill="none" stroke="#465ece" strokeWidth="32"/>
      <path d="M38 20L86 84v73M142 20L94 84v73" fill="none" stroke="white" strokeWidth="10" strokeDasharray="5 5"/>
      <rect x="67" y="70" width="46" height="37" rx="10" fill="url(#ll-gold)"/>
      <rect x="80" y="86" width="20" height="42" rx="8" fill="none" stroke="#ef8300" strokeWidth="8"/>
    </>}
    {word==='Yak'&&<>
      <path d="M52 71Q12 68 17 20Q28 49 65 47M128 71Q168 68 163 20Q152 49 115 47" fill="#ffdc98" stroke="#aa6735" strokeWidth="4"/>
      <path d="M90 36Q34 29 24 140L40 128L43 158L55 141L65 155L85 144L97 159L110 139L127 154L130 134L150 150Q150 30 90 36" fill="#713e33"/>
      <ellipse cx="90" cy="94" rx="48" ry="50" fill="#ad6043"/>
      {[64,116].map(x=><g key={x}><circle cx={x} cy="88" r="11" fill="white"/><circle cx={x} cy="89" r="7" fill="#2d1923"/><circle cx={x+3} cy="86" r="2.5" fill="white"/></g>)}
      <ellipse cx="90" cy="121" rx="33" ry="21" fill="#ffd3ac"/>
      <path d="M78 116v3m24-3v3" stroke="#5a2d22" strokeLinecap="round" strokeWidth="7"/>
      <path d="M36 79Q48 14 101 30Q132 29 144 77L119 60L110 74L101 57L80 84L78 62L59 73L59 58Z" fill="#723729"/>
    </>}
  </svg>;
}

const activities = [
  ['Word sounds', 'Listen to a word. Find the letter it starts with.', 'phonics'],
  ['First letter', 'Say the word slowly. Find its first sound.', 'letters'],
  ['Letter match', 'Find the big letter that goes with the little one.', 'trace'],
  ['Build a word', 'Choose the sounds in order to make a word.', 'words'],
];
const ranks = ['Explorer', 'Cadet', 'Pilot'];

// Keep the same taught target, history and seeded order through retries.
const historyKey = (playerId, level) => playerStorageKey(playerId, `letter_launch_recent_v1_${level}`);
const loadRecentKeys = (playerId, level) => {
  try {
    const value = JSON.parse(globalThis.localStorage?.getItem(historyKey(playerId, level)) || '[]');
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string').slice(-8) : [];
  } catch { return []; }
};
const saveRecentKeys = (playerId, level, values) => {
  try { globalThis.localStorage?.setItem(historyKey(playerId, level), JSON.stringify(values.slice(-8))); } catch { /* optional variety history */ }
};
const newAttemptId = () => {
  try { return globalThis.crypto?.randomUUID?.() || `letter-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  catch { return `letter-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
};
const newRunSeed = () => {
  try {
    const values = new Uint32Array(1);
    globalThis.crypto?.getRandomValues?.(values);
    if (values[0]) return values[0];
  } catch { /* use the local fallback below */ }
  return (Math.floor(Math.random() * 0x100000000) >>> 0) || 1;
};
const earnedIdsFromState = (state) => new Set(state?.progress?.completedChapterIds || []);

const LetterLaunch = ({
  onBack, playSfx, soundOn, onToggleSound, speak, cancelNarration, onCelebrate,
  onGameEvent, onPhaseChange, playerId = 'amari', littleMode = false,
}) => {
  const difficulty = useGameDifficulty('letters');
  const [progressState, setProgressState] = useState(() => readLetterLaunchProgress(playerId));
  const [phase, setPhase] = useState('menu');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [round, setRound] = useState(null);
  const [runSeed, setRunSeed] = useState(0);
  const [roundCount, setRoundCount] = useState(0);
  const [selectedTiles, setSelectedTiles] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [mistake, setMistake] = useState(false);
  const [held, setHeld] = useState(false);
  const [chapterSaved, setChapterSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimRetryBusy, setClaimRetryBusy] = useState(false);
  const roundState = useRef(null);
  const attemptRef = useRef(null);
  const answeredRef = useRef(false);
  const nextButtonRef = useRef(null);
  const retryButtonRef = useRef(null);
  const finishHeadingRef = useRef(null);
  const headingRef = useRef(null);
  const lastEventRoundRef = useRef(null);
  const reconciledPlayerRef = useRef(null);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState(() => {
    const inspected = inspectChapterBadges(playerId, 'letters');
    return inspected.status === 'record' || inspected.status === 'empty' ? inspected.earnedChapterIds : [];
  });

  const chapter = CHAPTERS[chapterIndex];
  const targetCount = letterLaunchTargetForPlayer(chapterIndex, littleMode);
  const completedIds = earnedIdsFromState(progressState);
  const unlockedIndex = progressState?.ok ? progressState.progress.unlockedChapterIndex : -1;
  const selectedSoundSet = useMemo(() => getTaughtGraphemes(), []);
  const promptText = round ? letterLaunchPromptFor(round) : '';
  const canReplayPrompt = Boolean(promptText && speak && getOfflineVoiceClip(promptText, 'en-US'));
  const nextSoundText = round?.kind === 'build-word' ? letterLaunchNextSoundPrompt(round.target.graphemes[selectedTiles.length]) : '';
  const canHearNextSound = Boolean(nextSoundText && speak && getOfflineVoiceClip(nextSoundText, 'en-US'));
  const targetWordText = round?.kind === 'build-word' ? round.target.word.toLowerCase() : '';
  const canHearTargetWord = Boolean(targetWordText && speak && getOfflineVoiceClip(targetWordText, 'en-US'));
  const [rank, setRank] = useState(0);
  const [selection, setSelection] = useState(null);
  const [practice, setPractice] = useState(false);
  const options = useMemo(() => letterLaunchChoices(round, rank, selectedSoundSet, runSeed, roundCount), [round, rank, selectedSoundSet, runSeed, roundCount]);
  const columns = options.length < 3 ? 'grid-cols-2' : options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3';

  const setSessionPhase = useCallback((nextPhase) => { setPhase(nextPhase); }, []);

  const refreshProgress = useCallback(() => {
    const next = readLetterLaunchProgress(playerId);
    setProgressState(next);
    const inspected = inspectChapterBadges(playerId, 'letters');
    if (inspected.status === 'record' || inspected.status === 'empty') setEarnedBadgeIds(inspected.earnedChapterIds);
    return next;
  }, [playerId]);

  const sayExact = useCallback((text) => {
    if (!soundOn || !speak || !text || !getOfflineVoiceClip(text, 'en-US')) return false;
    cancelNarration?.();
    speak(text, { premium: false, segments: [text] });
    return true;
  }, [cancelNarration, soundOn, speak]);

  const retryPendingClaims = useCallback(() => {
    if (claimRetryBusy) return false;
    const current = readLetterLaunchProgress(playerId);
    if (!current.ok) {
      setClaimError(current.error || 'Saved chapter claims could not be checked.');
      return false;
    }
    setClaimRetryBusy(true);
    setClaimError('');
    // A played legacy chapter can have a confirmed completion without a new
    // reward receipt. Recover its badge too, while keeping reward calls below
    // restricted to durable pending receipts. Unlock high-water is not proof.
    for (const chapterId of current.storedProgress.completedChapterIds) {
      const index = CHAPTERS.findIndex(({ id }) => id === chapterId);
      const badge = saveChapterBadgeStrict(playerId, 'letters', index);
      if (badge.status !== 'saved') {
        setClaimError('A completed chapter badge could not be confirmed. Retry to finish saving it.');
        setClaimRetryBusy(false);
        return false;
      }
      setEarnedBadgeIds(badge.earnedChapterIds);
    }
    const pending = pendingLetterLaunchRewards(current.storedProgress);
    for (const receipt of pending) {
      const index = CHAPTERS.findIndex(({ id }) => id === receipt.chapterId);
      const badge = saveChapterBadgeStrict(playerId, 'letters', index);
      if (badge.status !== 'saved') {
        setClaimError('The saved chapter badge could not be confirmed. Retry to finish saving this result.');
        setClaimRetryBusy(false);
        return false;
      }
      setEarnedBadgeIds(badge.earnedChapterIds);
      let parent;
      try {
        parent = onCelebrate?.('Chapter complete!', receipt.rewardDelta * 4, 0, 'letters', {
          quiet: true,
          rewardToken: rewardClaimToken('letters', receipt.transactionId),
        });
      } catch { parent = null; }
      if (parent?.persisted !== true) {
        setClaimError('The chapter is saved, but its reward could not be confirmed. Retry the same save.');
        setClaimRetryBusy(false);
        return false;
      }
      const marked = markLetterLaunchRewardClaimed(playerId, receipt.transactionId);
      if (!marked.ok) {
        setClaimError(marked.error || 'The saved reward could not be confirmed. Retry this same save.');
        setClaimRetryBusy(false);
        return false;
      }
    }
    setClaimRetryBusy(false);
    setClaimError('');
    refreshProgress();
    return true;
  }, [claimRetryBusy, onCelebrate, playerId, refreshProgress]);

  useEffect(() => { onPhaseChange?.(phase); }, [onPhaseChange, phase]);
  useEffect(() => { if (!optionsOpen) headingRef.current?.focus({ preventScroll: true }); }, [phase, round?.key, optionsOpen]);

  useEffect(() => {
    if (!soundOn) cancelNarration?.();
  }, [cancelNarration, soundOn]);

  useEffect(() => {
    const identity = String(playerId || 'amari');
    if (reconciledPlayerRef.current === identity) return;
    reconciledPlayerRef.current = identity;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const loaded = readLetterLaunchProgress(playerId);
      if (loaded.ok && (pendingLetterLaunchRewards(loaded.storedProgress).length > 0
        || loaded.storedProgress.completedChapterIds.length > 0)) retryPendingClaims();
    });
    return () => { active = false; };
  }, [playerId, retryPendingClaims]);

  useEffect(() => {
    if (phase !== 'play' || !round || round.kind === 'unavailable') return;
    if (!soundOn) return;
    sayExact(promptText);
  }, [phase, round, promptText, sayExact, soundOn]);

  useEffect(() => {
    if (phase !== 'play' || !round || lastEventRoundRef.current === round) return;
    lastEventRoundRef.current = round;
    onGameEvent?.('letters', roundCount === 0 ? 'start' : 'question', {
      chapter: chapter.id,
      round: roundCount,
      seed: runSeed,
      targetCount,
    });
  }, [chapter?.id, onGameEvent, phase, round, roundCount, runSeed, targetCount]);

  useEffect(() => {
    if (phase === 'play' && held && (chapterIndex >= 0) && (chapterSaved || saveError)) {
      (chapterSaved ? finishHeadingRef : retryButtonRef).current?.focus?.({ preventScroll: true });
    }
  }, [chapterIndex, chapterSaved, held, phase, saveError]);

  const exitToMenu = () => {
    setOptionsOpen(false);
    cancelNarration?.();
    setBookmark(latestDraft.current);
    setSessionPhase('menu');
    setRound(null);
    setHeld(false);
    setFeedback('');
    setChapterSaved(false);
    setSaveError('');
    attemptRef.current = null;
    window.scrollTo(0, 0);
  };

  const leaveGame = () => {
    cancelNarration?.();
    onGameEvent?.('letters', 'leave', { chapter: chapter?.id || 'menu', round: roundCount, seed: runSeed });
    onBack?.();
  };

  const draftKey = playerStorageKey(playerId, 'letters_bookmark_v1');
  const opened = useRef(false);
  const [bookmark, setBookmark] = useState(() => {
    try { return JSON.parse(localStorage.getItem(draftKey)); } catch { return null; }
  });
  const latestDraft = useRef(bookmark);
  const restore = () => restoreLetterTrail(bookmark, selectedSoundSet, littleMode, unlockedIndex,
    CHAPTERS.map(item => completedIds.has(item.id)));

  useEffect(() => {
    if (phase !== 'play' || !round || round.kind === 'unavailable' || saveError) return;
    const draft = chapterSaved ? null : {
      index: chapterIndex, rank, seed: runSeed, count: roundCount, initial: roundState.current.initial,
      tiles: held ? [] : selectedTiles, mistake: !held && mistake, hint: !held && hintUsed,
      sounds: JSON.stringify([...selectedSoundSet]), littleMode, practice,
    };
    latestDraft.current = draft;
    storeBookmark(playerId, 'letters', draft);
  }, [playerId, phase, round, saveError, chapterSaved, chapterIndex, rank, runSeed, roundCount, held,
    selectedTiles, mistake, hintUsed, selectedSoundSet, littleMode, practice]);

  const beginChapter = (index, draft = null) => {
    if (!progressState?.ok || index < 0 || !CHAPTERS[index] || pendingLetterLaunchRewards(progressState.storedProgress).length > 0 || claimError) return;
    setOptionsOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setPractice(index > progressState.progress.unlockedChapterIndex || completedIds.has(CHAPTERS[index].id));
    setSelection(index);
    const recent = draft?.initial ?? loadRecentKeys(playerId, index);
    const seed = draft?.seed ?? newRunSeed();
    const target = draft?.round ?? buildLetterLaunchRound(index, recent, letterLaunchRandomFor(seed, 0), 0, selectedSoundSet);
    setChapterIndex(index);
    setRunSeed(seed);
    if (draft) setRank(draft.rank);
    setRoundCount(draft?.count ?? 0);
    setSelectedTiles(draft?.tiles ?? []);
    setFeedback('');
    setMistake(draft?.mistake ?? false);
    setHeld(false);
    setChapterSaved(false);
    setSaveError('');
    setHintUsed(draft?.hint ?? false);
    setSaving(false);
    attemptRef.current = newAttemptId();
    roundState.current = { taught: new Set(selectedSoundSet), initial: recent, history: draft?.history ?? recent, seed };
    answeredRef.current = false;
    lastEventRoundRef.current = null;
    setRound(target);
    setSessionPhase('play');
    playSfx?.('launch');
  };

  const completeChapter = useCallback((index) => {
    if (saving) return false;
    const attemptId = attemptRef.current || newAttemptId();
    attemptRef.current = attemptId;
    setSaving(true);
    setSaveError('');
    const local = commitLetterLaunchChapter(playerId, index, attemptId);
    if (!local.ok) {
      setSaveError(local.error || 'Chapter progress could not be saved. Retry this same result.');
      setSaving(false);
      return false;
    }
    setProgressState(readLetterLaunchProgress(playerId));

    const badge = saveChapterBadgeStrict(playerId, 'letters', index);
    if (badge.status !== 'saved') {
      setSaveError('Your chapter is saved, but its badge could not be confirmed. Retry this same result.');
      setSaving(false);
      return false;
    }
    setEarnedBadgeIds(badge.earnedChapterIds);

    if (local.receipt) {
      let parent;
      try {
        parent = onCelebrate?.('Chapter complete!', local.receipt.rewardDelta * 4, 0, 'letters', {
          quiet: true,
          rewardToken: rewardClaimToken('letters', local.receipt.transactionId),
        });
      } catch { parent = null; }
      if (parent?.persisted !== true) {
        setSaveError('Your chapter is saved, but its reward could not be confirmed. Retry this same result.');
        setSaving(false);
        return false;
      }
      const marked = markLetterLaunchRewardClaimed(playerId, local.receipt.transactionId);
      if (!marked.ok) {
        setSaveError(marked.error || 'The saved reward could not be confirmed. Retry this same result.');
        setSaving(false);
        return false;
      }
      setProgressState(readLetterLaunchProgress(playerId));
    }
    setChapterSaved(true);
    setSaveError('');
    setSaving(false);
    playSfx?.('complete');
    onGameEvent?.('letters', 'chapter_complete', { chapter: CHAPTERS[index].id, seed: runSeed, rounds: targetCount });
    return true;
  }, [onCelebrate, onGameEvent, playerId, playSfx, runSeed, saving, targetCount]);

  const acceptAnswer = (response) => {
    if (answeredRef.current || held || !round) return;
    answeredRef.current = true;
    const nextCount = roundCount + 1;
    const finalRound = nextCount >= targetCount;
    const skill = round.kind === 'build-word' ? 'cvc-blending'
      : round.kind === 'case-match' ? 'letter-cases' : chapterIndex === 0 ? 'letter-sounds' : 'initial-sounds';
    const explanation = letterLaunchExplanation(round);
    setFeedback(`${getPraise()} ${explanation}`);
    setHeld(true);
    setRoundCount(nextCount);
    if (roundState.current) {
      roundState.current.history = [...roundState.current.history, round.key].slice(-8);
      saveRecentKeys(playerId, chapterIndex, roundState.current.history);
    }
    onGameEvent?.('letters', 'answer_correct', {
      skill,
      item: round.key,
      response,
      correct: true,
      firstAttempt: !mistake,
      independent: !mistake && !hintUsed,
      difficulty,
      chapter: chapter.id,
      round: roundCount,
      seed: runSeed,
    });
    onGameEvent?.('letters', 'learning_attempt', makeLearningEvent({ skill, item: round.key, response, correct: true, firstTry: !mistake && !hintUsed, difficulty }));
    playSfx?.('success');
    if (finalRound) {
      if (practice) {
        setChapterSaved(true);
        playSfx?.('complete');
      } else completeChapter(chapterIndex);
    }
  };

  const drag = useRef(null);
  const pictureRef = useRef(null);
  const startDrag = e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const moveDrag = e => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (Math.hypot(x, y) < 8 && !d.moving) return;
    d.moving = true;
    e.currentTarget.dataset.moving = '';
    e.currentTarget.style.transform = 'translate('+x+'px,'+y+'px) scale(.75)';
  };
  const endDrag = (e, option) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    const tile = e.currentTarget;
    delete tile.dataset.moving;
    tile.style.transform = '';
    if (!d.moving || !option) return;
    const suppress = event => { if (event.detail) event.stopPropagation(); };
    tile.addEventListener('click', suppress, {once:true});
    setTimeout(() => tile.removeEventListener('click', suppress), 250);
    const box = pictureRef.current.getBoundingClientRect();
    if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) handlePick(option);
  };

  const handlePick = (option) => {
    if (!round || held || answeredRef.current) return;
    cancelNarration?.();
    if (round.kind === 'build-word') {
      const expected = round.target.graphemes[selectedTiles.length];
      if (option.grapheme !== expected) {
        onGameEvent?.('letters', 'answer_attempt', { chapter: chapter.id, round: roundCount, seed: runSeed, firstAttempt: !mistake });
        setMistake(true);
        setFeedback(`Look at the next sound in ${round.target.word.toLowerCase()}. Try that sound again.`);
        playSfx?.('oops');
        return;
      }
      const nextTiles = [...selectedTiles, option.grapheme];
      setSelectedTiles(nextTiles);
      if (nextTiles.length === round.target.graphemes.length) acceptAnswer(nextTiles.join(''));
      else {
        setFeedback('Good. Now choose the next sound.');
        playSfx?.('tap');
      }
      return;
    }
    const optionKey = (option.grapheme || option.letter).toLowerCase();
    const expectedKey = (round.target.grapheme || round.target.letter).toLowerCase();
    if (optionKey === expectedKey) acceptAnswer(optionKey);
    else {
      onGameEvent?.('letters', 'answer_attempt', { chapter: chapter.id, round: roundCount, seed: runSeed, firstAttempt: !mistake });
      setMistake(true);
      setFeedback(round.kind === 'case-match'
        ? `Look at little ${round.target.letter.toLowerCase()} again. Which capital letter matches its shape?`
        : `Not quite. Listen for the first sound in ${round.target.word} again.`);
      playSfx?.('oops');
    }
  };

  const replayClue = () => {
    setHintUsed(true);
    onGameEvent?.('letters', 'hint', { chapter: chapter.id, round: roundCount, seed: runSeed, hintType: 'replay_clue' });
    sayExact(promptText);
  };

  const hearNextSound = () => {
    if (!canHearNextSound) return;
    setHintUsed(true);
    onGameEvent?.('letters', 'hint', { chapter: chapter.id, round: roundCount, seed: runSeed, hintType: 'audio_help' });
    sayExact(nextSoundText);
  };

  const hearTargetWord = () => {
    if (!canHearTargetWord) return;
    setHintUsed(true);
    onGameEvent?.('letters', 'hint', { chapter: chapter.id, round: roundCount, seed: runSeed, hintType: 'whole_word_replay' });
    sayExact(targetWordText);
  };

  const nextMission = () => {
    if (!held || !round) return;
    if (chapterSaved) {
      if (!practice && chapterIndex + 1 < CHAPTERS.length) {
        beginChapter(chapterIndex + 1);
        return;
      }
      setSelection(practice ? chapterIndex : null);
      setSessionPhase('review');
      setRound(null);
      return;
    }
    if (saveError) return;
    const state = roundState.current;
    const nextRecent = state?.history || loadRecentKeys(playerId, chapterIndex);
    setRound(buildLetterLaunchRound(chapterIndex, nextRecent, letterLaunchRandomFor(runSeed, roundCount), roundCount, state?.taught));
    setFeedback('');
    setHeld(false);
    setChapterSaved(false);
    setMistake(false);
    setHintUsed(false);
    setSelectedTiles([]);
    answeredRef.current = false;
    lastEventRoundRef.current = null;
  };

  const retrySave = () => {
    if (saving || !held || !round || roundCount < targetCount) return;
    completeChapter(chapterIndex);
  };

  const available = progressState?.ok === true;
  const pendingClaims = available ? pendingLetterLaunchRewards(progressState.storedProgress) : [];
  const needsReward = available && (pendingClaims.length > 0 || claimError);
  const openOptions = () => setOptionsOpen(true);
  const closeOptions = () => setOptionsOpen(false);
  const nextIndex = selection ?? Math.max(0, unlockedIndex);
  const next = CHAPTERS[nextIndex];
  const canStart = available && !needsReward;
  const menu = phase === 'menu' || phase === 'review';
  const isUnavailable = !menu && (!round || round.kind === 'unavailable');
  const review = phase === 'review';
  const switchSound = { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { closeOptions(); onToggleSound?.(); } };
  const backLabel = littleMode ? 'Back to home' : 'Back to Read & Write';
  const playChoices = [
    ...(canHearTargetWord && soundOn ? [{ label: 'Hear the whole word', action: () => { closeOptions(); hearTargetWord(); } }] : []),
    ...(canHearNextSound && soundOn && !held ? [{ label: 'Hear the next sound', action: () => { closeOptions(); hearNextSound(); } }] : []),
    switchSound,
    { label: backLabel, action: leaveGame },
  ];
  const retryText = !available ? 'Retry progress check' : claimError ? 'Retry saved reward' : 'Confirm saved reward';
  const replay = completedIds.has(next.id);
  const preview = nextIndex > unlockedIndex;
  useEffect(() => {
    if (opened.current || !canStart || phase !== 'menu') return;
    const timer = setTimeout(() => {
      opened.current = true;
      const draft = restore();
      beginChapter(draft?.index ?? unlockedIndex, draft);
    }, 0);
    return () => clearTimeout(timer);
  });
  const resume = menu && bookmark?.index === nextIndex && bookmark.rank === rank ? restore() : null;
  const nextLabel = resume ? 'Resume' : replay ? 'Play again' : preview ? 'Practise' : review ? 'Play next' : 'Start game';
  const instruction = round?.kind === 'build-word' ? 'Choose the sound tiles in order.'
    : round?.kind === 'case-match' ? 'Choose the matching capital letter.' : 'Tap or drag the first sound.';
  const word = round?.target?.word;
  const picture = word ? learningPictureFor(word) || (['sat','pat','mat','rag'].includes(word.toLowerCase()) ? {src:'/art/spelling-v1/'+word.toLowerCase()+'.webp'} : null) : null;
  const progress = Math.min(roundCount + (held ? 0 : 1), targetCount);
  const targetLabel = round?.kind === 'build-word' ? round?.target?.hint : word;
  const hear = () => {
    if (!soundOn) { onToggleSound?.(); return; }
    if (round?.kind === 'build-word' && canHearTargetWord) hearTargetWord();
    else replayClue();
  };

  return <div data-board-focus="" className="focus-game letter-launch-focus" data-letter-phase={phase} data-letter-task={menu ? undefined : round?.kind} data-letter-chapter={menu ? undefined : chapter.id} data-run-seed={menu ? undefined : runSeed}>
    <main className={`ll-main ${menu ? 'll-menu' : 'll-play'}`}>
      <div className="game-back-bar ll-nav">
        <GameBackButton onClick={optionsOpen ? closeOptions : menu ? leaveGame : exitToMenu}
          label={optionsOpen ? (menu ? 'Back to chapters' : 'Back to lesson') : menu ? backLabel : 'Back to chapters'} />
        <span aria-label={`${earnedBadgeIds.length} badges`} className="ll-score"><Star fill="#ffca25" color="#e69708" size={22}/>{earnedBadgeIds.length}</span>
        <Refresh/>
        <button type="button" className="ll-gear" aria-label="Options" aria-expanded={optionsOpen} onClick={optionsOpen ? closeOptions : openOptions}><Settings/></button>
      </div>
      {optionsOpen ? <FocusMenu choices={menu ? [switchSound,{label:backLabel,action:leaveGame}] : playChoices} onBack={closeOptions}/> : menu ? <>
        <header className="ll-hero">
          <img src="/art/catalog-v3/game-letters.webp" alt=""/>
          <div><h1 ref={headingRef} tabIndex={-1}>Letter Launch</h1>
          <p aria-live="polite">{activities[nextIndex][1]}</p></div>
        </header>
        {review && <p className="ll-earned" role="status">{practice ? 'Great practice!' : chapter.badge+' saved!'}</p>}
        <div className="ll-menus">
          <section><h2>Choose a level</h2>
          <div className="ll-ranks">{ranks.map((title,i)=><button type="button" key={title} aria-pressed={rank===i} onClick={()=>setRank(i)}>
            <span>{ranks.map((_,j)=><Star key={j} size={18} color={j<=i?'#de8d08':'#b6b6da'} fill={j<=i?'#ffce36':'#fff'}/>)}</span>
            {title}<small>{nextIndex===3?[3,4,6][i]:i+2} tiles</small>
          </button>)}</div></section>
          <section><h2>Choose an activity</h2>
          <div className="ll-activities">{activities.map(([title,,art],i)=><button key={title} type="button" aria-pressed={i===nextIndex} onClick={()=>setSelection(i)}>
            <img src={`/art/catalog-v3/game-${art}.webp`} alt=""/><span>{title}</span>
            {earnedBadgeIds.includes(CHAPTERS[i].id)&&<Star className="ll-badge" aria-label="Badge earned" fill="#ffce36" color="#ce7e08"/>}
            <i>{i===nextIndex&&<Check size={17} strokeWidth={4}/>}</i>
          </button>)}</div></section>
        </div>
        <div className="ll-actions">
          {canStart ? <>
            <p>{replay ? 'Badge earned · Try fresh questions' : preview ? 'Free practice · Play '+activities[unlockedIndex][0]+' next for a badge' : 'Finish this activity to earn a badge'}</p>
            <button type="button" className="ll-primary" data-letter-start onClick={() => beginChapter(nextIndex, resume)}>{replay?<RotateCcw/>:<Play fill="currentColor"/>}{nextLabel}</button>
          </> : <><p role="alert">{progressState?.error || claimError || 'Confirm the saved chapter reward before starting.'}</p>
            <button type="button" className="ll-primary" disabled={claimRetryBusy} onClick={available ? retryPendingClaims : refreshProgress}>{claimRetryBusy ? 'Retrying…' : retryText}</button></>}
        </div>
      </> : isUnavailable ? <>
        <p className="focus-game-message">Ask a grown-up to select letter sounds in the Phonics learning profile.</p>
      </> : <>
        <header className="ll-prompt">
          <p>{activities[chapterIndex][0]} · <strong className="letter-launch-progress">Mission {progress} of {targetCount}</strong></p>
          <progress value={roundCount} max={targetCount} aria-label="Completed missions"/>
          <h1 ref={headingRef} tabIndex={-1}>{instruction}</h1>
        </header>
        <div ref={pictureRef} className="ll-picture">
        <div className="letter-launch-clue"  aria-label={round.kind === 'case-match' ? `Little letter ${round.target.letter.toLowerCase()}` : `Picture clue for ${word}`}>
          {round.kind === 'case-match' ? <span>{round.target.letter.toLowerCase()}</span> : ['Top','Yak','Queen','Jam','Zip'].includes(word) ? <PictureToy word={word}/> : picture ? <img className="letter-launch-picture" src={picture.src} alt="" /> : <span className="ll-symbol">{round.target.emoji}</span>}
        </div>
        {targetLabel && (held || !soundOn || !canReplayPrompt || mistake || round.kind==='build-word') && <p className="letter-launch-caption">{targetLabel}</p>}
        {letterLaunchClueCaption(round) && <p className="letter-launch-caption">{letterLaunchClueCaption(round)}</p>}
        {held && <img src={rocketArt} alt="" className="letter-launch-rocket" />}
        </div>
        <div className="ll-console">
        {round.kind === 'build-word' && <div className="letter-launch-slots"  aria-label={`${selectedTiles.length} of ${round.target.graphemes.length} sounds placed`}>
          {round.target.graphemes.map((_, index) => <span key={index} className="letter-launch-slot" data-filled={Boolean(selectedTiles[index])}>{selectedTiles[index]?.toUpperCase() || '·'}</span>)}
        </div>}
        {!held && <div className={`letter-launch-options ${columns}`} aria-label="Answer tiles">
          {options.map(option => {
            const buildWord = round.kind === 'build-word';
            const key = buildWord ? option.grapheme : option.letter;
            return <button key={buildWord ? option.id : key} type="button" onPointerDown={startDrag} onPointerMove={moveDrag}
              onPointerCancel={e => endDrag(e)} onPointerUp={e => endDrag(e, option)}
              onClick={() => handlePick(option)} disabled={buildWord && selectedTiles.includes(option.grapheme)} className="letter-launch-choice">{buildWord ? key.toUpperCase() : key}</button>;
          })}
        </div>}
        {feedback && <p className="focus-game-message letter-launch-feedback" data-cue={held ? 'success' : 'retry'} role="status">{feedback}</p>}
        {saveError && <p className="focus-game-message" role="alert">{saveError}</p>}
        {chapterSaved && <h2 ref={finishHeadingRef} tabIndex={-1} className="ll-earned">{practice?'Practice complete!':chapter.badge+' saved!'}</h2>}
        <div className="focus-game-actions">
          {held && !saving && !saveError && <MissionFlow locked next={nextMission} speechDone delay={2200}/>}
          {saveError ? <button ref={retryButtonRef} type="button" disabled={saving} onClick={retrySave} className="focus-game-button is-primary">{saving ? 'Saving…' : 'Retry save'}</button>
            : held ? <button ref={nextButtonRef} type="button" disabled={saving} onClick={nextMission} className="ll-primary">{saving ? 'Saving…' : chapterSaved ? (!practice && chapterIndex < 3 ? 'Next level' : 'Finish') : 'Next'}</button>
            : (canReplayPrompt || canHearTargetWord) && <button type="button" onClick={hear} className="ll-hear">{soundOn?<Volume2/>:<VolumeX/>}{soundOn ? 'Hear the clue again' : 'Turn sound on'}</button>}
          {!held && !saveError && canHearNextSound && soundOn && <button type="button" className="ll-hear" onClick={hearNextSound}>Next sound</button>}
        </div></div>
      </>}
    </main>
  </div>;
};

export default LetterLaunch;
