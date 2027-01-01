// Follows faces in a picture, on the tablet itself: nothing is sent anywhere. The files are Google's MediaPipe 0.10.21 in
// public/face. Do not take a newer one without reading it: from the 1.x versions on it reports its use to Google.
const FILES = '/face';
let opening = null,
  again = 0;

const make = async (delegate) => {
  // The whole address, because the dev server changes one that begins with a slash.
  const file = new URL(`${FILES}/tracker.mjs${again ? `?again=${again}` : ''}`, window.location.href).href,
    { FaceLandmarker } = await import(/* @vite-ignore */ file);
  return FaceLandmarker.createFromOptions(
    { wasmLoaderPath: `${FILES}/vision_wasm_internal.js`, wasmBinaryPath: `${FILES}/vision_wasm_internal.wasm` },
    {
      baseOptions: { modelAssetPath: `${FILES}/face.task`, delegate },
      runningMode: 'VIDEO',
      numFaces: 2,
      // Rather too soon than not at all: in a dim room it is not so sure.
      minFaceDetectionConfidence: 0.3,
      minFacePresenceConfidence: 0.3,
      minTrackingConfidence: 0.35,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    },
  );
};
// One tracker for as long as the app is open: making it is slow, and it holds a lot of memory.
export function openTracker() {
  opening ??= make('GPU')
    .catch(() => make('CPU'))
    .catch((error) => {
      opening = null;
      // A browser remembers that a file did not come, and never asks for that address again.
      again += 1;
      throw Object.assign(new Error('the face tracker did not load', { cause: error }), { files: true });
    });
  return opening;
}
let last = 0;
// [{ marks: [{ x, y, z }], matrix: 16 numbers, shapes: { name: 0..1 } }]
export function findFaces(tracker, picture) {
  last = Math.max(last + 1, performance.now());
  const { faceLandmarks, faceBlendshapes, facialTransformationMatrixes } = tracker.detectForVideo(picture, last);
  return faceLandmarks
    .map((marks, i) => ({
      marks,
      matrix: facialTransformationMatrixes[i]?.data,
      shapes: Object.fromEntries((faceBlendshapes[i]?.categories ?? []).map(({ categoryName, score }) => [categoryName, score])),
    }))
    .filter(({ matrix }) => matrix);
}
