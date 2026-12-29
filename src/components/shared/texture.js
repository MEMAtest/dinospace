// Fine texture for big plain things: grass on the ground, sand and paths, and a grain in leaves and bark.
import { CanvasTexture, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

const SIZE = 512;
const dice = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
// Grey means: as it was. Lighter and darker strokes go over the edge and come back on the other side.
function sheet(kind) {
  const c = document.createElement('canvas'),
    random = dice(kind === 'grass' ? 7 : 19);
  c.width = c.height = SIZE;
  const p = c.getContext('2d');
  p.fillStyle = '#808080';
  p.fillRect(0, 0, SIZE, SIZE);
  const all = (draw, x, y, r) => {
    for (const dx of [-SIZE, 0, SIZE])
      for (const dy of [-SIZE, 0, SIZE])
        if (x + dx > -r && x + dx < SIZE + r && y + dy > -r && y + dy < SIZE + r) draw(x + dx, y + dy);
  };
  // Soft patches first, then blades of grass or grains of sand.
  for (let i = 0; i < 46; i += 1) {
    const r = 40 + random() * 70,
      tone = random() > 0.5 ? '255,255,255' : '0,0,0',
      deep = 0.05 + random() * 0.05;
    all(
      (x, y) => {
        const g = p.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${tone},${deep})`);
        g.addColorStop(1, `rgba(${tone},0)`);
        p.fillStyle = g;
        p.fillRect(x - r, y - r, r * 2, r * 2);
      },
      random() * SIZE,
      random() * SIZE,
      r,
    );
  }
  p.lineCap = 'round';
  const many = kind === 'grass' ? 2600 : 3400;
  for (let i = 0; i < many; i += 1) {
    const light = random() > 0.48,
      long = kind === 'grass' ? 7 + random() * 9 : 0,
      lean = (random() - 0.5) * 11,
      wide = kind === 'grass' ? 1.4 + random() * 2 : 1.5 + random() * 2.6;
    p.strokeStyle = p.fillStyle = light
      ? `rgba(255,255,255,${0.08 + random() * (long ? 0.13 : 0.2)})`
      : `rgba(0,0,0,${0.09 + random() * 0.15})`;
    p.lineWidth = wide;
    all(
      (x, y) => {
        p.beginPath();
        if (long) {
          p.moveTo(x, y);
          p.quadraticCurveTo(x + lean * 0.2, y - long * 0.6, x + lean, y - long);
          p.stroke();
        } else {
          p.arc(x, y, wide / 2, 0, 7);
          p.fill();
        }
      },
      random() * SIZE,
      random() * SIZE,
      32,
    );
  }
  const map = new CanvasTexture(c);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.colorSpace = SRGBColorSpace;
  return map;
}
// One of each kind for a world; `own` throws it away with the game.
const kept = new WeakMap();
const sheetOf = (own, kind) => {
  if (!kept.has(own)) kept.set(own, {});
  const mine = kept.get(own);
  mine[kind] ??= own(sheet(kind));
  return mine[kind];
};
const PLACE = {
  head: '#include <common>\nvarying vec3 vSpot;',
  body: '#include <project_vertex>\nvec4 spotAt = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nspotAt = instanceMatrix * spotAt;\n#endif\nvSpot = ( modelMatrix * spotAt ).xyz;',
};
// Lays grass or sand over a flat material. It is fixed to the ground, so pieces that touch go on without a seam.
export function ground(own, material, colour) {
  const { r, g, b } = colour ?? material.color;
  if (b > g * 1.3) return material; // water stays smooth
  const grain = { value: null };
  // When a place changes its colour, the grass may become sand or snow.
  material.userData.lay = ({ r, g, b }) => {
    grain.value = sheetOf(own, g > r * 1.02 && g > b ? 'grass' : 'sand');
  };
  material.userData.lay({ r, g, b });
  material.onBeforeCompile = (made) => {
    made.uniforms.uGrain = grain;
    made.vertexShader = made.vertexShader
      .replace('#include <common>', PLACE.head)
      .replace('#include <project_vertex>', PLACE.body);
    made.fragmentShader = made.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nuniform sampler2D uGrain;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float near = 1.0 - smoothstep( 40.0, 120.0, length( vSpot - cameraPosition ) );
float blades = texture2D( uGrain, vSpot.xz * 0.115 ).r / 0.216;
float wide = texture2D( uGrain, vSpot.zx * 0.021 + 0.3 ).r / 0.216;
diffuseColor.rgb *= mix( 1.0, blades, 0.55 * near ) * mix( 1.0, wide, 0.5 );`,
      );
  };
  material.customProgramCacheKey = () => 'ground';
  return material;
}
// One big land from a painted picture: soft colours that run into each other, with grass where it is green and grains
// of sand, snow or ash everywhere else. `box` is the part of the ground that the picture covers: [x, z, wide, deep].
export function painted(own, map, [x, z, wide, deep]) {
  const paint = own(new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }));
  paint.onBeforeCompile = (made) => {
    Object.assign(made.uniforms, {
      uLand: { value: map },
      uGrass: { value: sheetOf(own, 'grass') },
      uGrain: { value: sheetOf(own, 'sand') },
      uBox: { value: [x, z, wide, deep] },
    });
    made.vertexShader = made.vertexShader
      .replace('#include <common>', PLACE.head)
      .replace('#include <project_vertex>', PLACE.body);
    made.fragmentShader = made.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vSpot;\nuniform sampler2D uLand;\nuniform sampler2D uGrass;\nuniform sampler2D uGrain;\nuniform float uBox[4];',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float near = 1.0 - smoothstep( 40.0, 130.0, length( vSpot - cameraPosition ) );
// The edges of the colours are frayed, like real grass and sand.
vec2 fray = vec2( texture2D( uGrain, vSpot.xz * 0.05 ).r, texture2D( uGrain, vSpot.zx * 0.05 + 0.4 ).r ) - 0.216;
vec2 at = ( vSpot.xz + fray * 14.0 - vec2( uBox[0], uBox[1] ) ) / vec2( uBox[2], uBox[3] );
vec3 land = texture2D( uLand, clamp( at, 0.004, 0.996 ) ).rgb;
float green = smoothstep( 1.0, 1.35, land.g / max( land.r, 0.001 ) ) * step( land.b, land.g );
float grass = texture2D( uGrass, vSpot.xz * 0.13 ).r / 0.216;
float grain = texture2D( uGrain, vSpot.xz * 0.15 ).r / 0.216;
float wide = texture2D( uGrain, vSpot.zx * 0.03 + 0.3 ).r / 0.216;
diffuseColor.rgb *= land * mix( 1.0, mix( grain, grass, green ), 0.5 * near ) * mix( 1.0, wide, 0.35 );`,
      );
  };
  paint.customProgramCacheKey = () => 'painted';
  return paint;
}
// The paint of trees, leaves and stones: bark has long streaks, leaves and stones have soft spots.
export function wild(own) {
  const map = sheetOf(own, 'sand'),
    blades = sheetOf(own, 'grass'),
    paint = own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }));
  paint.onBeforeCompile = (made) => {
    Object.assign(made.uniforms, { uGrain: { value: map }, uBark: { value: blades } });
    made.vertexShader = made.vertexShader
      .replace('#include <common>', `${PLACE.head}\nvarying vec3 vOut;`)
      .replace('#include <project_vertex>', `${PLACE.body}\nvOut = mat3( modelMatrix ) * objectNormal;`);
    made.fragmentShader = made.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vSpot;\nvarying vec3 vOut;\nuniform sampler2D uGrain;\nuniform sampler2D uBark;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 facing = abs( normalize( vOut ) );
vec2 side = facing.x > facing.z ? vSpot.zy : vSpot.xy;
vec2 lie = facing.y > max( facing.x, facing.z ) ? vSpot.xz : side;
float seen = 1.0 - smoothstep( 30.0, 90.0, length( vSpot - cameraPosition ) );
float bark = step( diffuseColor.g, diffuseColor.r * 0.8 ) * step( diffuseColor.b, diffuseColor.g ) * step( diffuseColor.r, 0.5 );
float spots = mix( texture2D( uGrain, lie * 0.42 ).r, texture2D( uBark, side * vec2( 0.5, 0.17 ) ).r, bark ) / 0.216;
diffuseColor.rgb *= mix( 1.0, spots, ( 0.42 + bark * 0.5 ) * seen );`,
      );
  };
  paint.customProgramCacheKey = () => 'wild';
  return paint;
}
