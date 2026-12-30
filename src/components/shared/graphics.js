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

// What this tablet has shown that it can do. A game that runs smoothly tries a sharper picture, and the next game starts there.
const KEY = 'dinospace_device_sharp',
  FINE = 1.5; // a Fire tablet has one and a half dots for every dot of the page
const learned = () => {
  try {
    const v = Number(globalThis.localStorage?.getItem(KEY));
    return v >= 0.8 && v <= FINE ? v : null;
  } catch {
    return null;
  }
};
export function learnSharp(ratio) {
  if (!light) return;
  try {
    globalThis.localStorage?.setItem(KEY, String(Math.round(Math.min(FINE, ratio) * 100) / 100));
  } catch {
    // Then it finds out again next time.
  }
}
// How sharp to draw: never sharper than the screen, and no more than `most`.
export const sharpness = (most = 2, dense = globalThis.devicePixelRatio || 1, lighter = light, best = learned()) =>
  Math.min(lighter ? Math.min(most, best ?? 1) : most, dense);
// Board games and the shop hardly move, so they are always drawn as sharp as the screen, with shadows and gloss.
export const calmSharpness = (dense = globalThis.devicePixelRatio || 1, lighter = light) => Math.min(lighter ? FINE : 2, dense);
export const shadowSize = (full, lighter = light) => (lighter ? Math.min(1024, full) : full);
