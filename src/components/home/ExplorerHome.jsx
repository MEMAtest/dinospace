import Refresh from '../shared/Refresh.jsx';
import { useState } from 'react';
import { Lock, Play, Search } from 'lucide-react';
import { SoundToggle } from '../shared/index.jsx';
import { MiniIcon } from '../shared/Navigation.jsx';
import WorldIcon from '../shared/WorldIcon.jsx';
import DinoSpaceBackdrop from '../shared/DinoSpaceBackdrop.jsx';
import astronautCrew from '../../assets/landing/amari-astronaut-robot.png';
import { gameSearchTerms, LEARNING_WORLDS, matchesGameSearch } from '../../data/learningWorlds.js';
import { getGame } from '../../gameCatalog.jsx';
import { getNextRank, getRank } from '../../utils.js';
import './discoveryVisuals.css';

const PlayerChip = ({ player, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`${player.name} is playing. Tap to change player`}
    className="flex min-w-0 items-center gap-2 rounded-full bg-gradient-to-r from-sky-100 to-indigo-100 py-1 pl-1 pr-4 shadow-inner transition hover:brightness-105"
  >
    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-sky-400 to-indigo-600">
      <img src={astronautCrew} alt="" className="h-11 w-11 object-cover object-top" />
    </span>
    <span className="truncate text-lg font-black text-slate-800">{player.name}</span>
  </button>
);

