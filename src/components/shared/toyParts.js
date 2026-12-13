import {
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  LatheGeometry,
  Vector2,
  CanvasTexture,
  SRGBColorSpace,
  PlaneGeometry,
  Shape,
  ExtrudeGeometry,
} from 'three';

export function toolkit() {
  const root = new Group(),
    group = new Group();
  root.add(group);
  const sphere = new SphereGeometry(1, 32, 20),
    materials = new Map();
  function add(parent, geometry, c, x, y, z, lit = false) {
    const id = c + ':' + lit;
    if (!materials.has(id))
      materials.set(
        id,
        lit
          ? new MeshBasicMaterial({ color: c })
          : new MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.14 }),
      );
    const m = new Mesh(geometry, materials.get(id));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function ball(p, c, x, y, z, r, h = r, d = r, lit = false) {
    const m = add(p, sphere, c, x, y, z, lit);
    m.scale.set(r, h, d);
    return m;
  }
  function band(p, c, y, r, h, b = r, lit = false) {
    return add(p, new CylinderGeometry(r, b, h, 48), c, 0, y, 0, lit);
  }
  function ring(p, c, y, r, thick, lit = false) {
    const m = add(p, new TorusGeometry(r, thick, 10, 64), c, 0, y, 0, lit);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function shell(p, c, points) {
    return add(
      p,
      new LatheGeometry(
        points.map(([r, y]) => new Vector2(r, y)),
        56,
      ),
      c,
      0,
      0,
      0,
    );
  }
  function bevel(p, c, points, depth = 0.12) {
    const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
    return add(
      p,
      new ExtrudeGeometry(shape, { depth, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 4 }),
      c,
      0,
      0,
      -depth / 2,
    );
  }
  function label(p, text, x, y, z, size, outline = true) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '1000 ' + (outline ? 190 : 178) + 'px system-ui';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#301484';
    ctx.lineWidth = 14;
    ctx.fillStyle = 'white';
    if (outline) ctx.strokeText(text, 128, 127, 231);
    ctx.fillText(text, 128, 122, 231);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const mesh = new Mesh(
      new PlaneGeometry(size, size),
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    mesh.position.set(x, y, z);
    p.add(mesh);
    return mesh;
  }
  return { root, group, add, ball, band, ring, shell, bevel, label };
}
export function podium(kit, y, r) {
  const { root, band, ring, ball } = kit;
  const deck = new Group();
  root.add(deck);
  deck.position.y = y;
  deck.rotation.x = 0.2;
  band(deck, 0x233eaa, -0.2, r, 0.31, r * 1.06);
  band(deck, 0x728fff, 0, r * 0.96, 0.12, r);
  band(deck, 0x17298d, 0.08, r * 0.87, 0.08);
  ring(deck, 0x57f8ff, 0.12, r * 0.84, 0.035, true);
  ring(deck, 0xffc21a, 0.13, r * 0.61, 0.025, true);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    ball(
      deck,
      i % 2 ? 0xffdb3c : 0x4cffff,
      r * Math.sin(a),
      -0.15,
      r * Math.cos(a),
      0.087,
      0.057,
      0.079,
      true,
    );
  }
  return deck;
}
