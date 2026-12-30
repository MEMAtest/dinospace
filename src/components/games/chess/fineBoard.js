// The board of a real game: squares of limestone and slate, let into a frame of brass.
import { Group, Mesh, MeshPhysicalMaterial, PlaneGeometry } from 'three';
import { SERIF, frame, lettering } from '../../shared/fine/slabs.js';
import { FINE, odd, paper, stone } from '../../shared/fine/stuff.js';

export const RIM = 0.17;
const DEEP = 0.5;
export function fineBoard(stage, stuff, { wide, high }) {
  const { own } = stage,
    group = new Group(),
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
              const c = S / 8;
              for (let y = 0; y < 8; y += 1)
                for (let x = 0; x < 8; x += 1) {
                  const n = y * 8 + x,
                    dark = (x + y) % 2;
                  stone(g, x * c, y * c, c + 1, c + 1, dark ? FINE.slate : FINE.lime, n * 1.7 + 3, {
                    cloud: dark ? 0.1 : 0.075,
                    grain: dark ? 0.16 : 0.12,
                    scratch: dark ? 0.2 : 0.14,
                    size: 1.5,
                  });
                  // Every stone is a little different.
                  g.fillStyle = odd(n + 9) > 0.5 ? `rgba(255,240,220,${odd(n) * 0.05})` : `rgba(40,20,8,${odd(n) * 0.06})`;
                  g.fillRect(x * c, y * c, c, c);
                }
              // The joints between them.
              g.lineWidth = 2;
              for (let i = 1; i < 8; i += 1) {
                g.strokeStyle = 'rgba(58,40,28,.5)';
                g.beginPath();
                g.moveTo(i * c, 0);
                g.lineTo(i * c, S);
                g.moveTo(0, i * c);
                g.lineTo(S, i * c);
                g.stroke();
              }
              // A little shade along the frame.
              g.shadowColor = 'rgba(40,24,12,.8)';
              g.shadowBlur = 26;
              g.lineWidth = 10;
              g.strokeStyle = '#4a321f';
              g.strokeRect(-3, -3, S + 6, S + 6);
            }),
          ),
        }),
      ),
    );
  face.position.y = top - 0.004;
  face.receiveShadow = true;
  const rim = frame(stage, stuff.brass, { wide, rim: RIM, high: DEEP, top: top + 0.045 });
  // Letters on the front of the brass, numbers on the table beside it.
  const letters = lettering(
    stage,
    wide,
    DEEP * 0.8,
    170,
    (g, w, h) => {
      g.fillStyle = '#fff6e2';
      g.font = `600 ${Math.round(h * 0.62)}px ${SERIF}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'rgba(50,28,8,.75)';
      g.shadowBlur = 4;
      g.shadowOffsetY = 2;
      for (let i = 0; i < 8; i += 1) g.fillText('abcdefgh'[i], ((i + 0.5) / 8) * w, h * 0.46);
    },
    { flat: false },
  );
  letters.position.set(0, top + 0.045 - DEEP * 0.5, wide / 2 + RIM + 0.004);
  const numbers = lettering(stage, 0.6, wide, 150, (g, w, h) => {
    g.fillStyle = '#5b4632';
    g.font = `600 ${Math.round(w * 0.5)}px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 8; i += 1) g.fillText(String(8 - i), w / 2, ((i + 0.5) / 8) * h);
  });
  numbers.position.set(-wide / 2 - RIM - 0.34, top, 0);
  group.add(face, rim, letters, numbers);
  return group;
}
