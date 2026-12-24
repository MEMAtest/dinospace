// Fire tablets and other small tablets have a modest graphics chip. They start
// with a lighter picture straight away; each 3D game still steps down further
// by itself if the frames come slowly.
export function isLightDevice({ userAgent = '', deviceMemory, hardwareConcurrency } = globalThis.navigator ?? {}) {
  // Amazon names every Fire tablet KF and a few letters: KFTRWI, KFMAWI, KFRAPWI.
  if (/\bKF[A-Z]{2,7}\b|\bSilk\//.test(userAgent)) return true;
  const small = /Android/.test(userAgent) && ((deviceMemory ?? 8) <= 4 || (hardwareConcurrency ?? 8) <= 4);
  return small || (deviceMemory ?? 8) <= 2;
}
const light = isLightDevice();

// How sharp to draw: never sharper than the screen, and no more than `most`.
export const sharpness = (most = 2, dense = globalThis.devicePixelRatio || 1, lighter = light) => Math.min(lighter ? 1 : most, dense);
export const shadowSize = (full, lighter = light) => (lighter ? Math.min(1024, full) : full);
