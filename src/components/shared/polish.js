import { MeshPhysicalMaterial, MeshStandardMaterial, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { isLightDevice } from './graphics.js';

// What makes toys look like toys: smooth, glossy paint, and a soft bright room that shows in it.
// Every 3D game takes its paint and its reflections from here, so that all of them have the same finish.

// Toys shine; the ground, tables and faraway hills do not, or they would look like ice. Hair, skin and tyres stay soft.
const COAT = `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  float upward = inverseTransformDirection( normal, viewMatrix ).y;
  material.clearcoat *= ( 1.0 - smoothstep( 0.9, 0.985, upward ) ) * ( 1.0 - smoothstep( 26.0, 60.0, vViewPosition.z ) )
    * smoothstep( 0.05, 0.2, max( diffuseColor.r * 0.45, max( diffuseColor.g, diffuseColor.b ) ) );
#endif`;

// The paint of everything that is baked into one shape. Small tablets get the reflections without the second coat.
// `always`: a calm game, where every tablet can have the whole finish.
export function glossy(more = {}, always = false) {
  if (isLightDevice() && !always) return new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.02, ...more });
  const paint = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    ...more,
  });
  paint.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', COAT);
  };
  paint.customProgramCacheKey = () => 'toy-paint';
  return paint;
}

// three.js keeps one small table for all its shiny paint, and that table remembers every picture that ever used it:
// a closed game would stay in memory for good. Whoever makes a room calls this, and the table lets go with the room.
export function letGo(renderer, walls, made) {
  let table = null;
  walls.traverse(({ material }) => {
    if (material) table ??= renderer.properties.get(material).uniforms?.dfgLUT?.value ?? null;
  });
  made.addEventListener('dispose', () => table?.dispose());
}

// The room that shows in the paint. It gives light as well, so while a picture is drawn the light from above, `air`,
// is a little less. When a world gets dark, the room gets dark with it.
export function brightRoom(renderer, scene, air, much = 0.3) {
  const maker = new PMREMGenerator(renderer),
    walls = new RoomEnvironment(),
    made = maker.fromScene(walls, 0.04);
  let full = 0;
  letGo(renderer, walls, made);
  scene.environment = made.texture;
  scene.onBeforeRender = () => {
    full = air.intensity;
    scene.environmentIntensity = much * Math.min(1, full / 1.7);
    air.intensity = full * 0.4;
  };
  scene.onAfterRender = () => {
    air.intensity = full;
  };
  walls.dispose();
  maker.dispose();
  return made; // to be thrown away with the game
}
