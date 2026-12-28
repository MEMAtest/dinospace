import {
  AdditiveBlending,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { deepSky, softRound, sunFace } from './spaceArt.js';
import { LOOK, moonMap, skyMap } from './spaceModels.js';
import { odd } from './spaceTools.js';

const PLAIN = {
  mercury: '#a99b8c',
  venus: '#e6b96a',
  earth: '#3b9ef0',
  mars: '#d9663c',
  jupiter: '#d8a878',
  saturn: '#e8cf98',
  uranus: '#9fe0ea',
  neptune: '#4a6cf0',
  pluto: '#e0c8ac',
};

// The stars, the planets and the colour of each sky.
export function makeSky({ S, scene, tools }) {
  const { own, m4, q0, v3 } = tools;
  const STARS = 260,
    stars = new InstancedMesh(
      own(new SphereGeometry(0.5, 5, 4)),
      own(new MeshBasicMaterial({ color: '#ffffff', fog: false })),
      STARS,
    );
  stars.frustumCulled = false;
  scene.add(stars);
  for (let i = 0; i < STARS; i += 1) {
    const a = i * 2.39996,
      h = 1 - (2 * (i + 0.5)) / STARS,
      r = Math.sqrt(1 - h * h);
    stars.setMatrixAt(
      i,
      m4.compose(v3.set(Math.cos(a) * r * 330, h * 330, Math.sin(a) * r * 330), q0, new Vector3().setScalar(0.8 + odd(i) * 1.7)),
    );
  }
  const ball = own(new SphereGeometry(1, 40, 26)),
    globes = new Map(),
    loader = new GLTFLoader(),
    plainSkin = (map, colour) => own(new MeshStandardMaterial({ map, color: map ? '#ffffff' : colour, roughness: 1 }));
  // Each planet is a plain ball until its real picture arrives, so nothing waits and nothing breaks.
  function globe(id) {
    const g = new Group(),
      spin = new Group();
    g.add(spin);
    if (id === 'sun' || id === 'star') {
      const [hot, far] = id === 'sun' ? ['#ffffff', '#ff9d2e'] : ['#fff8e0', '#ffd9a0'],
        face = own(new MeshBasicMaterial({ color: hot, map: id === 'sun' ? own(sunFace()) : null, fog: false }));
      spin.add(new Mesh(ball, face));
      // Its light fades softly into the dark.
      for (const [s, o] of [
        [3.1, 0.75],
        [4.6, 0.4],
      ]) {
        const h = new Sprite(
          own(
            new SpriteMaterial({
              map: own(softRound(0.3)),
              color: far,
              transparent: true,
              opacity: o,
              fog: false,
              depthWrite: false,
              blending: AdditiveBlending,
            }),
          ),
        );
        h.scale.setScalar(s);
        g.add(h);
      }
      return g;
    }
    if (!globes.has(id)) {
      const one = { at: [], real: null };
      globes.set(id, one);
      if (id === 'moon') one.real = new Mesh(ball, plainSkin(own(moonMap())));
      else
        loader.load(
          `/models/${id === 'earth' ? 'solar-v3' : 'solar-v1'}/${id}.glb`,
          (file) => {
            if (!S.alive) {
              scrap(file.scene);
              return;
            }
            file.scene.traverse((m) => {
              if (m.isMesh) {
                m.castShadow = m.receiveShadow = false;
                m.material.fog = false;
              }
            });
            one.real = file.scene;
            one.at.forEach((spot) => {
              spot.clear();
              spot.add(file.scene.clone());
            });
          },
          undefined,
          () => {},
        );
    }
    const one = globes.get(id);
    spin.add(one.real ? one.real.clone() : new Mesh(ball, plainSkin(null, PLAIN[id])));
    if (!one.real) one.at.push(spin);
    if (id === 'uranus') g.rotation.z = 1.5;
    else if (id === 'saturn') g.rotation.set(0.42, 0, 0.2);
    else g.rotation.z = 0.2;
    return g;
  }
  const scrap = (root) =>
    root.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      for (const v of Object.values(m.material)) if (v?.isTexture) v.dispose();
      m.material.dispose();
    });

  const spaceSky = own(deepSky()),
    skyCache = new Map();
  const skies = (id) => {
    if (!skyCache.has(id)) skyCache.set(id, own(skyMap(LOOK[id].sky)));
    return skyCache.get(id);
  };
  // Space on the map and in flight; the place's own sky once he lands.
  const setSky = (id, open = true) => {
    const c = id ? LOOK[id] : null;
    // The deep sky fills the screen without being stretched.
    const wide = (S.width / S.height || 1.6) / 1.6;
    spaceSky.repeat.set(Math.min(1, wide), Math.min(1, 1 / wide));
    spaceSky.offset.set((1 - spaceSky.repeat.x) / 2, (1 - spaceSky.repeat.y) / 2);
    scene.background = c ? skies(id) : spaceSky;
    stars.visible = open && (!c || c.stars > 0);
    scene.fog.color.set(c ? c.sky[1] : '#000000');
    scene.fog.near = c ? 46 : 400;
    scene.fog.far = c ? 150 : 900;
  };
  return {
    globe,
    setSky,
    loaded: () => [...globes].filter(([, g]) => g.real).length,
    dispose: () => {
      stars.dispose();
      globes.forEach(({ real }, id) => {
        if (real && id !== 'moon') scrap(real);
      });
    },
  };
}
