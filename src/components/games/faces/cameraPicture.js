// The picture of the camera: lifted when the room is dark, and pulled into a funny shape when he asks for it.
import { LinearFilter, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector4 } from 'three';

const LUMPS = 8;
export function cameraPicture(keep) {
  const frame = keep(new Texture());
  frame.colorSpace = SRGBColorSpace;
  frame.minFilter = frame.magFilter = LinearFilter;
  frame.generateMipmaps = false;
  const uniforms = {
    frame: { value: frame },
    from: { value: new Vector2() },
    part: { value: new Vector2(1, 1) },
    dot1: { value: new Vector2(1 / 640, 1 / 480) },
    wide: { value: 4 / 3 },
    lift: { value: 1 },
    lumps: { value: Array.from({ length: LUMPS }, () => new Vector4(0, 0, 1, 0)) },
  };
  const wall = new Mesh(
    keep(new PlaneGeometry(2, 2)),
    keep(
      new ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms,
        vertexShader: 'varying vec2 vFrame; void main() { vFrame = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
        fragmentShader: `
          uniform sampler2D frame; uniform vec2 from; uniform vec2 part; uniform vec2 dot1; uniform float wide; uniform float lift;
          uniform vec4 lumps[${LUMPS}]; varying vec2 vFrame;
          vec3 ink(vec3 c) { return pow(max(c, 0.0), vec3(0.4545)); }
          void main() {
            vec2 p = from + vFrame * part;
            // A lump is [x, y, how far it reaches, how strong]. Above nothing it blows up, below nothing it shrinks.
            for (int i = 0; i < ${LUMPS}; i++) {
              vec4 l = lumps[i];
              if (l.w == 0.0) continue;
              vec2 off = (p - l.xy) * vec2(wide, 1.0);
              float d = length(off) / l.z;
              if (d < 1.0) { float t = 1.0 - d * d; p = l.xy + (p - l.xy) * (1.0 - l.w * t * t); }
            }
            vec3 c = ink(texture2D(frame, p).rgb);
            if (lift > 1.25) {
              // A dark picture is full of specks: what is like its neighbours takes their middle, and edges stay sharp.
              vec3 sum = c; float all = 1.0;
              for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
                if (x == 0 && y == 0) continue;
                vec3 n = ink(texture2D(frame, p + vec2(float(x), float(y)) * dot1 * 1.6).rgb);
                vec3 d = n - c;
                float w = exp(-dot(d, d) * 140.0);
                sum += n * w; all += w;
              }
              c = mix(c, sum / all, smoothstep(1.25, 2.2, lift));
            }
            // Dark places come up a lot, bright ones hardly at all. Colours are kept from getting garish.
            float m = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = c * lift / (1.0 + m * (lift - 1.0));
            float after = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(vec3(after), c, mix(1.0, 0.9, smoothstep(2.5, 5.0, lift)));
            // Lifting makes a picture flat: some of the depth is put back.
            vec3 s = clamp(c, 0.0, 1.0);
            c = mix(c, s * s * (3.0 - 2.0 * s), 0.45 * smoothstep(1.15, 2.4, lift));
            gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(2.2)), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    ),
  );
  wall.frustumCulled = false;
  return {
    wall,
    frame,
    uniforms,
    show(picture, fw, fh) {
      frame.image = picture;
      frame.needsUpdate = true;
      uniforms.dot1.value.set(1 / fw, 1 / fh);
      uniforms.wide.value = fw / fh;
    },
    // `list` is [[x, y, reach, strong]], in parts of the picture, y from the top.
    pull(list) {
      uniforms.lumps.value.forEach((lump, i) => {
        const one = list[i];
        if (one) lump.set(one[0], 1 - one[1], Math.max(0.001, one[2]), one[3]);
        else lump.w = 0;
      });
    },
  };
}
// Which lumps make which funny face. `marks` are the points of his face, `open` is how far his mouth is open.
export function lumpsOf(shape, marks, wide, t, open) {
  const mid = (a, b) => [(marks[a].x + marks[b].x) / 2, (marks[a].y + marks[b].y) / 2],
    far = Math.hypot((marks[234].x - marks[454].x) * wide, marks[234].y - marks[454].y), // ear to ear
    [nx, ny] = [marks[1].x, marks[1].y],
    [mx, my] = mid(13, 14);
  switch (shape) {
    case 'eyes':
      return [mid(159, 145), mid(386, 374)].map(([x, y]) => [x, y, far * 0.4, 0.74 * t]);
    case 'mouth':
      return [[mx, my, far * (0.56 + open * 0.14), (0.62 + open * 0.1) * t]];
    case 'balloon':
      return [[nx, ny - far * 0.06, far * 1.25, 0.68 * t]];
    case 'tiny':
      return [[nx, ny, far * 1.4, -0.78 * t]];
    default:
      return [];
  }
}
