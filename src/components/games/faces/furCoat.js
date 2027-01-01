// What the heads are covered with. Fur is many thin skins on top of each other, and in every skin only the hairs are
// left; hide, scales, wet noses and metal are one skin that shines in its own way. All of them take the light of the
// room he is in, so a head looks as if it were there.
import {
  AdditiveBlending,
  Color,
  CustomBlending,
  FrontSide,
  Matrix3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  OneFactor,
  ShaderMaterial,
  Vector2,
  Vector3,
  ZeroFactor,
} from 'three';

export const SKINS = 16;
// The light of the room, shared by everything that is worn.
export const newLight = () => ({
  sunWay: { value: new Vector3(-0.35, 0.62, 0.7).normalize() },
  sun: { value: new Color(0.86, 0.82, 0.76) },
  sky: { value: new Color(0.5, 0.53, 0.58) },
  ground: { value: new Color(0.27, 0.23, 0.21) },
  rim: { value: new Color(0.42, 0.46, 0.54) },
});
const LIGHT = `
  uniform vec3 sunWay; uniform vec3 sun; uniform vec3 sky; uniform vec3 ground; uniform vec3 rim;
  vec3 around(vec3 n) { return mix(ground, sky, n.y * 0.5 + 0.5); }
  // Bright places go towards white slowly, and keep their own colour on the way.
  vec3 calm(vec3 c) { float m = max(c.r, max(c.g, c.b)); return m < 0.6 ? c : c * (0.6 + 0.4 * (1.0 - exp(-(m - 0.6) / 0.4))) / m; }`;
