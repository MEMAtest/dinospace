import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import picture from '../../../assets/little/bg-fuelup.webp';

// Where the middle of the round pad is in the painting, from the left and from the top.
const PAD = [0.497, 0.614],
  WIDE = 941,
  HIGH = 1672;

// The painted launch site behind the rocket. It is laid out so that the pad in the painting is always right under the
// rocket, on every screen, and it moves along when the rocket takes off.
export function launchSite({ S, scene, own, camera }) {
  let map = null;
  const foot = new Vector3();
  new TextureLoader().load(picture, (made) => {
    if (!S.alive) {
      made.dispose();
      return;
    }
    made.colorSpace = SRGBColorSpace;
    map = own(made);
  });
  return {
    tick() {
      if (!map) return;
      const at = foot.set(0, -0.6, 0).project(camera),
        x = (at.x + 1) / 2,
        y = (1 - at.y) / 2,
        { width, height } = S;
      // As small as it can be, and still from edge to edge.
      const big = Math.max(
          (x * width) / (PAD[0] * WIDE),
          ((1 - x) * width) / ((1 - PAD[0]) * WIDE),
          (y * height) / (PAD[1] * HIGH),
          ((1 - y) * height) / ((1 - PAD[1]) * HIGH),
        ),
        w = width / (big * WIDE),
        h = height / (big * HIGH);
      map.repeat.set(w, h);
      // Never past its edges: in the air only the top of the sky is left.
      map.offset.set(PAD[0] - x * w, Math.min(1 - h, 1 - PAD[1] - (1 - y) * h));
      scene.background = map;
    },
  };
}
// A soft dark round under the stage, so that it stands on the ground of the painting.
export function softShade(own) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const p = c.getContext('2d'),
    g = p.createRadialGradient(64, 64, 34, 64, 64, 64);
  g.addColorStop(0, '#140c2ecc');
  g.addColorStop(1, '#140c2e00');
  p.fillStyle = g;
  p.fillRect(0, 0, 128, 128);
  return new MeshBasicMaterial({ map: own(new CanvasTexture(c)), transparent: true, depthWrite: false });
}
