import { unbake } from '../../../little/games/train/trainModels.js';
import { actTools } from '../../carnival/acts/actTools.js';
import { homesJob } from './homes.js';
import { mirrorJob } from './mirror.js';
import { pipesJob } from './pipes.js';
import { washJob } from './wash.js';

const MAKERS = { pipes: pipesJob, homes: homesJob, wash: washJob, mirror: mirrorJob };

// One of the new jobs at a time, standing at the building site.
export function createJobStage(stage, { rig, size, on }) {
  const tools = actTools(stage, { on, size }),
    tall = () => size.width < size.height;
  let now = null;
  // `kept`: what he had done already, when the screen was turned.
  function build(kind, plan, house, kept) {
    const ctx = tools.forAct(rig, 0);
    now = { kind, plan, house, ctx, up: tall(), act: MAKERS[kind](ctx, plan, house, kept) };
  }
  function clear() {
    if (!now) return;
    now.ctx.calm();
    unbake(now.ctx.box);
    now.ctx.box.removeFromParent();
    now = null;
  }
  return {
    begin(kind, plan, house) {
      clear();
      build(kind, plan, house);
      return now.act.ask();
    },
    clear,
    tick(dt, clock) {
      if (!now) return;
      // Turned round: laid out again for the new shape, unless it is done already.
      if (now.up !== tall() && now.ctx.turns && !now.ctx.closing) {
        const { kind, plan, house, act } = now,
          kept = act.keep();
        clear();
        build(kind, plan, house, kept);
      }
      now.ctx.tick(dt);
      now.act.tick(dt, clock);
    },
    // What the camera has to show.
    look: () => now?.act.look ?? null,
    key: () => (now ? `${now.kind}${now.up}` : ''),
    down: (x, y) => now?.act.down(x, y) ?? false,
    move: (x, y) => now?.act.move?.(x, y),
    up: () => now?.act.up?.(),
    step: () => now?.act.step(),
    ask: () => now?.act.ask() ?? [],
    targets: () => now?.act.targets() ?? [],
    state: () => (now ? { kind: now.kind, ...now.act.state() } : null),
  };
}
