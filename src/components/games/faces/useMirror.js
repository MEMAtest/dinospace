import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createMirror } from './mirrorWorld.js';
import { findFaces, openTracker } from './faceTracker.js';

const seen = () =>
  new Promise((done) => {
    const from = performance.now(),
      look = () => {
        if (!document.hidden) done(true);
        else if (performance.now() - from > 600) done(false);
        else setTimeout(look, 60);
      };
    look();
  });
// In a dim room the tracker gets a brighter copy: the same picture laid over itself.
const copy = document.createElement('canvas');
function brighter(film, lift) {
  const s = Math.min(1, 640 / Math.max(film.videoWidth, film.videoHeight)),
    w = Math.round(film.videoWidth * s),
    h = Math.round(film.videoHeight * s);
  if (copy.width !== w || copy.height !== h) Object.assign(copy, { width: w, height: h });
  const c = copy.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.globalAlpha = 1;
  c.drawImage(film, 0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  for (let more = Math.min(4, lift) - 1; more > 0.05; more -= 1) {
    c.globalAlpha = Math.min(1, more);
    c.drawImage(film, 0, 0, w, h);
  }
  return copy;
}
// Some cameras can be told to let more light in.
async function letLightIn(track) {
  const able = track?.getCapabilities?.().exposureCompensation;
  if (!able || !(able.max > 0)) return;
  await track.applyConstraints({ advanced: [{ exposureCompensation: Math.min(able.max, 1.4) }] }).catch(() => {});
}
const stopAll = (stream) => stream?.getTracks().forEach((track) => track.stop());

// The mirror on the page: the camera, the tracker, and one picture after another. `tickRef` is a ref to what the game wants
// to do with every picture. The camera is only ever opened by `start`, and shut as soon as nobody looks.
export function useMirror({ host, reduced, tickRef, onShut }) {
  const world = useRef(null),
    video = useRef(null),
    stream = useRef(null),
    tracker = useRef(null),
    still = useRef(null),
    source = useRef('toy'),
    tries = useRef(0),
    shut = useRef(onShut);
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(false);
  useEffect(() => {
    shut.current = onShut;
  }, [onShut]);

  const close = useCallback(() => {
    tries.current += 1;
    stopAll(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);
  useEffect(() => {
    const canvas = document.createElement('canvas'),
      film = document.createElement('video');
    canvas.className = 'ff-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    film.muted = true;
    film.playsInline = true;
    film.setAttribute('playsinline', '');
    film.className = 'ff-film';
    film.setAttribute('aria-hidden', 'true');
    host.current.prepend(canvas, film);
    video.current = film;
    let made = null,
      raf = 0,
      before = performance.now(),
      shown = -1,
      next = 0,
      lit = null; // the camera that has been told
    try {
      made = createMirror(canvas, { reduced, onLost: () => setBroken(true) });
      made.setToy(true);
      world.current = made;
      canvas.mirror = made;
      queueMicrotask(() => setReady(true));
    } catch (error) {
      console.warn('Funny Faces needs 3D pictures', error);
      canvas.remove();
      film.remove();
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const gone = (now - before) / 1000,
        dt = Math.min(0.06, Math.max(0, gone));
      before = now;
      let looked = false;
      if (source.current === 'camera' && tracker.current && film.readyState >= 2 && film.currentTime !== shown && now >= next) {
        const from = performance.now();
        shown = film.currentTime;
        try {
          const { lift } = made.room();
          made.see(film, findFaces(tracker.current, lift > 1.35 ? brighter(film, lift) : film), from);
          if (lift > 1.8 && lit !== stream.current) {
            lit = stream.current;
            letLightIn(lit?.getVideoTracks()[0]);
          }
        } catch (error) {
          console.warn('A picture was missed', error);
        }
        // The slower the tablet, the longer the rest between two looks, so that buttons still answer at once.
        next = performance.now() + (performance.now() - from) * 0.35;
        looked = true;
      } else if (source.current === 'photo' && still.current && tracker.current && now >= next) {
        made.see(still.current, still.current.faces, performance.now());
        next = now + 90;
      }
      tickRef.current?.(dt, made);
      made.draw(dt);
      if (!looked && gone < 0.3) made.tired(gone);
    };
    raf = requestAnimationFrame(frame);
    const hidden = () => {
      if (!document.hidden || !stream.current) return;
      close();
      shut.current?.('hidden');
    };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      cancelAnimationFrame(raf);
      close();
      world.current = null;
      video.current = null;
      made.dispose();
      delete canvas.mirror;
      canvas.remove();
      film.remove();
    };
  }, [close, host, reduced, tickRef]);

  // Opens the camera after he has touched the button. Says how it went: 'camera', 'late' (he has gone on), or throws.
  const start = useCallback(async () => {
    close();
    const mine = tries.current;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera here');
    const [found] = await Promise.all([
      navigator.mediaDevices
        .getUserMedia({
          audio: false,
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
            resizeMode: 'none',
            // No least speed: in the dark the camera may take its time, and then it sees more.
            frameRate: { ideal: 30 },
          },
        })
        .then(async (opened) => {
          if (mine === tries.current) {
            stream.current = opened;
            // He has put the tablet away before the camera was there. (Android's own question hides the page for a blink.)
            if (!(await seen()) && mine === tries.current) {
              close();
              shut.current?.('hidden');
            }
          }
          if (mine !== tries.current) stopAll(opened);
          return opened;
        }),
      openTracker().then((one) => {
        tracker.current = one;
      }),
    ]).catch((error) => {
      if (mine === tries.current) close();
      throw error;
    });
    if (mine !== tries.current || !video.current) return 'late';
    video.current.srcObject = found;
    found.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (stream.current !== found) return;
      close();
      shut.current?.('ended');
    });
    await video.current.play();
    if (mine !== tries.current) return 'late';
    world.current.setToy(false);
    source.current = 'camera';
    return 'camera';
  }, [close]);
  // One photo instead of the camera. False when there is no face in it.
  const takePicture = useCallback(
    async (file) => {
      const link = URL.createObjectURL(file);
      try {
        const picture = new Image();
        picture.src = link;
        await picture.decode();
        const s = Math.min(1, 1280 / Math.max(picture.naturalWidth, picture.naturalHeight)),
          sheet = document.createElement('canvas');
        sheet.width = Math.round(picture.naturalWidth * s);
        sheet.height = Math.round(picture.naturalHeight * s);
        sheet.getContext('2d').drawImage(picture, 0, 0, sheet.width, sheet.height);
        tracker.current = await openTracker();
        let faces = [];
        // The tracker is made for films: it needs a few looks at the same picture.
        for (let i = 0; i < 6; i += 1) faces = findFaces(tracker.current, sheet);
        if (!faces.length || !world.current) return false;
        close();
        sheet.faces = faces;
        still.current = sheet;
        world.current.setToy(false);
        source.current = 'photo';
        return true;
      } finally {
        URL.revokeObjectURL(link);
      }
    },
    [close],
  );
  const toyHead = useCallback(() => {
    close();
    source.current = 'toy';
    world.current?.setToy(true);
  }, [close]);
  // x and y from -1 to 1 as he sees it; the canvas itself is turned round, like a mirror.
  const steer = useCallback((x, y, down) => {
    const head = world.current?.steer;
    if (!head) return;
    if (x !== null) Object.assign(head, { x: -x, y: Math.max(-1, Math.min(1, -y)) });
    head.down = down;
  }, []);
  return useMemo(
    () => ({ world, ready, broken, start, close, takePicture, toyHead, steer }),
    [broken, close, ready, start, steer, takePicture, toyHead],
  );
}
