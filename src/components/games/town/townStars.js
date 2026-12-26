import { InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { odd } from './townLand.js';

// The stars that come out when the windows are lit.
export function makeStars(scene, own) {
  const m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  const M = 90,
    stars = new InstancedMesh(
      own(new SphereGeometry(0.5, 5, 4)),
      own(new MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true })),
      M,
    );
  stars.frustumCulled = false;
  scene.add(stars);
  for (let i = 0; i < M; i += 1) {
    const a = i * 2.39996,
      h = 26 + odd(i) * 105;
    stars.setMatrixAt(
      i,
      m4.compose(v3.set(Math.cos(a) * 190, h, Math.sin(a) * 190), still, new Vector3().setScalar(0.7 + odd(i + 4) * 1.2)),
    );
  }
  return stars;
}
