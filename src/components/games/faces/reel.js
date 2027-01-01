// A short film of the mirror, without sound: a few seconds, kept in his album like a photo.
export const SECONDS = 4;
const KINDS = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
export const canFilm = () =>
  typeof MediaRecorder !== 'undefined' &&
  Boolean(HTMLCanvasElement.prototype.captureStream) &&
  KINDS.some((kind) => MediaRecorder.isTypeSupported(kind));

// `behind` paints the room when there is no camera. `done` gives the film, or null when it was stopped.
export function startReel(world, behind) {
  const sheet = document.createElement('canvas'),
    c = sheet.getContext('2d'),
    { width, height } = world.size,
    s = Math.min(1, 640 / Math.max(width, height));
  // A film wants even numbers.
  sheet.width = Math.round((width * s) / 2) * 2;
  sheet.height = Math.round((height * s) / 2) * 2;
  const take = (canvas) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (world.isToy()) behind(c, sheet.width, sheet.height);
    c.translate(sheet.width, 0);
    c.scale(-1, 1);
    c.drawImage(canvas, 0, 0, sheet.width, sheet.height);
  };
  const stream = sheet.captureStream(24),
    recorder = new MediaRecorder(stream, {
      mimeType: KINDS.find((kind) => MediaRecorder.isTypeSupported(kind)),
      videoBitsPerSecond: 2_500_000,
    }),
    parts = [];
  let good = true;
  const done = new Promise((tell) => {
    recorder.ondataavailable = ({ data }) => data.size && parts.push(data);
    recorder.onerror = () => {
      good = false;
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      tell(good && parts.length ? new Blob(parts, { type: recorder.mimeType.split(';')[0] }) : null);
    };
  });
  world.onDrawn(take);
  recorder.start();
  const end = (keep) => {
    world.onDrawn(null);
    good = good && keep;
    if (recorder.state !== 'inactive') recorder.stop();
  };
  return { done, finish: () => end(true), stop: () => end(false) };
}
