// A slow, careful photograph: many pictures with the light and the lens moved a little, laid over each other.
// So there are soft shadows, dark corners and a soft background, without anything new to install.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BasicShadowMap,
  Color,
  DirectionalLight,
  FloatType,
  HalfFloatType,
  LinearSRGBColorSpace,
  Mesh,
  NoToneMapping,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const halton = (i, b) => {
  let [f, r] = [1, 0];
  for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
};
export function studioCamera() {
  const renderer = new WebGLRenderer({ alpha: true, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  document.body.append(renderer.domElement);
  const flat = new Scene(),
    eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sheet = new Mesh(new PlaneGeometry(2, 2)),
    vertex = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    add = new ShaderMaterial({
      uniforms: { map: { value: null }, part: { value: 1 } },
      vertexShader: vertex,
      fragmentShader:
        'uniform sampler2D map; uniform float part; varying vec2 v; void main(){ gl_FragColor = min(texture2D(map, v), vec4(6.)) * part; }',
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      transparent: true,
      depthTest: false,
    }),
    last = new ShaderMaterial({
      uniforms: { map: { value: null }, toneMappingExposure: { value: 1 }, dark: { value: 0 } },
      vertexShader: vertex,
      toneMapped: true,
      transparent: true,
      fragmentShader: `uniform sampler2D map; uniform float dark; varying vec2 v; void main(){ vec4 c = texture2D(map, v); float a = clamp(c.a, 0., 1.); vec3 p = a > 0.001 ? c.rgb / a : c.rgb;
        vec2 d = (v - .5) * 1.2; p *= 1. - dark * dot(d, d);
        gl_FragColor = vec4(p, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a; }`,
      premultipliedAlpha: true,
    });
  flat.add(sheet);
  // `sun`: { from, wide, colour, much }: the window. `sky`: { colour, much }: light from everywhere above.
  function take(
    scene,
    { w, h, from, to, fov = 24, lens = 0, sharp, many = 260, sun, sky, reach = 6, clear = null, exposure = 1, dark = 0.2 },
  ) {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h);
    const camera = new PerspectiveCamera(fov, w / h, 0.1, 100),
      target = new Vector3(...to),
      place = new Vector3(...from),
      one = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 }),
      all = new WebGLRenderTarget(w, h, { type: FloatType }),
      window1 = new DirectionalLight(),
      above = new DirectionalLight();
    for (const light of [window1, above]) {
      light.castShadow = true;
      light.shadow.mapSize.set(4096, 4096);
      Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 60 });
      light.shadow.bias = -0.0002;
      light.shadow.normalBias = 0.003;
      light.target.position.copy(target);
      scene.add(light, light.target);
    }
    window1.color = new Color(sun.colour);
    above.color = new Color(sky.colour);
    scene.background = clear ? new Color(clear) : null;
    const forward = target.clone().sub(place).normalize(),
      right = new Vector3().crossVectors(forward, new Vector3(0, 1, 0)).normalize(),
      up = new Vector3().crossVectors(right, forward),
      far = sharp ? new Vector3(...sharp).sub(place).dot(forward) : target.distanceTo(place),
      tanY = Math.tan((fov * Math.PI) / 360),
      tanX = (tanY * w) / h;
    renderer.setRenderTarget(all);
    renderer.setClearColor(0, 0);
    renderer.clear();
    for (let i = 1; i <= many; i += 1) {
      const [a, b, c, d, e, f] = [2, 3, 5, 7, 11, 13].map((base) => halton(i, base));
      window1.position
        .set(...sun.from)
        .add(new Vector3((a - 0.5) * sun.wide[0], (b - 0.5) * sun.wide[1], (e - 0.5) * sun.wide[2]));
      window1.intensity = sun.much;
      // Everywhere above, more from the top.
      const z = Math.sqrt(1 - c * 0.93),
        r = Math.sqrt(1 - z * z),
        turn = d * Math.PI * 2;
      above.position
        .set(Math.cos(turn) * r, z, Math.sin(turn) * r)
        .multiplyScalar(14)
        .add(target);
      above.intensity = sky.much;
      // The lens is a small round window; what lies at the sharp distance stays where it is.
      const lr = Math.sqrt(f) * lens,
        lt = halton(i, 17) * Math.PI * 2,
        [ox, oy] = [Math.cos(lt) * lr, Math.sin(lt) * lr],
        [jx, jy] = [(halton(i, 19) - 0.5) / w, (halton(i, 23) - 0.5) / h],
        near = camera.near;
      camera.position.copy(place).addScaledVector(right, ox).addScaledVector(up, oy);
      camera.lookAt(camera.position.clone().add(forward));
      const sx = (-ox / far) * near + jx * 2 * tanX * near,
        sy = (-oy / far) * near + jy * 2 * tanY * near;
      camera.projectionMatrix.makePerspective(
        -tanX * near + sx,
        tanX * near + sx,
        tanY * near + sy,
        -tanY * near + sy,
        near,
        camera.far,
      );
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.toneMapping = NoToneMapping;
      renderer.outputColorSpace = LinearSRGBColorSpace;
      renderer.setRenderTarget(one);
      renderer.setClearColor(clear ?? 0, clear ? 1 : 0);
      renderer.clear();
      renderer.render(scene, camera);
      sheet.material = add;
      add.uniforms.map.value = one.texture;
      add.uniforms.part.value = 1 / many;
      renderer.setRenderTarget(all);
      renderer.autoClear = false;
      renderer.render(flat, eye);
      renderer.autoClear = true;
    }
    renderer.setRenderTarget(null);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0, 0);
    renderer.clear();
    sheet.material = last;
    last.uniforms.map.value = all.texture;
    last.uniforms.dark.value = dark;
    renderer.render(flat, eye);
    scene.remove(window1, window1.target, above, above.target);
    one.dispose();
    all.dispose();
    return renderer.domElement.toDataURL('image/png');
  }
  return { renderer, take };
}
