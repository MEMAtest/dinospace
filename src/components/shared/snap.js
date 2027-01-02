import { Box3, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3 } from 'three';

// Takes a little picture of one model, for a button or a card. It stands apart from the models themselves, so that a
// game with its own things does not fetch all those of the others.
// Which way each thing turns for its picture.
const FLAT = new Set([
  'scroll',
  'book',
  'tablet',
  'round',
  'square',
  'three',
  'moon',
  'net',
  'teddy',
  'robot',
  'bulb',
  'fancoral',
  'pot',
  'candle',
  'cupcake',
  'ball',
  'banana',
  'brush',
  'hammer',
  'bag',
  'shell',
  'shellS',
  'shellM',
  'shellL',
  'coral',
  'can',
  'bottle',
  'water',
  'leaves',
  'meat',
  'milk',
  'tent',
  'reeds',
  'oillamp',
  'toyhorse',
  'digger',
  'rocket',
  'mango',
  'nuts',
  'seed',
  'sprout',
  'bigtree',
  'rain',
  'aurora',
  'icebase',
  'bskull',
  'bleg',
  'btail',
  'brib',
  'bones',
  'castlestone',
  'key',
  'sundial',
  'grandclock',
  'digiclock',
  'wool',
  'jumper',
  'armour',
  'swimring',
  'gumleaves',
  'shrimp',
  'flowers',
  'bamboostick',
  'wallbrick',
  'greatwall',
  'beacon',
  'cocoon',
  'silk',
  'redlantern',
  'bigdrum',
  'dumplings',
  'moss',
  'clam',
  'snowblock',
  'castle',
  'brokencastle',
  'koiL',
  'koiM',
  'koiS',
  'kitepole',
  'kiteslow',
  'kitesup',
  'paper',
  'paperfold',
  'papercrane',
  'bolt',
  'teahouse',
  'shoes',
  'dogbowl',
]);
// Low, flat things are looked at from above.
const LOW = new Set([
  'starfish',
  'nest',
  'braincoral',
  'puddle',
  'icemelt',
  'spawn',
  'tadpole',
  'icehole',
  'bromeliad',
  'patch',
  'hotspring',
  'bathtime',
]);
export function snapThing(renderer, k, id, { ratio = 1, px = 260, all = null, build }) {
  const g = build(k, id),
    set = new Scene(),
    lamp = new DirectionalLight('#fff4d8', 2.2),
    box = new Box3(),
    size = new Vector3(),
    mid = new Vector3(),
    flat = FLAT.has(id);
  g.rotation.set(LOW.has(id) ? 0.75 : flat ? 0.1 : 0, flat ? -0.2 : -0.62, 0, 'XYZ');
  g.updateMatrixWorld(true);
  lamp.position.set(-3, 6, 7);
  set.add(g, new HemisphereLight('#ffffff', '#e9dcc8', 2.3), lamp);
  box.setFromObject(g);
  box.getSize(size);
  box.getCenter(mid);
  const same = id.startsWith('shell') && id.length === 6 ? 1.75 : id.startsWith('koi') ? 2.1 : null,
    span = (all ?? same ?? Math.max(size.x, size.y)) * 1.06,
    cam = new PerspectiveCamera(20, 1, 0.1, 80),
    back = span / 2 / Math.tan(Math.PI / 18) + size.z / 2;
  cam.position.set(mid.x, mid.y + back * 0.12, mid.z + back);
  cam.lookAt(mid);
  const { width, height } = renderer.domElement,
    n = Math.floor(Math.min(px, width, height)),
    out = document.createElement('canvas'),
    shadows = renderer.shadowMap.enabled;
  out.width = out.height = n;
  renderer.shadowMap.enabled = false;
  renderer.setViewport(0, 0, n / ratio, n / ratio);
  renderer.setScissor(0, 0, n / ratio, n / ratio);
  renderer.setScissorTest(true);
  renderer.setClearColor('#ffffff', 0);
  renderer.clear();
  renderer.render(set, cam);
  out.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - n, n, n, 0, 0, n, n);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, width / ratio, height / ratio);
  renderer.shadowMap.enabled = shadows;
  return out.toDataURL('image/webp', 0.9);
}
