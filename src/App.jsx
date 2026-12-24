/* eslint-disable react-hooks/preserve-manual-memoization -- PlayerSession is memoised by hand and is not built with the React Compiler. */
import './components/games/solarFlight.css';
import './components/home/mathTrail.css';
import DiscoveryHeader from './components/shared/DiscoveryHeader.jsx';
import LetterLaunchBadgeCollection from './components/shared/LetterLaunchBadgeCollection.jsx';
import Batch3BadgeCollections from './components/shared/Batch3BadgeCollections.jsx';
import Batch4BadgeCollections from './components/shared/Batch4BadgeCollections.jsx';
import SafariColourCollections from './components/shared/SafariColourCollections.jsx';
import ReasoningCollections from './components/shared/ReasoningCollections.jsx';
import SpaceStrategyCollections from './components/shared/SpaceStrategyCollections.jsx';
import CreativeProjectCollections from './components/shared/CreativeProjectCollections.jsx';
import MemoryBadgeCollection from './components/shared/MemoryBadgeCollection.jsx';
import Refresh from './components/shared/Refresh.jsx';
import KeepGoing from './components/shared/KeepGoing.jsx';
import { useGuide } from './components/shared/useGuide.js';
import ErrorBoundary from './components/shared/ErrorBoundary.jsx';
import JourneyMap from './components/journey/JourneyMap.jsx';
import { JourneyContext } from './components/journey/journeyContext.js';
import { JOURNEYS, MERGED, finishStop, getMap, isRoundOver, journeyOf, readJourney, stopsFor, tileFor, tilesFor, writeJourney } from './data/journeys.js';
import { trailState } from './data/mathsTrail.js';
import { CurriculumBadgeCollection } from './components/shared/CurriculumBadges.jsx';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { ACHIEVEMENTS, STICKERS } from './data/index.js';
import { createBursts, createConfetti, getPraise, getTodaysChallenge, loadSaved, saveSafe } from './utils.js';
import { useSfx, useVoice, useInstallPrompt } from './hooks.js';
import { useHashRouter } from './hooks/useHashRouter.js';
import { ForcedDifficultyContext } from './hooks/useGameDifficulty.js';
import {
  CelebrationOverlay, BreakReminder, DailyChallengeTracker, InstallAppPrompt, VoiceSettings,
} from './components/shared/index.jsx';
import { GameBackButton, LeaveGameDialog, ParentGate } from './components/shared/Navigation.jsx';
import IntroScreen from './components/games/IntroScreen.jsx';
import ExplorerHome from './components/home/ExplorerHome.jsx';
import LittleHome from './components/home/LittleHome.jsx';
import WorldPage from './components/home/WorldPage.jsx';
import StickerAlbum, { StickerReward } from './components/home/StickerAlbum.jsx';
import GameSession from './components/shared/GameSession.jsx';
import { GAME_SESSIONS, ownsGameProgression } from './data/gameSessions.js';
import { recordLegacyGameEvent } from './data/learningProgress.js';
import { recordGameDiagnostic } from './data/gameDiagnostics.js';
import {
  BONUS_GAME_IDS, LEARNING_WORLDS, LITTLE_EXPLORER_GAME_IDS, LITTLE_MATHS_GAME_IDS, MATHS_LESSON_GAME_IDS, PRACTICE_GAME_IDS,
} from './data/learningWorlds.js';
import { ACTIVE_PLAYER_KEY, getPlayer, isLittleExplorer, playerStorageKey } from './data/players.js';
import { commitPlayerReward, mergeRewards, readPlayerRewards, rewardClaimToken, rewardKey } from './data/playerRewards.js';
import { getGame } from './gameCatalog.jsx';
import { lazyGame } from './lazyGame.js';
import { gameReturnRoute } from './navigation.js';

