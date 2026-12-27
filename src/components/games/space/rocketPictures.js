import { Group } from 'three';
import { snapThing } from '../worldquest/questModels.js';
import { FIRES, buildPart, buildRocket } from './rocketBuild.js';

// An engine is only a pot until it is lit, and side by side they can be counted.
function lit(k, g, id, design) {
  const { at, colours } = FIRES[id];
  at.forEach((_, n) => {
    const one = new Group(),
      big = id === 'giant' ? 1.7 : 1;
    buildPart(k, one, 'engine', id === 'giant' ? id : 'one', design);
    colours.forEach((c, i) => {
      const f = k.cone(one, 0.6 * big * (1 - i * 0.27), 1.7 - i * 0.45, c, 0, -0.24 + i * 0.22, i * 0.3 * big);
      f.rotation.x = Math.PI;
    });
    one.position.set((n - (at.length - 1) / 2) * 1.5, 0, 0);
    g.add(one);
  });
  g.rotation.y = 0.62;
}
// The little pictures in the tray, made from the same shapes as the rocket itself.
export function snapPart(renderer, k, ratio, kind, id, design) {
  const build = () => {
    const g = new Group();
    if (kind === 'paint') buildRocket(k, g, { body: 'tall', nose: 'point', wings: 'fins', engine: 'one', paint: id });
    else if (kind === 'engine') lit(k, g, id, design);
    else buildPart(k, g, kind, id, { ...design, body: kind === 'body' ? id : 'tall' });
    if (kind === 'badge') g.rotation.y = 0.62;
    const turned = new Group();
    turned.add(g);
    return turned;
  };
  const url = snapThing(renderer, k, `${kind}-${id}`, { ratio, px: 220, build });
  renderer.setClearColor('#000000', 1);
  return url;
}
