import { Color } from 'three';

// Everybody keeps their pink cheeks, noses and ears.
const ROSY = ['#ff8fab', '#ff9fb8', '#ff7fa8', '#ff6f91', '#c9705a'].map((shade) => new Color(shade));
const rosy = (c) => ROSY.some((one) => Math.abs(c.r - one.r) + Math.abs(c.g - one.g) + Math.abs(c.b - one.b) < 0.01);
// How light a part must be to take the paint: a brown bear is dark all over.
const lightest = (id) => (id === 'bear' ? 0.09 : 0.24);

// Turns a finished model another colour. Eyes and other dark parts stay as they are.
export function recolour(body, colour, id) {
  const want = new Color(colour).getHSL({}),
    from = lightest(id),
    c = new Color(),
    hsl = {};
  body.traverse((node) => {
    // The furry animals share one shape, so this one gets its own copy first.
    if (node.isSkinnedMesh && !node.userData.baked) {
      node.geometry = node.geometry.clone();
      node.userData.baked = true;
    }
    const shade = node.userData.baked && node.geometry.attributes.color;
    if (!shade) return;
    for (let i = 0; i < shade.count; i += 1) {
      c.fromArray(shade.array, i * 3);
      if (rosy(c)) continue;
      c.getHSL(hsl);
      // Fur is darker than the toy animals, so only its eyes and nose count as dark.
      const teal = hsl.h > 0.42 && hsl.h < 0.56 && hsl.s > 0.3 && hsl.l > 0.09;
      if (!teal && hsl.l < (node.isSkinnedMesh ? 0.07 : from)) continue;
      const middle = node.isSkinnedMesh ? 0.3 : 0.55,
        l = hsl.s < 0.25 && hsl.l > 0.85 ? 0.9 : want.l + (hsl.l - middle) * 0.45;
      c.setHSL(want.h, want.s, Math.min(0.92, Math.max(0.28, l)));
      c.toArray(shade.array, i * 3);
    }
    shade.needsUpdate = true;
  });
}