const BONUS_GAMES = new Set(BONUS_GAME_IDS);
// One entry for each picture on Amari's shelves.
const SHELF = LEARNING_WORLDS.flatMap(({ gameIds }) => gameIds).map(getGame).filter(Boolean);
const MAX_RECENT_GAMES = 4;
// These games already provide Back at each step, including internal screens.
const GAME_OWNED_BACK = new Set([...JOURNEYS.map(({ id }) => id), 'jigsaws', 'trainbuilder', 'marblerun', 'shop', 'band', 'rescuestreet', 'firerescue', 'fuelup', 'ladder', 'letters', 'words', 'storybooks', 'firstletters', 'bigtrace']);
// Askia's versions of these carry their own bar with Back, round and Options.
const LITTLE_OWNED_BACK = new Set(['dino', 'shadowmatch', 'memory']);
const SPOKEN_ARRIVALS = new Set(['make10', 'astronaut', 'codecadets', 'chess', 'spot', 'writingdesk', 'solar']);
const SOUND_PREFERENCE_KEY = 'amari-sound-on';
// Leaving a game straight after opening it (a mis-tap) needs no confirmation;
// after this long, a "leave the game?" check protects the child's progress.
const CONFIRM_LEAVE_AFTER_MS = 10000;
const NO_CHALLENGE_TRACKER = new Set(['make10', 'factfinder', 'memory', 'words', 'jet', 'letters', 'math', 'jigsaws', 'spot', 'solar', 'storybooks', 'worldmap', 'counting', 'trace', 'tictactoe', 'dino', 'addition', 'subtraction', 'timeteller', 'numberline', 'codecadets', 'writingdesk', 'astronaut', 'chess', 'colormix', 'artstudio', 'oddoneout', 'pattern', 'phonics', 'hangman', 'german']);
const ProgressDashboard = lazyGame(() => import('./components/games/ProgressDashboard.jsx'));
const AmariCountTheStars = lazyGame(() => import('./components/games/AmariCountTheStars.jsx'));
const LittleDinoDetective = lazyGame(() => import('./components/little/games/LittleDinoDetective.jsx'));
const AmariLetterTrace = lazyGame(() => import('./components/games/AmariLetterTrace.jsx'));

const clock = () => Date.now();
const byIds = (ids) => ids.map(getGame).filter(Boolean);

const loadPlayerValue = (playerId, key, fallback) => loadSaved(playerStorageKey(playerId, key), fallback);

const GameLoading = () => (
  <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
    <div className="text-center">
      <div className="text-5xl animate-bounce-slow">🪐</div>
      <p className="mt-3 font-black">Getting ready…</p>
    </div>
  </div>
);

