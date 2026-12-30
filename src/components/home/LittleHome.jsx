import Refresh from '../shared/Refresh.jsx';
import { useState } from 'react';
import { Lock, Play, Volume2, VolumeX } from 'lucide-react';
import { RewardSticker } from '../shared/StickerArt.jsx';
import { artUrl } from '../little/littleArt.js';
import { loadSaved, saveSafe } from '../../utils.js';
import { playerStorageKey } from '../../data/players.js';
import { GUIDE_LINES, speakGuide } from '../../data/guideVoice.js';
import { useGuide } from '../shared/useGuide.js';
import { useCardFit } from './useCardFit.js';
import { LITTLE_WORLDS } from '../../data/littleWorlds.js';
import memoryScene from '../../assets/game-scenes/askia-memory-treehouse.webp';
import jungleScene from '../../assets/little/bg-dino.webp';
import rocketScene from '../../assets/little/bg-fuelup.webp';
import lettersScene from '../../assets/game-scenes/sound-safari.webp';
import fireScene from '../../assets/little/fire-house.webp';
import './littleHome.css';

const SCENES = { dino: jungleScene, maths: '/art/discovery-v2/environment.webp', rocket: rocketScene, rescue: fireScene, letters: lettersScene, thinkers: memoryScene };
const BADGES = { dino: artUrl('detective-trike'), maths: '/art/catalog-v3/world-maths.webp', rocket: artUrl('fuel-rocket'), rescue: artUrl('rescue-firetruck'), letters: '/art/catalog-v3/game-dinorescue.webp', thinkers: '/art/catalog-v3/game-tunes.webp' };
const gameArt = (id) => `/art/catalog-v3/game-${id}.webp`;

// Askia cannot read yet. Everything he needs fits on one screen: carry on
// with the last game, pick a world by its picture, pick a game by its picture.
const LittleHome = ({ player, points, games, recentGames = [], onLaunch, onOpenPage, onSwitchPlayer, soundOn, onToggleSound, speak }) => {
  const worldKey = playerStorageKey(player.id, 'home_world');
  const [worldId, setWorldId] = useState(() => loadSaved(worldKey, LITTLE_WORLDS[0].id));
  const world = LITTLE_WORLDS.find((item) => item.id === worldId) || LITTLE_WORLDS[0];
  const gameById = Object.fromEntries(games.map((game) => [game.id, game]));
  const last = recentGames.map((id) => gameById[id]).find(Boolean);
  const say = (line) => speakGuide(line, { speak, soundOn });
  useGuide('home', { speak, soundOn });
  const cards = useCardFit(world.id, world.gameIds.length);

  const chooseWorld = (next) => {
    setWorldId(next.id);
    saveSafe(worldKey, next.id);
    say(next.title);
  };

  return <div id="askia-home" className="lh" data-world={world.id}>
    <img src={SCENES[world.id]} alt="" className="lh-scene" />
    <header className="lh-top">
      <button type="button" onClick={onSwitchPlayer} aria-label={`${player.name} is playing. Change player`} className="lh-player">
        <img src={artUrl('askia-detective')} alt="" /><span>{player.name}</span>
      </button>
      <button type="button" onClick={() => onOpenPage('stickers')} aria-label={`My stickers. ${points} stars`} className="lh-stars">
        <span aria-hidden="true">⭐</span> {points} <RewardSticker rewardId="dino" size={34} />
      </button>
      <span className="lh-tools">
        <Refresh />
        <button type="button" onClick={onToggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 size={24} /> : <VolumeX size={24} />}</button>
        <button type="button" onClick={() => onOpenPage('grownups')} aria-label="Grown-ups"><Lock size={20} /></button>
      </span>
    </header>

    <section className="lh-hello">
      <img src={artUrl('askia-detective')} alt="" className="lh-hero" />
      <button type="button" className="lh-say" onClick={() => say(GUIDE_LINES.home)}>
        <h1>Hi {player.name}!</h1>
        <span>{soundOn && <Volume2 size={20} aria-hidden="true" />} What shall we play?</span>
      </button>
      {last && <button type="button" className="lh-last" onClick={() => onLaunch(last.id, 'launch')} aria-label={`Keep playing ${last.title}`}>
        <img src={gameArt(last.id)} alt="" />
        <span><Play size={34} fill="currentColor" aria-hidden="true" /></span>
        <b>Keep playing</b>
      </button>}
    </section>

    <main id="askia-worlds">
      <nav className="lh-worlds" aria-label="Choose a world">
        {LITTLE_WORLDS.map((item) => <button key={item.id} type="button" data-tone={item.tone} aria-pressed={item === world} onClick={() => chooseWorld(item)}>
          <img src={BADGES[item.id]} alt="" /><span>{item.title}</span>
        </button>)}
      </nav>
      <div className="lh-games" ref={cards} data-tone={world.tone} role="group" aria-label={`${world.title} games`} key={world.id} data-count={world.gameIds.length}>
        {world.gameIds.map((id, index) => <button key={id} type="button" onClick={() => onLaunch(id, 'launch')} aria-label={`Play ${gameById[id]?.title || id}`} style={{ animationDelay: `${index * 60}ms` }}>
          <img src={gameArt(id)} alt="" /><span>{gameById[id]?.title || id}</span>
        </button>)}
      </div>
    </main>
  </div>;
};

export default LittleHome;
