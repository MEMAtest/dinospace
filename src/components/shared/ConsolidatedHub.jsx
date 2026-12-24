// Shared sleek hub shell for consolidated multi-level DinoSpace apps
// (Rescue HQ, Number Galaxy, Brain Arcade, Picture Puzzle Studio).
import { useState } from 'react';
import { GameBackButton } from './Navigation.jsx';

export default function ConsolidatedHub({
  title,
  subtitle,
  gradient = 'from-indigo-600 via-violet-600 to-sky-500',
  modes,
  props,
}) {
  const [activeId, setActiveId] = useState(null);
  const active = modes.find((m) => m.id === activeId) ?? null;

  if (active) {
    const Comp = active.component;
    return (
      <div className="relative min-h-[calc(100dvh-72px)] w-full">
        <Comp
          {...props}
          onBack={() => setActiveId(null)}
        />
      </div>
    );
  }

  return (
    <section className={`fixed inset-0 z-40 flex flex-col overflow-auto bg-gradient-to-br ${gradient} p-4 text-white sm:p-6`}>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <GameBackButton label="Back" onClick={props.onBack} />
        <span className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-black backdrop-blur">
          {modes.length} Adventures Inside
        </span>
      </header>

      <div className="mx-auto my-auto flex w-full max-w-5xl flex-col items-center gap-6 py-6 text-center">
        <div className="rounded-3xl border-2 border-white/40 bg-white/15 px-6 py-4 backdrop-blur-md">
          <h1 className="text-3xl font-black drop-shadow sm:text-4xl">{title}</h1>
          <p className="mt-1 text-base font-bold text-white/90 sm:text-lg">{subtitle}</p>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modes.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => { props.playSfx?.('pop'); setActiveId(m.id); }}
              className="group flex flex-col items-center gap-3 rounded-[2rem] border-4 border-white/80 bg-white/95 p-5 text-center text-slate-900 shadow-xl transition hover:-translate-y-1 hover:shadow-2xl active:scale-95"
            >
              <span className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-amber-100 text-5xl shadow-inner">
                {m.emoji}
              </span>
              <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-black uppercase tracking-wide text-indigo-700">
                Stage {idx + 1}
              </span>
              <strong className="text-xl font-black">{m.title}</strong>
              <span className="text-sm font-bold text-slate-500">{m.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