const HASH = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float cloud(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
const START = `
  attribute vec4 tint; attribute vec4 coat; attribute vec4 facing;
  uniform vec3 hinge; uniform vec3 corner; uniform vec2 face;
  varying vec3 vSpot; varying vec3 vOwn; varying vec3 vNormal; varying vec3 vSee; varying vec3 vTint; varying float vDeep;`;
const PLACE = `
    vec3 spot = position, way = facing.xyz;
    vSpot = position; vOwn = way; vTint = tint.rgb * tint.rgb; vDeep = tint.a;
    // face.x: how far his mouth is open. The skin under the lips turns about the hinge and takes its neighbours along.
    float a1 = face.x * facing.w, c1 = cos(a1), s1 = sin(a1);
    vec3 arm = spot - hinge;
    spot = hinge + vec3(arm.x * (1.0 - 0.1 * a1), arm.y * c1 - arm.z * s1, arm.y * s1 + arm.z * c1);
    way.yz = vec2(way.y * c1 - way.z * s1, way.y * s1 + way.z * c1);
    // face.y: a smile pulls the corners up and apart.
    if (corner.z > 0.0) {
      vec2 off = vec2(abs(position.x) - corner.x, position.y - corner.y);
      float pull = face.y * exp(-dot(off, off) * 16.0) * smoothstep(0.1, 0.5, position.z);
      spot += vec3(sign(position.x) * 0.05, 0.1, 0.02) * pull;
    }
    vNormal = normalize(mat3(modelMatrix) * way);`;

export function furMaterial(light, { sway, mouth }) {
  const made = new ShaderMaterial({
    side: FrontSide,
    uniforms: { ...light, ...mouth, sway, hairs: { value: 46 }, fade: { value: 1 } },
    vertexShader: `${START}
      attribute float layer; uniform vec3 sway;
      varying float vHigh; varying vec3 vAlong; varying float vLong;
      void main() {${PLACE}
        vHigh = layer; vLong = coat.w * 0.5;
        vec3 hair = normalize(way + coat.xyz * (0.55 + layer * 1.5) + vec3(0.0, -0.25, 0.0) * layer);
        vec3 p = spot + hair * vLong * layer + sway * vLong * layer * layer;
        vAlong = normalize(mat3(modelMatrix) * hair);
        vec4 world = modelMatrix * vec4(p, 1.0);
        vSee = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `${LIGHT}${HASH}
      uniform float hairs; uniform float fade;
      varying vec3 vSpot; varying vec3 vOwn; varying vec3 vNormal; varying vec3 vSee; varying vec3 vTint; varying float vDeep;
      varying float vHigh; varying vec3 vAlong; varying float vLong;
      void main() {
        vec3 own = normalize(vOwn), q = vSpot * hairs, cell = floor(q), off = fract(q) - 0.5;
        float one = hash(cell), tuft = cloud(vSpot * 9.0);
        // Every hair has its own place, length and shade.
        off += (vec3(hash(cell + 3.1), hash(cell + 7.7), hash(cell + 5.3)) - 0.5) * 0.5;
        off -= own * dot(off, own);
        float tall = (0.45 + 0.55 * one) * (0.7 + 0.5 * tuft), thick = 0.62 * (1.0 - vHigh / tall);
        float seen = 1.0;
        if (vHigh > 0.0) {
          if (vLong < 0.004 || vHigh > tall) discard;
          float d = length(off), w = fwidth(d) + 0.02;
          seen = smoothstep(thick + w, thick - w, d) * fade;
          if (seen < 0.25) discard;
        }
        vec3 n = normalize(vNormal), t = normalize(vAlong + (one - 0.5) * 0.25), see = normalize(vSee);
        float furry = smoothstep(0.004, 0.03, vLong);
        float root = mix(1.0, mix(mix(0.72, 0.34, smoothstep(0.05, 0.16, vLong)), 1.1, smoothstep(0.0, 0.75, vHigh)), furry);
        vec3 base = vTint * mix(1.0, 0.9 + 0.22 * one, furry) * mix(1.0, 0.86 + 0.28 * tuft, furry) * root;
        float facing = dot(n, sunWay), soft = clamp((facing + 0.35) / 1.35, 0.0, 1.0);
        float a = dot(t, sunWay), b = dot(t, see), shine = sqrt(max(0.0, 1.0 - a * a)) * sqrt(max(0.0, 1.0 - b * b)) - a * b;
        float deep = mix(0.2, 1.0, vDeep);
        vec3 lit = base * (sun * soft * soft * 1.15 * deep + around(n) * deep);
        lit += sun * (base * 0.5 + 0.03) * pow(max(shine, 0.0), 22.0) * 0.5 * soft * furry * vHigh * deep;
        // Light that comes through the tips at the edge of the head.
        float edge = pow(1.0 - clamp(dot(n, see), 0.0, 1.0), 3.0);
        lit += rim * (base + 0.12) * edge * (0.25 + 0.75 * vHigh) * deep * 0.9;
        gl_FragColor = vec4(calm(lit), seen);
        #include <colorspace_fragment>
      }`,
  });
  made.alphaToCoverage = true;
  // The softness of a hair is only for its edge. In the picture itself nothing may become see-through.
  Object.assign(made, {
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneFactor,
  });
  return made;
}
// The same shape `SKINS` times, each a little further out.
export function furry(shape, many = SKINS) {
  const made = new InstancedBufferGeometry();
  made.index = shape.index;
  Object.assign(made.attributes, shape.attributes);
  made.boundingSphere = shape.boundingSphere;
  made.setAttribute(
    'layer',
    new InstancedBufferAttribute(
      Float32Array.from({ length: many }, (_, i) => i / many),
      1,
    ),
  );
  made.instanceCount = many;
  return made;
}
const HIDES = {
  // bumps per 10 cm, how high, how rough, how much it mirrors
  skin: { size: 11, high: 0.05, rough: 0.5, shiny: 0.25, kind: 0 },
  scales: { size: 15, high: 0.55, rough: 0.42, shiny: 0.5, kind: 1 },
  wrinkled: { size: 8, high: 0.16, rough: 0.7, shiny: 0.16, kind: 2 },
  wet: { size: 30, high: 0.02, rough: 0.16, shiny: 1, kind: 0 },
  smooth: { size: 1, high: 0, rough: 0.2, shiny: 0.9, kind: 0 },
  cloth: { size: 70, high: 0.05, rough: 0.9, shiny: 0.06, kind: 0 },
  metal: { size: 1, high: 0, rough: 0.12, shiny: 1.6, kind: 3 },
};
// `bend` is for a trunk: it is sculpted straight down, and bows to the front (x) and to the side (y).
export function hideMaterial(light, kind, mouth, bend = null) {
  const { size, high, rough, shiny, kind: what } = HIDES[kind] ?? HIDES.skin;
  return new ShaderMaterial({
    uniforms: { ...light, ...mouth, turned: { value: new Matrix3() }, grown: { value: 1 }, ...(bend ? { bend } : {}) },
    vertexShader: `${START}
      uniform float grown; varying vec3 vAt; ${bend ? 'uniform vec3 bend;' : ''}
      void main() {${PLACE}
        vec3 p = spot;
        ${
          bend
            ? `float s = max(0.0, -p.y), c = bend.x * s, k = max(abs(bend.x), 0.001) * (bend.x < 0.0 ? -1.0 : 1.0);
        if (p.y < 0.0) {
          float cs = cos(c), sn = sin(c);
          p = vec3(p.x + bend.y * s * s * 0.5, -sn / k + p.z * sn, (1.0 - cs) / k + p.z * cs);
          vec3 m = vec3(way.x, way.y * cs + way.z * sn, way.z * cs - way.y * sn);
          vNormal = normalize(mat3(modelMatrix) * m);
        }`
            : ''
        }
        vec4 world = modelMatrix * vec4(p, 1.0);
        vAt = world.xyz / grown; vSee = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `${LIGHT}${HASH}
      varying vec3 vSpot; varying vec3 vOwn; varying vec3 vNormal; varying vec3 vSee; varying vec3 vTint; varying float vDeep; varying vec3 vAt; uniform mat3 turned;
      // x: how near the middle of a scale, y: which scale
      vec2 scale(vec3 p) {
        vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 g = vec3(float(x), float(y), float(z)), c = i + g;
          float d = length(g + 0.5 + (vec3(hash(c), hash(c + 3.3), hash(c + 8.1)) - 0.5) * 0.7 - f);
          if (d < a) { b = a; a = d; id = hash(c + 1.7); } else if (d < b) b = d;
        }
        return vec2(smoothstep(0.0, 0.32, b - a), id);
      }
      float bump(vec3 p) {
        ${what === 1 ? 'return scale(p).x;' : what === 2 ? 'float a = cloud(p * vec3(0.9, 2.6, 0.9) + cloud(p * 0.7) * 2.0); return (1.0 - abs(a * 2.0 - 1.0)) * 0.75 + cloud(p * 3.1) * 0.25;' : 'return cloud(p);'}
      }
      // A bright room with a window on each side, blurred as much as the surface is rough.
      vec3 room(vec3 r, float blur) {
        vec3 c = around(r) * 0.75;
        c += sun * smoothstep(0.86 - blur, 0.93 + blur * 0.6, dot(r, sunWay)) * 1.1;
        c += sky * smoothstep(0.8 - blur, 0.9 + blur * 0.6, dot(r, normalize(vec3(0.8, 0.45, 0.4)))) * 0.9;
        c += sky * smoothstep(0.1 + blur * 0.4, 0.0, abs(r.y - 0.12)) * 0.25;
        return c;
      }
      void main() {
        vec3 n = normalize(vNormal), see = normalize(vSee), base = vTint;
        ${
          high
            ? `vec3 q = vSpot * ${size.toFixed(1)};
        float h = bump(q);
        float far = smoothstep(0.9, 0.2, length(fwidth(q)));
        ${
          what === 1
            ? `vec3 dx = dFdx(vAt), dy = dFdy(vAt), r1 = cross(dy, n), r2 = cross(n, dx);
        float det = dot(dx, r1);
        vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
        n = normalize(abs(det) * n - ${(high * 0.5).toFixed(3)} * far * g);`
            : `vec3 own = normalize(vOwn), g = vec3(bump(q + vec3(0.12, 0.0, 0.0)), bump(q + vec3(0.0, 0.12, 0.0)), bump(q + vec3(0.0, 0.0, 0.12))) - h;
        g -= own * dot(g, own);
        n = normalize(n - turned * g * ${(high * 5).toFixed(3)} * far);`
        }
        base *= mix(1.0, ${what === 1 ? '0.6 + 0.42 * h + 0.16 * (scale(q).y - 0.5)' : '0.88 + 0.24 * h'}, far);`
            : ''
        }
        float deep = mix(0.18, 1.0, vDeep), soft = clamp((dot(n, sunWay) + 0.25) / 1.25, 0.0, 1.0);
        float edge = pow(1.0 - clamp(dot(n, see), 0.0, 1.0), 4.0);
        vec3 half1 = normalize(sunWay + see), mirror = reflect(-see, n);
        ${
          what === 3
            ? `vec3 lit = base * room(mirror, ${rough.toFixed(2)}) * 1.5 * mix(0.45, 1.0, vDeep) + base * soft * sun * 0.25;
        lit += sun * pow(max(dot(n, half1), 0.0), 90.0) * 0.8;`
            : `vec3 lit = base * (sun * soft * soft * 1.15 * deep + around(n) * deep);
        lit += room(mirror, ${rough.toFixed(2)}) * ${(shiny * 0.5).toFixed(3)} * (0.05 + 0.95 * edge) * deep;
        lit += sun * pow(max(dot(n, half1), 0.0), ${(2 / (rough * rough * rough * rough + 0.004)).toFixed(1)}) * ${(shiny * 0.45).toFixed(3)} * deep;`
        }
        lit += rim * (base + 0.05) * edge * 0.5 * deep;
        gl_FragColor = vec4(calm(lit), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// An eye: white, a coloured ring with fine lines, a black middle that opens, and a wet coat with a window in it.
export function eyeMaterial(light, { iris = ['#8a5a2a', '#3d2210'], white = '#fdf8f0', slit = 0, big = 0.84, glow = 0 } = {}) {
  return new ShaderMaterial({
    uniforms: {
      ...light,
      one: { value: new Color(iris[0]) },
      two: { value: new Color(iris[1]) },
      white: { value: new Color(white) },
      wide: { value: 0.5 },
    },
    vertexShader: `varying vec3 vSpot; varying vec3 vNormal; varying vec3 vSee;
      void main() {
        vSpot = normalize(position); vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 world = modelMatrix * vec4(position, 1.0); vSee = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `${LIGHT}${HASH}
      uniform vec3 one; uniform vec3 two; uniform vec3 white; uniform float wide;
      varying vec3 vSpot; varying vec3 vNormal; varying vec3 vSee;
      void main() {
        vec3 n = normalize(vNormal), see = normalize(vSee);
        float r = length(vSpot.xy) / ${big.toFixed(3)}, a = atan(vSpot.y, vSpot.x);
        if (vSpot.z < 0.0) r = 9.0;
        vec2 hole = vec2(vSpot.x * ${(1 + slit * 2.6).toFixed(2)}, vSpot.y * ${(1 - slit * 0.35).toFixed(2)}) / ${big.toFixed(3)};
        float line = cloud(vec3(cos(a) * 15.0, sin(a) * 15.0, r * 1.6)) * 0.6 + cloud(vec3(cos(a) * 34.0, sin(a) * 34.0, r * 2.0)) * 0.4;
        vec3 ring = mix(one * 1.25, two, smoothstep(0.35, 1.0, r + (line - 0.5) * 0.5));
        ring *= 0.72 + 0.6 * line;
        ring *= 1.0 + 0.5 * smoothstep(0.3, -0.8, vSpot.y / ${big.toFixed(3)}); // light gathers at the bottom
        ring *= mix(0.25, 1.0, smoothstep(1.0, 0.84, r));
        float w = fwidth(r) + 0.01, pupil = length(hole), p = mix(0.4, 0.62, wide);
        vec3 c = mix(white * (0.94 - 0.14 * smoothstep(1.0, 1.7, r)), ring, smoothstep(1.0 + w, 1.0 - w, r));
        c = mix(c, vec3(0.006, 0.005, 0.008), smoothstep(p + w, p - w - 0.03, pupil));
        float top = smoothstep(0.95, 0.15, vSpot.y); // the lid throws a shadow
        vec3 lit = c * (sun * (0.35 + 0.65 * clamp(dot(n, sunWay), 0.0, 1.0)) + around(n)) * mix(0.42, 1.0, top) * 0.92 + c * ${glow.toFixed(2)};
        vec3 m = reflect(-see, n);
        float pane = smoothstep(0.055, 0.03, max(abs(m.x + 0.42) - 0.11, abs(m.y - 0.5) - 0.13));
        float dot2 = smoothstep(0.12, 0.07, length(m.xy - vec2(0.36, -0.34)));
        lit += (sun + sky) * (pane * 0.85 + dot2 * 0.28);
        lit += sky * pow(1.0 - clamp(dot(n, see), 0.0, 1.0), 4.0) * 0.5;
        gl_FragColor = vec4(calm(lit), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// Clear glass: only its edge and the window in it can be seen.
export const glassMaterial = (light, { colour = '#bfe4ff' } = {}) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...light, colour: { value: new Color(colour) } },
    vertexShader: `varying vec3 vNormal; varying vec3 vSee;
      void main() {
        vNormal = normalize(mat3(modelMatrix) * normal); vec4 world = modelMatrix * vec4(position, 1.0);
        vSee = normalize(cameraPosition - world.xyz); gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `${LIGHT} uniform vec3 colour; varying vec3 vNormal; varying vec3 vSee;
      void main() {
        vec3 n = normalize(vNormal), see = normalize(vSee), m = reflect(-see, n);
        float edge = pow(1.0 - clamp(abs(dot(n, see)), 0.0, 1.0), 2.6);
        float pane = smoothstep(0.05, 0.0, abs(length(m.xy - vec2(-0.5, 0.42)) - 0.24) - 0.05) * step(m.x + m.y * 0.4, -0.3);
        float band = smoothstep(0.02, 0.0, abs(m.x * 0.8 + m.y * 0.6 - 0.72) - 0.03);
        gl_FragColor = vec4(colour * edge * 0.75 + (sun + sky) * (pane * 0.34 + band * 0.1), 1.0);
        #include <colorspace_fragment>
      }`,
  });
// The face of a robot: lights that do what he does.
export const screenMaterial = () =>
  new ShaderMaterial({
    uniforms: {
      mouth: { value: 0 },
      smile: { value: 0 },
      shut: { value: 0 },
      brow: { value: 0 },
      time: { value: 0 },
      look: { value: new Vector2() },
      colour: { value: new Color('#38e8ff') },
    },
    vertexShader:
      'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float mouth; uniform float smile; uniform float shut; uniform float brow; uniform float time; uniform vec2 look; uniform vec3 colour; varying vec2 vAt;
      float pill(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      void main() {
        vec2 p = vec2(vAt.x * 1.28, vAt.y);
        float tall = mix(0.24 + brow * 0.1, 0.03, shut);
        vec2 e = vec2(abs(p.x - look.x * 0.12) - 0.46, p.y - 0.24 - look.y * 0.08);
        float eye = pill(e, vec2(0.17 + brow * 0.02, tall), min(0.15, tall));
        // A smile pushes the eyes up from below.
        eye = max(eye, -(length(e - vec2(0.0, -0.44 + smile * 0.14)) - 0.3 * step(0.2, smile)));
        float bend = (0.1 + smile * 0.28) * (p.x * p.x * 2.2 - 0.3);
        float line = pill(vec2(p.x, p.y + 0.45 - bend), vec2(0.34 + smile * 0.1, 0.045), 0.045);
        float open1 = pill(vec2(p.x, p.y + 0.46), vec2(0.2 + smile * 0.14, 0.05 + mouth * 0.24), 0.05 + mouth * 0.16);
        float m = mix(line, open1, smoothstep(0.08, 0.2, mouth)), d = min(eye, m);
        float w = fwidth(d) + 0.004, on = smoothstep(w, -w, d), glow = exp(-max(d, 0.0) * 9.0) * 0.5;
        float rows = 0.82 + 0.18 * step(0.3, fract(vAt.y * 34.0));
        vec3 c = vec3(0.012, 0.02, 0.045) + colour * (on * rows * 1.15 + glow * 0.55);
        c += vec3(0.1, 0.14, 0.2) * smoothstep(0.02, 0.0, abs(vAt.x * 0.6 + vAt.y * 0.8 - 0.55) - 0.09) * 0.5; // the window in the glass
        gl_FragColor = vec4(min(c, 1.0), 1.0);
        #include <colorspace_fragment>
      }`,
  });
export const lampMaterial = () =>
  new ShaderMaterial({
    uniforms: { on: { value: 0.4 } },
    vertexShader:
      'varying vec3 vNormal; void main() { vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float on; varying vec3 vNormal;
      void main() {
        float f = clamp(normalize(vNormal).z, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(0.5, 0.02, 0.02), vec3(1.0, 0.45, 0.2), on * f) + pow(f, 12.0) * on, 1.0);
        #include <colorspace_fragment>
      }`,
  });
