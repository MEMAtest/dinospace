export const KEEP_GOING_MS = Object.freeze({ cover: 2200, round: 3400, chapter: 5200 });
export const keepGoingDelay = (kind) => KEEP_GOING_MS[kind] ?? KEEP_GOING_MS.chapter;
