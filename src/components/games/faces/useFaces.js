import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { copyGame, snackGame } from './faceGames.js';
import { EVERYONE, WHO, luckOfFaces, planCopy, planSnack, readFaces, surprise, writeFaces } from './facesPlan.js';
import { ASK, COUNT, EAT, SAY } from './faceWords.js';
import { keepHeads } from './headFile.js';
import { addPhoto, listPhotos, removePhoto } from './photoStore.js';
import { SECONDS, startReel } from './reel.js';

const GAME = 'funnyfaces',
  SHOW = 1500; // how long a new photo is there to look at
// What a photo of the toy head stands in front of.
const room = (c, w, h) => {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#8fdcff');
  sky.addColorStop(1, '#ffe9b8');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
};
const toBlob = (sheet) => new Promise((done) => sheet.toBlob(done, 'image/jpeg', 0.88));
// The funny faces of a game on white paper: side by side, or two by two on an upright screen.
// From the left ear of the first to the right ear of the last, with `air` face widths round each mouth.
const spanOf = (spots, air) =>
  spots.length > 1
    ? Math.max(...spots.map(({ mouth, wide }) => mouth[0] + wide * air)) -
      Math.min(...spots.map(({ mouth, wide }) => mouth[0] - wide * air))
    : 0;
function stripOf(sheets, most) {
  // Two who are far apart need wider pictures, and those stand in two rows.
  const high = 330,
    apart = Math.max(0, ...sheets.map(({ spots, size }) => spanOf(spots, 1.35) / size.height)),
    wide = Math.round(Math.min(640, Math.max(360, high * apart))),
    columns = wide > 450 ? Math.min(Math.ceil(sheets.length / 2), most) : most,
    gap = 16,
    sheet = document.createElement('canvas'),
    c = sheet.getContext('2d');
  const rows = Math.ceil(sheets.length / columns);
  sheet.width = columns * (wide + gap) + gap;
  sheet.height = rows * (high + gap) + gap;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, sheet.width, sheet.height);
  sheets.forEach(({ sheet: one, spots, size }, i) => {
    // Close to the faces: from the left ear of the first to the right ear of the last. The photo is turned round.
    const k = one.width / size.width,
      full = Math.min(one.width, (one.height * wide) / high),
      left = Math.min(...spots.map(({ mouth, wide: w }) => (size.width - mouth[0] - w * 1.35) * k)),
      right = Math.max(...spots.map(({ mouth, wide: w }) => (size.width - mouth[0] + w * 1.35) * k)),
      w = spots.length ? Math.min(full, Math.max(right - left, full * 0.35)) : full,
      h = (w * high) / wide,
      x = spots.length ? (left + right) / 2 : one.width / 2,
      y = spots.length
        ? spots.reduce((sum, { mouth, wide: far }) => sum + (size.height - mouth[1] - far * 0.45) * k, 0) / spots.length
        : one.height / 2;
    c.drawImage(
      one,
      Math.min(one.width - w, Math.max(0, x - w / 2)),
      Math.min(one.height - h, Math.max(0, y - h / 2)),
      w,
      h,
      // A last row that is not full stands in the middle.
      gap + ((i % columns) + (i >= (rows - 1) * columns ? (rows * columns - sheets.length) / 2 : 0)) * (wide + gap),
      gap + Math.floor(i / columns) * (high + gap),
      wide,
      high,
    );
  });
  return sheet;
}

