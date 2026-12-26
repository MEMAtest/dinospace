import { Group } from 'three';
import { bake, unbake } from '../../little/games/train/trainModels.js';
import { buildThing } from '../worldquest/questModels.js';
import { FOLK_MODEL } from './townModels.js';

// Legs, arms and tails keep time with the clock.
export const swingParts = (one, fast, clock) =>
  one.g.userData.wheels?.forEach((part) => {
    const { swing: s, leg, arm, knee, roll: turns, spin } = part.userData;
    if (turns || spin || !s) return;
    const [axis, by, rate, when] = s;
    if (knee) {
      part.rotation.z = -Math.max(0, Math.cos(clock * rate * 1.5 + when)) * by * Math.min(1, fast);
      return;
    }
    part.rotation[axis] =
      Math.sin(clock * rate * (leg ? 1.5 : 1) + when) * by * (leg ? Math.min(1, fast) : one.joy > 0 && arm ? 1.6 : 1);
  });

// The animals who live in the town.
export function makeFolk(k, solid, glow) {
  const creature = (who) => {
    const [model, size] = FOLK_MODEL[who],
      g = bake(buildThing(k, model), solid, glow),
      body = new Group();
    g.traverse((m) => {
      if (m.isSkinnedMesh) m.frustumCulled = false;
    });
    body.add(g);
    body.scale.setScalar(size);
    body.rotation.y = -Math.PI / 2 + 0.4;
    return { g, body, size, joy: 0, shown: 1, seed: size * 7 };
  };
  const gone = (one) => {
    if (!one) return;
    unbake(one.g);
    one.body.removeFromParent();
  };
  return { creature, gone };
}
