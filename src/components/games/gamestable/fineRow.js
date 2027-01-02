// Tic-Tac-Toe for the good table: slate let into brass, with crosses of brass and rings of ivory.
import { ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, PlaneGeometry, Shape, Vector2 } from 'three';
import { evenly } from '../../shared/fine/evenly.js';
import { frame } from '../../shared/fine/slabs.js';
import { FINE, paper, stone } from '../../shared/fine/stuff.js';

export const RIM = 0.17;
export function fineRowBoard(stage, stuff, n, { wide, high }) {
  const { own } = stage,
    top = high + 0.035,
    face = new Mesh(
      own(new PlaneGeometry(wide, wide).rotateX(-Math.PI / 2)),
      own(
        new MeshPhysicalMaterial({
          envMap: stuff.windows,
          envMapIntensity: 0.3,
          roughness: 0.52,
          clearcoat: 0.25,
          clearcoatRoughness: 0.42,
          map: own(
            paper(2048, 2048, (g, S) => {
              const c = S / n;
              for (let i = 0; i < n * n; i += 1) {
                const [x, y] = [(i % n) * c, Math.floor(i / n) * c];
                stone(
                  g,
                  x,
                  y,
                  c + 1,
                  c + 1,
                  (i + Math.floor(i / n) * (n % 2 ? 0 : 1)) % 2 ? '#6f5b4b' : FINE.slate,
                  i * 2.3 + 5,
                  {
                    cloud: 0.09,
                    grain: 0.16,
                    scratch: 0.2,
                    size: 1.6,
                  },
                );
              }
              // Thin lines of brass between them, with a little shade beside.
              for (let i = 1; i < n; i += 1)
                for (const turn of [0, 1]) {
                  g.save();
                  if (turn) g.transform(0, 1, 1, 0, 0, 0);
                  g.fillStyle = 'rgba(30,18,8,.55)';
                  g.fillRect(i * c - 11, 0, 22, S);
                  const shine = g.createLinearGradient(0, 0, 0, S);
                  ['#a77b3c', '#e3c083', '#b08646', '#ecd09a', '#a0753a'].forEach((one, at) => shine.addColorStop(at / 4, one));
                  g.fillStyle = shine;
                  g.fillRect(i * c - 7, 0, 14, S);
                  g.restore();
                }
              g.shadowColor = 'rgba(30,18,8,.85)';
              g.shadowBlur = 30;
              g.lineWidth = 10;
              g.strokeStyle = '#3a2718';
              g.strokeRect(-3, -3, S + 6, S + 6);
            }),
          ),
        }),
      ),
    ),
    group = new Group();
  face.position.y = top - 0.004;
  face.receiveShadow = true;
  group.add(face, frame(stage, stuff.brass, { wide, rim: RIM, high: 0.5, top: top + 0.045 }));
  return group;
}
function cross() {
  const s = new Shape(),
    [long, half] = [0.33, 0.082];
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4,
      at = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    s[i ? 'lineTo' : 'moveTo'](...at(half, -half));
    s.lineTo(...at(long - 0.03, -half));
    s.quadraticCurveTo(...at(long, -half), ...at(long, -half + 0.03));
    s.lineTo(...at(long, half - 0.03));
    s.quadraticCurveTo(...at(long, half), ...at(long - 0.03, half));
    s.lineTo(...at(half, half));
  }
  return new ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.066,
    bevelSize: 0.07,
    bevelOffset: -0.045,
    bevelSegments: 10,
    curveSegments: 6,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, 0.068, 0);
}
const ringShape = () =>
  evenly(
    new LatheGeometry(
      Array.from({ length: 29 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2 - Math.PI / 2,
          soft = (v) => Math.sign(v) * Math.abs(v) ** 0.8;
        return new Vector2(0.235 + soft(Math.cos(a)) * 0.082, 0.072 + soft(Math.sin(a)) * 0.068);
      }),
      72,
    ),
    1,
  );
// Whether this is his own piece. The game calls a frog `toy-frog`; the land just calls it `frog`.
export const isCross = (kind, mine) => kind.replace('toy-', '') === mine;
// The same as createPieces, but only two kinds: `mine` is a cross and everything else a ring.
export function fineMarks(stage, stuff, mine) {
  const { own } = stage,
    shapes = { x: own(cross()), o: own(ringShape()) },
    straight = (kind) => {
      const g = new Group(),
        x = isCross(kind, mine),
        one = new Mesh(shapes[x ? 'x' : 'o'], x ? stuff.gold : stuff.ivory);
      one.castShadow = one.receiveShadow = true;
      g.add(one);
      return g;
    };
  return {
    get(kind) {
      const one = straight(kind);
      one.userData = { kind };
      return one;
    },
    // For a picture it stands up.
    straight(kind) {
      const g = straight(kind);
      g.children[0].rotation.x = Math.PI / 2 - 0.25;
      return g;
    },
    dispose() {},
  };
}
