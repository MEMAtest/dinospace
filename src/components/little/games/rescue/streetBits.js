import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';

const TAU = Math.PI * 2;

// Drops, steam and confetti: one set of little balls for everything.
export function createBits(scene, reduced) {
  const N = 220,
    shape = new SphereGeometry(0.13, 7, 5),
    paint = new MeshBasicMaterial(),
    bits = new InstancedMesh(shape, paint, N),
    spark = Array.from({ length: N }, () => ({ t: 9, life: 1, p: new Vector3(), v: new Vector3(), size: 1, fall: 4 }));
  bits.frustumCulled = false;
  scene.add(bits);
  let nextSpark = 0;
  const tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    v3 = new Vector3();
  function burst(
    p,
    n,
    { speed = 5, colours = ['#ffd23c', '#ff7ab0', '#6de0ff', '#8dff9e'], life = 0.9, size = 1, fall = 9, up = 1.3 } = {},
  ) {
    for (let i = 0; i < (reduced ? Math.min(4, n) : n); i += 1) {
      const b = spark[nextSpark],
        a = Math.random() * TAU;
      b.t = 0;
      b.life = life * (0.7 + Math.random() * 0.5);
      b.p.copy(p);
      b.fall = fall;
      b.size = size * (0.6 + Math.random() * 0.8);
      b.v.set(Math.cos(a) * speed * Math.random(), speed * up * (0.3 + Math.random() * 0.7), Math.sin(a) * speed * Math.random());
      bits.setColorAt(nextSpark, tint.set(colours[i % colours.length]));
      nextSpark = (nextSpark + 1) % N;
    }
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  function sparks(dt) {
    spark.forEach((b, i) => {
      b.t += dt;
      const left = 1 - b.t / b.life;
      if (left > 0) {
        b.v.y -= b.fall * dt;
        b.p.addScaledVector(b.v, dt);
      }
      m4.compose(b.p, still, v3.setScalar(left > 0 ? b.size * Math.min(1, left * 2) : 0.0001));
      bits.setMatrixAt(i, m4);
    });
    bits.instanceMatrix.needsUpdate = true;
  }
  return {
    burst,
    sparks,
    still: () =>
      spark.forEach((b) => {
        b.t = 9;
      }),
    dispose() {
      shape.dispose();
      paint.dispose();
      bits.dispose();
    },
  };
}