// Everything that happens in Funny Faces. `mirror` is what useMirror gives; `tickRef` is called with every picture.
export function useFaces({ playerId, little, mirror, tickRef, talk, playSfx, onCelebrate, onGameEvent }) {
  const [save, setSave] = useState(() => readFaces(playerId)),
    [phase, setPhase] = useState('door'), // door, opening, shut, mirror, copy, snack, end, album
    [source, setSource] = useState('toy'),
    [chosen, setChosen] = useState(0), // whose mask is changed when there are two
    [two, setTwo] = useState(false),
    [places, setPlaces] = useState([50, 50]), // where the two are, in hundredths from the left
    [why, setWhy] = useState('camera'), // why it did not open
    [away, setAway] = useState(false), // nobody in the mirror
    [dark, setDark] = useState(false), // so dark that the screen is a lamp
    [coming, setComing] = useState(null), // whose head is on its way
    [ask, setAsk] = useState(null), // what the game shows: { look, at, of } or { plan, at }
    [held, setHeld] = useState(0),
    [count, setCount] = useState(0), // 3, 2, 1
    [flash, setFlash] = useState(0),
    [photos, setPhotos] = useState([]),
    [strip, setStrip] = useState(null),
    [fresh, setFresh] = useState(null), // the photo of just now, big
    [filming, setFilming] = useState(false);
  const { world, ready } = mirror,
    { say, soon, stop: hush } = talk,
    out = useRef({}),
    game = useRef(null),
    now = useRef({ phase: 'door', save }),
    links = useRef([]),
    reel = useRef(null),
    worn = useRef([null, null]), // what really is on their heads
    round = useRef(0);
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  }, [playSfx, onCelebrate, onGameEvent]);
  useEffect(() => {
    now.current = { phase, save, source, chosen, two, photos };
  }, [chosen, phase, photos, save, source, two]);
  const sfx = useCallback((name) => out.current.playSfx?.(name), []),
    store = useCallback(
      (next) => {
        setSave(next);
        writeFaces(playerId, next);
      },
      [playerId],
    );
  const link = useCallback((blob) => {
    const made = URL.createObjectURL(blob);
    links.current.push(made);
    return made;
  }, []);
  const luck = useMemo(() => luckOfFaces(playerId), [playerId]);

  // ---- who wears what ----
  useEffect(() => {
    if (!ready) return undefined;
    let here = true;
    save.who.forEach((who, i) => {
      // Mostly it is there at once; the first time it has to come from the internet.
      const late = setTimeout(() => here && setComing(who), 250);
      world.current
        ?.wear(i, who)
        .then(() => {
          if (here) worn.current[i] = who;
        })
        .catch((error) => {
          console.warn('A head did not come', error);
          // The old one is still on, so the old one shines in the row. He can touch the new one again.
          const back = worn.current[i],
            { save: kept } = now.current;
          if (!here || !back || back === who || kept.who[i] !== who) return;
          sfx('boing');
          store({ ...kept, who: kept.who.map((was, at) => (at === i ? back : was)) });
        })
        .finally(() => {
          clearTimeout(late);
          setComing((was) => (was === who ? null : was));
        });
    });
    return () => {
      here = false;
    };
  }, [ready, save.who, sfx, source, store, world]);

  const playing = phase === 'mirror';
  useEffect(() => {
    if (!playing) return undefined;
    const job = setTimeout(() => keepHeads(EVERYONE.filter(({ kind }) => kind !== 'silly').map(({ id }) => id)), 4000);
    return () => clearTimeout(job);
  }, [playing]);

  // ---- with every picture of the mirror ----
  const loud = useRef({ open: [false, false], quiet: 0, gone: 9, two: 0 });
  useEffect(() => {
    tickRef.current = (dt, made) => {
      const l = loud.current,
        people = made.people(),
        { phase: at, source: from, save: kept } = now.current,
        here = people.some(({ there }) => there);
      l.quiet = Math.max(0, l.quiet - dt);
      // A picture shows him where his face goes, until it is found. Nothing is said.
      l.gone = here ? 0 : l.gone + dt;
      const lost = from === 'camera' && l.gone > 1.2,
        lamp = made.room().dark;
      setAway((was) => (was === lost ? was : lost));
      setDark((was) => (was === lamp ? was : lamp));
      l.two = people[1].there ? Math.min(1, l.two + dt * 2) : Math.max(0, l.two - dt * 0.6);
      const both = l.two > 0.5 || (now.current.two && l.two > 0);
      setTwo((was) => (was === both ? was : both));
      if (at === 'mirror') {
        const { width } = made.size;
        if (both)
          setPlaces((was) => {
            const next = people.map(({ mouth }, i) => (width ? Math.round((1 - mouth[0] / width) * 25) * 4 : was[i]));
            return next.some((v, i) => Math.abs(v - was[i]) > 4) ? next : was;
          });
        // One person alone is always the one who changes.
        const only = people.findIndex(({ there }) => there);
        if (!both && only >= 0 && only !== now.current.chosen) setChosen(only);
      }
      // A really wide mouth calls like the animal, and then there is peace for a while: he may also want to talk.
      if (at === 'mirror')
        people.forEach(({ there, mood, mouth, wide }, i) => {
          if (!there) return;
          if (!l.open[i] && mood.mouth > 0.7 && !l.quiet) {
            l.open[i] = true;
            l.quiet = 4;
            sfx(WHO[kept.who[i]]?.call ?? 'squeak');
            made.burst(mouth, 16, { speed: wide * 2.4, r: Math.max(4, wide * 0.035) });
          } else if (mood.mouth < 0.25) l.open[i] = false;
        });
      game.current?.tick(dt, people, made.size);
    };
    return () => {
      tickRef.current = null;
    };
  }, [sfx, tickRef]);

  const clear = useCallback(() => {
    round.current += 1;
    game.current?.stop?.();
    game.current = null;
    reel.current?.stop();
    reel.current = null;
    setFilming(false);
    setFresh(null);
    setHeld(0);
    setCount(0);
    setAsk(null);
  }, []);
  useEffect(
    () => () => {
      game.current?.stop?.();
      game.current = null;
      reel.current?.stop();
      links.current.forEach((link) => URL.revokeObjectURL(link));
    },
    [],
  );
  // The newest photo is on the button of the album from the start.
  useEffect(() => {
    let here = true;
    listPhotos(playerId)
      .then((all) => {
        if (here && all[0]) setPhotos((was) => (was.length ? was : [{ id: all[0].id, src: link(all[0].still ?? all[0].blob) }]));
      })
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [link, playerId]);
  const toMirror = useCallback(() => {
    clear();
    hush();
    setPhase('mirror');
  }, [clear, hush]);

  // ---- the door ----
  const enter = useCallback(
    (how) => {
      setSource(how);
      setChosen(0);
      loud.current.gone = 9;
      sfx('sparkle');
      toMirror();
      out.current.onGameEvent?.(GAME, 'game_started', { how });
    },
    [sfx, toMirror],
  );
  const openCamera = useCallback(async () => {
    setPhase('opening');
    sfx('tap');
    hush();
    try {
      if ((await mirror.start()) === 'camera') enter('camera');
    } catch (error) {
      console.warn('The camera did not open', error?.name ?? error);
      if (now.current.phase !== 'opening') return;
      mirror.toyHead();
      setWhy(error?.files ? 'files' : 'camera');
      setPhase('shut');
      say(error?.files ? SAY.files : SAY.shut);
    }
  }, [enter, hush, mirror, say, sfx]);
  const openPhoto = useCallback(
    async (file) => {
      if (!file) return;
      setPhase('opening');
      let files = false;
      const found = await mirror.takePicture(file).catch((error) => {
        console.warn('This photo could not be read', error);
        files = Boolean(error?.files);
        return false;
      });
      if (now.current.phase !== 'opening') return;
      if (found) enter('photo');
      else {
        if (files) setWhy('files');
        setPhase('shut');
        say(files ? SAY.files : SAY.noface);
      }
    },
    [enter, mirror, say],
  );
  const openToy = useCallback(() => {
    mirror.toyHead();
    enter('toy');
  }, [enter, mirror]);
  const toDoor = useCallback(() => {
    clear();
    hush();
    mirror.toyHead();
    setSource('toy');
    setPhase('door');
  }, [clear, hush, mirror]);

  // ---- the mirror ----
  const wear = useCallback(
    (who) => {
      const { save: kept, chosen: n } = now.current;
      sfx('pop');
      store({ ...kept, who: kept.who.map((was, at) => (at === n ? who : was)) });
    },
    [sfx, store],
  );
  const roll = useCallback(() => {
    const { save: kept, source: from } = now.current;
    wear(surprise(kept.who, { toy: from === 'toy' }));
  }, [wear]);
  const choose = useCallback(
    (i) => {
      sfx('tap');
      setChosen(i);
    },
    [sfx],
  );
  // ---- photos ----
  const shelve = useCallback(
    async (blob, still = null) => {
      const src = link(still ?? blob),
        film = still ? link(blob) : null;
      let id = `now-${Date.now()}`;
      try {
        id = await addPhoto(playerId, blob, still);
      } catch (error) {
        console.warn('The photo could not be kept', error);
      }
      setPhotos((all) => [{ id, src, film }, ...all]);
      return { id, src, film };
    },
    [link, playerId],
  );
  // What he has just made comes big into the middle, and then flies into his album.
  const present = useCallback(
    (one) => {
      const mineNow = round.current;
      setFresh(one);
      soon(one.film ? SECONDS * 1000 : SHOW, () => {
        if (mineNow === round.current) setFresh(null);
      });
    },
    [soon],
  );
  const countDown = useCallback(
    (then) => {
      const mineNow = round.current;
      hush();
      [3, 2, 1].forEach((n, i) =>
        setTimeout(() => {
          if (mineNow !== round.current) return;
          setCount(n);
          sfx('countdown');
        }, i * 650),
      );
      setTimeout(() => {
        setCount(0);
        if (mineNow === round.current && world.current) then(mineNow);
      }, 1950);
    },
    [hush, sfx, world],
  );
  const snap = useCallback(() => {
    if (count || filming || fresh) return;
    countDown(async (mineNow) => {
      const sheet = world.current.photo(1400, room);
      sfx('shutter');
      setFlash((n) => n + 1);
      const blob = await toBlob(sheet);
      if (!blob) return;
      const one = await shelve(blob);
      if (mineNow === round.current) present(one);
    });
  }, [count, countDown, filming, fresh, present, sfx, shelve, world]);
  const film = useCallback(() => {
    if (count || filming || fresh) return;
    countDown((mineNow) => {
      const made = world.current;
      try {
        reel.current = startReel(made, room);
      } catch (error) {
        console.warn('No film on this tablet', error);
        return;
      }
      const mine = reel.current;
      sfx('chime');
      setFilming(true);
      let still = null;
      setTimeout(async () => {
        if (mineNow === round.current) still = made.photo(900, room);
      }, 1500);
      setTimeout(mine.finish, SECONDS * 1000);
      mine.done.then(async (blob) => {
        if (mineNow !== round.current) return;
        reel.current = null;
        setFilming(false);
        if (!blob || !still) return;
        sfx('shutter');
        const one = await shelve(blob, await toBlob(still));
        if (mineNow === round.current) present(one);
      });
    });
  }, [count, countDown, filming, fresh, present, sfx, shelve, world]);
  const toAlbum = useCallback(async () => {
    clear();
    hush();
    sfx('tap');
    setPhase('album');
    const all = await listPhotos(playerId).catch(() => null);
    // Without a store the photos of today are still here.
    if (all) {
      links.current.forEach((old) => URL.revokeObjectURL(old));
      links.current = [];
      setPhotos(all.map(({ id, blob, still }) => ({ id, src: link(still ?? blob), film: still ? link(blob) : null })));
    }
  }, [clear, hush, link, playerId, sfx]);
  const drop = useCallback(
    async (id) => {
      sfx('whoosh');
      setPhotos((all) => all.filter((one) => one.id !== id));
      if (typeof id === 'number') await removePhoto(id).catch(() => {});
    },
    [sfx],
  );

  // ---- the two games ----
  const finish = useCallback(
    (kind) => {
      const { save: kept } = now.current,
        n = kept[kind] + 1;
      store({ ...kept, [kind]: n });
      setPhase('end');
      out.current.onCelebrate?.(kind === 'copy' ? 'What funny faces!' : 'Yum, yum, yum!', 2, 0, GAME, {
        rewardToken: rewardClaimToken(GAME, `${kind}-${n}`),
      });
      out.current.onGameEvent?.(GAME, 'round_completed', { kind });
    },
    [store],
  );
  const toCopy = useCallback(() => {
    clear();
    hush();
    const mineNow = round.current,
      looks = planCopy({ big: !little, n: now.current.save.copy, luck }),
      shots = [],
      // The first one is said; then he knows the game, and the pictures are enough.
      show = (i) => {
        setHeld(0);
        setAsk({ look: looks[i], at: i, of: looks.length });
        if (!i) say(ASK[looks[i]]);
      };
    setStrip(null);
    setPhase('copy');
    show(0);
    game.current = copyGame({
      looks,
      tell: {
        held: setHeld,
        hit(i, last) {
          const made = world.current;
          sfx('chime');
          setFlash((n) => n + 1);
          shots.push({ sheet: made.photo(900, room), spots: made.people().filter(({ there }) => there), size: { ...made.size } });
          for (const { there, mouth } of made.people()) if (there) made.burst(mouth, 30);
          setAsk({ look: looks[i], at: i, of: looks.length, good: true });
          soon(1500, () => {
            if (mineNow !== round.current) return;
            if (!last) {
              show(i + 1);
              return;
            }
            clear();
            const sheet = stripOf(shots, made.size.height > made.size.width ? 2 : shots.length);
            setStrip({ src: sheet.toDataURL('image/jpeg', 0.85), sheet, kept: false });
            finish('copy');
          });
        },
      },
    });
  }, [clear, finish, hush, little, luck, say, sfx, soon, world]);
  const toSnack = useCallback(() => {
    clear();
    hush();
    const mineNow = round.current,
      { save: kept, chosen: i } = now.current,
      plan = planSnack({ who: kept.who[i], big: !little, n: kept.snack, luck });
    setStrip(null);
    setPhase('snack');
    setAsk({ plan, at: 0, of: plan.need });
    say(plan.kind === 'food' ? EAT[plan.food] : plan.kind === 'count' ? COUNT[plan.step] : SAY.sum);
    game.current = snackGame({
      plan,
      big: !little,
      world: world.current,
      tell: {
        yum(at, mouth, over) {
          sfx('chomp');
          world.current.burst(mouth, 22);
          setAsk({ plan, at, of: plan.need });
          if (!over) return;
          soon(900, () => {
            if (mineNow !== round.current) return;
            const last = plan;
            clear();
            setAsk({ plan: last, at: last.need, of: last.need });
            finish('snack');
          });
        },
        yuck(_, mouth) {
          sfx('boing');
          world.current.burst(mouth, 8, { colours: ['#9bd65a', '#c7e88f'] });
        },
      },
    });
  }, [clear, finish, hush, little, luck, say, sfx, soon, world]);
  const keepStrip = useCallback(async () => {
    if (!strip || strip.kept) return;
    setStrip({ ...strip, kept: true });
    sfx('success');
    const blob = await toBlob(strip.sheet);
    if (!blob) return;
    await shelve(blob);
  }, [sfx, shelve, strip]);

  // Nobody is looking: the camera is shut, and only his finger opens it again.
  const shutNow = useCallback(() => toDoor(), [toDoor]);
  const again = useCallback(() => {
    if (phase === 'door') say(SAY.door);
    else if (phase === 'copy' && ask) say(ASK[ask.look]);
    else if (phase === 'snack' && ask)
      say(ask.plan.kind === 'food' ? EAT[ask.plan.food] : ask.plan.kind === 'count' ? COUNT[ask.plan.step] : SAY.sum);
  }, [ask, phase, say]);
  return {
    ui: {
      save,
      phase,
      source,
      chosen,
      two,
      places,
      why,
      away,
      dark,
      coming,
      ask,
      held,
      count,
      flash,
      photos,
      strip,
      fresh,
      filming,
    },
    act: {
      openCamera,
      openPhoto,
      openToy,
      toDoor,
      wear,
      choose,
      roll,
      snap,
      film,
      toAlbum,
      drop,
      toCopy,
      toSnack,
      keepStrip,
      toMirror,
      shutNow,
      again,
    },
  };
}