// Everything that belongs to one child: stars, streak, favourites, recent
// games and the daily challenge. It is keyed by player, so switching child
// reloads that child's saved progress.
const PlayerSession = ({
  player, route, navigate, back, setLeaveGuard, soundOn, onToggleSound, playSfx, speak, voice, installPrompt,
  grownUpsUnlocked, onUnlockGrownUps, onSwitchPlayer, onBreakRequested,
}) => {
  const little = isLittleExplorer(player);
  const draftDirtyRef=useRef(null);
  const [pendingPage,setPendingPage]=useState(null);
  const registerDraftDirty=useCallback(fn=>{draftDirtyRef.current=fn;},[]);
  const [favouriteGames, setFavouriteGames] = useState(() => loadPlayerValue(player.id, 'favourite_games', []));
  const [recentGames, setRecentGames] = useState(() => loadPlayerValue(player.id, 'recent_games', []));
  const [rewards, setRewards] = useState(() => readPlayerRewards(player.id));
  const { points, earnedStickerIds, gamesPlayed } = rewards;
  const rewardsRef = useRef(rewards);
  const [rewardSaveFailed, setRewardSaveFailed] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [newSticker, setNewSticker] = useState(null);
  const [streak, setStreak] = useState(() => Math.max(0, loadPlayerValue(player.id, 'streak', 0)));
  const [lastPlayDate, setLastPlayDate] = useState(() => loadPlayerValue(player.id, 'lastplay', ''));
  const [challengeProgress, setChallengeProgress] = useState(() => Math.max(0, loadPlayerValue(player.id, 'challenge_progress', 0)));
  const [challengeCompleted, setChallengeCompleted] = useState(() => loadPlayerValue(player.id, 'challenge_done', false));
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [sessionPhase, setSessionPhase] = useState('play');
  // Games with a start/finish flow report their phase; leaving from the start
  // or finish screen needs no "are you sure?".
  const gamePhaseRef = useRef(null);
  const handlePhaseChange = useCallback((phase) => {
    gamePhaseRef.current = phase;
    setSessionPhase(phase);
  }, []);
  const challengeProgressRef = useRef(challengeProgress);
  const challengeCompletedRef = useRef(challengeCompleted);
  const gameOpenedAtRef = useRef(0);
  const currentGameIdRef = useRef(null);

  const todaysChallenge = useMemo(() => getTodaysChallenge(), []);
  const today = new Date().toISOString().slice(0, 10);
  // A link to a game that is not on Askia's list opens his home.
  const notHis = little && !LITTLE_EXPLORER_GAME_IDS.includes(tileFor(route.id, true));
  const currentGame = route.name === 'game' && !notHis ? getGame(route.id) : null;
  const openGameId = currentGame?.id ?? null;
  // Games that say nothing by themselves get one spoken line on arrival.
  useGuide(currentGame?.id, { soundOn, enabled: SPOKEN_ARRIVALS.has(currentGame?.id) });
  const gameWorld = currentGame && LEARNING_WORLDS.find(world => world.gameIds.includes(tileFor(currentGame.id)));
  const gameParent = currentGame && !little ? gameReturnRoute(route, window.history.state) : null;
  // A stop on a journey, and the map it belongs to.
  const journey = currentGame && journeyOf(currentGame.id, little);
  const mapOf = currentGame && getMap(currentGame.id);
  // Stops of a journey with no map go back to the screen they came from.
  const inStudio = Boolean(journey?.direct);
  const [journeyVisit, setJourneyVisit] = useState({ choosing: false, state: null });
  const exitDestination = inStudio ? journey.title : gameParent?.id === 'worldmap' ? 'Time Detectives'
    : gameParent?.id === 'factfinder' ? 'Fact Finder' : little ? 'Home' : gameWorld?.title || 'Home';
  const exitGame = useCallback(() => back({ toParent: inStudio || !little, toHome: little && !inStudio }), [back, inStudio, little]);

  const save = useCallback((key, value) => saveSafe(playerStorageKey(player.id, key), value), [player.id]);
  useEffect(() => {
    const refresh = () => {
      const next = mergeRewards(rewardsRef.current, readPlayerRewards(player.id));
      rewardsRef.current = next;
      setRewards(next);
    };
    const onStorage = (event) => {
      if (event.key === rewardKey(player.id) || ["points", "earned_sticker_ids_v1", "games_played"].some((key) => event.key === playerStorageKey(player.id, key))) refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refresh);
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('focus', refresh); };
  }, [player.id]);
  useEffect(() => { save('streak', streak); }, [save, streak]);
  useEffect(() => { save('lastplay', lastPlayDate); }, [lastPlayDate, save]);
  useEffect(() => { challengeProgressRef.current = challengeProgress; save('challenge_progress', challengeProgress); }, [challengeProgress, save]);
  useEffect(() => { challengeCompletedRef.current = challengeCompleted; save('challenge_done', challengeCompleted); }, [challengeCompleted, save]);
  useEffect(() => { save('favourite_games', favouriteGames); }, [favouriteGames, save]);
  useEffect(() => { save('recent_games', recentGames); }, [recentGames, save]);

  // Daily streak check (once per day per player).
  const hasCheckedTodayRef = useRef(false);
  useEffect(() => {
    if (hasCheckedTodayRef.current || lastPlayDate === today) return undefined;
    hasCheckedTodayRef.current = true;
    const timer = setTimeout(() => {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      setStreak((s) => (lastPlayDate === yesterday ? s + 1 : 1));
      setLastPlayDate(today);
      challengeProgressRef.current = 0;
      challengeCompletedRef.current = false;
      setChallengeProgress(0);
      setChallengeCompleted(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [lastPlayDate, today]);

  useEffect(() => {
    currentGameIdRef.current = openGameId;
    if (openGameId) gameOpenedAtRef.current = clock();
  }, [openGameId]);

  useEffect(() => { window.scrollTo(0, 0); }, [route]);

  // Ask before a back step leaves a game the child has been playing for a while.
  useEffect(() => {
    setLeaveGuard((from) => {
      if (from.name !== 'game') return false;
      if (draftDirtyRef.current?.()) { setLeaveDialog(true);return true; }
      if (gamePhaseRef.current && gamePhaseRef.current !== 'play') return false;
      if (Date.now() - gameOpenedAtRef.current < CONFIRM_LEAVE_AFTER_MS) return false;
      setLeaveDialog(true);
      return true;
    });
    return () => setLeaveGuard(null);
  }, [setLeaveGuard]);

  const openDiscoveryPage=(name)=>{
    if(draftDirtyRef.current?.() || ((!gamePhaseRef.current||gamePhaseRef.current==='play') && Date.now()-gameOpenedAtRef.current>=CONFIRM_LEAVE_AFTER_MS)){setPendingPage(name);setLeaveDialog(true);return;}
    navigate({name});
  };
  const leaveGame = useCallback(() => {
    setLeaveDialog(false);
    if(pendingPage){const page=pendingPage;setPendingPage(null);if(page.name){setJourneyVisit({choosing:true,state:null});navigate(page,{replace:true});}else navigate({name:page});return;}
    back({ force: true, toParent: inStudio || !little, toHome: little && !inStudio });
  }, [back, inStudio, little, navigate, pendingPage]);

  const unlockedAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => a.check(gamesPlayed, points, streak)).map((a) => a.id),
    [gamesPlayed, points, streak],
  );

  const recordGameEvent = useCallback((gameId, event, amount = 1) => {
    recordGameDiagnostic(gameId, event, amount);
    // Learning evidence drives Amari's adaptive difficulty; Askia's games all
    // run at the starter level, so his play is not mixed into that record.
    if (!little) recordLegacyGameEvent(gameId, event, amount);
    if (little || challengeCompletedRef.current || gameId !== todaysChallenge.game || event !== todaysChallenge.event) return;
    const challengeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : 1;
    const next = Math.min(todaysChallenge.target, challengeProgressRef.current + challengeAmount);
    challengeProgressRef.current = next;
    setChallengeProgress(next);
    if (next >= todaysChallenge.target) {
      challengeCompletedRef.current = true;
      setChallengeCompleted(true);
    }
  }, [little, todaysChallenge]);

  const launchGame = useCallback((gameId, sfx = 'click', { replace = false, module } = {}) => {
    playSfx(sfx);
    // Reset before the next game mounts; games with a start screen report
    // their own phase as they appear.
    gamePhaseRef.current = null;
    setSessionPhase('intro');
    if (gameId !== 'factfinder') setRecentGames((current) => [tileFor(gameId, little), ...current.filter((id) => tileFor(id, little) !== tileFor(gameId, little))].slice(0, MAX_RECENT_GAMES));
    const curriculumModule = gameId === 'worldmap' && ['continents', 'time-detectives', 'nature-lab'].includes(module) ? module : undefined;
    navigate({ name: 'game', id: gameId, ...(curriculumModule ? { module: curriculumModule } : {}) }, { replace });
  }, [little, navigate, playSfx]);

  const openMap = useCallback((of, { choosing = true, state = null } = {}) => {
    if (draftDirtyRef.current?.()) { if (choosing) { setPendingPage({ name: 'game', id: of.id }); setLeaveDialog(true); } return; }
    setJourneyVisit({ choosing, state });
    launchGame(of.id, 'click', { replace: true });
  }, [launchGame]);
  const toggleFavourite = useCallback((gameId) => {
    playSfx('click');
    setFavouriteGames((current) => (tilesFor(current, little).includes(gameId) ? current.filter((id) => tileFor(id, little) !== gameId) : [gameId, ...current]));
  }, [little, playSfx]);

  const celebrate = useCallback((message, pointsEarned = 5, delayMs = 0, gameIdOverride, { quiet = false, rewardToken } = {}) => {
    const finalMessage = message || getPraise();
    const gameIdAtCall = gameIdOverride || currentGameIdRef.current;
    const run = () => {
      const previous = rewardsRef.current;
      const savedStickerIds = previous.persisted === false ? readPlayerRewards(player.id).earnedStickerIds : previous.earnedStickerIds;
      const next = commitPlayerReward(player.id, previous, pointsEarned, gameIdAtCall, undefined, { rewardToken });
      rewardsRef.current = next;
      setRewards(next);
      // These lessons hold their own receipt and Retry action beside the result.
      const lessonOwnsRetry = Boolean(rewardToken && ['dino', 'hangman', 'words', 'storybooks', 'chess', 'dinojigsaw', 'german', 'worldmap', 'letters', 'puzzle', 'spot', 'jet', 'math', 'counting', 'addition', 'subtraction', 'numberline', 'timeteller', 'phonics', 'colormix', 'shadowmatch', 'rescuestreet', 'trainbuilder', 'marblerun', 'shop', 'band', 'jigsaws', 'journey', 'firstletters', 'bigtrace'].includes(gameIdAtCall));
      setRewardSaveFailed(!next.persisted && !lessonOwnsRetry);
      const total = next.points;
      const earnedNow = next.persisted && STICKERS.findLast(sticker => next.earnedStickerIds.includes(sticker.id) && !savedStickerIds.includes(sticker.id));
      if (earnedNow) setNewSticker(earnedNow);
      if (quiet || (rewardToken && (!next.persisted || next.awardedPoints === 0))) return next;
      setCelebration({
        id: Date.now(), message: finalMessage, points: pointsEarned, total, bursts: createBursts(), confetti: createConfetti(),
      });
      return next;
    };
    if (delayMs > 0) { setTimeout(run, Math.min(delayMs, 100)); return null; }
    return run();
  }, [player.id]);

  // When a stop is finished, tick it and walk to the next one. Touching the
  // screen first keeps the child where they are.
  const playedRef = useRef(null);
  useEffect(() => {
    if (!journey || !currentGame) return undefined;
    if (sessionPhase === 'play') { playedRef.current = currentGame.id; return undefined; }
    if (!isRoundOver(sessionPhase) || playedRef.current !== currentGame.id) return undefined;
    playedRef.current = null;
    const state = finishStop(readJourney(player.id, journey, little), stopsFor(journey, little), currentGame.id);
    writeJourney(player.id, journey, { at: state.at, done: state.done, laps: state.laps });
    if (state.round) celebrate('You visited every place!', 3, 0, 'journey', { quiet: true, rewardToken: rewardClaimToken('journey', `${journey.id}-${state.laps}`) });
    if (journey.direct) return undefined;
    let timer = null;
    const stay = () => { clearTimeout(timer); window.removeEventListener('pointerdown', stay, true); window.removeEventListener('keydown', stay, true); };
    timer = setTimeout(() => { stay(); openMap(journey, { choosing: false, state }); }, 4300);
    window.addEventListener('pointerdown', stay, true);
    window.addEventListener('keydown', stay, true);
    return stay;
  }, [celebrate, currentGame, journey, little, openMap, player.id, sessionPhase]);

  const scaledCelebrate = useCallback(
    (message, pointsEarned = 5, ...rest) => celebrate(message, Math.max(1, Math.round(pointsEarned / 4)), ...rest),
    [celebrate],
  );

  useEffect(() => {
    if (!celebration) return undefined;
    const timer = setTimeout(() => setCelebration(null), celebration.points >= 8 ? 850 : 560);
    return () => clearTimeout(timer);
  }, [celebration]);

  useEffect(() => {
    if (!newSticker) return undefined;
    const timer = setTimeout(() => setNewSticker(null), 3000);
    return () => clearTimeout(timer);
  }, [newSticker]);

  const homeGames = useMemo(() => byIds(LITTLE_EXPLORER_GAME_IDS), []);
  const quickGames = useMemo(
    () => byIds(tilesFor([...favouriteGames, ...recentGames], little)).slice(0, 6),
    [favouriteGames, little, recentGames],
  );
  const practiceGames = useMemo(() => {
    const seed = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
    return byIds(Array.from({ length: 3 }, (_, offset) => PRACTICE_GAME_IDS[(seed + offset * 3) % PRACTICE_GAME_IDS.length]));
  }, []);

  const nextGameAfter = (gameId) => {
    const list = little ? LITTLE_EXPLORER_GAME_IDS : (LEARNING_WORLDS.find((world) => world.gameIds.includes(tileFor(gameId)))?.gameIds || []);
    const index = list.indexOf(tileFor(gameId, little));
    return index >= 0 ? list[(index + 1) % list.length] : null;
  };

  const soundProps = { soundOn, onToggleSound };
  let content;

  if (route.name === 'game' && mapOf) {
    const saved = readJourney(player.id, mapOf, little, { start: mapOf.id === 'numbertown' ? trailState(player.id).current : undefined });
    content = <JourneyMap key={`${mapOf.id}-${journeyVisit.choosing}`} journey={mapOf} stops={byIds(stopsFor(mapOf, little))} state={journeyVisit.state ?? saved} choosing={journeyVisit.choosing} little={little}
      cancelNarration={voice.cancel} playSfx={playSfx} onBack={exitGame} {...soundProps}
      onOpen={(id) => { writeJourney(player.id, mapOf, { ...saved, at: id }); setJourneyVisit({ choosing: false, state: null }); launchGame(id, 'launch', { replace: true }); }} />;
  } else if (route.name === 'game' && currentGame) {
    const GameComponent = little && currentGame.id === 'dino' ? LittleDinoDetective
      : currentGame.id === 'counting' ? AmariCountTheStars
        : !little && currentGame.id === 'trace' ? AmariLetterTrace
          : currentGame.component;
    const nextId = nextGameAfter(currentGame.id);
    const onNextGame = nextId && nextId !== currentGame.id ? () => launchGame(nextId, 'launch', { replace: true }) : undefined;
    const sessionRule = currentGame.little || ownsGameProgression(currentGame.id, little) ? null : GAME_SESSIONS[currentGame.id];
    const gameProps = {
      registerDirty: registerDraftDirty,
      onBack: exitGame,
      ...(!little && currentGame.id === 'timeteller' && gameParent?.id === 'worldmap'
        ? { backLabel: 'Back to Time Detectives' } : {}),
      ...(gameParent?.id === 'factfinder' ? { backLabel: 'Back to Fact Finder' } : {}),
      onLaunchGame: (gameId, options = {}) => launchGame(gameId, 'click', options),
      initialModule: route.id === 'worldmap' ? route.module : undefined,
      playSfx,
      speak,
      cancelNarration: voice.cancel,
      // The older games award 4–14 stars per answer, which emptied the
      // sticker shelf within days; scale them to match the newer games.
      onCelebrate: currentGame.little || (little && currentGame.id === 'dino') ? celebrate : scaledCelebrate,
      onGameEvent: recordGameEvent,
      playerName: player.name,
      playerId: player.id,
      points,
      bigKid: !little,
      littleMode: little,
      onNextGame,
      onPhaseChange: handlePhaseChange,
      ...soundProps,
    };
    content = (
      <ForcedDifficultyContext.Provider value={little ? 'starter' : null}>
        <ErrorBoundary resetKey={currentGame.id} onHome={() => navigate({ name: 'home' })}>
        <Suspense fallback={<GameLoading />}>
          {sessionRule ? (
            <GameSession
              key={currentGame.id}
              game={currentGame}
              rule={sessionRule}
              little={little}
              playerId={player.id}
              playerName={player.name}
              points={points}
              onGameEvent={recordGameEvent}
              onCelebrate={celebrate}
              onBack={exitGame}
              onNextGame={onNextGame}
              onPhaseChange={handlePhaseChange}
              playSfx={playSfx}
            >
              {({ run, onGameEvent, onReviewComplete, replayCopy, sessionLevel, sessionTarget, sessionSaveError, sessionSaving }) => <GameComponent key={`${currentGame.id}-${run}`} {...gameProps} replayCopy={replayCopy} sessionLevel={sessionLevel} sessionTarget={sessionTarget} onGameEvent={onGameEvent} onReviewComplete={onReviewComplete} {...(['words', 'counting'].includes(currentGame.id) ? { sessionSaveError, sessionSaving } : {})} />}
            </GameSession>
          ) : (
            <GameComponent key={currentGame.id} {...gameProps} />
          )}
        </Suspense>
        </ErrorBoundary>
      </ForcedDifficultyContext.Provider>
    );
  } else if (route.name === 'world' && !little && LEARNING_WORLDS.some((world) => world.id === route.id)) {
    const world = LEARNING_WORLDS.find((item) => item.id === route.id);
    content = (
      <WorldPage
        key={world.id} playerId={player.id}
        world={world}
        games={byIds(world.gameIds)}
        bonusGameIds={BONUS_GAMES}
        gamesPlayed={{ ...gamesPlayed, ...Object.fromEntries(JOURNEYS.map(({ id, parts }) => [id, parts.reduce((sum, part) => sum + (gamesPlayed[part] || 0), 0)])), jigsaws: ['jigsaws', ...Object.keys(MERGED)].reduce((sum, id) => sum + (gamesPlayed[id] || 0), 0) }}
        favouriteGames={tilesFor(favouriteGames)}
        onLaunch={launchGame}
        onToggleFavourite={toggleFavourite}
        onBack={() => back({ toParent: true })}
        {...soundProps}
      />
    );
  } else if (route.name === 'stickers') {
    content = <StickerAlbum player={player} little={little} points={points} earnedStickerIds={earnedStickerIds}
      onBack={() => back()} playSfx={playSfx} onExplore={() => launchGame('dinodiscovery')} {...soundProps}>
      <ReasoningCollections playerId={player.id} littleMode={little} />
      {!little && <>
        <LetterLaunchBadgeCollection playerId={player.id} />
        <CurriculumBadgeCollection playerId={player.id} />
        <Batch3BadgeCollections playerId={player.id} />
        <Batch4BadgeCollections playerId={player.id} />
        <SafariColourCollections playerId={player.id} />
        <SpaceStrategyCollections playerId={player.id} />
        <CreativeProjectCollections playerId={player.id} />
        <MemoryBadgeCollection playerId={player.id} />
      </>}
    </StickerAlbum>;
  } else if (route.name === 'grownups') {
    content = grownUpsUnlocked ? (
      <Suspense fallback={<GameLoading />}><ProgressDashboard
        points={points}
        gamesPlayed={gamesPlayed}
        streak={streak}
        achievements={unlockedAchievements}
        playerName={player.name}
        showLearningSettings={!little}
        onBack={() => navigate({ name: 'home' })}
      >
        <VoiceSettings
          voiceMode={voice.voiceMode}
          onVoiceModeChange={voice.setVoiceMode}
          premiumEnabled={voice.premiumEnabled}
          premiumStatus={voice.premiumStatus}
          onPreview={() => speak('Hello explorer! Your next learning adventure is ready.')}
        />
        <InstallAppPrompt {...installPrompt} onInstall={installPrompt.install} />
        <button type="button" onClick={onSwitchPlayer} className="mt-6 rounded-2xl bg-white px-6 py-3 font-black text-indigo-700 shadow-lg">
          Switch player
        </button>
      </ProgressDashboard></Suspense>
    ) : <ParentGate onUnlock={onUnlockGrownUps} onBack={() => back()} />;
  } else if (little) {
    content = (
      <LittleHome
        player={player}
        points={points}
        games={homeGames}
        recentGames={tilesFor(recentGames, true)}
        speak={speak}
        onLaunch={launchGame}
        onOpenPage={(name) => navigate({ name })}
        onSwitchPlayer={onSwitchPlayer}
        {...soundProps}
      />
    );
  } else {
    content = (
      <ExplorerHome
        player={player}
        points={points}
        streak={streak}
        games={SHELF}
        challenge={todaysChallenge}
        challengeProgress={challengeProgress}
        challengeCompleted={challengeCompleted}
        practiceGames={practiceGames}
        quickGames={quickGames}
        favouriteGames={tilesFor(favouriteGames)}
        onLaunch={launchGame}
        onOpenWorld={(id) => { playSfx('click'); navigate({ name: 'world', id }); }}
        onOpenPage={(name) => { playSfx('click'); navigate({ name }); }}
        onSwitchPlayer={onSwitchPlayer}
        {...soundProps}
      />
    );
  }

  const gameExitBar = currentGame && !GAME_OWNED_BACK.has(currentGame.id) && !(little && LITTLE_OWNED_BACK.has(currentGame.id)) ? (
    <nav className="game-back-bar shared-game-exit" aria-label="Game navigation">
      <GameBackButton onClick={exitGame} label={`Back to ${exitDestination === 'Home' ? 'home' : exitDestination}`} />
      <span className="exit-title">{journey && journey.title !== currentGame.title ? `${journey.title} · ${currentGame.title}` : currentGame.title}</span>
      {(['addition','numberline','subtraction','math','make10','rocketbuilder','timeteller','worldmap','phonics','hangman','factfinder','german','counting'].includes(currentGame.id)) && <Refresh/>}
    </nav>
  ) : null;

  // The number games are drawn on the space backdrop. Askia's pale page made
  // their light headings unreadable, so both children get the same stage.
  const mapDoor = journey && !inStudio ? { title: journey.title, open: () => openMap(journey) } : null;
  return (
    <JourneyContext.Provider value={mapDoor}>
      {currentGame && <KeepGoing key={currentGame.id} />}
      {rewardSaveFailed && <aside role="alert" className="relative z-40 border-b-2 border-amber-400 bg-amber-50 p-4 text-center font-bold text-amber-950">Your reward is here, but this browser could not save it. Keep this page open and free some browser storage, then <button type="button" className="min-h-12 rounded-xl border-2 border-amber-700 px-4 underline" onClick={() => { const next = commitPlayerReward(player.id, rewardsRef.current, 0); rewardsRef.current = next; setRewards(next); setRewardSaveFailed(!next.persisted); }}>Try saving again</button></aside>}
      {route.name === 'game' && currentGame && !currentGame.ownsScreen && (!little || currentGame.id === 'jet' || LITTLE_MATHS_GAME_IDS.includes(currentGame.id)) ? <div className="discovery-game-surface" data-discovery-game={currentGame.id}
        data-discovery-world={gameWorld?.id}
        data-shared-game-exit={gameExitBar ? '' : undefined}
        style={{ '--discovery-game-art': `url("${currentGame.catalogueArt ?? `/art/catalog-v3/game-${currentGame.id}.webp`}")` }}>
        {gameExitBar}
        {!little && <DiscoveryHeader playerName={player.name} points={points} onHome={() => openDiscoveryPage('home')} onWorlds={exitGame}
          onStickers={() => openDiscoveryPage('stickers')} onGrownups={() => openDiscoveryPage('grownups')} />}
        <div className="discovery-game-content">{content}</div>
      </div> : <>{gameExitBar}{content}</>}
      {currentGame && !mapOf && !little && !currentGame.little && !NO_CHALLENGE_TRACKER.has(currentGame.id) && (!GAME_SESSIONS[currentGame.id] || sessionPhase === 'play') && (
        <DailyChallengeTracker
          challenge={todaysChallenge}
          progress={challengeProgress}
          completed={challengeCompleted}
          active={currentGame.id === todaysChallenge.game}
          onGo={() => launchGame(todaysChallenge.game, 'launch', { replace: true })}
          placement={currentGame.id === 'memory' ? 'inline' : currentGame.id === 'solar' ? 'top-center' : 'bottom-right'}
        />
      )}
      {newSticker ? <StickerReward key={newSticker.id} sticker={newSticker} little={little} />
        : <CelebrationOverlay celebration={celebration} />}
      {leaveDialog && <LeaveGameDialog onStay={() => {setPendingPage(null);setLeaveDialog(false);}} onLeave={leaveGame} destination={pendingPage?.name ? 'the map' : pendingPage ? ({home:'Home',stickers:'Stickers',grownups:'Grown-ups'}[pendingPage]) : exitDestination} />}
      <BreakWatcher onBreak={onBreakRequested} />
    </JourneyContext.Provider>
  );
};

// A 30-minute screen-time nudge, shared by both players.
const BreakWatcher = ({ onBreak }) => {
  const [showBreak, setShowBreak] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => {
    timerRef.current = setTimeout(() => setShowBreak(true), 30 * 60 * 1000);
    return () => clearTimeout(timerRef.current);
  }, []);
  if (!showBreak) return null;
  return (
    <BreakReminder
      onDismiss={() => {
        setShowBreak(false);
        timerRef.current = setTimeout(() => setShowBreak(true), 5 * 60 * 1000);
      }}
      onTakeBreak={() => { setShowBreak(false); onBreak(); }}
    />
  );
};

