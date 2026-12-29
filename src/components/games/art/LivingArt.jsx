import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Moon, Music, Sun } from 'lucide-react';
import { COLOURING_PICTURES } from '../../../data/colouringPictures.js';
import { BLANK_SHEET } from '../../../data/creativeCanvasState.js';
import HandHint from '../../little/HandHint.jsx';
import { useWholeTaps } from '../../shared/useWholeTaps.js';
import { createMusicSound } from '../tunes/sound.js';
import { SONGS, midiOf, notesFor, timing } from '../tunes/tunesPlan.js';
import { nameLine, STUDIO_SAY } from '../studioWords.js';
import { friendsIn, landOfDrawing, lifeOf } from './artLands.js';
import { createArtWorld } from './artWorld.js';
import { stickerUrl } from './stickerArt.js';

// Every sticker wakes up. Only a paper full of them is too much for one small world.
const MOST_STICKERS = 24;
const DANCES = ['twinkle', 'macdonald', 'jingle'];

// The picture is alive. He taps it, sends it about, and gives toys to everybody.
export default function LivingArt({ id, sheet, art, soundOn, say, playSfx, onBack }) {
  const host = useRef(null),
    world = useRef(null),
    mark = useRef(null),
    music = useRef(null),
    out = useRef({}),
    [state, setState] = useState('waking'),
    [night, setNight] = useState(false),
    [toy, setToy] = useState(null),
    [idle, setIdle] = useState(false),
    [touches, setTouches] = useState(0),
    [first] = useState(() => ({ id, sheet, art })),
    land = first.id === BLANK_SHEET ? landOfDrawing(first.sheet.stamps) : lifeOf(first.id).land;
  useEffect(() => {
    out.current = { say, playSfx };
  });

  useEffect(() => {
    const sound = createMusicSound({ on: true }),
      wake = () => sound.wake(),
      hide = () => (document.hidden ? sound.sleep() : null);
    music.current = sound;
    window.addEventListener('pointerdown', wake);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pointerdown', wake);
      document.removeEventListener('visibilitychange', hide);
      sound.dispose();
      music.current = null;
    };
  }, []);
  useEffect(() => music.current?.setOn(soundOn), [soundOn]);

  useEffect(() => {
    const canvas = document.createElement('canvas'),
      box = host.current,
      jobs = [];
    canvas.className = 'live-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    let made = null,
      live = true;
    const later = (ms, run) => jobs.push(setTimeout(() => live && run(), ms));
    (async () => {
      made = createArtWorld(canvas, {
        land,
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        onLost: () => live && setState('broken'),
        on: { bounce: () => out.current.playSfx?.('pop'), crunch: () => out.current.playSfx?.('pop') },
      });
      world.current = made;
      canvas.art = made;
      const loose =
        (await made.addPicture(first.id, COLOURING_PICTURES[first.id], first.sheet, { main: true, name: first.id })) ?? [];
      if (!live) return;
      setState('ready');
      out.current.playSfx?.('levelup');
      out.current.say(nameLine(first.id));
      later(2600, () => out.current.say(STUDIO_SAY.alive));
      const awake = loose.slice(0, MOST_STICKERS);
      for (const [i, one] of awake.entries()) {
        await made.addSticker(one, i, awake.length);
        if (!live) return;
      }
      const others = friendsIn(
        land,
        first.art,
        first.id,
        Math.max(0, (box.clientWidth > box.clientHeight ? 3 : 2) - Math.floor(loose.length / 2)),
      );
      for (const [i, other] of others.entries()) {
        await new Promise((next) => later(260, next));
        if (!live) return;
        await made.addPicture(other, COLOURING_PICTURES[other], first.art.sheets[other], { seat: i + 1, name: other });
      }
    })().catch((error) => {
      console.warn('The magic wand needs 3D pictures', error);
      if (live) setState('broken');
    });
    return () => {
      live = false;
      jobs.forEach(clearTimeout);
      world.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [first, land]);

  // After a while a hand shows what he can tap. It never does it for him.
  useEffect(() => {
    if (state !== 'ready') return undefined;
    const timer = setTimeout(() => setIdle(true), 9000);
    return () => clearTimeout(timer);
  }, [state, touches]);
  useEffect(() => {
    if (!idle) return undefined;
    const spot = mark.current,
      timer = setInterval(() => {
        const at = world.current?.find();
        if (at && spot) Object.assign(spot.style, { left: `${at.x}px`, top: `${at.y}px` });
      }, 60);
    return () => {
      clearInterval(timer);
      if (spot) spot.style.left = '';
    };
  }, [idle]);
  const touched = () => {
    setIdle(false);
    setTouches((n) => n + 1);
  };

  const tap = useCallback((x, y) => {
    const box = host.current.getBoundingClientRect(),
      friend = world.current?.tap(x - box.left, y - box.top);
    setIdle(false);
    setTouches((n) => n + 1);
    if (!friend) return;
    out.current.playSfx?.('chime');
    if (friend.name) out.current.say(nameLine(friend.name));
  }, []);
  const taps = useWholeTaps('alive', tap, { settle: 0 });

  const dancing = useRef(0);
  const play = (what) => {
    const w = world.current;
    if (!w || state !== 'ready') return;
    touched();
    playSfx?.('tap');
    if (night && what !== 'night') {
      setNight(false);
      w.night(false);
    }
    setToy(what);
    if (what === 'ball') {
      w.ball();
      say(STUDIO_SAY.ball);
    } else if (what === 'food') {
      w.food();
      say(STUDIO_SAY.food);
    } else if (what === 'music') {
      const song =
          SONGS.find(({ id: one }) => one === DANCES[dancing.current % DANCES.length]) ?? SONGS[dancing.current % SONGS.length],
        { list, beat } = timing(song, false),
        notes = notesFor(song, false),
        sound = music.current;
      dancing.current += 1;
      w.dance(1 / beat / (beat < 0.4 ? 2 : 1));
      sound?.hush();
      const now = (sound?.now() ?? 0) + 0.15;
      for (let round = 0; round < 3; round += 1) {
        const from = round * (list.at(-1).at + list.at(-1).long);
        if (from > 13) break;
        list.forEach(({ key, at }, i) => {
          if (from + at < 13.4) sound?.play('piano', midiOf(key ?? notes[i].key, song), now + from + at);
        });
      }
    } else {
      const next = !night;
      setNight(next);
      w.night(next);
      music.current?.hush();
      say(next ? STUDIO_SAY.night : STUDIO_SAY.morning);
    }
  };

  return (
    <section
      className="live-art"
      data-land={land}
      data-state={state}
      data-night={night || undefined}
      aria-label="Your picture is alive"
    >
      <div ref={host} className="live-stage" {...taps}>
        {state === 'waking' && (
          <span className="live-wait" role="status" aria-label="Waking up">
            <i />
            <i />
            <i />
          </span>
        )}
        {state === 'broken' && (
          <span className="live-wait" role="alert" aria-label="3D is not working here">
            🙈
          </span>
        )}
        <i ref={mark} className="live-mark" aria-hidden="true" />
      </div>
      <button type="button" className="live-back" aria-label="Back to the paper" onClick={onBack}>
        <ArrowLeft aria-hidden="true" />
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="6" width="48" height="52" rx="7" fill="#fff" stroke="#302459" strokeWidth="3.5" />
          <path d="M17 42 27 26 36 38 42 31 48 42Z" fill="#59c36a" />
          <circle cx="41" cy="20" r="5.5" fill="#ffc52e" />
        </svg>
      </button>
      <div className="live-toys" role="toolbar" aria-label="Toys">
        <button type="button" aria-label="Ball" data-on={toy === 'ball' || undefined} onClick={() => play('ball')}>
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="27" fill="#fff" />
            <path d="M32 5a27 27 0 0 1 23.4 13.5L32 32Z" fill="#ff5d5d" />
            <path d="M55.4 45.5A27 27 0 0 1 32 59V32Z" fill="#3fa9ff" />
            <path d="M8.6 45.5a27 27 0 0 1 0 -27L32 32Z" fill="#ffd23c" />
            <circle cx="32" cy="32" r="27" fill="none" stroke="#302459" strokeWidth="3" />
            <ellipse cx="23" cy="17" rx="7" ry="4" fill="#fff" opacity=".8" transform="rotate(-35 23 17)" />
          </svg>
        </button>
        <button type="button" aria-label="Food" data-on={toy === 'food' || undefined} onClick={() => play('food')}>
          <img src={stickerUrl('pic-party-cake')} alt="" draggable={false} />
        </button>
        <button type="button" aria-label="Music" data-on={toy === 'music' || undefined} onClick={() => play('music')}>
          <Music aria-hidden="true" />
        </button>
        <button type="button" aria-label={night ? 'Morning' : 'Night'} data-on={night || undefined} onClick={() => play('night')}>
          {night ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </button>
      </div>
      <HandHint
        show={idle && state === 'ready' && !night}
        mode="tap"
        from={() => (mark.current?.style.left ? mark.current : null)}
      />
    </section>
  );
}
