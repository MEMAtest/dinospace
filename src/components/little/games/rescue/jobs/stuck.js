import { Vector3 } from 'three';
import { JOB_WORDS, countWord } from '../streetWords.js';
import { fromLine, lerp, makePull, near } from './jobKit.js';

const COLOURS = ['#3f8cff', '#8a63e0', '#19b58c', '#ff8a2a'];
const NOSE = [-2.75, 1.05, 1.6];
const car = (colour) => (k, g) => {
  k.box(g, 3.2, 0.72, 1.6, colour, 0, 0.72, 0, 0.26);
  k.box(g, 1.8, 0.74, 1.4, colour, 0.18, 1.38, 0, 0.26);
  for (const s of [-1, 1]) {
    k.pane(g, 0.72, 0.46, 0.05, '#bfeaff', -0.24, 1.42, s * 0.7);
    k.pane(g, 0.72, 0.46, 0.05, '#bfeaff', 0.6, 1.42, s * 0.7);
    k.egg(g, k.paint('#fff7b8', true), [-1.58, 0.82, s * 0.5], [0.14, 0.3, 0.3]);
    for (const wx of [-1.02, 1.02]) {
      k.drum(g, 0.46, 0.46, 0.34, '#2f3654', wx, 0.42, s * 0.72, 24).rotation.x = Math.PI / 2;
      k.drum(g, 0.24, 0.24, 0.38, '#ffffff', wx, 0.42, s * 0.72, 18).rotation.x = Math.PI / 2;
    }
  }
  k.pane(g, 0.05, 0.5, 1.1, '#bfeaff', -0.74, 1.4, 0);
  const eye = k.hoop(g, 0.24, 0.08, '#ffcf2e', -1.86, 0.72, 0);
  eye.rotation.y = Math.PI / 2;
};
const mud = (k, g) => {
  for (const [mx, mz, w, d] of [
    [0, 0, 5, 2.7],
    [1.5, 0.5, 2.6, 2],
    [-1.7, -0.3, 2, 1.7],
  ])
    k.egg(g, '#7a5230', [mx, 0.03, mz], [w, 0.24, d]);
  for (const [mx, mz, r] of [
    [-1, 0.9, 0.2],
    [0.6, 1.2, 0.28],
    [2, 0.9, 0.22],
    [1.2, -1, 0.2],
  ])
    k.ball(g, r, '#8d6239', mx, 0.12, mz).scale.y = 0.5;
};
const hook = (k, g) => {
  k.drum(g, 0.13, 0.13, 0.3, '#dfe6f5', 0, 0, 0, 14).rotation.z = Math.PI / 2;
  k.hose(
    g,
    '#ffcf2e',
    [
      [0.12, 0, 0],
      [0.55, 0.05, 0],
      [0.72, -0.24, 0],
      [0.42, -0.42, 0],
      [0.24, -0.24, 0],
    ],
    [0.09, 0.09, 0.09, 0.08, 0.05],
    9,
    20,
  );
};

