import Steps from '../shared/Steps.jsx';
import Cue from '../shared/Cue.jsx';
import {memorySession,readSession} from '../../data/matchingSession.js';
import {storeBookmark} from '../../data/mathsBookmark.js';
import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowLeft, Sparkles, Star, Volume2 } from 'lucide-react';
import { MEMORY_LEVELS } from '../../data/index.js';
import { memoryCardLabel, memoryCardIllustration, MEMORY_CARD_ILLUSTRATIONS, MEMORY_CARD_CONTEXT_ILLUSTRATIONS } from '../../data/memoryMatchContent.js';
import { getPraise, loadSaved, saveSafe } from '../../utils.js';
import { SoundToggle } from '../shared/index.jsx';
import { FocusMenu } from '../shared/FocusMenu.jsx';
import { getGameLevel, nextGameLevelIndex } from '../../data/sessionLevels.js';
import { recordGameDiagnostic } from '../../data/gameDiagnostics.js';
import { getOfflineVoiceClip } from '../../data/offlineVoice.js';
import askiaScene from '../../assets/game-scenes/askia-memory-treehouse.webp';
import askiaArt from '../../assets/little/askia-detective.webp';
import rocketArt from '../../assets/little/fuel-rocket.webp';
import fireEngineArt from '../../assets/little/rescue-firetruck.webp';
import trexArt from '../../assets/little/detective-trex.webp';
import brontoArt from '../../assets/little/detective-bronto.webp';
import friendlyCarArt from '../../assets/german-garage/friendly-car.png';
import dogArt from '../../assets/memory-match/dog-v1.webp';
import foxArt from '../../assets/memory-match/fox-v1.webp';
import partyBalloonArt from '../../assets/memory-match/party-balloon-v1-card.webp';
import partyPopperArt from '../../assets/memory-match/party-popper-v1-card.webp';
import partyFaceArt from '../../assets/memory-match/party-face-v1-card.webp';
import partyCakeArt from '../../assets/memory-match/party-cake-v1-card.webp';
import lollyArt from '../../assets/memory-match/lolly-v1-card.webp';
import chipsArt from '../../assets/memory-match/chips-v1-card.webp';
import wrappedSweetArt from '../../assets/memory-match/wrapped-sweet-v1-card.webp';
import foodCarrotArt from '../../assets/memory-match/food-carrot-v1-card.webp';
import foodCornArt from '../../assets/memory-match/food-corn-v1-card.webp';
import foodBiscuitArt from '../../assets/memory-match/food-biscuit-v1-card.webp';
import foodCheeseArt from '../../assets/memory-match/food-cheese-v1-card.webp';
import foodDrinkArt from '../../assets/memory-match/drink-v1-card.webp';
import dinosaurEggArt from '../../assets/memory-match/dinosaur-egg-v1.webp';
import dinosaurNestArt from '../../assets/memory-match/dinosaur-nest-v1-card.webp';
import volcanoArt from '../../assets/memory-match/volcano-v1.webp';
import ringedPlanetArt from '../../assets/memory-match/ringed-planet-v1-card.webp';
import crescentMoonArt from '../../assets/memory-match/crescent-moon-v1-card.webp';
import cometArt from '../../assets/memory-match/comet-v1-card.webp';
import satelliteArt from '../../assets/memory-match/satellite-v1-card.webp';
import earthArt from '../../assets/memory-match/earth-v1-card.webp';
import fullMoonArt from '../../assets/memory-match/full-moon-v1-card.webp';
import newMoonArt from '../../assets/memory-match/new-moon-v1-card.webp';
import sunArt from '../../assets/memory-match/sun-v1-card.webp';
import seedlingArt from '../../assets/memory-match/seedling-v1-card.webp';
import treeArt from '../../assets/memory-match/tree-v1-card.webp';
import leafSprigArt from '../../assets/memory-match/leaf-sprig-v1-card.webp';
import mushroomArt from '../../assets/memory-match/mushroom-v1-card.webp';
import duckArt from '../../assets/memory-match/duck-v1-card.webp';
import waterLilyArt from '../../assets/memory-match/water-lily-v1-card.webp';
import tulipArt from '../../assets/memory-match/tulip-v1-card.webp';
import mountainArt from '../../assets/memory-match/mountain-v1-card.webp';
import whaleArt from '../../assets/memory-match/whale-v1-card.webp';
import dolphinArt from '../../assets/memory-match/dolphin-v1-card.webp';
import sharkArt from '../../assets/memory-match/shark-v1-card.webp';
import turtleArt from '../../assets/memory-match/turtle-v1-card.webp';
import appleArt from '../../assets/memory-match/apple-v1-card.webp';
import bananaArt from '../../assets/memory-match/banana-v1-card.webp';
import grapesArt from '../../assets/memory-match/grapes-v1-card.webp';
import watermelonArt from '../../assets/memory-match/watermelon-v1-card.webp';
import flyingSaucerArt from '../../assets/memory-match/flying-saucer-v1-card.webp';
import alienArt from '../../assets/memory-match/alien-v1-card.webp';
import galaxyArt from '../../assets/memory-match/galaxy-v1-card.webp';
import telescopeArt from '../../assets/memory-match/telescope-v1-card.webp';
import starArt from '../../assets/memory-match/star-v1-card.webp';
import glowingStarArt from '../../assets/memory-match/glowing-star-v1-card.webp';
import shootingStarArt from '../../assets/memory-match/shooting-star-v1-card.webp';
import sunFaceArt from '../../assets/memory-match/sun-face-v1-card.webp';
import aeroplaneArt from '../../assets/memory-match/aeroplane-v1-card.webp';
import helicopterArt from '../../assets/memory-match/helicopter-v1-card.webp';
import steamTrainArt from '../../assets/memory-match/steam-train-v1-card.webp';
import passengerTrainArt from '../../assets/memory-match/passenger-train-v1-card.webp';
import busArt from '../../assets/memory-match/bus-v1-card.webp';
import tractorArt from '../../assets/memory-match/tractor-v1-card.webp';
import bicycleArt from '../../assets/memory-match/bicycle-v1-card.webp';
import scooterArt from '../../assets/memory-match/scooter-v1-card.webp';
import racingCarArt from '../../assets/memory-match/racing-car-v1-card.webp';
import speedboatArt from '../../assets/memory-match/speedboat-v1-card.webp';
import strawberryArt from '../../assets/memory-match/strawberry-v1-card.webp';
import pizzaArt from '../../assets/memory-match/pizza-v1-card.webp';
import doughnutArt from '../../assets/memory-match/doughnut-v1-card.webp';
import cupcakeArt from '../../assets/memory-match/cupcake-v1-card.webp';
import isolatedFrogArt from '../../assets/memory-match/isolated-frog-v1-card.webp';
import isolatedMonkeyArt from '../../assets/memory-match/isolated-monkey-v1-card.webp';
import astronautAmariArt from '../../assets/memory-match/astronaut-amari-v1-card.webp';
import moonRockArt from '../../assets/memory-match/moon-rock-v1-card.webp';
import fossilBoneArt from '../../assets/memory-match/fossil-bone-v1-card.webp';
import dinosaurToothArt from '../../assets/memory-match/dinosaur-tooth-v1-card.webp';
import fossilDigPickArt from '../../assets/memory-match/fossil-dig-pick-v1-card.webp';
import fossilRockArt from '../../assets/memory-match/fossil-rock-v1-card.webp';
import gardenBeeArt from '../../assets/memory-match/garden-bee-v1-card.webp';
import gardenButterflyArt from '../../assets/memory-match/garden-butterfly-v1-card.webp';
import gardenLadybirdArt from '../../assets/memory-match/garden-ladybird-v1-card.webp';
import gardenSnailArt from '../../assets/memory-match/garden-snail-v1-card.webp';
import gardenCaterpillarArt from '../../assets/memory-match/garden-caterpillar-v1-card.webp';
import gardenEarthwormArt from '../../assets/memory-match/garden-earthworm-v1-card.webp';
import gardenAntArt from '../../assets/memory-match/garden-ant-v1-card.webp';
import gardenSpiderArt from '../../assets/memory-match/garden-spider-v1-card.webp';
import jellyfishArt from '../../assets/memory-match/jellyfish-v1-card.webp';
import crabArt from '../../assets/memory-match/crab-v1-card.webp';
import squidArt from '../../assets/memory-match/squid-v1-card.webp';
import oceanFishArt from '../../assets/memory-match/ocean-fish-v1-card.webp';
import pondFishArt from '../../assets/memory-match/pond-fish-v1-card.webp';
import './memoryMatch.css';
import { buildSeededMemoryDeck, getMemoryStorage, memoryStrategy, readMemoryPassport, readMemoryResume, safeSaveMemoryGameLevel, completeMemoryRun } from '../../data/memoryMatchProgress.js';
const createMemorySeed = () => {
  const value = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(value);
  else value[0] = Math.floor(Math.random() * 0xffffffff);
  return value[0] || 1;
};

