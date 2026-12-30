import { hoof, leg, paw } from './land.mjs';
import { mix, noise, step } from './sculpt.mjs';

// Animals of Australia, China and the far north.
const near = (x, y, z, p, r) => step(r, r * 0.6, Math.hypot(x - p[0], y - p[1], z - p[2]));
const furry = (deep, fine = 34) => (x, y, z, d) => (Math.abs(d) < 0.05 && y > 0.12 ? (noise(x * fine, y * fine * 0.4, z * fine) - 0.5) * deep : 0);

export const WILDS = {
  // One bear for the panda and the polar bear, big or small.
  bear: {
    coat: 'fur',
    h: 0.018,
    most: 7000,
    make(s, kind) {
      const panda = kind.startsWith('panda'),
        cub = kind.endsWith('cub'),
        w = cub ? 0.8 : 1,
        X = (list) => list.map(([x, ...r]) => [x * w, ...r]);
      s.tube(X([[-0.64, 0.86, 0], [-0.3, 0.92, 0], [0.06, 0.9, 0], [0.42, 0.94, 0]]), [0.29, 0.38, 0.385, 0.31], { wide: 0.94, tag: 'body' });
      s.egg([-0.56 * w, 0.84, 0], [0.66, 0.7, 0.7], { k: 0.12, tag: 'body' });
      s.egg([0, 0.72, 0], [0.96 * w, 0.56, 0.68], { k: 0.14, tag: 'body' });
      s.both((d) => {
        const f = leg(s, `f${d}`, d, X([[0.4, 0.82], [0.36, 0.56], [0.41, 0.32], [0.42, 0.11]]), [0.21, 0.17, 0.14, 0.125], [0.17, 0.22, 0.22], { front: true, by: 0.34, fold: 0.5 }),
          b = leg(s, `b${d}`, d, X([[-0.58, 0.82], [-0.5, 0.56], [-0.64, 0.32], [-0.6, 0.11]]), [0.26, 0.2, 0.145, 0.125], [0.17, 0.22, 0.22], { by: 0.34, fold: 0.5 });
        paw(s, `f${d}`, f[3], 0.27);
        paw(s, `b${d}`, b[3], 0.26);
      });
      const x0 = 0.42 * w,
        big = cub ? 1.12 : 1;
      s.bone('head', [x0 + 0.1, 1.05, 0], { swing: ['y', 0.12, 1.1, 0] });
      const H = (x, y, z = 0) => [x0 + x * big, 1.1 + y * big, z * big];
      if (panda) {
        s.tube([[x0 - 0.06, 0.98, 0], H(0.18, 0.04)], [0.31, 0.29], { bone: 'head', k: 0.12, tag: 'neck', n: 3 });
        s.egg(H(0.34, 0.12), [0.6 * big, 0.58 * big, 0.64 * big], { bone: 'head', k: 0.07, tag: 'head' });
        s.both((d) => s.egg(H(0.38, 0.0, d * 0.2), [0.36 * big, 0.36 * big, 0.28 * big], { bone: 'head', k: 0.08, tag: 'head' }));
        s.egg(H(0.62, 0.01), [0.28 * big, 0.23 * big, 0.27 * big], { bone: 'head', k: 0.06, tag: 'muzzle' });
        s.egg(H(0.755, 0.065), [0.075 * big, 0.07 * big, 0.115 * big], { bone: 'head', k: 0.012, tag: 'nose' });
        s.both((d) => {
          s.eye(H(0.565, 0.15, d * 0.125), 0.036 * big, { iris: '#1d1310', out: 0.55, big: 1.1 });
          s.egg(H(0.24, 0.42, d * 0.225), [0.13 * big, 0.22 * big, 0.21 * big], { bone: 'head', k: 0.03, tag: 'ear' });
          s.egg(H(0.31, 0.42, d * 0.23), [0.07 * big, 0.13 * big, 0.12 * big], { bone: 'head', cut: true, k: 0.02 });
          s.line('head', '#2a2022', [H(0.77, -0.02, 0), H(0.74, -0.06, d * 0.03), H(0.66, -0.055, d * 0.085)], 0.007);
        });
      } else {
        s.tube([[x0 - 0.06, 1.0, 0], H(0.16, 0.06), H(0.36, 0.13)], [0.31, 0.235, 0.2], { bone: 'head', k: 0.12, tag: 'neck', wide: 0.95 });
        s.egg(H(0.44, 0.15), [0.44 * big, 0.38 * big, 0.4 * big], { bone: 'head', k: 0.06, tag: 'head' });
        s.tube([H(0.56, 0.12), H(0.72, 0.075), H(0.84, 0.065)], [0.135 * big, 0.1 * big, 0.082 * big], { bone: 'head', k: 0.06, tag: 'muzzle' });
        s.egg(H(0.915, 0.1), [0.075 * big, 0.07 * big, 0.1 * big], { bone: 'head', k: 0.012, tag: 'nose' });
        s.both((d) => {
          s.eye(H(0.625, 0.195, d * 0.105), 0.03 * big, { iris: '#1d1310', out: 0.55, big: 1.12 });
          s.egg(H(0.34, 0.33, d * 0.155), [0.09 * big, 0.14 * big, 0.14 * big], { bone: 'head', k: 0.03, tag: 'ear' });
          s.egg(H(0.385, 0.335, d * 0.16), [0.05 * big, 0.08 * big, 0.08 * big], { bone: 'head', cut: true, k: 0.015 });
          s.line('head', '#2a2022', [H(0.925, 0.03, 0), H(0.88, 0.005, d * 0.03), H(0.74, 0.01, d * 0.085)], 0.007);
        });
      }
      s.bone('tail', [-0.9 * w, 0.98, 0], { swing: ['x', 0.25, 3, 0] });
      s.egg([-0.92 * w, 0.95, 0], [0.2, 0.17, 0.17], { bone: 'tail', k: 0.06, tag: 'body' });
      s.ripple(furry(0.02, 26));
      s.paint(({ x, y, z, tag, on }) => {
        if (tag === 'nose') return '#1b1719';
        const soft = noise(x * 7, y * 7, z * 7);
        if (!panda) {
          let c = mix('#fffdf6', '#f0e6cf', soft * 0.8);
          if (tag === 'ear') c = mix(c, '#cdbfae', step(0.3, 0.36, x - x0) * 0.7);
          return mix(c, '#e2d3b4', step(0.3, 0.05, y) * 0.5);
        }
        const ink = mix('#1f1d22', '#36333a', soft),
          white = mix('#fffdf8', '#efe8da', soft),
          h = [(x - x0) / big, (y - 1.1) / big, Math.abs(z) / big];
        if (tag === 'ear') return ink;
        if (tag === 'head' || tag === 'muzzle') {
          // Tear-shaped black patches round the eyes.
          const patch = step(1.05, 0.8, Math.hypot((h[1] - 0.125 - (h[2] - 0.125) * -0.55) / 0.115, (h[2] - 0.14) / 0.085)) * step(0.36, 0.46, h[0]);
          return mix(white, ink, patch);
        }
        // A black band over the shoulders, black arms and legs.
        const band = step(0.1, 0.18, x / w) * step(0.56, 0.46, x / w) * (tag === 'neck' ? 0.4 : 1);
        return mix(white, ink, Math.max(band, on('leg'), on('paw')));
      });
    },
  },
  // `mum` has a little one looking out of her pouch.
  roo: {
    coat: 'short',
    h: 0.0155,
    most: 7500,
    make(s, kind) {
      s.tube([[-0.26, 0.6, 0], [-0.14, 0.84, 0], [0.04, 1.16, 0], [0.14, 1.42, 0]], [0.27, 0.31, 0.225, 0.15], { wide: 0.92, tag: 'body' });
      s.egg([0.02, 0.74, 0], [0.5, 0.62, 0.48], { k: 0.12, tag: 'belly' });
      s.both((d) => {
        // The big back legs move together: a kangaroo hops.
        s.bone(`b${d}`, [-0.14, 0.72, d * 0.18], { swing: ['z', 0.34, 7, 0], leg: true });
        s.egg([-0.06, 0.6, d * 0.22], [0.62, 0.6, 0.27], { bone: `b${d}`, k: 0.08, tag: 'leg', turn: [0, 0, 0.5] });
        s.tube([[0.14, 0.44, d * 0.24], [-0.1, 0.28, d * 0.25], [-0.24, 0.11, d * 0.25]], [0.13, 0.085, 0.06], { bone: `b${d}`, k: 0.05, tag: 'leg' });
        s.bone(`b${d}2`, [-0.24, 0.1, d * 0.25], { swing: ['z', 0.3, 7, 0.5], knee: true, up: `b${d}` });
        s.tube([[-0.27, 0.08, d * 0.25], [0.02, 0.06, d * 0.255], [0.34, 0.045, d * 0.26]], [0.066, 0.064, 0.032], { bone: `b${d}2`, k: 0.04, tag: 'foot', n: 8 });
        s.bone(`a${d}`, [0.12, 1.32, d * 0.15], { swing: ['z', 0.14, 2.6, d], arm: d });
        s.tube([[0.1, 1.33, d * 0.15], [0.2, 1.12, d * 0.21], [0.36, 1.06, d * 0.14]], [0.085, 0.055, 0.036], { bone: `a${d}`, k: 0.05, tag: 'arm' });
        for (const q of [-0.03, 0, 0.03]) s.tube([[0.36, 1.06, d * 0.14 + q * 0.5], [0.43, 1.04, d * 0.135 + q], [0.47, 0.995, d * 0.13 + q]], [0.03, 0.02, 0.009], { bone: `a${d}`, k: 0.012, tag: 'hand', n: 4 });
      });
      s.bone('tail', [-0.38, 0.56, 0], { swing: ['y', 0.12, 1.5, 0] });
      s.tube([[-0.24, 0.6, 0], [-0.56, 0.36, 0], [-0.92, 0.13, 0], [-1.36, 0.07, 0]], [0.21, 0.145, 0.09, 0.03], { bone: 'tail', k: 0.1, tag: 'tail', n: 14 });
      s.bone('head', [0.17, 1.52, 0], { swing: ['z', 0.09, 1.6, 0] });
      s.tube([[0.12, 1.4, 0], [0.18, 1.56, 0], [0.24, 1.68, 0]], [0.15, 0.12, 0.13], { bone: 'head', k: 0.07, tag: 'neck' });
      s.egg([0.28, 1.73, 0], [0.32, 0.29, 0.26], { bone: 'head', k: 0.05, tag: 'head' });
      s.tube([[0.34, 1.72, 0], [0.48, 1.655, 0], [0.59, 1.615, 0]], [0.12, 0.088, 0.062], { bone: 'head', wide: 0.9, k: 0.05, tag: 'muzzle' });
      s.egg([0.645, 1.635, 0], [0.05, 0.05, 0.075], { bone: 'head', k: 0.012, tag: 'nose' });
      s.both((d) => {
        s.eye([0.41, 1.77, d * 0.1], 0.036, { iris: '#2b1810', out: 0.55, big: 1.14, lid: '#a9764b' });
        s.egg([0.2, 1.98, d * 0.105], [0.085, 0.36, 0.14], { bone: 'head', k: 0.03, tag: 'ear', turn: [d * 0.26, 0, 0.12] });
        s.egg([0.245, 2.0, d * 0.112], [0.05, 0.25, 0.08], { bone: 'head', cut: true, k: 0.02, turn: [d * 0.26, 0, 0.12] });
        s.line('head', '#4a2c20', [[0.65, 1.585, 0], [0.61, 1.565, d * 0.025], [0.5, 1.6, d * 0.065]], 0.006);
      });
      if (kind === 'mum') {
        s.egg([0.27, 0.72, 0], [0.24, 0.4, 0.42], { k: 0.05, tag: 'belly' });
        s.bone('joey', [0.27, 0.9, 0], { swing: ['y', 0.3, 1.3, 1] });
        s.egg([0.31, 1.0, 0], [0.24, 0.22, 0.21], { bone: 'joey', k: 0.03, tag: 'head' });
        s.tube([[0.36, 0.99, 0], [0.46, 0.955, 0]], [0.08, 0.048], { bone: 'joey', k: 0.03, tag: 'muzzle', n: 3 });
        s.egg([0.5, 0.965, 0], [0.04, 0.036, 0.055], { bone: 'joey', k: 0.008, tag: 'nose' });
        s.both((d) => {
          s.eye([0.39, 1.03, d * 0.08], 0.028, { bone: 'joey', iris: '#2b1810', out: 0.55, big: 1.12 });
          s.egg([0.27, 1.15, d * 0.08], [0.06, 0.2, 0.09], { bone: 'joey', k: 0.02, tag: 'ear', turn: [d * 0.32, 0, 0.1] });
        });
      }
      s.ripple(furry(0.008, 40));
      s.paint(({ x, y, z, tag, n, on }) => {
        if (tag === 'nose') return '#241a1b';
        let c = mix('#b3703f', '#cd8d58', noise(x * 8, y * 8, z * 8));
        const pale = '#f3dcbd';
        c = mix(c, pale, Math.max(on('belly') * step(0, 0.5, n[0]), tag === 'body' || tag === 'neck' ? step(0.35, 0.8, n[0]) * 0.9 : 0, tag === 'muzzle' ? step(1.64, 1.58, y) * step(1.3, 1.31, y) : 0, on('ear') * step(0.3, 0.8, n[0]) * 0.8));
        c = mix(c, '#6d4630', Math.max(on('hand'), on('foot') * 0.7, on('tail') * step(-0.95, -1.25, x)));
        return mix(c, pale, near(x, y, Math.abs(z), [0.41, 1.77, 0.11], 0.06) * 0.7);
      });
    },
  },
  koala: {
    coat: 'fur',
    h: 0.014,
    most: 7500,
    make(s) {
      s.tube([[-0.14, 0.25, 0], [-0.12, 0.48, 0], [-0.02, 0.76, 0]], [0.28, 0.3, 0.21], { tag: 'body' });
      s.bone('head', [0.02, 0.84, 0], { swing: ['z', 0.08, 1.2, 0] });
      s.egg([0.1, 1.02, 0], [0.52, 0.48, 0.54], { bone: 'head', k: 0.07, tag: 'head' });
      s.both((d) => s.egg([0.18, 0.94, d * 0.15], [0.32, 0.3, 0.26], { bone: 'head', k: 0.06, tag: 'head' }));
      s.egg([0.3, 0.92, 0], [0.18, 0.17, 0.24], { bone: 'head', k: 0.05, tag: 'chin' });
      s.egg([0.365, 1.0, 0], [0.12, 0.23, 0.145], { bone: 'head', k: 0.012, tag: 'nose' });
      s.both((d) => {
        s.eye([0.31, 1.07, d * 0.135], 0.034, { iris: '#7a4a1e', pupil: 0.62, out: 0.52, big: 1.14 });
        s.egg([0.02, 1.2, d * 0.29], [0.15, 0.32, 0.32], { bone: 'head', k: 0.04, tag: 'ear' });
        s.egg([0.09, 1.19, d * 0.295], [0.08, 0.2, 0.2], { bone: 'head', k: 0.02, tag: 'fluff' });
        s.line('head', '#4a4046', [[0.395, 0.885, 0], [0.37, 0.86, d * 0.035], [0.31, 0.87, d * 0.085]], 0.006);
        s.bone(`a${d}`, [-0.02, 0.72, d * 0.2], { swing: ['z', 0.1, 1.8, d], arm: d });
        s.tube([[-0.02, 0.7, d * 0.19], [0.1, 0.5, d * 0.29], [0.3, 0.46, d * 0.2]], [0.125, 0.1, 0.075], { bone: `a${d}`, k: 0.06, tag: 'arm' });
        for (const q of [-0.045, 0, 0.045]) s.tube([[0.31, 0.46, d * 0.2 + q * 0.6], [0.38, 0.45, d * 0.19 + q], [0.42, 0.41, d * 0.185 + q]], [0.034, 0.026, 0.01], { bone: `a${d}`, k: 0.014, tag: 'claw', n: 4 });
        s.bone(`l${d}`, [-0.08, 0.2, d * 0.2], { swing: ['z', 0.12, 5, d > 0 ? 0 : 3.1], leg: true });
        s.tube([[-0.1, 0.2, d * 0.18], [0.14, 0.24, d * 0.29], [0.28, 0.1, d * 0.27]], [0.18, 0.13, 0.085], { bone: `l${d}`, k: 0.06, tag: 'arm' });
        s.egg([0.33, 0.06, d * 0.27], [0.25, 0.115, 0.15], { bone: `l${d}`, k: 0.03, tag: 'claw' });
      });
      s.ripple((x, y, z, d) => (Math.abs(d) < 0.06 ? (noise(x * 30, y * 30, z * 30) - 0.5) * (Math.abs(z) > 0.24 && y > 1.02 ? 0.026 : 0.016) : 0));
      s.paint(({ x, y, z, tag, n, on }) => {
        if (tag === 'nose') return mix('#1f1b20', '#3a333a', noise(x * 20, y * 20, z * 20) * 0.5);
        let c = mix('#8d8f9c', '#b4b6c0', noise(x * 9, y * 9, z * 9));
        c = mix(c, '#f4f2ee', Math.max(on('fluff') * step(-0.1, 0.4, n[0]), on('chin') * 0.8, tag === 'body' ? step(0.2, 0.75, n[0]) * step(0.2, 0.12, Math.abs(z)) : 0));
        return mix(c, '#5e5d68', on('claw') * 0.6);
      });
    },
  },
  wombat: {
    coat: 'fur',
    h: 0.0135,
    most: 6500,
    make(s) {
      s.tube([[-0.44, 0.4, 0], [-0.14, 0.45, 0], [0.18, 0.44, 0], [0.4, 0.43, 0]], [0.24, 0.31, 0.31, 0.25], { tag: 'body' });
      s.bone('head', [0.4, 0.46, 0], { swing: ['z', 0.08, 1.7, 0] });
      s.egg([0.56, 0.5, 0], [0.44, 0.4, 0.43], { bone: 'head', k: 0.08, tag: 'head' });
      s.egg([0.72, 0.42, 0], [0.24, 0.23, 0.28], { bone: 'head', k: 0.06, tag: 'muzzle' });
      s.egg([0.83, 0.475, 0], [0.07, 0.09, 0.15], { bone: 'head', k: 0.014, tag: 'nose' });
      s.both((d) => {
        s.eye([0.71, 0.55, d * 0.13], 0.03, { iris: '#24140d', out: 0.55, big: 1.12 });
        s.egg([0.48, 0.7, d * 0.145], [0.08, 0.16, 0.12], { bone: 'head', k: 0.025, tag: 'ear', turn: [d * 0.3, 0, 0] });
        s.egg([0.515, 0.71, d * 0.15], [0.05, 0.1, 0.07], { bone: 'head', cut: true, k: 0.012 });
        s.line('head', '#33231d', [[0.845, 0.4, 0], [0.82, 0.375, d * 0.03], [0.74, 0.37, d * 0.09]], 0.006);
        for (const [m, x, w] of [['f', 0.3, d > 0 ? 0 : Math.PI], ['b', -0.36, d > 0 ? Math.PI : 0]]) {
          s.bone(`${m}${d}`, [x, 0.3, d * 0.17], { swing: ['z', 0.42, 8, w], leg: true });
          s.tube([[x, 0.32, d * 0.17], [x + 0.01, 0.07, d * 0.19]], [0.13, 0.095], { bone: `${m}${d}`, k: 0.05, tag: 'leg', n: 3 });
          for (const q of [-0.055, 0, 0.055]) s.tube([[x + 0.03, 0.045, d * 0.19 + q * 0.7], [x + 0.14, 0.025, d * 0.19 + q]], [0.045, 0.02], { bone: `${m}${d}`, k: 0.014, tag: 'claw', n: 2 });
        }
      });
      s.ripple(furry(0.018, 32));
      s.paint(({ x, y, z, tag, on }) => {
        if (tag === 'nose') return '#2a2021';
        let c = mix('#7a5c49', '#a08069', noise(x * 9, y * 9, z * 9));
        c = mix(c, '#c9ab8f', Math.max(on('muzzle') * 0.6, step(0.24, 0.12, y) * 0.3));
        if (tag === 'ear') c = mix(c, '#5b4336', 0.4);
        return mix(c, '#3b2c26', on('claw'));
      });
    },
  },
  platypus: {
    coat: 'wet',
    h: 0.0115,
    most: 6000,
    make(s) {
      s.tube([[-0.42, 0.19, 0], [-0.12, 0.25, 0], [0.2, 0.25, 0], [0.4, 0.25, 0]], [0.14, 0.2, 0.185, 0.145], { wide: 1.12, tag: 'body' });
      s.bone('tail', [-0.46, 0.19, 0], { swing: ['z', 0.14, 2, 0] });
      s.tube([[-0.42, 0.19, 0], [-0.66, 0.16, 0], [-0.92, 0.12, 0], [-1.02, 0.11, 0]], [0.1, 0.075, 0.07, 0.03], { bone: 'tail', wide: 2.3, k: 0.06, tag: 'tail', n: 10 });
      s.bone('head', [0.36, 0.26, 0], { swing: ['y', 0.16, 1.8, 0] });
      s.egg([0.48, 0.29, 0], [0.32, 0.28, 0.32], { bone: 'head', k: 0.07, tag: 'head' });
      s.tube([[0.56, 0.25, 0], [0.72, 0.21, 0], [0.88, 0.2, 0]], [0.065, 0.05, 0.05], { bone: 'head', wide: 2.7, k: 0.03, tag: 'bill', n: 8 });
      s.both((d) => {
        s.eye([0.57, 0.365, d * 0.1], 0.03, { iris: '#1d1310', out: 0.58, big: 1.1 });
        s.egg([0.9, 0.245, d * 0.035], [0.025, 0.02, 0.02], { bone: 'head', cut: true, k: 0.005 });
        s.line('head', '#3b3236', [[0.93, 0.185, 0], [0.88, 0.18, d * 0.08], [0.68, 0.19, d * 0.135]], 0.006);
        for (const [m, x, w] of [['f', 0.24, d > 0 ? 0 : Math.PI], ['b', -0.32, d > 0 ? Math.PI : 0]]) {
          s.bone(`${m}${d}`, [x, 0.16, d * 0.17], { swing: ['y', 0.5 * d, 8, w], leg: true });
          s.tube([[x, 0.17, d * 0.15], [x + 0.02, 0.07, d * 0.27]], [0.08, 0.05], { bone: `${m}${d}`, k: 0.04, tag: 'body', n: 3 });
          for (const q of [-0.09, -0.03, 0.03, 0.09]) s.tube([[x + 0.02, 0.05, d * 0.27], [x + 0.1, 0.03, d * 0.32 + q * 0.6], [x + 0.18, 0.018, d * 0.34 + q]], [0.04, 0.038, 0.014], { bone: `${m}${d}`, tall: 0.6, k: 0.03, tag: 'web', n: 4 });
        }
      });
      s.ripple(furry(0.008, 40));
      s.paint(({ x, y, z, tag, n, on }) => {
        if (tag === 'bill') return mix('#59616f', '#7d8594', noise(x * 12, y * 12, z * 12));
        if (tag === 'web') return mix('#c98a4a', '#e0a563', noise(x * 14, y * 14, z * 14));
        let c = mix('#6a4229', '#8f5e3c', noise(x * 10, y * 10, z * 10));
        c = mix(c, '#d9b48a', step(-0.1, -0.7, n[1]) * 0.9);
        c = mix(c, '#4d2f1e', on('tail') * 0.5);
        return mix(c, '#f0dcc0', near(x, y, Math.abs(z), [0.57, 0.365, 0.12], 0.055) * 0.7);
      });
    },
  },
  reindeer: {
    coat: 'fur',
    h: 0.0155,
    most: 8500,
    make(s) {
      s.tube([[-0.54, 1.0, 0], [-0.22, 0.99, 0], [0.14, 0.97, 0], [0.42, 1.03, 0]], [0.22, 0.28, 0.29, 0.23], { wide: 0.86, tag: 'body' });
      s.egg([-0.46, 0.98, 0], [0.48, 0.52, 0.46], { k: 0.1, tag: 'body' });
      s.egg([0.36, 0.92, 0], [0.4, 0.56, 0.4], { k: 0.1, tag: 'mane' });
      s.both((d) => {
        const f = leg(s, `f${d}`, d, [[0.34, 0.88], [0.28, 0.66], [0.33, 0.4], [0.31, 0.19], [0.35, 0.08]], [0.14, 0.085, 0.052, 0.042, 0.052], [0.11, 0.13, 0.13], { front: true, k: 0.06 }),
          b = leg(s, `b${d}`, d, [[-0.5, 0.94], [-0.41, 0.7], [-0.59, 0.45], [-0.55, 0.21], [-0.49, 0.08]], [0.2, 0.13, 0.058, 0.042, 0.052], [0.11, 0.14, 0.13], { k: 0.06 });
        hoof(s, `f${d}`, f[4], 0.13, 0.1);
        hoof(s, `b${d}`, b[4], 0.13, 0.1);
      });
      s.bone('neck', [0.44, 1.08, 0], { swing: ['z', 0.08, 1.1, 0] });
      s.bone('head', [0.72, 1.4, 0], { swing: ['z', 0.09, 1.1, 0.6], up: 'neck' });
      s.tube([[0.34, 1.02, 0], [0.56, 1.16, 0], [0.72, 1.4, 0]], [0.23, 0.18, 0.13], { bone: 'neck', wide: 0.86, k: 0.1, tag: 'mane' });
      s.tube([[0.54, 1.02, 0], [0.64, 1.12, 0]], [0.1, 0.12], { bone: 'neck', k: 0.08, tag: 'mane', n: 2 });
      s.tube([[0.7, 1.45, 0], [0.88, 1.4, 0], [1.06, 1.28, 0]], [0.14, 0.115, 0.085], { bone: 'head', wide: 0.9, k: 0.04, tag: 'head' });
      s.egg([1.1, 1.275, 0], [0.12, 0.13, 0.15], { bone: 'head', k: 0.03, tag: 'nose' });
      s.both((d) => {
        s.tube([[0.68, 1.5, d * 0.1], [0.61, 1.53, d * 0.22], [0.58, 1.52, d * 0.32]], [0.04, 0.06, 0.014], { bone: 'head', k: 0.02, tag: 'ear' });
        s.eye([0.88, 1.45, d * 0.1], 0.04, { iris: '#2a170d', out: 0.55, big: 1.12, lid: '#6d5240' });
        s.line('head', '#3b2b24', [[1.15, 1.235, 0], [1.1, 1.21, d * 0.035], [0.98, 1.25, d * 0.075]], 0.006);
        // Big antlers: one long bow with four points.
        const A = (list, r) => s.tube(list.map(([x, y, z]) => [x, y, d * z]), r, { bone: 'head', k: 0.016, tag: 'horn', n: 9 });
        A([[0.7, 1.55, 0.07], [0.5, 1.8, 0.24], [0.5, 2.12, 0.36], [0.72, 2.34, 0.34]], [0.036, 0.032, 0.026, 0.012]);
        A([[0.68, 1.6, 0.09], [0.86, 1.72, 0.12], [1.0, 1.7, 0.1]], [0.026, 0.022, 0.012]);
        A([[0.52, 1.84, 0.26], [0.7, 1.92, 0.3], [0.8, 2.02, 0.29]], [0.022, 0.02, 0.01]);
        A([[0.49, 2.06, 0.35], [0.36, 2.2, 0.4], [0.34, 2.34, 0.4]], [0.022, 0.018, 0.009]);
        A([[0.56, 2.2, 0.36], [0.54, 2.34, 0.4], [0.56, 2.46, 0.4]], [0.02, 0.016, 0.008]);
      });
      s.bone('tail', [-0.74, 1.08, 0], { swing: ['x', 0.35, 4, 0] });
      s.tube([[-0.7, 1.08, 0], [-0.8, 1.02, 0], [-0.82, 0.92, 0]], [0.06, 0.06, 0.02], { bone: 'tail', k: 0.03, tag: 'tail' });
      s.ripple((x, y, z, d) => (Math.abs(d) < 0.05 && y < 1.5 && y > 0.6 ? (noise(x * 30, y * 9, z * 30) - 0.5) * (x > 0.3 && x < 0.76 ? 0.04 : 0.014) : 0));
      s.paint(({ x, y, z, tag, n, on }) => {
        if (tag === 'nose') return mix('#3a2a28', '#5b433e', noise(x * 20, y * 20, z * 20));
        if (tag === 'hoof') return '#241d1c';
        if (tag === 'horn') return mix('#8b6a48', '#ecd6ae', step(1.7, 2.3, y));
        let c = mix('#7d5f4a', '#9d7c62', noise(x * 7, y * 7, z * 7));
        c = mix(c, '#f6efe2', Math.max(on('mane') * 0.92, on('tail'), step(-0.2, -0.75, n[1]) * (tag === 'body' ? 0.8 : 0)));
        c = mix(c, '#efe4d2', near(x, y, Math.abs(z), [0.88, 1.45, 0.11], 0.065) * 0.6);
        return tag === 'leg' ? mix(c, '#54402f', step(0.7, 0.4, y) * 0.6) : c;
      });
    },
  },
  walrus: {
    coat: 'hide',
    h: 0.0185,
    most: 7000,
    make(s) {
      s.tube([[-1.15, 0.2, 0], [-0.7, 0.36, 0], [-0.15, 0.52, 0], [0.3, 0.78, 0], [0.5, 1.06, 0]], [0.13, 0.33, 0.48, 0.42, 0.31], { wide: 1.02, tag: 'body', n: 16 });
      s.egg([0.02, 0.36, 0], [1.2, 0.66, 0.98], { k: 0.16, tag: 'body' });
      s.bone('head', [0.52, 1.12, 0], { swing: ['z', 0.08, 1.1, 0] });
      s.egg([0.62, 1.26, 0], [0.56, 0.5, 0.54], { bone: 'head', k: 0.12, tag: 'head' });
      s.both((d) => {
        s.egg([0.88, 1.16, d * 0.125], [0.3, 0.3, 0.29], { bone: 'head', k: 0.035, tag: 'muzzle' });
        s.egg([0.92, 1.29, d * 0.045], [0.05, 0.035, 0.045], { bone: 'head', cut: true, k: 0.012 });
        s.tube([[0.92, 1.06, d * 0.13], [0.99, 0.84, d * 0.15], [0.97, 0.6, d * 0.14]], [0.052, 0.045, 0.014], { bone: 'head', k: 0.012, tag: 'tusk', n: 9 });
        s.eye([0.78, 1.38, d * 0.165], 0.034, { iris: '#2a1712', out: 0.52, big: 1.14, lid: '#8d5f4e' });
        for (let i = 0; i < 9; i += 1) {
          const y = 1.21 - (i % 3) * 0.05,
            z = d * (0.09 + Math.floor(i / 3) * 0.055);
          s.bit('hose', 'head', '#fff0d8', [[1.0 - Math.floor(i / 3) * 0.02, y, z], [1.09 - Math.floor(i / 3) * 0.02, y - 0.05, z * 1.25], [1.1, y - 0.13, z * 1.4]], [0.009, 0.007, 0.003]);
        }
        s.bone(`f${d}`, [0.24, 0.42, d * 0.36], { swing: ['z', 0.24, 4, d > 0 ? 0 : 3.1], leg: true });
        s.tube([[0.2, 0.46, d * 0.34], [0.34, 0.22, d * 0.5], [0.52, 0.06, d * 0.58]], [0.17, 0.12, 0.05], { bone: `f${d}`, k: 0.08, tag: 'fin', n: 8 });
        s.tube([[0.36, 0.1, d * 0.52], [0.56, 0.05, d * 0.66], [0.68, 0.035, d * 0.72]], [0.07, 0.07, 0.03], { bone: `f${d}`, tall: 0.6, k: 0.05, tag: 'fin', n: 5 });
        s.bone(`b${d}`, [-1.12, 0.18, d * 0.06], { swing: ['y', 0.22, 2.4, d], leg: true });
        s.tube([[-1.1, 0.17, d * 0.06], [-1.3, 0.1, d * 0.2], [-1.5, 0.05, d * 0.32]], [0.1, 0.09, 0.03], { bone: `b${d}`, tall: 0.6, k: 0.05, tag: 'fin', n: 6 });
      });
      s.ripple((x, y, z, d) => (Math.abs(d) < 0.05 && x < 0.6 ? Math.sin((x * 1.4 + y) * 21 + noise(x * 4, y * 4, z * 4) * 5) * 0.006 + (noise(x * 14, y * 14, z * 14) - 0.5) * 0.012 : 0));
      s.paint(({ x, y, z, tag, n, on }) => {
        if (tag === 'tusk') return mix('#efe3c4', '#fffaf0', step(1, 0.7, y));
        let c = mix('#a06a55', '#c48f78', noise(x * 5, y * 5, z * 5));
        c = mix(c, '#7d4f40', noise(x * 13, y * 20, z * 13) * 0.45);
        c = mix(c, '#e2bda4', on('muzzle') * 0.8);
        c = mix(c, '#d9aa92', step(0, -0.8, n[1]) * 0.4);
        return mix(c, '#5f3a30', on('fin') * 0.55);
      });
    },
  },
};
