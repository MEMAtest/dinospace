import { buildTerrain, slope, square } from './pipTerrain.js';
import { useLayoutEffect, useRef } from 'react';
import {
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three';

// Pip and terrain share one scene under the accessible DOM grid. Only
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

export default function PipRover({ map, world, got, pos, facing, bounce, won, rewind }) {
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
    // The same pinhole projection drives the camera and the touch plane.
    // Each cell is one unit wide. The canvas includes half a unit on either side.
    const distance = 18,
      span = 7.22,
      lift = 0.54,
      cosine = Math.sqrt(1 - slope * slope);
    const camera = new PerspectiveCamera((360 / Math.PI) * Math.atan(span / (2 * distance)), 1, 0.1, 40);
    camera.setViewOffset(6, 6, 0, lift, 6, 6);
    camera.position.set(0, distance * slope, distance * cosine);
    camera.lookAt(0, 0, 0);
    const robot = buildPip();
    robot.chassis.scale.setScalar(0.74);
    const terrain = buildTerrain(robot.scene, world, map);
    function size() {
      const px = Math.min(
        1280,
        Math.round(el.clientWidth * Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))),
      );
      renderer.setSize(px, px, false);
      const scale = 6 / span;
      const perspective = -cosine / (slope * distance * Math.max(1, board.clientWidth / 5));
      board.style.setProperty(
        '--projection',
        `translateY(${-lift * 20}%) matrix3d(${scale},0,0,0,0,${scale},0,${perspective},0,0,1,0,0,0,0,1)`,
      );
    }
    size();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame,
      point,
      last,
      angle = 0;
    function show(x, y, yaw, hop, roll, celebrate) {
      point = { x, y };
      angle = yaw;
      robot.chassis.position.set(x, 0.38 + hop, y + 0.13);
      terrain.shadow.position.set(x, 0, y + 0.13);
      terrain.pickup.visible = terrain.gate.visible = !last.got;
      terrain.goal.visible = last.pos !== map.goal;
      robot.chassis.rotation.y = yaw;

      robot.head.rotation.y = Math.sin(yaw) * -0.45;
      robot.head.rotation.z = celebrate;
      robot.wheels.forEach((w) => (w.rotation.x += roll));
      renderer.render(robot.scene, camera);
      board.dataset.rendered = 'true';
    }
    function go(target, snap = false) {
      cancelAnimationFrame(frame);
      const [x, y] = square(target.pos);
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
      const distance = Math.hypot(x - from.x, (y - from.y) * slope);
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
      size();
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
      terrain.dispose();
      robot.dispose();
      renderer.dispose();
    };
  }, [world, map]);
  useLayoutEffect(() => {
    animator.current?.({ got, pos, facing, bounce, won, rewind });
  }, [got, pos, facing, bounce, won, rewind]);
  return <canvas ref={canvas} data-pip-world={world} aria-hidden="true" />;
}