const ASKIA_MEMORY_LEVELS = [
  { id: 'askia-friends', name: 'Meet the Friends', emojis: ['🦕', '🚀', '🚒'], columns: 3 },
  { id: 'askia-stars', name: 'Star Pairs', emojis: ['🦕', '🚀', '🚒', '⭐️'], columns: 4 },
  { id: 'askia-nature', name: 'Nature Friends', emojis: ['🌿', '🥚', '🦕', '⭐️'], columns: 4 },
  { id: 'askia-rescue', name: 'Rescue Pairs', emojis: ['🚒', '🐶', '🐱', '🚀', '🦕'], columns: 5 },
  { id: 'askia-dino', name: 'Dino Challenge', emojis: ['🦕', '🚀', '🚒', '⭐️', '🦖', '🥚'], columns: 4 },
];

const ASKIA_CARD_ART = {
  '🦕': askiaArt,
  '🚀': rocketArt,
  '🚒': fireEngineArt,
  '🦖': trexArt,
};

const MEMORY_ASSET_BY_PATH = {
  'memory-match/dog-v1.webp': dogArt,
  'memory-match/fox-v1.webp': foxArt,
  'memory-match/party-balloon-v1-card.webp': partyBalloonArt,
  'memory-match/party-popper-v1-card.webp': partyPopperArt,
  'memory-match/party-face-v1-card.webp': partyFaceArt,
  'memory-match/party-cake-v1-card.webp': partyCakeArt,
  'memory-match/lolly-v1-card.webp': lollyArt,
  'memory-match/chips-v1-card.webp': chipsArt,
  'memory-match/wrapped-sweet-v1-card.webp': wrappedSweetArt,
  'memory-match/food-carrot-v1-card.webp': foodCarrotArt,
  'memory-match/food-corn-v1-card.webp': foodCornArt,
  'memory-match/food-biscuit-v1-card.webp': foodBiscuitArt,
  'memory-match/food-cheese-v1-card.webp': foodCheeseArt,
  'memory-match/drink-v1-card.webp': foodDrinkArt,
  'memory-match/dinosaur-egg-v1.webp': dinosaurEggArt,
  'memory-match/dinosaur-nest-v1-card.webp': dinosaurNestArt,
  'memory-match/volcano-v1.webp': volcanoArt,
  'memory-match/ringed-planet-v1-card.webp': ringedPlanetArt,
  'memory-match/crescent-moon-v1-card.webp': crescentMoonArt,
  'memory-match/comet-v1-card.webp': cometArt,
  'memory-match/satellite-v1-card.webp': satelliteArt,
  'memory-match/earth-v1-card.webp': earthArt,
  'memory-match/full-moon-v1-card.webp': fullMoonArt,
  'memory-match/new-moon-v1-card.webp': newMoonArt,
  'memory-match/sun-v1-card.webp': sunArt,
  'memory-match/seedling-v1-card.webp': seedlingArt,
  'memory-match/tree-v1-card.webp': treeArt,
  'memory-match/leaf-sprig-v1-card.webp': leafSprigArt,
  'memory-match/mushroom-v1-card.webp': mushroomArt,
  'memory-match/duck-v1-card.webp': duckArt,
  'memory-match/water-lily-v1-card.webp': waterLilyArt,
  'memory-match/tulip-v1-card.webp': tulipArt,
  'memory-match/mountain-v1-card.webp': mountainArt,
  'memory-match/whale-v1-card.webp': whaleArt,
  'memory-match/dolphin-v1-card.webp': dolphinArt,
  'memory-match/shark-v1-card.webp': sharkArt,
  'memory-match/turtle-v1-card.webp': turtleArt,
  'memory-match/apple-v1-card.webp': appleArt,
  'memory-match/banana-v1-card.webp': bananaArt,
  'memory-match/grapes-v1-card.webp': grapesArt,
  'memory-match/watermelon-v1-card.webp': watermelonArt,
  'memory-match/flying-saucer-v1-card.webp': flyingSaucerArt,
  'memory-match/alien-v1-card.webp': alienArt,
  'memory-match/galaxy-v1-card.webp': galaxyArt,
  'memory-match/telescope-v1-card.webp': telescopeArt,
  'memory-match/star-v1-card.webp': starArt,
  'memory-match/glowing-star-v1-card.webp': glowingStarArt,
  'memory-match/shooting-star-v1-card.webp': shootingStarArt,
  'memory-match/sun-face-v1-card.webp': sunFaceArt,
  'memory-match/aeroplane-v1-card.webp': aeroplaneArt,
  'memory-match/helicopter-v1-card.webp': helicopterArt,
  'memory-match/steam-train-v1-card.webp': steamTrainArt,
  'memory-match/passenger-train-v1-card.webp': passengerTrainArt,
  'memory-match/bus-v1-card.webp': busArt,
  'memory-match/tractor-v1-card.webp': tractorArt,
  'memory-match/bicycle-v1-card.webp': bicycleArt,
  'memory-match/scooter-v1-card.webp': scooterArt,
  'memory-match/racing-car-v1-card.webp': racingCarArt,
  'memory-match/speedboat-v1-card.webp': speedboatArt,
  'memory-match/strawberry-v1-card.webp': strawberryArt,
  'memory-match/pizza-v1-card.webp': pizzaArt,
  'memory-match/doughnut-v1-card.webp': doughnutArt,
  'memory-match/cupcake-v1-card.webp': cupcakeArt,
  'memory-match/isolated-frog-v1-card.webp': isolatedFrogArt,
  'memory-match/isolated-monkey-v1-card.webp': isolatedMonkeyArt,
  'memory-match/astronaut-amari-v1-card.webp': astronautAmariArt,
  'memory-match/moon-rock-v1-card.webp': moonRockArt,
  'memory-match/fossil-bone-v1-card.webp': fossilBoneArt,
  'memory-match/dinosaur-tooth-v1-card.webp': dinosaurToothArt,
  'memory-match/fossil-dig-pick-v1-card.webp': fossilDigPickArt,
  'memory-match/fossil-rock-v1-card.webp': fossilRockArt,
  'memory-match/garden-bee-v1-card.webp': gardenBeeArt,
  'memory-match/garden-butterfly-v1-card.webp': gardenButterflyArt,
  'memory-match/garden-ladybird-v1-card.webp': gardenLadybirdArt,
  'memory-match/garden-snail-v1-card.webp': gardenSnailArt,
  'memory-match/garden-caterpillar-v1-card.webp': gardenCaterpillarArt,
  'memory-match/garden-earthworm-v1-card.webp': gardenEarthwormArt,
  'memory-match/garden-ant-v1-card.webp': gardenAntArt,
  'memory-match/garden-spider-v1-card.webp': gardenSpiderArt,
  'memory-match/jellyfish-v1-card.webp': jellyfishArt,
  'memory-match/crab-v1-card.webp': crabArt,
  'memory-match/squid-v1-card.webp': squidArt,
  'memory-match/ocean-fish-v1-card.webp': oceanFishArt,
  'memory-match/pond-fish-v1-card.webp': pondFishArt,
  'little/detective-bronto.webp': brontoArt,
  'little/detective-trex.webp': trexArt,
  'little/fuel-rocket.webp': rocketArt,
  'little/rescue-firetruck.webp': fireEngineArt,
  'german-garage/friendly-car.png': friendlyCarArt,
};
const AMARI_CARD_ART = Object.fromEntries(Object.entries(MEMORY_CARD_ILLUSTRATIONS).map(([emoji, art]) => [
  emoji,
  { type: 'image', src: MEMORY_ASSET_BY_PATH[art.asset], className: art.className || 'memory-card-art-image' },
]));
const AMARI_CONTEXT_CARD_ART = Object.fromEntries(Object.entries(MEMORY_CARD_CONTEXT_ILLUSTRATIONS).map(([levelId, cards]) => [
  levelId,
  Object.fromEntries(Object.entries(cards).map(([emoji, art]) => [
    emoji,
    { type: 'image', src: MEMORY_ASSET_BY_PATH[art.asset], className: art.className || 'memory-card-art-image' },
  ])),
]));
const amariCardArt = (emoji, levelId) => AMARI_CONTEXT_CARD_ART[levelId]?.[emoji] || AMARI_CARD_ART[emoji];

