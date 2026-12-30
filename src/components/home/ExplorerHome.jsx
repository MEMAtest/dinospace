import Refresh from '../shared/Refresh.jsx';
import { useState } from 'react';
import { Check, Gift, Lock, Play, Volume2, VolumeX } from 'lucide-react';
import { RewardSticker } from '../shared/StickerArt.jsx';
import { loadSaved, saveSafe } from '../../utils.js';
import { playerStorageKey } from '../../data/players.js';
import { GUIDE_LINES, speakGuide } from '../../data/guideVoice.js';
import { useGuide } from '../shared/useGuide.js';
import { useCardFit } from './useCardFit.js';
import { LEARNING_WORLDS } from '../../data/learningWorlds.js';
import { playedToday } from '../../data/todayGames.js';
import crew from '../../assets/landing/amari-crew.webp';
import rocket from '../../assets/little/fuel-rocket.webp';
import './explorerHome.css';

const gameArt = (id) => `/art/catalog-v3/game-${id}.webp`;

// Amari's home, on one screen: carry on with the last game, today's games, and
// five islands. His rocket flies to the island he taps and its games appear.
export default function ExplorerHome({ player, points, streak, games, recentGames = [], todayGames, challenge, challengeProgress, challengeCompleted, startWorld, onLaunch, onOpenPage, onSwitchPlayer, soundOn, onToggleSound }) {
  const worldKey = playerStorageKey(player.id, 'home_world');
  const [worldId, setWorldId] = useState(() => startWorld ?? loadSaved(worldKey, LEARNING_WORLDS[0].id));
  const at = Math.max(0, LEARNING_WORLDS.findIndex(({ id }) => id === worldId)), world = LEARNING_WORLDS[at];
  const [played] = useState(() => playedToday(player.id));
  const title = Object.fromEntries(games.map((game) => [game.id, game.title]));
  const last = recentGames.find((id) => title[id]);
  const next = todayGames.find((id) => !played.has(id));
  const allDone = !next && challengeCompleted;
  const say = (line) => speakGuide(line, { soundOn });
  useGuide('home', { soundOn });
  const cards = useCardFit(world.id, world.gameIds.length);

  const flyTo = (island) => {
    setWorldId(island.id);
    saveSafe(worldKey, island.id);
    say(island.say);
  };

  return <div className="lh xh" data-world={world.id}>
    <img src="/art/discovery-v2/environment.webp" alt="" className="lh-scene" />
    <header className="lh-top">
      <button type="button" onClick={onSwitchPlayer} aria-label={`${player.name} is playing. Change player`} className="lh-player">
        <img src={crew} alt="" /><span>{player.name}</span>
      </button>
      {streak > 1 && <span className="xh-streak" aria-label={`${streak} days in a row`}><span aria-hidden="true">🔥</span> {streak}</span>}
      <button type="button" onClick={() => onOpenPage('stickers')} aria-label={`My stickers. ${points} stars`} className="lh-stars">
        <span aria-hidden="true">⭐</span> {points} <RewardSticker rewardId="rocket" size={34} />
      </button>
      <span className="lh-tools">
        <Refresh />
        <button type="button" onClick={onToggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>{soundOn ? <Volume2 size={24} /> : <VolumeX size={24} />}</button>
        <button type="button" onClick={() => onOpenPage('grownups')} aria-label="Grown-ups"><Lock size={20} /></button>
      </span>
    </header>

    <section className="xh-now">
      <button type="button" className="xh-hello" onClick={() => say(GUIDE_LINES.home)} aria-label={`Hi ${player.name}! What shall we play?`}>
        <img src={crew} alt="" /><h1>Hi {player.name}!</h1>
      </button>
      {last && <button type="button" className="lh-last" onClick={() => onLaunch(last, 'launch')} aria-label={`Keep playing ${title[last]}`}>
        <img src={gameArt(last)} alt="" />
        <span><Play size={34} fill="currentColor" aria-hidden="true" /></span>
        <b>Keep playing</b>
      </button>}
      <div className="xh-today" role="group" aria-label="Today’s games" data-done={allDone || undefined}>
        <button type="button" className="xh-today-word" onClick={() => say(allDone ? GUIDE_LINES.todayDone : GUIDE_LINES.today)}><Volume2 size={18} aria-hidden="true" /> Today</button>
        {todayGames.map((id) => <button key={id} type="button" className="xh-stop" data-next={id === next || undefined} data-done={played.has(id) || undefined} onClick={() => onLaunch(id, 'launch')} aria-label={`${title[id]}${played.has(id) ? ', played today' : ''}`}>
          <img src={gameArt(id)} alt="" />{played.has(id) && <i><Check size={22} strokeWidth={4} aria-hidden="true" /></i>}
        </button>)}
        <button type="button" className="xh-stop xh-gift" data-next={(!next && !challengeCompleted) || undefined} data-done={challengeCompleted || undefined} onClick={() => onLaunch(challenge.game, 'launch')} aria-label={challengeCompleted ? 'Daily challenge done' : `Daily challenge: ${challenge.desc}`}>
          <img src={gameArt(challenge.game)} alt="" />
          <i>{challengeCompleted ? <Check size={22} strokeWidth={4} aria-hidden="true" /> : <Gift size={20} aria-hidden="true" />}</i>
          {!challengeCompleted && challenge.target > 1 && <span className="xh-pips" aria-hidden="true">{Array.from({ length: challenge.target }, (_, i) => <b key={i} data-on={i < challengeProgress || undefined} />)}</span>}
        </button>
      </div>
    </section>

    <main className="xh-map">
      <nav className="xh-islands" aria-label="Choose an island" style={{ '--at': at }}>
        {LEARNING_WORLDS.map((item) => <button key={item.id} type="button" data-island={item.id} aria-pressed={item === world} onClick={() => flyTo(item)}>
          <img src={`/art/catalog-v3/world-${item.id}.webp`} alt="" /><span>{item.short}</span>
        </button>)}
        <span className="xh-rocket" aria-hidden="true"><img src={rocket} alt="" key={world.id} /></span>
      </nav>
      <div className="lh-games" ref={cards} data-island={world.id} role="group" aria-label={`${world.title} games`} key={world.id} data-count={world.gameIds.length}>
        {world.gameIds.map((id, index) => <button key={id} type="button" onClick={() => onLaunch(id, 'launch')} aria-label={`Play ${title[id]}`} style={{ animationDelay: `${index * 45}ms` }}>
          <img src={gameArt(id)} alt="" /><span>{title[id]}</span>
        </button>)}
      </div>
    </main>
  </div>;
}
