import { useLayoutEffect, useRef } from 'react';
import {
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three';

// A single persistent model drives across the accessible DOM board. Only
// render during movement. The illustrated piece remains available without GL.
function buildPip() {
  const scene = new Scene(),
    chassis = new Group(),
    head = new Group();
  scene.add(chassis);
  chassis.add(head);
  const sphere = new SphereGeometry(1, 24, 16);
  const paints = new Map();
  function part(parent, color, x, y, z, w, h, d, glow = false) {
    if (!paints.has(color))
      paints.set(
        color,
        new MeshStandardMaterial({
          color,
          roughness: 0.29,
          metalness: 0.12,
          emissive: glow ? color : 0,
        }),
      );
    const mesh = new Mesh(sphere, paints.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const blue = 0x254bdb,
    tyre = 0x14235a,
    white = 0xf5fbff,
    gold = 0xffae11;
  part(chassis, blue, 0, -0.23, 0, 0.45, 0.26, 0.51);
  part(chassis, white, 0, -0.12, 0.06, 0.43, 0.25, 0.46);
  part(chassis, gold, 0, -0.12, 0.5, 0.1, 0.1, 0.045);
  head.position.y = 0.26;
  part(head, white, 0, 0, 0, 0.49, 0.42, 0.445);
  part(head, blue, 0, 0, 0.165, 0.468, 0.37, 0.34);
  part(head, 0x08123a, 0, 0, 0.206, 0.438, 0.337, 0.323);
  part(head, blue, 0, 0.45, 0, 0.028, 0.135, 0.028);
  part(head, gold, 0, 0.59, 0, 0.088, 0.088, 0.088, true);
  const wheels = [];
  for (const sign of [-1, 1]) {
    part(head, gold, 0.47 * sign, 0, 0, 0.085, 0.143, 0.15);
    part(head, 0x23edff, 0.17 * sign, 0.045, 0.5, 0.047, 0.078, 0.026, true);
    for (const axle of [-0.25, 0.25]) {
      const wheel = new Group();
      wheel.position.set(sign * 0.38, -0.3, axle);
      wheels.push(wheel);
      chassis.add(wheel);
      part(wheel, tyre, 0, 0, 0, 0.146, 0.21, 0.21);
      part(wheel, gold, sign * 0.125, 0, 0, 0.04, 0.144, 0.144);
      part(wheel, blue, sign * 0.16, 0, 0, 0.024, 0.074, 0.074);
      part(wheel, white, sign * 0.16, 0.093, 0, 0.018, 0.024, 0.024);
    }
  }
  for (let i = -3; i <= 3; i++)
    part(head, 0x38f6ff, i * 0.029, -0.113 + i * i * 0.004, 0.508, 0.022, 0.019, 0.02, true);
  const light = new DirectionalLight(white, 2.7);
  light.position.set(-2, 4, 3);
  scene.add(light, new AmbientLight(white, 1.75));
  return {
    scene,
    chassis,
    head,
    wheels,
    dispose() {
      sphere.dispose();
      paints.forEach((p) => p.dispose());
    },
  };
}

export default function PipRover({ pos, facing, bounce, won, rewind }) {
  const canvas = useRef(null),
    animator = useRef(null);
  useLayoutEffect(() => {
    const el = canvas.current,
      board = el.parentElement;
    let renderer;
    try {
      const gl = el.getContext('webgl2', { alpha: true, antialias: true });
      if (!gl) return;
      renderer = new WebGLRenderer({ canvas: el, context: gl, alpha: true, antialias: true });
    } catch {
      // Some devices expose a context but cannot initialise the renderer.
      return;
    }
    renderer.setSize(256, 256, false);
    const camera = new OrthographicCamera(-0.89, 0.89, 0.89, -0.89, 0.1, 30);
    camera.position.set(0, 3.6, 7);
    camera.lookAt(0, 0.08, 0);
    const robot = buildPip();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame,
      point,
      last,
      angle = 0;
    function show(x, y, yaw, hop, roll, celebrate) {
      point = { x, y };
      angle = yaw;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      robot.chassis.rotation.y = yaw;
      robot.chassis.position.y = hop;
      robot.head.rotation.y = Math.sin(yaw) * -0.45;
      robot.head.rotation.z = celebrate;
      robot.wheels.forEach((w) => (w.rotation.x += roll));
      renderer.render(robot.scene, camera);
      board.dataset.rendered = 'true';
    }
    function go(target, snap = false) {
      cancelAnimationFrame(frame);
      const cell = board.querySelector('[data-cell="' + target.pos + '"]');
      const x = cell.offsetLeft + cell.offsetWidth / 2,
        y = cell.offsetTop + cell.offsetHeight / 2;
      const yaw = ((2 - target.facing) * Math.PI) / 2;
      const bump = target.bounce && target.bounce !== last?.bounce;
      const dance = target.won && !last?.won;
      last = target;
      if (!point || snap || reduced.matches || target.rewind) {
        show(x, y, yaw, 0, 0, 0);
        return;
      }
      const from = point,
        startAngle = angle,
        delta = Math.atan2(Math.sin(yaw - angle), Math.cos(yaw - angle));
      const distance = Math.hypot(x - from.x, y - from.y) / cell.offsetWidth;
      const start = performance.now();
      let previous = 0;
      function step(now) {
        const t = Math.min(1, Math.max(0, (now - start) / 275));
        const u = t * t * (3 - 2 * t);
        const tilt = Math.sin(Math.PI * t);
        const spin = dance ? Math.min(1, Math.max(0, (now - start - 275) / 600)) : 1;
        const jump = bump ? 0.18 * tilt : dance ? 0.13 * Math.abs(Math.sin(spin * 2 * Math.PI)) : 0;
        show(
          from.x + (x - from.x) * u,
          from.y + (y - from.y) * u,
          startAngle + delta * Math.min(1, t * 1.8),
          jump,
          (u - previous) * distance * 6,
          dance ? 0.25 * Math.sin(spin * 4 * Math.PI) : bump ? 0.2 * tilt : 0,
        );
        previous = u;
        if (t < 1 || spin < 1) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }
    animator.current = go;
    const resize = new ResizeObserver(() => {
      if (last) go(last, true);
    });
    resize.observe(board);
    const lost = () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      delete board.dataset.rendered;
      animator.current = null;
    };
    el.addEventListener('webglcontextlost', lost);
    return () => {
      resize.disconnect();
      lost();
      el.removeEventListener('webglcontextlost', lost);
      robot.dispose();
      renderer.dispose();
    };
  }, []);
  useLayoutEffect(() => {
    animator.current?.({ pos, facing, bounce, won, rewind });
  }, [pos, facing, bounce, won, rewind]);
  return <canvas ref={canvas} data-pip-3d="" aria-hidden="true" />;
}
