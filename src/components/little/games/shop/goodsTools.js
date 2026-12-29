import { CatmullRomCurve3, LatheGeometry, SplineCurve, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';

// What the makers of all goods share: eyes, smiles, leaves and turned shapes.
export const INK = '#24305c';
export const TAU = Math.PI * 2;

export const eyes = (k, g, x, y, z, r, look = 0) => { for (const side of [-1, 1]) { k.ball(g, r, '#ffffff', side * x, y, z).scale.z = 0.6; k.ball(g, r * 0.58, INK, side * x + look, y, z + r * 0.36).scale.z = 0.6; k.ball(g, r * 0.22, '#ffffff', side * x + r * 0.2 + look, y + r * 0.25, z + r * 0.68, true); } };
export const smile = (k, g, r, x, y, z, colour = INK) => { const m = k.put(g, k.shape(`smile${r}`, () => new TorusGeometry(r, r * 0.22, 6, 14, Math.PI)), colour, x, y, z); m.rotation.z = Math.PI; return m; };
export const turned = (k, id, points, sides = 24) => k.shape(`lathe-${id}`, () => new LatheGeometry(new SplineCurve(points.map(([x, y]) => new Vector2(x, y))).getPoints(18).map((p) => p.setX(Math.max(0, p.x))), sides));
export const tube = (k, id, points, r, closed = false, steps = 60) => k.shape(`tube-${id}`, () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed), steps, r, 10, closed));
export const leaf = (k, g, w, colour, x, y, z, turn = 0.5) => { const m = k.ball(g, w, colour, x, y, z); m.scale.set(1.25, 0.28, 0.62); m.rotation.z = turn; return m; };
// A flat round thing that stands up and faces the child.
export const disc = (k, g, r, thick, colour, x, y, z, sides = 30) => { const m = k.drum(g, r, r, thick, colour, x, y, z, sides); m.rotation.x = Math.PI / 2; return m; };