export default function App() {
  const { route, navigate, back, backToStart, setLeaveGuard } = useHashRouter();
  const [soundOn, setSoundOn] = useState(() => loadSaved(SOUND_PREFERENCE_KEY, true) !== false);
  const [playerId, setPlayerId] = useState(() => loadSaved(ACTIVE_PLAYER_KEY, null));
  const [grownUpsUnlocked, setGrownUpsUnlocked] = useState(false);
  const playSfx = useSfx(soundOn);
  const voice = useVoice(soundOn);
  const cancelNarration = voice.cancel;
  // Stop the departing screen's narration before the next screen starts audio.
  // A cancelled leave dialog keeps the route unchanged and keeps its narration.
  useLayoutEffect(() => () => cancelNarration(), [cancelNarration, route.name, route.id, playerId]);
  const installPrompt = useInstallPrompt();
  const player = getPlayer(playerId);
  const toggleSound = useCallback(() => setSoundOn((prev) => !prev), []);
  useEffect(() => { saveSafe(SOUND_PREFERENCE_KEY, soundOn); }, [soundOn]);
  const routeRef = useRef(route);
  useEffect(() => { routeRef.current = route; }, [route]);

  useEffect(() => { document.title = 'Amari Discovery'; }, []);

  // Without a chosen player, every screen falls back to "who is playing?".
  useEffect(() => {
    if (!player && route.name !== 'welcome') navigate({ name: 'welcome' }, { replace: true });
  }, [navigate, player, route.name]);

  // Android hardware back: step back one screen; on the welcome screen, close.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    const listener = CapacitorApp.addListener('backButton', () => {
      if (routeRef.current.name === 'welcome') CapacitorApp.exitApp();
      else back();
    });
    return () => { listener.then((handle) => handle.remove()); };
  }, [back]);

  const choosePlayer = useCallback((id) => {
    setPlayerId(id);
    saveSafe(ACTIVE_PLAYER_KEY, id);
    setGrownUpsUnlocked(false);
    const requestedGame = window.history.state?.requestedGame;
    if (MATHS_LESSON_GAME_IDS.includes(requestedGame)) {
      navigate({ name: 'game', id: requestedGame }, { replace: true });
      return;
    }
    const rehearsal = id === 'amari' && new URLSearchParams(window.location.search).get('journey') === 'discovery';
    navigate(rehearsal ? { name: 'game', id: 'solar' } : { name: 'home' });
  }, [navigate]);

  const switchPlayer = useCallback(() => {
    playSfx('click');
    backToStart();
  }, [backToStart, playSfx]);

  if (route.name === 'welcome' || !player) {
    return (
      <IntroScreen
        onChoosePlayer={choosePlayer}
        playSfx={playSfx}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        speak={voice.speak}
        premiumStatus={voice.premiumStatus}
        lastPlayerId={playerId}
      />
    );
  }

  return (
    <PlayerSession
      key={player.id}
      player={player}
      route={route}
      navigate={navigate}
      back={back}
      setLeaveGuard={setLeaveGuard}
      soundOn={soundOn}
      onToggleSound={toggleSound}
      playSfx={playSfx}
      speak={voice.speak}
      voice={voice}
      installPrompt={installPrompt}
      grownUpsUnlocked={grownUpsUnlocked}
      onUnlockGrownUps={() => setGrownUpsUnlocked(true)}
      onSwitchPlayer={switchPlayer}
      onBreakRequested={backToStart}
    />
  );
}
