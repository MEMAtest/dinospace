import { Group, Mesh, MeshStandardMaterial, SphereGeometry, ConeGeometry } from 'three';

// Side-on nursery figures. Every joint pivots in its parent's local coordinates.
export const discoveryColours = { trex: 0x64bc34, trike: 0xe87535, spino: 0xf57919, stego: 0x9680de };

export function buildCreature(species) {
  const trike = species === 'trike', stego = species === 'stego', spino = species === 'spino';
  const fourFeet = trike || stego;
  const skin = discoveryColours[species], tummy = 0xffe497, cream = 0xfff5d9;
  const accent = trike ? 0xad4131 : stego ? 0xff975c : spino ? 0xb73916 : 0x35853e;
  const root = new Group();
  const ball = new SphereGeometry(1, 24, 16);
  const cone = new ConeGeometry(1, 1, 20);
  const materials = new Map();
  function joint(parent, x, y, z) {
    const node = new Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  function shape(parent, colour, x, y, z, w, h, d, geo = ball) {
    if (!materials.has(colour)) materials.set(colour, new MeshStandardMaterial({ color: colour, roughness: .54 }));
    const mesh = new Mesh(geo, materials.get(colour));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const group = joint(root, 0, 0, 0), body = joint(group, 0, fourFeet ? -.15 : -.03, 0);
  shape(body, skin, 0, 0, 0, 1.24, .76, .69);
  shape(body, tummy, .22, -.32, 0, .9, .49, .55);
  const shadow = shape(group, 0x22573c, 0, -1.45, 0, 1.9, .04, .71);
  shadow.material.transparent = true;
  shadow.material.opacity = .23;
  // Fixed scenery provides scale as the child turns the dinosaur.
  for (const side of [-1, 1]) {
    const tree = joint(root, side * 3.22, -1.75, -2.25);
    tree.scale.setScalar(side < 0 ? .84 : .7);
    shape(tree, 0x995329, 0, 1, 0, .19, 1.27, .19);
    for (const i of [-1, 1, 0]) {
      shape(tree, i ? 0x30994c : 0x7cc937, i * .44, i ? 1.9 : 2.39, 0, .62, .72, .63);
      shape(tree, 0xf28520, i * .46, i ? 1.85 : 2.46, .59, .1, .11, .1);
    }
    for (let i = 0; i < 4; i++) {
      shape(root, i % 2 ? 0x599f29 : 0x8dd04b, side * (2.55 + i * .16), -1.81, .1, .17, .37, .14)
        .rotation.z = .3 * side * (1 - i);
    }
    for (const i of [-1, 1, 0]) {
      shape(root, 0xf5fcff, side * 2.53 + i * .46, (side < 0 ? 2.15 : 2.65) + (i ? 0 : .16), -3.3, .54, i ? .24 : .41, .37);
    }
  }
  const tail = [];
  for (let i = 0; i < 7; i++) {
    const section = joint(tail.at(-1) || body, i ? -.24 : -.8, i ? .05 : .03, 0);
    const r = .47 - i * .061;
    shape(section, skin, -.09, 0, 0, .39 - i * .035, r, r);
    if (stego && i > 4) for (const s of [-1, 1]) shape(section, cream, 0, .13, s * .15, .08, .52, .08, cone).rotation.x = s;
    tail.push(section);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .24, y = Math.sqrt(1 - x * x / 1.65);
    if (spino || stego) {
      shape(body, accent, x, .59 * y, 0, stego ? .19 : .22, (spino ? .94 : .68) * y, .095)
        .rotation.z = x * -.56;
    }
    for (const side of [-1, 1]) {
      shape(body, spino ? 0x973719 : stego ? 0x6635af : accent, x, .36 * y, side * .566 * y, .084, i % 2 ? .15 : .08, .07);
    }
  }
  const neck = joint(body, .73, .15, 0);
  shape(neck, skin, .28, fourFeet ? 0 : .4, 0, .52, .73, .5).rotation.z = -.42;
  const head = joint(neck, .72, fourFeet ? .09 : .8, 0);
  if (stego) head.scale.setScalar(.7);
  if (trike) {
    shape(head, accent, -.37, .26, 0, .23, .83, .92).rotation.z = .35;
    for (let i = -4; i <= 4; i++) shape(head, tummy, -.44 - .19 * Math.cos(i * .4), .26 + .79 * Math.cos(i * .4), .85 * Math.sin(i * .4), .11, .11, .11);
    shape(head, cream, .85, .28, 0, .105, .38, .105, cone).rotation.z = -.35;
  }
  shape(head, skin, 0, .08, 0, .66, .64, .61);
  const reach = spino ? .97 : .67;
  shape(head, skin, reach * .66, -.01, 0, reach, spino ? .24 : .36, spino ? .39 : .55);
  const jaw = joint(head, -.08, -.24, 0);
  shape(jaw, tummy, reach * .72, -.11, 0, reach, .2, spino ? .39 : .5);
  shape(jaw, 0xcb505a, reach * .76, .01, 0, reach * .89, .11, spino ? .33 : .45);
  const eyes = [], legs = [];
  for (const side of [-1, 1]) {
    if (trike) shape(head, cream, .23, .72, side * .32, .16, .84, .16, cone).rotation.z = -.65;
    const eye = joint(head, .12, .27, side * .535);
    shape(eye, 0xffffff, 0, 0, 0, .2, .23, .095);
    shape(eye, 0x182044, .046, .015, side * .06, .145, .18, .09);
    shape(eye, 0xffffff, .078, .086, side * .14, .054, .055, .028);
    eyes.push(eye);
    shape(head, 0x353033, reach * 1.35, .08, side * (spino ? .27 : .37), .06, .046, .04);
    if (!fourFeet) {
      for (let i = 0; i < 4; i++) shape(head, cream, (.5 + .22 * i) * reach, spino ? -.21 : -.30, side * (spino ? .27 : .36), .064, .21, .059, cone).rotation.z = Math.PI;
      const arm = joint(body, .77, 0, side * .46);
      shape(arm, skin, .11, -.2, 0, .13, .3, .13).rotation.z = .5;
      shape(arm, skin, .32, -.34, 0, .2, .095, .1);
    }
    for (const x of fourFeet ? [-.65, .65] : [-.33]) {
      const hip = joint(body, x, -.07, side * .49);
      shape(hip, skin, .04, -.23, 0, fourFeet ? .28 : .39, .52, .32);
      const knee = joint(hip, .15, -.55, 0);
      shape(knee, skin, -.07, -.26, 0, .19, .41, .22).rotation.z = -.24;
      const foot = joint(knee, -.13, fourFeet ? -.53 : -.65, 0);
      shape(foot, skin, .13, 0, 0, .37, .17, .27);
      for (let toe = -1; toe < 2; toe++) shape(foot, cream, .43 - Math.abs(toe) * .04, -.051, toe * .133, .1, .08, .068);
      legs.push({ hip, knee, foot, phase: side * (x > 0 ? -1 : 1) });
    }
  }
  return {
    root, group, width: spino ? 7.15 : 6.55, height: 4.65,
    pose(time, reduced, aspect, state) {
      const t = reduced ? .55 : time / 1000;
      const step = t * 5;
      const call = state.call && t < 1.5 ? Math.sin(t * Math.PI / 1.5) : 0;
      body.rotation.y = -.33 + .075 * Math.sin(t * 2);
      body.position.y = (fourFeet ? -.15 : -.03) + .045 * Math.abs(Math.cos(step));
      head.rotation.y = -.23 - .35 * call;
      neck.rotation.z = .055 * Math.sin(step) + .24 * call;
      jaw.rotation.z = -.16 - .46 * call - .045 * Math.sin(t * 3);
      eyes.forEach(e => { e.scale.y = t % 3.6 < .13 ? .13 : 1; });
      tail.forEach((node, i) => { node.rotation.y = .075 * Math.sin(t * 3 - i * .32); });
      for (const { hip, knee, foot, phase } of legs) {
        const lift = Math.max(0, phase * Math.sin(step));
        hip.rotation.z = phase * .32 * Math.cos(step) + lift * .37;
        knee.rotation.z = -lift * .68;
        foot.rotation.z = -hip.rotation.z - knee.rotation.z;
      }
      return true;
    },
  };
}
