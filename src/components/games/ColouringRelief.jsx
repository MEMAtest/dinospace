import { useEffect, useRef, useState } from 'react';
import ColouringPicture from './ColouringPicture.jsx';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PAPER_HEIGHT, PAPER_WIDTH } from '../../data/creativeCanvasState.js';
import { drawMarks, drawStamps, makeInkSurface } from './creativeInk.js';

const control = 'inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-indigo-950 disabled:opacity-40';

const artworkTexture = async (markup, picture, sheet) => {
  const blob = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  try {
    const illustration = new Image();
    illustration.src = blob;
    await illustration.decode();
    const artwork = document.createElement('canvas');
    artwork.width = PAPER_WIDTH;
    artwork.height = PAPER_HEIGHT;
    const context = artwork.getContext('2d');
    const surface = makeInkSurface(PAPER_WIDTH, PAPER_HEIGHT, 1, picture);
    context.drawImage(illustration, 0, 0);
    drawStamps(context, surface, sheet.stamps);
    // Erasers only cut into the transparent ink layer. The outline and
    // decorations beneath it remain visible on the relief.
    const ink = document.createElement('canvas');
    ink.width = artwork.width;
    ink.height = artwork.height;
    drawMarks(ink.getContext('2d'), surface, sheet.strokes);
    context.drawImage(ink, 0, 0);
    const texture = new THREE.CanvasTexture(artwork);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } finally {
    URL.revokeObjectURL(blob);
  }
};