const cardName = (emoji, levelId) => memoryCardLabel(emoji, levelId);
const spokenCardName = (emoji, levelId) => cardName(emoji, levelId);
const speakMemory = (speak, text, soundOn) => {
  if (soundOn && getOfflineVoiceClip(text)) speak(text, { premium: false, segments: [text] });
};
const MemoryMatch = ({ onBack, playSfx, soundOn, onToggleSound, speak, cancelNarration, onCelebrate, onGameEvent, playerId, littleMode = false, onPhaseChange }) => {
  const levels = littleMode ? ASKIA_MEMORY_LEVELS : MEMORY_LEVELS;
  const [levelIndex, setLevelIndex] = useState(() => {
    const progress = getGameLevel(playerId, 'memory', levels.length, getMemoryStorage());
    return littleMode ? progress.current : readMemoryResume(playerId, levels.length, progress.unlocked);
  });
  const [resumeIndex, setResumeIndex] = useState(() => {
    const progress = getGameLevel(playerId, 'memory', levels.length, getMemoryStorage());
    return littleMode ? progress.current : readMemoryResume(playerId, levels.length, progress.unlocked);
  });
  const difficulty = littleMode ? 'starter' : ['starter', 'growing', 'challenge'][Math.min(levelIndex, 2)];
  const level = levels[levelIndex];
  const slot = littleMode ? 'little_pairs' : 'pairs';
  const [saved] = useState(()=>readSession(playerId+'_'+slot+'_bookmark_v1',v=>memorySession(level,v)));
  const [runSeed, setRunSeed] = useState(()=>saved?.seed ?? createMemorySeed());
  const [deck, setDeck] = useState(() => saved?.deck ?? buildSeededMemoryDeck(level, runSeed));
  const [flipped, setFlipped] = useState(()=>saved?.open!=null?[saved.open]:[]);
  const [moves, setMoves] = useState(saved?.moves ?? 0);
  const [locked, setLocked] = useState(false);
  const [showLevelComplete, setShowLevelComplete] = useState(false);
  const [completionSaved, setCompletionSaved] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [completionMessage, setCompletionMessage] = useState('');
  const [peek, setPeek] = useState(saved?.peek?'used':'ready');
  useEffect(() => {
    if (peek !== 'showing') return;
    const timer = setTimeout(() => setPeek('used'), 2500);
    return () => clearTimeout(timer);
  }, [peek]);
  const [feedback, setFeedback] = useState('');
  const [timer, setTimer] = useState(saved?.seconds ?? 0);
  const [bestTimes, setBestTimes] = useState(() => loadSaved(`${playerId}_memory_best`, {}));
  const [runId, setRunId] = useState(0);
  const [strategy, setStrategy] = useState(() => memoryStrategy(level.emojis.length, readMemoryPassport(playerId, levels)[level.id]));
  const [passport, setPassport] = useState(() => readMemoryPassport(playerId, levels));
  const [saveWarning, setSaveWarning] = useState('');
  const [pendingCompletion, setPendingCompletion] = useState(null);
  const timerRef = useRef(null);
  const mismatchRef = useRef(null);
  const completePanelRef = useRef(null);
  const playAreaRef = useRef(null);
  const completedRef = useRef(false);
  const committedCompletionRef = useRef(false);
  const hintCountRef = useRef(saved?.peek?1:0);
  const diagnosticsRef = useRef({ level: levelIndex, seed: runSeed, difficulty });

  useEffect(() => () => { clearTimeout(mismatchRef.current); cancelNarration?.(); }, [cancelNarration]);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [levelIndex]);
  useEffect(() => { onPhaseChange?.(showLevelComplete && (littleMode || completionSaved) ? 'done' : 'play'); }, [onPhaseChange, showLevelComplete, completionSaved, littleMode]);
  useEffect(() => { if (!soundOn) cancelNarration?.(); }, [cancelNarration, soundOn]);
  useEffect(() => {
    diagnosticsRef.current = { level: levelIndex, seed: runSeed, difficulty };
    recordGameDiagnostic('memory', 'start', diagnosticsRef.current);
    recordGameDiagnostic('memory', 'scene', diagnosticsRef.current);
  }, [difficulty, levelIndex, runSeed]);
  useEffect(() => () => {
    if (!completedRef.current) recordGameDiagnostic('memory', 'leave', diagnosticsRef.current);
  }, []);

  // One timer per play-through: restarts on every startLevel (runId) and stops once the level is complete.
  useEffect(() => {
    if (showLevelComplete || optionsOpen) return undefined;
    timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [runId, showLevelComplete, optionsOpen]);

  useEffect(() => {
    if (showLevelComplete) completePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [showLevelComplete]);

  const matches = deck.filter((card) => card.matched).length / 2;
  const elapsed = useRef(timer);
  useEffect(()=>{elapsed.current=timer},[timer]);
  useEffect(()=>{
    if(showLevelComplete){
      if(littleMode || completionSaved) storeBookmark(playerId,slot,null);
      return;
    }
    const pairs=[...new Set(deck.filter(c=>c.matched).map(c=>c.emoji))];
    storeBookmark(playerId,slot,{id:level.id,seed:runSeed,pairs,moves,seconds:elapsed.current,
      open:locked?null:flipped[0]??null,peek:peek!=='ready'});
  },[deck,level.id,playerId,slot,runSeed,moves,flipped,locked,peek,showLevelComplete,littleMode,completionSaved]);
  const handleBack = () => onBack?.();

  useEffect(() => {
    if (littleMode) speakMemory(speak, 'Find the matching pairs.', soundOn);
    else speakMemory(speak, strategy, soundOn);
  }, [levelIndex, level.name, littleMode, speak, soundOn, strategy]);

  const commitCompletion = (completion) => {
    const { finalMatches, finalMoves, completedLevelIndex, completedLevelId, completedSeconds } = completion;
    const result = completeMemoryRun(playerId, levels, completedLevelIndex, resumeIndex, completedLevelId, finalMoves);
    if (!result.persisted) {
      setCompletionSaved(false);
      setSaveWarning('Your board is complete, but its sticker and progress could not be saved. Try saving again.');
      return false;
    }
    setPassport(result.passport);
    setResumeIndex(result.resumeIndex);
    setCompletionSaved(true);
    setSaveWarning('');
    completedRef.current = true;
    if (committedCompletionRef.current) return true;
    committedCompletionRef.current = true;
    playSfx('success');
    const praise = getPraise();
    const speedBonusStars = completedSeconds <= 60 ? 3 : completedSeconds <= 120 ? 2 : completedSeconds <= 180 ? 1 : 0;
    const totalAward = (result.awardedStars || 0) + speedBonusStars;
    if (totalAward > 0) onCelebrate(praise, totalAward * 4, 300);
    const completedLevel = levels[completedLevelIndex];
    const firstTry = finalMoves === completedLevel.emojis.length && hintCountRef.current === 0;
    recordGameDiagnostic('memory', 'complete', { ...diagnosticsRef.current, correct: true, firstAttempt: firstTry, hints: hintCountRef.current });
    onGameEvent?.('memory', 'level_completed', {
      skill: 'working-memory',
      item: completedLevelId,
      response: `${finalMatches}/${completedLevel.emojis.length}`,
      correct: true,
      firstAttempt: firstTry,
      independent: firstTry,
      difficulty: ['starter', 'growing', 'challenge'][Math.min(completedLevelIndex, 2)],
      moves: finalMoves,
      seconds: completedSeconds,
    });
    const best = bestTimes[completedLevelId];
    if (!best || completedSeconds < best) {
      setBestTimes((prev) => {
        const next = { ...prev, [completedLevelId]: completedSeconds };
        saveSafe(`${playerId}_memory_best`, next);
        return next;
      });
    }
    return true;
  };

  const finishLevel = (finalMatches, finalMoves) => {
    clearInterval(timerRef.current);
    setFeedback('');
    const praise = getPraise();
    if (littleMode) {
      speakMemory(speak, 'You matched them all. Fantastic memory!', soundOn);
      playSfx('success');
      setCompletionMessage(praise);
      setShowLevelComplete(true);
      completedRef.current = true;
      const saved = getGameLevel(playerId, 'memory', levels.length, getMemoryStorage());
      const nextIndex = Math.min(levelIndex + 1, levels.length - 1);
      safeSaveMemoryGameLevel(playerId, nextIndex, Math.max(saved.unlocked, nextIndex), getMemoryStorage());
      setResumeIndex(nextIndex);
      onCelebrate(praise, 6, 300);
      return;
    }
    speakMemory(speak, 'You matched them all. Fantastic memory!', soundOn);
    setCompletionMessage(praise);
    setShowLevelComplete(true);
    setCompletionSaved(false);
    const completion = { finalMatches, finalMoves, completedLevelIndex: levelIndex, completedLevelId: level.id, completedSeconds: timer };
    setPendingCompletion(completion);
    commitCompletion(completion);
  };

  const handleFlip = (index) => {
    if (locked || peek === 'showing') return;
    if (deck[index].flipped || deck[index].matched || flipped.includes(index)) return;
    setFeedback('');
    const nextFlipped = [...flipped, index];
    setDeck((prev) => prev.map((card, cardIndex) => (cardIndex === index ? { ...card, flipped: true } : card)));
    playSfx('flip');
    if (nextFlipped.length < 2) {
      setFlipped(nextFlipped);
      if (littleMode) speakMemory(speak, 'Find the matching pairs.', soundOn);
      else speakMemory(speak, `You found the ${spokenCardName(deck[index].emoji, level.id)}. Remember where it is.`, soundOn);
      return;
    }

    const [first, second] = nextFlipped;
    setLocked(true);
    setMoves((previous) => previous + 1);
    if (deck[first].emoji === deck[second].emoji) {
      setDeck((prev) =>
        prev.map((card, cardIndex) =>
          cardIndex === first || cardIndex === second ? { ...card, matched: true } : card,
        ),
      );
      setFlipped([]);
      setLocked(false);
      playSfx('sparkle');
      setFeedback(littleMode ? 'You found a pair. Keep looking for the next match.' : `You matched the ${spokenCardName(deck[first].emoji, level.id)} pair.`);
      recordGameDiagnostic('memory', 'answer', { ...diagnosticsRef.current, correct: true, hints: hintCountRef.current });
      if (littleMode) speakMemory(speak, 'Find the matching pairs.', soundOn);
      else speakMemory(speak, `You matched the ${spokenCardName(deck[first].emoji, level.id)} pair.`, soundOn);
      if (littleMode) onCelebrate(getPraise(), 4, 200);
      if (matches + 1 === level.emojis.length) finishLevel(matches + 1, moves + 1);
    } else {
      recordGameDiagnostic('memory', 'answer', { ...diagnosticsRef.current, correct: false, hints: hintCountRef.current });
      setFeedback('Those pictures are different. Try to remember where each one is.');
      if (littleMode) speakMemory(speak, 'Those pictures are different. Try to remember where each one is.', soundOn);
      else speakMemory(speak, 'Those pictures are different. Try to remember where each one is.', soundOn);
      mismatchRef.current = setTimeout(() => {
        setDeck((prev) =>
          prev.map((card, cardIndex) =>
            cardIndex === first || cardIndex === second ? { ...card, flipped: false } : card,
          ),
        );
        setFlipped([]);
        setLocked(false);
        playSfx('oops');
      }, 1500);
    }
  };

  const startLevel = (nextIndex) => {
    setPeek('ready');
    setOptionsOpen(false);
    setFeedback('');
    clearTimeout(mismatchRef.current);
    cancelNarration?.();
    const nextLevel = levels[nextIndex];
    const replaying = nextIndex === levelIndex;
    const nextSeed = createMemorySeed();
    completedRef.current = false;
    committedCompletionRef.current = false;
    hintCountRef.current = 0;
    if (replaying) recordGameDiagnostic('memory', 'replay', { level: nextIndex, seed: nextSeed, difficulty });
    setLevelIndex(nextIndex);
    setStrategy(memoryStrategy(nextLevel.emojis.length, readMemoryPassport(playerId, levels)[nextLevel.id]));
    const saved = getGameLevel(playerId, 'memory', levels.length, getMemoryStorage());
    if (littleMode) safeSaveMemoryGameLevel(playerId, nextIndex, saved.unlocked, getMemoryStorage());
    setRunSeed(nextSeed);
    setDeck(buildSeededMemoryDeck(nextLevel, nextSeed));
    setFlipped([]);
    setMoves(0);
    setLocked(false);
    setShowLevelComplete(false);
    setCompletionSaved(false);
    setPendingCompletion(null);
    setSaveWarning('');
    setCompletionMessage('');
    setTimer(0);
    setRunId((value) => value + 1);
  };

  const handleNextLevel = () => {
    startLevel(nextGameLevelIndex(levelIndex, levels.length));
  };

  const renderCard = (card, index) => {
    const isFaceUp = card.flipped || card.matched || peek === 'showing';
    const art = memoryCardIllustration(card.emoji, level.id) ? amariCardArt(card.emoji, level.id) : null;
    return (
      <div key={card.id} className="memory-card-frame" style={{ perspective: '900px' }}>
        <button
          type="button"
          onClick={() => handleFlip(index)}
          disabled={card.matched || locked || peek === 'showing'}
          aria-label={isFaceUp ? `${cardName(card.emoji, level.id)} card${card.matched ? ', matched' : ''}` : `Face-down memory card ${index + 1}`}
          className={littleMode ? `memory-little-card ${card.matched ? 'is-matched' : ''}` : `memory-card ${card.matched ? 'is-matched' : ''}`}
        >
          <div
            className={littleMode ? 'memory-little-card-inner' : 'memory-card-inner'}
            style={{
              transformStyle: 'preserve-3d',
              transform: isFaceUp ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
          >
            <div
              className={littleMode ? 'memory-little-card-back' : 'memory-card-side memory-card-back'}
              style={{ backfaceVisibility: 'hidden' }}
            >
              {littleMode ? <span aria-hidden="true" className="memory-little-paw">✦</span> : <span className="forest-seal" aria-hidden="true"><Star fill="#ffdb57" stroke="#fff6c7" strokeWidth={1.5}/></span>}
            </div>
            <div
              aria-hidden={!isFaceUp}
              className={littleMode ? 'memory-little-card-front' : 'memory-card-side memory-card-front'}
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              {littleMode ? (ASKIA_CARD_ART[card.emoji]
                ? <img src={ASKIA_CARD_ART[card.emoji]} alt="" draggable="false" />
                : card.emoji === '⭐️'
                  ? <Star aria-hidden="true" className="memory-little-star-art" fill="currentColor" />
              : card.emoji) : isFaceUp ? <><span className="memory-card-art" aria-hidden="true">{art
                ? <img className={art.className} src={art.src} alt="" draggable="false" decoding="async" />
                : card.emoji}</span><span className="memory-card-label" aria-hidden="true">{cardName(card.emoji, level.id)}</span></> : null}
            </div>
          </div>
        </button>
      </div>
    );
  };

  if (littleMode) return (
    <div className="memory-little" style={{ '--memory-scene': `url("${askiaScene}")` }}>
      <header className="memory-little-header">
        <button onClick={handleBack} className="game-icon-button" aria-label="Back to home"><ArrowLeft /></button>
        <div className="memory-little-heading"><h2>Memory Match</h2></div>
        <SoundToggle soundOn={soundOn} onToggle={onToggleSound} />
      </header>

      <main className="memory-little-main">
        <div className="memory-little-guide">
          <img src={askiaArt} alt="Askia the dinosaur" />
          <button type="button" onClick={() => speakMemory(speak, 'Find the matching pairs.', soundOn)} className="memory-little-bubble">
            <Volume2 size={24} aria-hidden="true" />
            <span>Find the pairs!</span>
          </button>
        </div>

        <div className="memory-little-panel">
          <div className="memory-little-status">
            <div className="memory-little-progress" aria-label={`Board ${levelIndex + 1} of ${levels.length}`}>
              {levels.map((entry, index) => <button type="button" key={entry.id} disabled={index > getGameLevel(playerId, 'memory', levels.length, getMemoryStorage()).unlocked} onClick={() => startLevel(index)} aria-label={`Board ${index + 1}: ${entry.name}`} aria-current={index === levelIndex ? 'step' : undefined}><Star fill={index <= levelIndex ? 'currentColor' : 'none'} className={index <= levelIndex ? 'earned' : ''} aria-hidden="true" /></button>)}
            </div>
            <div className="memory-little-count" role="status">{matches} / {level.emojis.length} pairs</div>
          </div>
          <div className="memory-little-grid" style={{ '--memory-columns': level.columns }}>
            {deck.map(renderCard)}
          </div>
            <p className="memory-little-tip" role="status">{feedback || <span className="said">Tap two cards to find a match.</span>}</p>
        </div>

        {showLevelComplete && (
          <div ref={completePanelRef} className="memory-little-complete" role="status">
            <Star fill="currentColor" aria-hidden="true" />
            <h3>{completionMessage}</h3>
            <p>You found every pair!</p>
            <button data-keep-going="" onClick={handleNextLevel}>{levelIndex < levels.length - 1 ? 'Next board' : 'Replay this board'} →</button>
          </div>
        )}
      </main>
    </div>
  );

  const closeOptions = () => setOptionsOpen(false);
  const unlocked = Math.max(getGameLevel(playerId, 'memory', levels.length, getMemoryStorage()).unlocked, resumeIndex);
  const boardChoices = levels.map((item, index) => ({
    label: `${item.name}${index > unlocked ? ' · Locked' : index === resumeIndex ? ' · Continue here' : ''}`,
    button: `${index < resumeIndex ? 'Replay' : 'Play'}: ${item.name}`,
    description: `Find ${item.emojis.length} pairs.`,
    action: () => startLevel(index),
    disabled: index > unlocked,
  }));
  const soundChoices = [
    ...(soundOn && getOfflineVoiceClip(strategy) ? [{ label: 'Hear the memory tip', description: strategy, action: () => {
      closeOptions();
      hintCountRef.current += 1;
      recordGameDiagnostic('memory', 'hint', { ...diagnosticsRef.current, hintType: 'instructions', hints: hintCountRef.current });
      speakMemory(speak, strategy, soundOn);
    } }] : []),
    { label: soundOn ? 'Turn sound off' : 'Turn sound on', action: () => { closeOptions(); onToggleSound?.(); } },
  ];
  return <div className="memory-match-app" data-board-focus="" style={{'--forest-view':'url('+askiaScene+')'}} data-theme={level.scene || level.id} data-focus-mode="true">
    {optionsOpen ? <main className="focus-game focus-game-body is-menu">
      <header className="focus-game-heading"><h1>Memory Match</h1></header>
      <FocusMenu choices={[...boardChoices, ...soundChoices, { label: 'Back to Thinking & Play', action: handleBack }]} onBack={closeOptions} />
    </main> : <>
      <div className="memory-atmosphere" aria-hidden="true" />
      <main className="memory-main memory-focused-body">
        <header className="text-center adventure-heading">
          <p><Steps at={levelIndex + 1} of={levels.length} label="Board" /></p>
          <h1 className="text-xl font-black sm:text-2xl">{showLevelComplete ? 'Board complete!' : 'Find the matching pairs'}</h1>
          <div className="memory-match-counters" aria-label="Round statistics">
            <div><strong data-memory-pair-count>{matches}/{level.emojis.length}</strong> pairs</div>
            <progress aria-label="Pairs found" value={matches} max={level.emojis.length} />
            <div><strong>{moves}</strong> moves</div>
            <div title="Finish under 3:00 for bonus speed stars!">
              <strong>⏱ {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, '0')}</strong>
              {bestTimes[level.id] ? ` · 🏆 ${Math.floor(bestTimes[level.id] / 60)}:${String(bestTimes[level.id] % 60).padStart(2, '0')}` : ''}
            </div>
          </div>
        </header>
        <section ref={playAreaRef} id="memory-play-area" tabIndex={-1} className="memory-play-area" aria-label={`${level.name} memory board`}>
          {!showLevelComplete && <p className="memory-next-move" role="status"><span className={feedback || peek === 'showing' ? undefined : 'said'}>
            {peek === 'showing' ? 'Look for pairs!' : locked ? 'Remember these two.' : flipped.length ? 'Find the other '+cardName(deck[flipped[0]].emoji,level.id)+'.' : feedback ? (feedback.startsWith('You matched') ? 'A pair! Pick another card.' : 'Try two different cards.') : 'Tap a card to start.'}
          </span></p>}
          <div className="memory-board" data-pairs={level.emojis.length} style={{
            '--memory-columns': level.columns,
            '--memory-rows': Math.ceil(deck.length / level.columns),
            '--memory-phone-rows': Math.ceil(deck.length / (level.emojis.length >= 13 ? 5 : 4)),
          }}>{deck.map(renderCard)}</div>

        </section>
        {showLevelComplete && <section ref={completePanelRef} className="memory-focus-result">
          <p className="font-black" role="status">{completionMessage}</p>
          <p className="mt-1 font-extrabold text-amber-300">
            ⏱ Finished in {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, '0')}
            {timer <= 60 ? ' · ⚡⚡⚡ +3 Speed Bonus Stars!' : timer <= 120 ? ' · ⚡⚡ +2 Speed Bonus Stars!' : timer <= 180 ? ' · ⚡ +1 Speed Bonus Star!' : ''}
          </p>
          <p className="mt-1">{level.fact}</p>
          <p className="mt-1 text-sm font-bold" aria-label="Memory passport">{Object.keys(passport).length} of {levels.length} stickers collected</p>
        </section>}
        {saveWarning && <p role="alert" className="memory-save-warning">{saveWarning}</p>}
        <div className="focus-game-actions memory-focus-actions">
          {!showLevelComplete && !moves && !flipped.length && peek !== 'used' &&
            <button type="button" className="focus-game-button adventure-hint" disabled={peek === 'showing'} onClick={() => {
              hintCountRef.current += 1;
              recordGameDiagnostic('memory', 'hint', { ...diagnosticsRef.current, hintType: 'peek', hints: hintCountRef.current });
              setPeek('showing');
            }}><Sparkles aria-hidden="true" size={20} /> Peek</button>}
          {showLevelComplete ? completionSaved
            ? <button data-keep-going="" type="button" className="focus-game-button is-primary" onClick={handleNextLevel}>{levelIndex < levels.length - 1 ? `Next: ${levels[levelIndex + 1].name}` : 'Replay this level'}</button>
            : <button type="button" className="focus-game-button is-primary" onClick={() => pendingCompletion && commitCompletion(pendingCompletion)}>Retry saving this board</button>
            : null}
          {(!showLevelComplete || completionSaved) && <button type="button" className="focus-game-button" onClick={() => setOptionsOpen(true)}><Cue kind="options">Options</Cue></button>}
        </div>
      </main>
    </>}
  </div>;
};

export default MemoryMatch;
