import { MenuCard } from '../shared/index.jsx';
import { PageHeader } from '../shared/Navigation.jsx';
import {trail} from '../../data/mathsTrail.js';
import ArithmeticTrail from './ArithmeticTrail.jsx';
import Refresh from '../shared/Refresh.jsx';
import WorldIcon from '../shared/WorldIcon.jsx';
import DinoSpaceBackdrop from '../shared/DinoSpaceBackdrop.jsx';
import './discoveryVisuals.css';

// One learning world on its own page, so opening a world never leaves the
// games hidden below the fold.
const WorldPage = ({
  world, playerId, games: entries, bonusGameIds, favouriteGames, gamesPlayed, onLaunch, onToggleFavourite, onBack, soundOn, onToggleSound,
}) => {
  const maths=world.id==='maths';
  const merged = entries.some(g => g.id === 'dinojigsaw') && entries.some(g => g.id === 'puzzle');
  const games = merged ? entries.filter(g => g.id !== 'puzzle').map(g => g.id === 'dinojigsaw'
    ? { ...g, title: 'Puzzle Studio', desc: 'Dino Jigsaw & Puzzle Pop' } : g) : entries;
  return (
  <div className={`discovery-world-page relative flex min-h-[100dvh] w-full flex-col items-center gap-5 bg-gradient-to-b ${world.color} p-3 pb-10 sm:p-6`}>
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/art/discovery-v2/environment.webp)" }} />
    <DinoSpaceBackdrop variant="world" />
    <PageHeader
      title={world.title}
      subtitle={maths?'Pick a stop or follow the trail':world.desc}
      onBack={onBack}
      backLabel="Back to home"
      soundOn={soundOn}
      onToggleSound={onToggleSound}
      right={<><Refresh/><span className="hidden origin-right scale-[.6] sm:block"><WorldIcon world={world} compact /></span></>}
    />
    {maths && <ArithmeticTrail games={games} playerId={playerId} onLaunch={onLaunch} favouriteGames={favouriteGames} onToggleFavourite={onToggleFavourite}/>}
    <div className="relative z-10 flex w-full max-w-7xl items-center justify-end">
      {maths&&<h2 className="mr-auto rounded-full bg-indigo-950/90 px-4 py-2 text-lg font-black text-white">More games</h2>}
      <button
        type="button"
        disabled={!games.length}
        onClick={() => onLaunch(games[Math.floor(Math.random() * games.length)].id, 'launch')}
        className="rounded-2xl bg-slate-900 px-5 py-3 font-black text-white shadow-lg transition hover:-translate-y-0.5 active:translate-y-0"
      >
        🎲 Surprise me
      </button>
    </div>
    <div data-extra-maths={maths||undefined} className="discovery-world-grid relative z-10 grid w-full max-w-7xl grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {games.filter(g=>!maths||!trail.includes(g.id)).map((game) => {
        const studio = merged && game.id === 'dinojigsaw';
        const favouriteId = studio && favouriteGames.includes('puzzle') ? 'puzzle' : game.id;
        const favourite = favouriteGames.includes(favouriteId);
        const bonus = bonusGameIds.has(game.id);
        return (
          <div key={game.id} className="discovery-world-page-card relative">
            <MenuCard
              span="w-full"
              icon={game.icon}
              title={game.title}
              desc={game.desc}
              color={game.color}
              badge={bonus ? 'PRACTICE' : game.little ? 'NEW' : game.badge}
              category={bonus ? 'Bonus play' : game.category}
              playedCount={(gamesPlayed[game.id] || 0) + (studio ? gamesPlayed.puzzle || 0 : 0)}
              onClick={() => onLaunch(game.id)}
            />
            <button
              type="button"
              onClick={() => onToggleFavourite(favouriteId)}
              className={`absolute right-2 top-2 sm:right-4 sm:top-4 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/50 text-xl shadow-md backdrop-blur transition hover:scale-105 active:scale-95 ${favourite ? 'bg-amber-300 text-amber-900' : 'bg-white/25 text-white'}`}
              aria-label={`${favourite ? 'Remove' : 'Add'} ${game.title} ${favourite ? 'from' : 'to'} favourites`}
              aria-pressed={favourite}
            >
              {favourite ? '★' : '☆'}
            </button>
          </div>
        );
      })}
    </div>
  </div>
);
};

export default WorldPage;