const buildRelief = (picture, resources) => {
  const paths = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${picture.regions.map(({ d }) => `<path d="${d}"/>`).join('')}</svg>`).paths;
  const top = new THREE.MeshStandardMaterial({ roughness: .68, bumpScale: .036 });
  resources.push(top);
  const model = new THREE.Group();
  paths.forEach((path, index) => {
    const shapes = path.toShapes();
    if (!shapes.length) return;
    const geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.29, bevelEnabled: false, curveSegments: 14 });
    const vertices = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < vertices.count; i += 1) {
      uv.setXY(i, vertices.getX(i) / PAPER_WIDTH, 1 - vertices.getY(i) / PAPER_HEIGHT);
    }
    const side = new THREE.MeshStandardMaterial({ roughness: .64 });
    const mesh = new THREE.Mesh(geometry, [top, side]);
    mesh.position.set(-PAPER_WIDTH / 2, -PAPER_HEIGHT / 2, index * 0.045);
    mesh.userData.region = picture.regions[index].id;
    model.add(mesh);
    resources.push(geometry, side);
  });
  model.scale.set(0.01, -0.01, 1);
  const bounds = new THREE.Box3().setFromObject(model);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  return { model, top, size: bounds.getSize(new THREE.Vector3()) };
};

export default function ColouringRelief({ picture, sheet, colour, onPaint, swatches = [], names = [], onColour }) {
  const host = useRef(null);
  const source = useRef(null);
  const handles = useRef(null);
  const paint = useRef(onPaint);
  const [status, setStatus] = useState('loading');
  useEffect(() => { paint.current = onPaint; }, [onPaint]);

  // Build once per picture. Painting and undo swap the artwork in place
  // without moving the camera, changing zoom or allocating a WebGL context.
  useEffect(() => {
    const target = host.current;
    const resources = [];
    const events = new AbortController();
    let renderer, controls, observer, texture;
    const dispose = () => {
      handles.current = null;
      events.abort();
      observer?.disconnect();
      controls?.dispose();
      texture?.dispose();
      resources.forEach(resource => resource.dispose());
      renderer?.dispose();
      renderer?.domElement.remove();
    };
    try {
      const { model, top, size } = buildRelief(picture, resources);
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      const canvas = renderer.domElement;
      target.appendChild(canvas);
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.addEventListener('webglcontextlost', () => setStatus('unavailable'), { signal: events.signal });
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, .1, 150);
      const pivot = new THREE.Group();
      pivot.rotation.set(-.1, .22, 0);
      pivot.add(model);
      scene.add(pivot);
      scene.add(new THREE.HemisphereLight('#ffffff', '#a1b0d1', 1.65));
      const sun = new THREE.DirectionalLight('#fff0df', 1.65);
      sun.position.set(-4, 6, 8);
      scene.add(sun);
      controls = new OrbitControls(camera, canvas);
      controls.enablePan = false;
      const render = () => renderer.render(scene, camera);
      const fit = () => {
        const { width, height } = target.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2000000/(width*height))));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const distance = Math.max(size.y, size.x / camera.aspect) * .54 / Math.tan(Math.PI / 10) + size.z + .45;
        camera.position.set(0, 0, distance);
        controls.minDistance = distance * .65;
        controls.maxDistance = distance * 1.65;
        controls.update();
        controls.saveState();
        render();
      };
      observer = new ResizeObserver(fit);
      observer.observe(target);
      controls.addEventListener('change', render);
      // Reject drags and pinches even if the finger comes back to its start.
      const ray = new THREE.Raycaster();
      // Front and back share the same composite artwork. On the back a
      // broader piece may be nearest, but its picture still shows the
      // smaller markings painted last. Pick the region the child can see.
      const projected = picture.regions.map(({ id, d }) => ({ id, path: new Path2D(d) })).reverse();
      const hitTest = document.createElement('canvas').getContext('2d');
      let tap;
      const listen = (type, fn) => canvas.addEventListener(type, fn, { signal: events.signal });
      listen('pointerdown', event => {
        tap = event.isPrimary && event.button === 0
          ? { id:event.pointerId, x:event.clientX, y:event.clientY } : null;
      });
      const moved = e => Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 6;
      listen('pointermove', e => { if (tap && moved(e)) tap = null; });
      listen('pointercancel', () => { tap = null; });
      listen('pointerup', e => {
        const hit = tap && tap.id === e.pointerId && !moved(e);
        tap = null;
        if (!hit || !texture) return;
        const r = canvas.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(
          2 * (e.clientX - r.left) / r.width - 1,
          1 - 2 * (e.clientY - r.top) / r.height
        ), camera);
        const [match] = ray.intersectObjects(model.children, false);
        if (!match) return;
        if (match.face.materialIndex === 0 && hitTest) {
          const x = match.uv.x * PAPER_WIDTH, y = (1 - match.uv.y) * PAPER_HEIGHT;
          const region = projected.find(({ path }) => hitTest.isPointInPath(path, x, y));
          if (region) { paint.current?.(region.id); return; }
        }
        paint.current?.(match.object.userData.region);
      });
      handles.current = {
        apply: (next, colours) => {
          texture?.dispose();
          texture = next;
          top.map = top.bumpMap = texture;
          top.needsUpdate = true;
          for (const mesh of model.children) {
            mesh.material[1].color.set(colours[mesh.userData.region] || '#b8c4d8');
          }
          render();
        },
        rotate: direction => {
          if (!direction) {
            pivot.rotation.set(-.1, .22, 0);
            controls.reset();
          } else pivot.rotation.y += direction * Math.PI / 6;
          render();
        }
      };
      fit();
    } catch {
      dispose();
      setStatus('unavailable');
      return;
    }
    return dispose;
  }, [picture]);

  useEffect(() => {
    if (!handles.current) return;
    let active = true;
    const svg = source.current.querySelector('svg').cloneNode(true);
    svg.setAttribute('width', PAPER_WIDTH);
    svg.setAttribute('height', PAPER_HEIGHT);
    svg.removeAttribute('class');
    artworkTexture(new XMLSerializer().serializeToString(svg), picture, sheet).then(next => {
      if (!active || !handles.current) { next.dispose(); return; }
      handles.current.apply(next, sheet.colours);
      setStatus('ready');
    }).catch(() => { if (active) setStatus('unavailable'); });
    return () => { active = false; };
  }, [picture, sheet]);

  const rotate = direction => handles.current?.rotate(direction);
  const ready = status === 'ready';
  return <section className="flex min-h-[220px] flex-1 flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white" aria-label={picture.label+' 3D preview'}>
    <div hidden ref={source}><ColouringPicture picture={picture} colours={sheet.colours} textures={sheet.textures}/></div>
    <p className="py-1 text-center text-sm font-bold text-indigo-950">Tap to paint. Drag to turn.</p>
    <div ref={host} data-relief-frame data-relief-state={status}
      tabIndex={ready ? 0 : -1} role="group" aria-label="3D artwork. Arrow keys turn. Home resets the view."
      onKeyDown={e => {
        if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return;
        e.preventDefault();
        rotate(e.key === 'Home' ? 0 : e.key === 'ArrowLeft' ? -1 : 1);
      }}
      className="relative min-h-24 flex-1 overflow-hidden focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-indigo-600"
      style={{background:'radial-gradient(ellipse at 50% 90%, #a3a6e3, transparent 36%), linear-gradient(#a9e2ff,#edfaff 64%,#cbc5ff)'}}>
      {!ready && <p className="relative z-10 p-5 text-center font-bold text-indigo-950" role="status">
        {status === 'loading' ? 'Building your 3D preview…' : '3D is unavailable on this browser. Use Back to colouring to continue.'}
      </p>}
    </div>
    {ready && <>
      <div role="group" aria-label="Paint colours" className="flex justify-center overflow-x-auto px-1 py-1">
        {swatches.map((swatch, i) => <button key={swatch} type="button" className="grid h-11 flex-1 place-items-center"
          style={{minWidth:32,maxWidth:62}} aria-label={names[i] ? names[i]+' paint' : 'Paint '+swatch} aria-pressed={colour===swatch} onClick={()=>onColour(swatch)}>
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full border-2 border-white font-black shadow-md"
            style={{backgroundColor:swatch,outline:colour===swatch?'3px solid #3c3081':'1px solid #cdcde7',color:'white',textShadow:'0 1px 3px black'}}>
            {colour===swatch && '✓'}
          </span>
        </button>)}
      </div>
      <div className="flex justify-center gap-1 pb-1">
        <button className={control} type="button" onClick={() => rotate(-1)}><ChevronLeft size={17}/> Turn left</button>
        <button className={control} type="button" onClick={() => rotate(0)} aria-label="Reset view"><RotateCcw size={18}/></button>
        <button className={control} type="button" onClick={() => rotate(1)}>Turn right <ChevronRight size={17}/></button>
      </div>
    </>}
  </section>;
}
