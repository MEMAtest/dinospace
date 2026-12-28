import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { WINDOWS } from './townPlan.js';
import { DEEP, LIT, windowX } from './townModels.js';

const ROWS = 4;
// The windows which are lit at night. `site` keeps which are on, and which are being counted.
export function makePanes({ rig, own, site, floorY }) {
  const skin = own(new MeshBasicMaterial({ transparent: true, toneMapped: false })),
    panes = new InstancedMesh(own(new PlaneGeometry(0.52, 0.72)), skin, ROWS * WINDOWS),
    tint = new Color(),
    m4 = new Matrix4(),
    still = new Quaternion(),
    at = new Vector3(),
    size = new Vector3();
  panes.visible = false;
  panes.frustumCulled = false;
  rig.add(panes);
  const spot = (i, z, out) => out.set(windowX(i % WINDOWS), floorY(Math.floor(i / WINDOWS)) + 0.7, DEEP / 2 + z);
  return {
    hide: () => (panes.visible = false),
    dispose: () => panes.dispose(),
    at: (i) => rig.localToWorld(spot(i, 0.12, new Vector3())),
    draw(dark) {
      panes.visible = site.rows > 0 && dark > 0.02;
      if (!panes.visible) return;
      skin.opacity = Math.min(1, dark * 1.5);
      for (let i = 0; i < ROWS * WINDOWS; i += 1) {
        const shown = Math.floor(i / WINDOWS) < site.rows;
        panes.setMatrixAt(i, m4.compose(spot(i, 0.1, at), still, size.setScalar(shown ? 1 : 0.0001)));
        panes.setColorAt(i, tint.set(site.lit.has(i) ? LIT : site.counted.has(i) ? '#7fd8ff' : '#26305c'));
      }
      panes.instanceMatrix.needsUpdate = true;
      panes.instanceColor.needsUpdate = true;
    },
  };
}
