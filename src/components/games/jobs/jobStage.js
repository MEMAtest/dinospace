import { unbake } from '../../little/games/train/trainModels.js';
import { actTools } from '../carnival/acts/actTools.js';

// One job at a time, standing in the world of a game (`rig()`). Used by Build the Town and the Wildlife Park.
// `makers`: { kind: (ctx, plan, house, kept) => job }. A job has look, ask, down, move, up, step, targets, keep, state, tick, and may have leave.
export function createJobStage(stage, { rig, size, on, makers }) {
  const tools = actTools(stage, { on, size }),
    tall = () => size.width < size.height;
  let now = null;
  // `kept`: what he had done already, when the screen was turned.
  function build(kind, plan, house, kept) {
    const ctx = tools.forAct(rig(), 0);
    now = { kind, plan, house, ctx, up: tall(), late: 0, act: makers[kind](ctx, plan, house, kept) };
  }
  function clear() {
    if (!now) return;
    now.ctx.calm();
    now.act.leave?.();
    unbake(now.ctx.box);
    now.ctx.box.removeFromParent();
    now = null;
  }
  return {
    // `kept`: what he had done before he went away (`keep()`).
    begin(kind, plan, house, kept) {
      clear();
      build(kind, plan, house, kept);
      return now.act.ask();
    },
    clear,
    // What he has done so far, or nothing when there is nothing left to do.
    keep: () => (now && !now.ctx.closing ? now.act.keep() : null),
    tick(dt, clock) {
      if (!now) return;
      // Turned round: laid out again for the new shape, unless it is done already. What is in the air lands first:
      // a job that was built again in the middle of a move forgot what had to come after it.
      const turned = now.up !== tall() && now.ctx.turns && !now.ctx.closing;
      now.late = turned ? now.late + dt : 0;
      if (turned && (now.ctx.quiet() || now.late > 3)) {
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
    // `again`: what to say when he wants to hear it once more.
    ask: () => (now?.act.again ?? now?.act.ask)?.() ?? [],
    targets: () => now?.act.targets() ?? [],
    state: () => (now ? { kind: now.kind, ...now.act.state() } : null),
  };
}
