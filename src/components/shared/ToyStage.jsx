import { useLayoutEffect, useRef } from 'react';
import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, WebGLRenderer } from 'three';

import { sharpness } from './graphics.js';
// One renderer per game. Draw on demand, including after a resize or a context restore.
export default function ToyStage({ name, model, state, label, turnable = false }) {
  const ref = useRef(null),
    view = useRef(null),
    angle = useRef(0);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) return;
    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
    } catch {
      return;
    }
    const scene = new Scene(),
      camera = new PerspectiveCamera(32, 1, 0.1, 90);
    const key = new DirectionalLight(0xfff5ed, 2.35),
      rim = new DirectionalLight(0x87faff, 3.4);
    key.position.set(-4, 6, 5);
    rim.position.set(3, 4, -3);
    scene.add(key, rim, new HemisphereLight(0xfffaff, 0xbaa8fe, 1.65));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame, current, start, drag, factory, snapshot;
    function draw() {
      cancelAnimationFrame(frame);
      if (!current || context.isContextLost()) return;
      const t = performance.now() - start;
      current.group.rotation.y = angle.current;
      const animate = current.pose(t, reduced.matches, camera.aspect, snapshot);
      renderer.render(scene, camera);
      canvas.dataset.angle = String(Math.round((angle.current * 180) / Math.PI));
      canvas.dataset.ready = 'true';
      if (animate && !reduced.matches) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h || !current) return;
      const ratio = Math.min(Math.max(1.25, sharpness(2)), 1440 / Math.max(w, h));
      renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
      camera.aspect = w / h;
      const extent = Math.max(current.height, current.width / camera.aspect);
      camera.position.set(0, 0, extent / (2 * Math.tan((camera.fov * Math.PI) / 360)));
      camera.updateProjectionMatrix();
      draw();
    }
    function release() {
      if (!current) return;
      scene.remove(current.root);
      const resources = new Set();
      current.root.traverse((m) => {
        if (!m.isMesh) return;
        resources.add(m.geometry);
        resources.add(m.material);
        if (m.material.map) resources.add(m.material.map);
      });
      resources.forEach((r) => r.dispose());
      current = null;
    }
    view.current = (build, data) => {
      snapshot = data;
      if (factory !== build) {
        release();
        current = build();
        factory = build;
        scene.add(current.root);
      }
      start = performance.now();
      resize();
    };
    function lost(e) {
      e.preventDefault();
      cancelAnimationFrame(frame);
      delete canvas.dataset.ready;
    }
    function down(e) {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, angle: angle.current };
    }
    function move(e) {
      if (drag && canvas.hasPointerCapture(e.pointerId)) {
        angle.current = drag.angle + ((e.clientX - drag.x) * Math.PI * 2) / canvas.clientWidth;
        draw();
      }
    }
    function turn(e) {
      if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
        e.preventDefault();
        angle.current =
          e.key === 'Home' ? 0 : angle.current + ((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 6;
        draw();
      }
    }
    const events = {
      webglcontextlost: lost,
      webglcontextrestored: resize,
      ...(turnable ? { pointerdown: down, pointermove: move, keydown: turn } : {}),
    };
    Object.entries(events).forEach(([type, fn]) => canvas.addEventListener(type, fn));
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    reduced.addEventListener('change', draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change', draw);
      Object.entries(events).forEach(([type, fn]) => canvas.removeEventListener(type, fn));
      view.current = null;
      delete canvas.dataset.ready;
      release();
      renderer.dispose();
    };
  }, [turnable]);
  useLayoutEffect(() => {
    view.current?.(model, state);
  }, [model, state, turnable]);
  return (
    <canvas
      ref={ref}
      data-scene={name}
      role="img"
      aria-label={label}
      tabIndex={turnable ? 0 : undefined}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        touchAction: turnable ? 'pan-y' : 'auto',
      }}
    />
  );
}