// First the hook goes on the car. Then he pulls the rope hand over hand, and counts.
export function stuckJob(ctx, home, safe) {
  const { x, put } = ctx,
    nose = new Vector3(x + NOSE[0], NOSE[1], NOSE[2]),
    colour = COLOURS[home.pulls % COLOURS.length];
  put(mud, 2.9, 0, 1.6);
  const auto = put(car(colour), 2.9, 0, 1.6),
    claw = put(hook, -1.7, 0.5, 2.7),
    rope = ctx.rope('#f4c98a', 0.075),
    rest = new Vector3(x - 1.7, 0.62, 2.7),
    at = rest.clone(),
    pet = safe ? null : ctx.pet(home.pet.id);
  let done = safe ? home.pulls : 0,
    out = safe ? 1 : 0,
    aside = safe ? 1 : 0,
    held = false,
    on = safe,
    jolt = 0;
  if (pet) {
    pet.position.set(0.35, 1.3, 0);
    pet.scale.setScalar(0.82);
    auto.add(pet);
  }
  const eye = () =>
      new Vector3(-1.95, 0.72, 0)
        .applyEuler(auto.rotation)
        .add(auto.position)
        .add(new Vector3(x, 0, 0)),
    hang = () => {
      if (on) return;
      on = true;
      held = false;
      ctx.burst(eye(), 12, { speed: 2.6 });
      ctx.tell(JOB_WORDS.pull, 'chime');
    };
  const pull = makePull({
    way: 'left',
    on: (px, py) => fromLine(px, py, ctx.project(nose), ctx.project(eye())) < Math.max(70, ctx.size().height * 0.12),
    far: () => Math.min(150, ctx.size().width * 0.15),
    onPull() {
      if (!on || done >= home.pulls) return;
      done += 1;
      jolt = 1;
      ctx.burst(new Vector3(x + 2.6 - done * 0.2, 0.3, 2.3), 14, {
        colours: ['#7a5230', '#8d6239', '#a87a4a'],
        speed: 4,
        size: 1.2,
        life: 0.8,
      });
      if (done < home.pulls) ctx.tell(countWord(done), 'whoosh');
      else ctx.finish(JOB_WORDS.free);
    },
  });
  return {
    guest: pet,
    look: { mid: 5.8, wide: 16, tall: 12.4, high: 9, up: 2.2 },
    ask: () => [on ? JOB_WORDS.pull : JOB_WORDS.hook],
    down(px, py, now) {
      if (on) {
        pull.down(px, py, now);
        return;
      }
      const p = ctx.project(at),
        e = ctx.project(eye());
      if (Math.hypot(p.x - px, p.y - py) < 90) held = true;
      else if (Math.hypot(e.x - px, e.y - py) < 80) hang();
    },
    move(px, py) {
      if (on) pull.move(px, py);
      else if (held) {
        const spot = ctx.onWall(px, py, 2.2);
        if (!spot) return;
        at.set(Math.max(x - 2.4, Math.min(x + 3, spot.x)), Math.max(0.4, Math.min(3, spot.y)), 2.2);
        const e = ctx.project(eye());
        if (Math.hypot(e.x - px, e.y - py) < 70) hang();
      }
    },
    up(now) {
      held = false;
      pull.up(now);
    },
    step: () => (on ? pull.step() : hang()),
    targets() {
      const p = ctx.project(on ? nose.clone().lerp(eye(), 0.5) : at),
        e = ctx.project(eye());
      return [{ id: on ? 'rope' : 'hook', ...p, to: on ? { x: p.x - Math.min(170, ctx.size().width * 0.18), y: p.y } : e }];
    },
    state: () => ({ on, done }),
    tick(dt, clock) {
      const taut = pull.tick(dt);
      out = near(out, done / home.pulls, 5, dt);
      jolt = Math.max(0, jolt - dt * 3);
      const free = done >= home.pulls;
      // Out of the mud and off the road, so that the engine can drive on.
      if (free && out > 0.97 && pet?.parent !== auto) aside = near(aside, 1, 2.2, dt);
      auto.position.set(lerp(2.9, 1, out) + aside * 3.4 - taut * 0.12, lerp(-0.52, 0, out) + jolt * 0.1, lerp(1.6, -1.1, aside));
      auto.rotation.set(lerp(0.12, 0, out), 0, lerp(-0.2, 0, out) + (ctx.reduced ? 0 : Math.sin(clock * 30) * 0.02 * jolt));
      if (!on && !held) at.lerp(rest, 1 - Math.exp(-dt * 7));
      if (on) at.copy(eye());
      claw.position.set(at.x - x, at.y, at.z);
      const loose = on && free && aside > 0.03;
      claw.visible = !loose && !safe;
      rope.set(nose, at, on ? 0.35 - taut * 0.35 : 0.6);
      rope.mesh.visible = claw.visible && ctx.active();
      if (pet?.parent === auto) ctx.swing(pet, 1.2, free);
    },
  };
}
