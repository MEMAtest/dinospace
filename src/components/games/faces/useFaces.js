import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rewardClaimToken } from '../../../data/playerRewards.js';
import { copyGame, snackGame } from './faceGames.js';
import { ANIMAL, keepMix, luckOfFaces, mixOf, planCopy, planSnack, readFaces, surprise, writeFaces } from './facesPlan.js';
import { ASK, COUNT, EAT, PRAISE, SAY, YOU } from './faceWords.js';
import { addPhoto, listPhotos, removePhoto } from './photoStore.js';

const GAME = 'funnyfaces',
  CALL = {
    lion: 'roar',
    tiger: 'roar',
    dino: 'roar',
    shark: 'roar',
    bunny: 'squeak',
    panda: 'squeak',
    dog: 'woof',
    fox: 'woof',
    elephant: 'trumpet',
    owl: 'hoot',
    frog: 'croak',
    unicorn: 'neigh',
  };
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
function stripOf(sheets, columns) {
  const wide = 360,
    high = 330,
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
      // One that is left over stands in the middle.
      gap + (i === sheets.length - 1 && columns > 1 && i % columns === 0 ? (columns - 1) / 2 : i % columns) * (wide + gap),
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
    [phase, setPhase] = useState('door'), // door, opening, shut, mirror, maker, copy, snack, end, album
    [source, setSource] = useState('toy'),
    [chosen, setChosen] = useState(0), // whose mask is changed when there are two
    [two, setTwo] = useState(false),
    [places, setPlaces] = useState([50, 50]), // where the two are, in hundredths from the left
    [why, setWhy] = useState('camera'), // why it did not open
    [away, setAway] = useState(false), // nobody in the mirror
    [mix, setMix] = useState(null), // the creature on the table of the maker
    [ask, setAsk] = useState(null), // what the game shows: { look, at, of } or { plan, at }
    [held, setHeld] = useState(0),
    [count, setCount] = useState(0), // 3, 2, 1
    [flash, setFlash] = useState(0),
    [photos, setPhotos] = useState([]),
    [strip, setStrip] = useState(null),
    [mine, setMine] = useState({}); // pictures of his own creatures
  const { world, ready } = mirror,
    { say, then, soon, stop: hush } = talk,
    out = useRef({}),
    game = useRef(null),
    now = useRef({ phase: 'door', save }),
    links = useRef([]),
    round = useRef(0);
  useEffect(() => {
    out.current = { playSfx, onCelebrate, onGameEvent };
  }, [playSfx, onCelebrate, onGameEvent]);
  useEffect(() => {
    now.current = { phase, save, source, chosen, two, mix, photos };
  }, [chosen, mix, phase, photos, save, source, two]);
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
  const worn = useMemo(
    () => save.who.map((who, i) => (phase === 'maker' && mix && i === chosen ? mix : mixOf(who, save.mine))),
    [chosen, mix, phase, save],
  );
  useEffect(() => {
    if (!ready) return;
    worn.forEach((one, i) => world.current?.wear(i, one));
  }, [ready, source, world, worn, phase]);
  const picture = useCallback(
    (key, one) => {
      const made = world.current?.portrait(one);
      if (made) setMine((all) => ({ ...all, [key]: made }));
    },
    [world],
  );
  useEffect(() => {
    if (!ready) return undefined;
    const missing = save.mine.map((one) => [Object.values(one).join('-'), one]).filter(([key]) => !mine[key]);
    if (!missing.length) return undefined;
    const job = setTimeout(() => picture(...missing[0]), 120);
    return () => clearTimeout(job);
  }, [mine, picture, ready, save.mine]);

  // ---- with every picture of the mirror ----
  const loud = useRef({ open: [false, false], quiet: 0, gone: 0, told: 0, two: 0 });
  useEffect(() => {
    tickRef.current = (dt, made) => {
      const l = loud.current,
        people = made.people(),
        { phase: at, source: from, save: kept } = now.current,
        here = people.some(({ there }) => there);
      l.quiet = Math.max(0, l.quiet - dt);
      // He is out of the mirror for a while: say so once, not again and again.
      l.gone = here ? 0 : l.gone + dt;
      const lost = from === 'camera' && l.gone > 1.6;
      setAway((was) => (was === lost ? was : lost));
      l.told = Math.max(0, l.told - dt);
      if (lost && !l.told && (at === 'mirror' || at === 'copy' || at === 'snack')) {
        l.told = 25;
        then(SAY.where);
      }
      l.two = people[1].there ? Math.min(1, l.two + dt * 2) : Math.max(0, l.two - dt * 0.6);
      const both = l.two > 0.5 || (now.current.two && l.two > 0);
      setTwo((was) => (was === both ? was : both));
      if (at === 'mirror' || at === 'maker') {
        const { width } = made.size;
        if (both)
          setPlaces((was) => {
            const next = people.map(({ mouth }, i) => (width ? Math.round((1 - mouth[0] / width) * 25) * 4 : was[i]));
            return next.some((v, i) => Math.abs(v - was[i]) > 4) ? next : was;
          });
        // One person alone is always the one who changes. What two of them began in the maker stays with who began it.
        const only = people.findIndex(({ there }) => there);
        if (!both && only >= 0 && only !== now.current.chosen && !(at === 'maker' && l.shared)) setChosen(only);
      }
      // An open mouth calls like the animal; a burst comes out of it.
      if (at === 'mirror' || at === 'maker')
        people.forEach(({ there, mood, mouth, wide }, i) => {
          if (!there) return;
          if (!l.open[i] && mood.mouth > 0.55 && !l.quiet) {
            l.open[i] = true;
            l.quiet = 0.9;
            const worn2 = at === 'maker' && i === now.current.chosen ? now.current.mix : mixOf(kept.who[i], kept.mine);
            sfx(CALL[worn2?.nose] ?? 'squeak');
            made.burst(mouth, 16, { speed: wide * 2.4, r: Math.max(4, wide * 0.035) });
          } else if (mood.mouth < 0.25) l.open[i] = false;
        });
      game.current?.tick(dt, people, made.size);
    };
    return () => {
      tickRef.current = null;
    };
  }, [sfx, then, tickRef]);

  const clear = useCallback(() => {
    round.current += 1;
    game.current?.stop?.();
    game.current = null;
    setHeld(0);
    setCount(0);
    setAsk(null);
  }, []);
  useEffect(
    () => () => {
      game.current?.stop?.();
      game.current = null;
      links.current.forEach((link) => URL.revokeObjectURL(link));
    },
    [],
  );
  // The newest photo is on the button of the album from the start.
  useEffect(() => {
    let here = true;
    listPhotos(playerId)
      .then((all) => {
        if (here && all[0]) setPhotos((was) => (was.length ? was : [{ id: all[0].id, src: link(all[0].blob) }]));
      })
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [link, playerId]);
  const toMirror = useCallback(
    (words) => {
      clear();
      hush();
      setMix(null);
      setPhase('mirror');
      if (words) say(words);
    },
    [clear, hush, say],
  );

  // ---- the door ----
  const enter = useCallback(
    (how) => {
      setSource(how);
      setChosen(0);
      sfx('sparkle');
      const { who } = now.current.save;
      toMirror(how === 'toy' ? SAY.toy : (YOU[who[0]] ?? SAY.mine));
      out.current.onGameEvent?.(GAME, 'game_started', { how });
    },
    [sfx, toMirror],
  );
  const openCamera = useCallback(async () => {
    setPhase('opening');
    sfx('tap');
    hush();
    // The first time 14 MB have to come.
    soon(4500, () => {
      if (now.current.phase === 'opening') say(SAY.wait);
    });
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
  }, [enter, hush, mirror, say, sfx, soon]);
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
      say(YOU[who] ?? SAY.mine);
    },
    [say, sfx, store],
  );
  const choose = useCallback(
    (i) => {
      sfx('tap');
      setChosen(i);
    },
    [sfx],
  );
  useEffect(() => {
    if (!two) return undefined;
    const job = setTimeout(() => {
      if (now.current.phase === 'mirror' && !loud.current.pair) {
        loud.current.pair = true;
        say(SAY.two);
      }
    }, 500);
    return () => clearTimeout(job);
  }, [say, two]);
  // A surprise is a creature that nobody has made: it goes straight to the maker, where he can change it.
  const toMaker = useCallback(
    (dice) => {
      const { save: kept, chosen: i } = now.current,
        was = mixOf(kept.who[i], kept.mine);
      clear();
      hush();
      loud.current.shared = now.current.two;
      setMix(dice ? surprise(was) : was);
      setPhase('maker');
      sfx(dice ? 'swirl' : 'tap');
      say(dice ? SAY.mine : SAY.maker);
    },
    [clear, hush, say, sfx],
  );
  const put = useCallback(
    (part, id) => {
      sfx('pop');
      setMix((was) => ({ ...was, [part]: id }));
    },
    [sfx],
  );
  const roll = useCallback(() => {
    sfx('swirl');
    setMix((was) => surprise(was));
  }, [sfx]);
  const keep = useCallback(() => {
    const { save: kept, mix: made, chosen: i } = now.current,
      same = kept.mine.findIndex((one) => Object.keys(one).every((part) => one[part] === made[part])),
      [next, name] = same < 0 ? keepMix(kept, made) : [kept, `mine-${same}`];
    store({ ...next, who: next.who.map((was, at) => (at === i ? name : was)) });
    picture(Object.values(made).join('-'), made);
    sfx('success');
    toMirror(SAY.kept);
    out.current.onGameEvent?.(GAME, 'creature_made', {});
  }, [picture, sfx, store, toMirror]);
  const wearMine = useCallback(
    (at) => {
      const { save: kept, chosen: i } = now.current;
      store({ ...kept, who: kept.who.map((was, n) => (n === i ? `mine-${at}` : was)) });
      sfx('pop');
      setMix(kept.mine[at]);
    },
    [sfx, store],
  );

  // ---- photos ----
  const snap = useCallback(() => {
    if (count) return;
    const mineNow = round.current;
    say(SAY.cheese);
    [3, 2, 1].forEach((n, i) =>
      setTimeout(() => {
        if (mineNow !== round.current) return;
        setCount(n);
        sfx('countdown');
      }, i * 700),
    );
    setTimeout(async () => {
      setCount(0);
      if (mineNow !== round.current || !world.current) return;
      const sheet = world.current.photo(1100, room);
      sfx('shutter');
      setFlash((n) => n + 1);
      const blob = await toBlob(sheet);
      if (!blob) return;
      try {
        const id = await addPhoto(playerId, blob);
        setPhotos((all) => [{ id, src: link(blob), fresh: true }, ...all]);
      } catch (error) {
        console.warn('The photo could not be kept', error);
        setPhotos((all) => [{ id: `now-${Date.now()}`, src: link(blob), fresh: true }, ...all]);
      }
    }, 2100);
  }, [count, link, playerId, say, sfx, world]);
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
      setPhotos(all.map(({ id, blob }) => ({ id, src: link(blob) })));
    }
    say((all ?? now.current.photos).length ? SAY.album : SAY.empty);
  }, [clear, hush, link, playerId, say, sfx]);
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
      show = (i) => {
        setHeld(0);
        setAsk({ look: looks[i], at: i, of: looks.length });
        say(ASK[looks[i]]);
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
          say(PRAISE[(i + luck) % PRAISE.length]);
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
            say(SAY.strip);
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
      plan = planSnack({ mix: mixOf(kept.who[i], kept.mine), big: !little, n: kept.snack, luck });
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
            say(SAY.full);
          });
        },
        yuck(what, mouth) {
          sfx('boing');
          world.current.burst(mouth, 8, { colours: ['#9bd65a', '#c7e88f'] });
          say(SAY[what] ?? (plan.kind === 'food' ? SAY.yuck : SAY.again));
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
    const id = await addPhoto(playerId, blob).catch(() => `now-${Date.now()}`);
    setPhotos((all) => [{ id, src: link(blob), fresh: true }, ...all]);
  }, [link, playerId, sfx, strip]);

  // Nobody is looking: the camera is shut, and only his finger opens it again.
  const shutNow = useCallback(() => toDoor(), [toDoor]);
  const again = useCallback(() => {
    if (phase === 'door') say(SAY.door);
    else if (phase === 'copy' && ask) say(ASK[ask.look]);
    else if (phase === 'snack' && ask)
      say(ask.plan.kind === 'food' ? EAT[ask.plan.food] : ask.plan.kind === 'count' ? COUNT[ask.plan.step] : SAY.sum);
  }, [ask, phase, say]);
  return {
    ui: { save, phase, source, chosen, two, places, why, away, mix, ask, held, count, flash, photos, strip, mine, worn },
    act: {
      openCamera,
      openPhoto,
      openToy,
      toDoor,
      wear,
      choose,
      toMaker,
      put,
      roll,
      keep,
      wearMine,
      snap,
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
export const isAnimal = (who) => Boolean(ANIMAL[who]);
