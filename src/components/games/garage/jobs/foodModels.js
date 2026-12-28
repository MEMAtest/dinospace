// The food the lorry carries. Each stands on y = 0, is about 0.9 high and looks towards the child (+z).
const FOOD = {
  Banane(k, g) {
    k.hose(g, '#ffd52e', [[-0.5, 0.78, 0], [-0.36, 0.34, 0], [0, 0.17, 0], [0.36, 0.34, 0], [0.52, 0.8, 0]], [0.06, 0.17, 0.2, 0.17, 0.06], 14, 22); // prettier-ignore
    k.ball(g, 0.075, '#7a5237', -0.51, 0.83, 0);
    k.ball(g, 0.07, '#7a5237', 0.53, 0.84, 0);
  },
  Pizza(k, g) {
    const one = k.drum(g, 0.5, 0.5, 0.12, '#e9a94f', 0, 0.5, 0, 34);
    const top = k.drum(g, 0.42, 0.42, 0.05, '#ffd76a', 0, 0.5, 0.06, 34);
    one.rotation.x = top.rotation.x = Math.PI / 2;
    for (const [x, y] of [
      [0, 0.72],
      [0.22, 0.55],
      [-0.2, 0.6],
      [0.12, 0.3],
      [-0.14, 0.32],
    ])
      // prettier-ignore
      k.drum(g, 0.085, 0.085, 0.05, '#e2463f', x, y, 0.09, 18).rotation.x = Math.PI / 2;
    for (const [x, y] of [[0.02, 0.5], [-0.3, 0.44], [0.27, 0.36]]) k.ball(g, 0.04, '#3faf55', x, y, 0.1); // prettier-ignore
  },
  Apfel(k, g) {
    k.egg(g, '#ef3b45', [0, 0.42, 0], [0.9, 0.82, 0.86]);
    k.egg(g, '#ff8a8f', [-0.2, 0.58, 0.3], [0.16, 0.2, 0.1]);
    k.limb(g, '#7a5237', [0, 0.78, 0], [0.06, 1, 0], 0.035);
    k.egg(g, '#3faf55', [0.22, 0.95, 0], [0.34, 0.13, 0.2]).rotation.z = 0.35;
  },
  Eis(k, g) {
    k.cone(g, 0.3, 0.62, '#e0a45a', 0, 0.31, 0, 24).rotation.x = Math.PI;
    k.ball(g, 0.31, '#ff9cc4', 0, 0.72, 0);
    k.ball(g, 0.23, '#fff3d6', 0, 1.02, 0);
    k.ball(g, 0.085, '#ef3b45', 0, 1.27, 0);
  },
  Brot(k, g) {
    k.egg(g, '#c98645', [0, 0.36, 0], [1.16, 0.7, 0.66]);
    for (const x of [-0.27, 0, 0.27]) k.egg(g, '#f1cf96', [x, 0.63, 0.08], [0.09, 0.12, 0.44]).rotation.z = -0.3;
  },
  Käse(k, g) {
    k.box(g, 0.95, 0.62, 0.6, '#ffcf3a', 0, 0.33, 0, 0.09);
    for (const [x, y, r] of [
      [-0.24, 0.44, 0.12],
      [0.18, 0.24, 0.1],
      [0.3, 0.5, 0.07],
      [-0.12, 0.17, 0.06],
    ])
      // prettier-ignore
      k.drum(g, r, r, 0.03, '#d99a14', x, y, 0.3, 18).rotation.x = Math.PI / 2;
  },
};
export const FOODS = Object.freeze(Object.keys(FOOD));
export const food = (word) => (k, g) => FOOD[word](k, g);
