import { Color } from 'three';

// Turns a finished model another colour. Eyes and other dark parts stay as they are.
export function recolour(body, colour) {
  const want = new Color(colour).getHSL({}),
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
      c.fromArray(shade.array, i * 3).getHSL(hsl);
      // Fur is darker than the toy animals, so only its eyes and nose count as dark.
      if (hsl.l < (node.isSkinnedMesh ? 0.07 : 0.24)) continue;
      const middle = node.isSkinnedMesh ? 0.3 : 0.55,
        l = hsl.s < 0.25 && hsl.l > 0.85 ? 0.9 : want.l + (hsl.l - middle) * 0.45;
      c.setHSL(want.h, want.s, Math.min(0.92, Math.max(0.28, l)));
      c.toArray(shade.array, i * 3);
    }
    shade.needsUpdate = true;
  });
}