// Amari's home: everything a child needs on one short screen — today's
// mission, a quick way back into recent games, and the five worlds. Progress,
// settings and stickers live on their own pages.
const ExplorerHome = ({
  player, points, streak, challenge, challengeProgress, challengeCompleted, practiceGames, quickGames,
  games, favouriteGames, onLaunch, onOpenWorld, onOpenPage, onSwitchPlayer, soundOn, onToggleSound,
}) => {
  const [query, setQuery] = useState('');
  const [previewWorldId, setPreviewWorldId] = useState(null);
  const words = gameSearchTerms(query);
  const matches = words.length ? games.filter(game => matchesGameSearch(game, words)) : [];
  const rank = getRank(points);
  const nextRank = getNextRank(points);
  return (
    <div className="discovery-home relative flex min-h-[100dvh] w-full flex-col items-center gap-6 overflow-x-clip p-4 pb-36 sm:p-6 sm:pb-36">
      <DinoSpaceBackdrop variant="home" />

      <header className="relative z-20 flex w-full max-w-7xl items-center justify-between gap-2 rounded-[1.75rem] border border-white/90 bg-white/85 px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_32px_rgba(30,64,175,0.12)] backdrop-blur-xl sm:px-4">
        <PlayerChip player={player} onClick={onSwitchPlayer} />
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-50 px-3 py-2 text-sm font-black text-amber-700 sm:text-base">⭐ {points}</span>
          <span className="hidden rounded-full bg-orange-50 px-3 py-2 text-sm font-black text-orange-700 sm:block">🔥 {streak} day{streak === 1 ? '' : 's'}</span>
          <Refresh/>
          <SoundToggle soundOn={soundOn} onToggle={onToggleSound} />
        </div>
      </header>

      <section className="discovery-home-hero relative z-10 grid w-full min-w-0 max-w-7xl items-center overflow-hidden rounded-[2.25rem] border-2 border-white/95 bg-gradient-to-br from-white/90 via-sky-50/88 to-indigo-100/85 p-5 shadow-[inset_0_2px_0_rgba(255,255,255,0.98),0_22px_52px_rgba(30,64,175,0.14)] backdrop-blur-xl sm:p-6">
        <img src={astronautCrew} alt="Amari the astronaut with a friendly learning robot" className="discovery-home-crew mx-auto w-auto object-contain drop-shadow-[0_18px_22px_rgba(30,64,175,.22)] sm:h-48" />
        <div className="discovery-home-greeting min-w-0 text-left">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">Hi {player.name}!</h1>
          <p className="mx-auto mt-1 max-w-full break-words text-sm font-bold text-slate-600 sm:mx-0 sm:text-base">
            {rank.emoji} {rank.title}{nextRank ? ` · ${nextRank.minPoints - points} stars to ${nextRank.title}` : ''}
          </p>
        </div>
          <div className={`discovery-home-daily flex items-center gap-3 rounded-2xl border-2 p-3 text-left ${challengeCompleted ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
            <span className="text-3xl" aria-hidden="true">{challengeCompleted ? '🏆' : challenge.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-wide text-amber-700">Daily challenge</p>
              <p className="break-words font-black leading-tight text-slate-800">{challenge.desc}</p>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-label="Daily challenge progress" aria-valuemin={0} aria-valuemax={challenge.target} aria-valuenow={Math.min(challengeProgress, challenge.target)}>
                <div className={`h-full rounded-full ${challengeCompleted ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, (challengeProgress / challenge.target) * 100)}%` }} />
              </div>
            </div>
            {!challengeCompleted && (
              <button type="button" onClick={() => onLaunch(challenge.game, 'launch')} aria-label={`Play the daily challenge: ${challenge.desc}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-500 text-white shadow-md active:translate-y-0.5">
                <Play size={24} fill="currentColor" className="ml-0.5" />
              </button>
            )}
          </div>
      </section>

      {quickGames.length > 0 && (
        <section className="relative z-10 w-full max-w-7xl" aria-labelledby="quick-heading">
          <h2 id="quick-heading" className="mb-2 text-left text-xl font-black text-slate-900">Keep playing</h2>
          <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
            {quickGames.map((game) => (
              <button key={game.id} type="button" onClick={() => onLaunch(game.id)} className="flex min-w-52 items-center gap-3 rounded-2xl border border-white bg-white/85 p-2 text-left shadow-md transition hover:-translate-y-0.5 active:translate-y-0">
                <MiniIcon icon={game.icon} className="h-12 w-12 bg-indigo-50" />
                <span className="min-w-0"><strong className="block truncate text-sm text-slate-900">{game.title}</strong><span className="text-xs font-bold text-slate-500">{favouriteGames.includes(game.id) ? '★ Favourite' : '↺ Recent'}</span></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="relative z-10 w-full max-w-7xl" aria-label="Find a game">
        <label className="discovery-game-search">
          <Search size={22} aria-hidden="true" />
          <span className="sr-only">Find a game</span>
          <input type="search" placeholder="Find a game" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        {words.length > 0 && (matches.length ? <div className="discovery-search-results" aria-label="Matching games">
          {matches.map(game => (
            <button key={game.id} type="button" onClick={() => onLaunch(game.id)}>
              <MiniIcon icon={game.icon} />
              <span><strong>{game.title}</strong><small>{LEARNING_WORLDS.find(world => world.gameIds.includes(game.id))?.title}</small></span>
            </button>
          ))}
        </div> : <p className="mt-3 font-bold text-slate-700" role="status">No games match. Try a name like Chess or Dino.</p>)}
      </section>

      <section className="relative z-40 w-full max-w-7xl" aria-labelledby="worlds-heading">
        <h2 id="worlds-heading" className="mb-3.5 text-left text-2xl font-black tracking-tight text-slate-900 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] sm:text-3xl">Choose a world</h2>
        <div className="discovery-world-picker grid grid-cols-2 items-stretch gap-3.5 sm:gap-4 lg:grid-cols-5">
          {LEARNING_WORLDS.map((world, idx) => {
            const expanded = previewWorldId === world.id;
            const alignRight = idx >= 3;
            return (
              <div key={world.id} className={`discovery-world-slot relative flex flex-col ${expanded ? 'z-30' : 'z-10'}`}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setPreviewWorldId((curr) => (curr === world.id ? null : world.id))}
                  className={`discovery-world-card group relative flex h-full w-full min-h-[14rem] flex-col overflow-hidden rounded-[1.85rem] bg-gradient-to-br ${world.color} p-4 text-left text-white active:translate-y-1 active:shadow-none sm:min-h-[15.25rem] sm:p-4.5 ${expanded ? 'ring-4 ring-yellow-300 scale-[1.02]' : ''}`}
                >
                  <span className="pointer-events-none absolute inset-x-3 top-1.5 h-8 rounded-full bg-white/20 blur-md" />
                  <span className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/20" />
                  <span className="pointer-events-none absolute -bottom-12 -left-10 h-28 w-28 rounded-full border-[18px] border-white/10" />
                  <span className="discovery-art-stage relative grid h-[8.25rem] w-full place-items-center rounded-[1.25rem] sm:h-[9.25rem]"><span className="discovery-world-card__art w-full"><WorldIcon world={world} /></span></span>
                  <strong className="relative mt-auto block pt-2.5 text-[1.05rem] font-black leading-snug tracking-tight drop-shadow-sm sm:text-[1.15rem]">{world.title}</strong>
                  <span className="relative mt-2 inline-flex w-max items-center gap-1.5 rounded-full border border-white/35 bg-white/25 px-3 py-1 text-xs font-black shadow-sm backdrop-blur">{world.gameIds.length} games <span aria-hidden="true">{expanded ? '▴' : '▾'}</span></span>
                </button>
                {expanded && (
                  <div
                    className={`mt-2 z-50 flex flex-col gap-1.5 rounded-2xl border-2 border-indigo-200 bg-white/95 p-2.5 shadow-2xl backdrop-blur sm:absolute sm:top-full sm:w-[275px] sm:max-h-[min(56vh,380px)] sm:overflow-y-auto ${alignRight ? 'sm:right-0' : 'sm:left-0'}`}
                    role="region"
                    aria-label={`${world.title} games`}
                  >
                    {world.gameIds.map(getGame).filter(Boolean).map((game) => (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => onLaunch(game.id)}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/95 p-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50"
                      >
                        <MiniIcon icon={game.icon} className="h-9 w-9 shrink-0 bg-white" />
                        <span className="min-w-0">
                          <strong className="block truncate text-sm font-black text-slate-900">{game.title}</strong>
                          <span className="block truncate text-[11px] font-bold text-slate-500">{game.desc}</span>
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onOpenWorld(world.id)}
                      className="mt-0.5 w-full rounded-xl bg-indigo-600 px-3 py-2 text-center text-xs font-black text-white shadow hover:bg-indigo-700"
                    >
                      Open {world.title} →
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 w-full max-w-7xl rounded-[2rem] border border-white/95 bg-white/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_16px_42px_rgba(30,64,175,0.12)] backdrop-blur-xl sm:p-6" aria-labelledby="practice-heading">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="practice-heading" className="text-xl font-black text-slate-900 sm:text-2xl">Today’s practice</h2>
            <p className="text-sm font-bold text-slate-500">Three quick games · about 8 minutes</p>
          </div>
          <button type="button" onClick={() => onLaunch(practiceGames[0].id, 'launch')} className="shrink-0 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-4 py-3 font-black text-white shadow-lg transition hover:-translate-y-0.5 active:translate-y-0">
            ▶ Start
          </button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 sm:gap-3">
          {practiceGames.map((game, index) => (
            <button key={game.id} type="button" onClick={() => onLaunch(game.id)} className="flex min-h-16 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-2 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0">
              <MiniIcon icon={game.icon} />
              <span className="min-w-0"><span className="block text-xs font-black uppercase tracking-wide text-orange-500">Step {index + 1}</span><strong className="block truncate text-base text-slate-900">{game.title}</strong></span>
            </button>
          ))}
        </div>
      </section>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-center gap-3 border-t border-white/80 bg-white/85 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_rgba(30,105,175,.12)] backdrop-blur-xl" aria-label="Home shortcuts">
        <button type="button" onClick={() => onOpenPage('stickers')} className="flex min-h-14 flex-1 max-w-xs items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-4 font-black text-amber-950 shadow-md active:translate-y-0.5">
          <span className="text-2xl" aria-hidden="true">🏅</span> Stickers
        </button>
        <button type="button" onClick={() => onOpenPage('grownups')} className="flex min-h-14 flex-1 max-w-xs items-center justify-center gap-2 rounded-2xl bg-slate-800 px-4 font-black text-white shadow-md active:translate-y-0.5">
          <Lock size={20} aria-hidden="true" /> Grown-ups
        </button>
      </nav>
    </div>
  );
};

export default ExplorerHome;
