import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Lightbulb, LogOut, Rotate3d, Shrink, SkipForward, Star, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../../shared/Navigation.jsx';
import HandHint from '../../HandHint.jsx';
import { stopGuide } from '../../../../data/guideVoice.js';
import { rewardClaimToken } from '../../../../data/playerRewards.js';
import { withMates } from './blockBundles.js';
import { COLOURS, GRID, kitOf, PIECE, PIECES, shelvesIn, worldArt } from './blockCatalog.js';
import { eagerFor, happens } from './blockGoals.js';
import { LINES } from './blockHand.js';
import { compare } from './blockLogic.js';
import { keepsScene, laidOut, missionKey, MISSIONS, pictureOf, standing } from './blockMissions.js';
import { copied, painted, removed, spun, turned, whole } from './blockPick.js';
import { noiseOf } from './blockSwitch.js';
import { centred, CHALLENGES, LAB, STARTS } from './blockPlans.js';
import { besideOf, vehicleOf } from './driveTrack.js';
import * as shelfOf from './blockStore.js';
import { surpriseOf, surprises } from './blockSurprise.js';
import { trayFor, usedNext, withPiece } from './blockTray.js';
import { SAY } from './blockWords.js';
import { bring } from '../../../games/pip/cadetDoor.js';
import BlockCreations from './BlockCreations.jsx';
import BlockDrive from './BlockDrive.jsx';
import BlockMyWorld from './BlockMyWorld.jsx';
import BlockHome from './BlockHome.jsx';
import BlockPickers from './BlockPickers.jsx';
import BlockShelf, { BlockBox } from './BlockShelf.jsx';
import { ClearAll, PickBar, SideTools, SteeringWheel, Tool } from './BlockTools.jsx';
import { iconOf, useBlockWorld, useIcons } from './useBlockWorld.js';

const NONE = [];
const HOUSES = ['littlebase', 'littlehouse'].map((id) => LAB.find((one) => one.id === id).blocks);
const UNDOS = 60;

export default function BlockBuilder({
  playerId,
  bigKid,
  playSfx,
  speak,
  soundOn,
  onToggleSound,
  cancelNarration,
  onBack,
  onCelebrate,
  onGameEvent,
  onPhaseChange,
  onLaunchGame,
}) {
  const big = Boolean(bigKid);
  const size = big ? GRID.big : GRID.little;
  const [save, setSave] = useState(() => shelfOf.readSave(playerId, size));
  const saved = useRef(save);
  // A picture he copies: { id, target, blocks, picture }. A mission: { id, mission, blocks, picture, won }.
  const [copying, setCopying] = useState(null);
  const [tool, setTool] = useState('add');
  const [shelf, setShelf] = useState(() => kitOf(save.world) ?? 'build');
  const [tray, setTray] = useState(() => trayFor(save.world));
  const [used, setUsed] = useState(NONE); // what he has chosen, newest first
  const [box, setBox] = useState(false); // the box with every piece is open
  const [fresh, setFresh] = useState(NONE); // three new things to build
  const [piece, setPiece] = useState('block');
  const [colour, setColour] = useState('purple');
  const [hand, setHand] = useState(null); // { k, r }: he turned this piece, so the next one goes the same way
  const [picks, setPicks] = useState(NONE);
  const [alive, setAlive] = useState(null); // what is moving, after Go
  const [riding, setRiding] = useState(false);
  const [close, setClose] = useState(false); // zoomed in so far that some of the board is out of sight
  const [home, setHome] = useState(true); // the first screen
  const [driving, setDriving] = useState(null); // what is out on the test track
  const [open, setOpen] = useState(null);
  const [full, setFull] = useState(false);
  const [thumbs, setThumbs] = useState({});
  const [undoable, setUndoable] = useState(0);
  const [touched, setTouched] = useState(false);
  const [clearing, setClearing] = useState(0); // when he tapped Clear once
  const spot = useRef(null);
  const root = useRef(null),
    host = useRef(null),
    act = useRef({});
  const history = useRef({}),
    dropIn = useRef(false),
    last = useRef(-1),
    shown = useRef(null), // the block the bulb shows
    tried = useRef(false), // he pressed Go, and it is still like this
    told = useRef(new Set()),
    waking = useRef(null),
    noisy = useRef(0);
  const { world, broken } = useBlockWorld(host, act, size);

  const blocks = copying ? copying.blocks : (shelfOf.currentBlocks(save) ?? NONE);
  const context = copying ? 'copy' : shelfOf.currentId(save);
  const mission = copying?.mission;
  const place = mission?.world ?? (copying ? 'blank' : save.world),
    night = copying ? Boolean(mission?.night) : save.night;
  const result = useMemo(() => {
    if (!copying) return null;
    if (copying.mission) return standing(copying.mission, copying.blocks, size, copying.won);
    return compare(copying.target, copying.blocks, size);
  }, [copying, size]);
  const done = Boolean(result?.done);
  const going = Boolean(alive);
  const drives = useMemo(() => (!copying || done) && Boolean(vehicleOf(blocks)), [copying, done, blocks]);
  // Building together: the next block glows, and a tap anywhere adds it. In a mission the big one finds his own way.
  const together = Boolean(copying) && (!big || !mission);
  // Holes he can put anything in; his blocks go in there, and never through them.
  const gaps = useMemo(() => {
    const goal = !together && !done && mission?.goal;
    if (goal?.do !== 'fill' || goal.k) return undefined;
    return goal.cells.filter(([x, y, z]) => !copying.blocks.some((b) => b.x === x && b.y === y && b.z === z));
  }, [together, done, mission, copying]);
  const nextOne = (together && !done && result.missing[0]) || null;
  // In a mission the big one always sees one way to do it, and may do it in another.
  const idea = (mission && !together && !done && !result.extra.length && result.missing[0]) || null;
  // Everything is there; now it has to come alive.
  const ready = Boolean(mission) && !done && result.live && !result.missing.length && !result.extra.length;

  const sound = useRef(soundOn);
  useEffect(() => {
    sound.current = soundOn;
  }, [soundOn]);
  const say = useCallback(
    (line) => {
      if (sound.current) speak?.(line);
    },
    [speak],
  );
  // How a tool works is said once, so it never nags.
  const tell = (line) => {
    if (!line || told.current.has(line)) return false;
    told.current.add(line);
    say(line);
    return true;
  };

  const store = useCallback(
    (change) => {
      const next = { ...saved.current, ...change };
      saved.current = next;
      shelfOf.writeSave(playerId, next);
      setSave(next);
    },
    [playerId],
  );

  // The board as it is this instant: fingers can be quicker than the screen.
  const board = useRef({ blocks, picks });
  useEffect(() => {
    board.current = { blocks, picks };
  }, [blocks, picks]);
  const choosePicks = (some) => {
    const list = withMates(board.current.blocks, some); // a bigger piece goes as a whole
    board.current.picks = list;
    setPicks(list);
  };

  const rest = () => {
    shown.current = null;
    clearTimeout(waking.current);
    world.current?.live(false);
    setAlive(null);
    setClearing(0); // whatever he does next, Clear has to be asked again
  };
  useEffect(() => () => clearTimeout(waking.current), []);

  const setBlocks = (next) => {
    if (copying) {
      setCopying((now) => ({ ...now, blocks: next }));
      // A surprise is over in a minute, and never comes back: it is not kept half done.
      if (!surpriseOf(copying.id, big)) store(shelfOf.withCopy(saved.current, copying.id, next));
    } else store(shelfOf.withBlocks(saved.current, next));
  };
  const wake = () => {
    const found = world.current?.live(true, eagerFor(mission?.goal, board.current.blocks)) ?? {
      acts: [],
      rides: 0,
      buttons: 0,
      folk: 0,
      fun: 0,
    };
    setAlive(found);
    const lines = [
      found.folk && found.fun && SAY.friend,
      found.buttons && SAY.button,
      found.rides && (found.acts.some((a) => a === 'ride' || a === 'drive') ? SAY.ride : SAY.steer),
    ];
    // A train on the grass, or a boat on dry land, says what it needs.
    const lost = ['track', 'water'].find(
      (net) => blocks.some((b) => PIECE[b.k].rides === net && !PIECE[b.k].roams) && !blocks.some((b) => b.k === net),
    );
    if (lost) lines.push(SAY.needs[lost]);
    if (!found.folk && found.fun) lines.push(SAY.lonely);
    if (!lines.some((line) => tell(line)) && found.acts.length) tell(SAY.alive);
    return found.acts;
  };
  const win = (state, built) => {
    playSfx?.('complete');
    say(state.mission ? SAY.did : SAY.copied);
    clearTimeout(waking.current);
    if (!going) waking.current = setTimeout(wake, 1900);
    if (state.mission) setCopying((now) => ({ ...now, won: true }));
    if (surpriseOf(state.id, big)) {
      // The last few wait among his builds, and never take the room of his own.
      const made = saved.current.made + 1;
      store({ ...shelfOf.withSurprise(saved.current, built), made });
      onCelebrate?.('You built it!', 2, 0, 'blockbuilder', {
        quiet: true,
        rewardToken: rewardClaimToken('blockbuilder', `surprise-${made}`),
      });
      onGameEvent?.('blockbuilder', 'level_completed');
      return;
    }
    store(shelfOf.withFinished(saved.current, state.id, built, Date.now(), state.mission?.world));
    if (saved.current.done.includes(state.id)) return;
    store({ done: [...saved.current.done, state.id] });
    const rewardToken = rewardClaimToken('blockbuilder', `copy-${state.id}`);
    onCelebrate?.(state.mission ? 'You did it!' : 'You copied it!', 3, 0, 'blockbuilder', { quiet: true, rewardToken });
    onGameEvent?.('blockbuilder', 'level_completed');
  };

  // Puts the right block in his hand.
  const hold = (next) => {
    setPiece(next.k);
    setShelf(PIECE[next.k].shelf);
    setTray((now) => withPiece(now, used, next.k));
    setHand({ k: next.k, r: next.r });
    if (!PIECE[next.k].fixed) setColour(next.c);
  };
  // Every change can be undone, and is saved at once. A line drawn in one go is one change.
  const change = (next, { same = false, last: at = -1, picks: after = NONE, turned: byHand = false } = {}) => {
    // What a mission is about cannot be thrown away, and what is finished stays as it is.
    if (done || (mission && !keepsScene(mission, next))) {
      playSfx?.('oops');
      return;
    }
    if (!same) {
      const stack = history.current[context] ?? [];
      history.current[context] = [...stack.slice(1 - UNDOS), board.current.blocks];
      setUndoable(history.current[context].length);
    }
    last.current = at;
    shown.current = null;
    tried.current = false;
    board.current = { blocks: next, picks: after };
    setPicks(after);
    setAlive(null);
    setTouched(true);
    setClearing(0);
    if (byHand && next[at]) setHand({ k: next[at].g === undefined ? next[at].k : piece, r: next[at].r });
    setBlocks(next);
    if (!copying) return;
    const now = mission ? standing(mission, next, size) : compare(copying.target, next, size);
    if (idea && now.missing[0] && now.missing.length < result.missing.length) hold(now.missing[0]);
    if (now.done) win(copying, next);
    else if (mission && now.live && !now.missing.length && !now.extra.length && result.missing.length) say(SAY.press);
  };

  useEffect(() => {
    act.current = {
      now: () => ({
        ...board.current,
        size,
        tool,
        piece,
        colour,
        hand,
        next: nextOne,
        gaps,
        shown: shown.current ?? idea,
        locked: done || (together && !nextOne),
      }),
      change,
      picks: choosePicks,
      sound: (name) => playSfx?.(name),
      touched: () => {
        setTouched(true);
        if (together && ready) say(SAY.press);
      },
      drop: (left) => {
        if (left % 4 === 0) playSfx?.(left ? 'tap' : 'sparkle');
      },
      press: ({ kind, list }) => {
        const jet = kind === 'switch' && list.some((i) => board.current.blocks[i].k === 'jet');
        playSfx?.(jet ? 'launch' : noiseOf(kind));
      },
      ring: () => playSfx?.('doorbell'),
      ride: (inside) => {
        setRiding(inside);
        if (inside) playSfx?.('whistle');
      },
      horn: (kind) => playSfx?.(kind === 'track' ? 'whistle' : 'boing'),
      station: () => playSfx?.('chime'),
      couple: () => playSfx?.('clank'),
      // His friends make a little noise as they play, but never all at once.
      folk: (what, i) => {
        if (what === 'picked') {
          playSfx?.('chime');
          tell(SAY.where);
        } else if (what === 'sent') playSfx?.('sparkle');
        else if (what === 'cannot') playSfx?.('oops');
        else {
          if (what !== 'press' && performance.now() - noisy.current < 900) return;
          noisy.current = performance.now();
          const jet = what === 'press' && board.current.blocks[i]?.k === 'switch';
          playSfx?.(jet ? 'clank' : { board: 'pop', off: 'pop', slide: 'swish', bounce: 'boing', hello: 'chime' }[what]);
        }
      },
      close: (on) => setClose(on),
      beat: (life) => {
        if (mission && !done && happens(mission.goal, board.current.blocks, life)) win(copying, board.current.blocks);
      },
    };
  });

  useEffect(() => {
    onPhaseChange?.('play');
  }, [onPhaseChange]);
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    say(SAY.worlds);
  }, [say]);

  useEffect(() => {
    world.current?.setWorld(place);
  }, [world, place]);
  useEffect(() => {
    world.current?.setNight(night);
  }, [world, night]);
  useEffect(() => {
    world.current?.setBlocks(blocks, dropIn.current);
    dropIn.current = false;
  }, [world, blocks]);
  const glow = nextOne ?? idea;
  useEffect(() => {
    if (!going) world.current?.preview(glow, Boolean(glow));
  }, [world, glow, going, blocks]);
  const target = copying?.target ?? null;
  useEffect(() => {
    world.current?.frame(target);
  }, [world, target]);
  // The pointing hand stands on the next block, or in the middle of the board.
  useEffect(() => {
    const point = () => {
      const [x, y] = world.current?.spot(glow ?? { k: 'block', x: size / 2, y: 0, z: size / 2 }) ?? [0.5, 0.55];
      if (spot.current) Object.assign(spot.current.style, { left: `${x * 100}%`, top: `${y * 100}%` });
    };
    const timer = setInterval(point, 300);
    return () => clearInterval(timer);
  }, [world, glow, size]);
  useEffect(() => {
    world.current?.setPicks(picks);
  }, [world, picks, blocks]);

  // What belongs in this box comes first, and then what lies in it as well.
  const boxed = useMemo(
    () => [...PIECES.filter((p) => p.shelf === shelf), ...PIECES.filter((p) => p.also?.includes(shelf))],
    [shelf],
  );
  const inTray = useMemo(() => tray.map((id) => PIECE[id]), [tray]);
  const drawn = useMemo(() => (box ? [...new Set([...inTray, ...boxed])] : inTray), [box, inTray, boxed]);
  const icons = useIcons(world, drawn, colour, hand);

  // ---- the shelf of pieces and the tools ------------------------------------
  const choose = (id) => {
    setBox(false);
    setTray(withPiece(tray, used, id));
    setUsed(usedNext(used, id));
    if (tool === 'add' && piece === id && !going) return; // it is in his hand already
    rest();
    choosePicks(NONE);
    last.current = -1;
    setPiece(id);
    setHand(null);
    setTool('add');
    playSfx?.('tap');
    const { rides, roams } = PIECE[id];
    if (rides && !roams && !blocks.some((b) => b.k === rides)) tell(SAY.needs[rides]);
    else if (LINES.has(id)) tell(SAY.line);
  };
  const chooseColour = (id) => {
    rest();
    setColour(id);
    const next = painted(blocks, picks, id);
    if (next) {
      playSfx?.('chime');
      change(next.blocks, { picks });
      return;
    }
    playSfx?.('tap');
    if (tool !== 'paint') setTool('add');
  };
  const chooseTool = (id) => {
    rest();
    // With blocks picked, the tool works on all of them at once.
    if (picks.length && id !== 'pick') {
      const next =
        id === 'turn' ? turned(blocks, picks, size) : id === 'off' ? removed(blocks, picks) : painted(blocks, picks, colour);
      playSfx?.(!next ? 'oops' : id === 'turn' ? 'swish' : id === 'off' ? 'pop' : 'chime');
      if (next) change(next.blocks, { picks: next.picks });
      else if (id === 'turn') world.current?.refuse(picks);
      return;
    }
    // Turn starts with the block he has just put down.
    if (id === 'turn' && blocks[last.current]) {
      const next = spun(blocks, last.current, size);
      playSfx?.(next ? 'swish' : 'oops');
      if (next) change(next, { last: last.current, turned: true });
      setTool('turn');
      return;
    }
    playSfx?.('tap');
    choosePicks(NONE);
    const next = tool === id ? 'add' : id;
    setTool(next);
    if (next !== 'add') tell(SAY[next]);
  };
  const withPicks = (make, noise) => () => {
    const next = make();
    playSfx?.(next ? noise : 'oops');
    if (next) change(next.blocks, { picks: next.picks });
    else world.current?.refuse(picks);
  };
  const isNamed = () => Boolean(saved.current.items[shelfOf.currentId(saved.current)]?.name);
  const isPlain = (list) => STARTS.some((s) => JSON.stringify(centred(s.make(), size)) === JSON.stringify(list));
  // All of it goes, but only on the second tap; Undo brings it back.
  useEffect(() => {
    if (!clearing) return undefined;
    const timer = setTimeout(() => setClearing(0), 4500);
    return () => clearTimeout(timer);
  }, [clearing, blocks]);
  const clear = () => {
    if (!blocks.length) return;
    if (!clearing) {
      rest();
      setClearing(performance.now());
      playSfx?.('tap');
      say(SAY.clear);
      return;
    }
    if (performance.now() - clearing < 450) return; // two quick taps are only one
    const was = saved.current.items[shelfOf.currentId(saved.current)],
      worth = !isPlain(blocks) || isNamed();
    setTool('add');
    playSfx?.('whoosh');
    change(mission ? mission.scene : NONE);
    // What he cleared waits among his builds, in case he wants it after all.
    if (!copying && worth) store(shelfOf.withCleared(saved.current, blocks, Date.now(), undefined, was));
  };
  const undo = () => {
    const before = history.current[context]?.pop();
    if (!before) return;
    setUndoable(history.current[context].length);
    rest();
    last.current = -1;
    choosePicks(NONE);
    playSfx?.('swish');
    setBlocks(before);
    if (!copying) store(shelfOf.withoutCleared(saved.current, before));
  };

  // ---- Go! ------------------------------------------------------------------
  const toggleGo = () => {
    choosePicks(NONE);
    if (tool === 'pick') setTool('add');
    if (going) {
      rest();
      playSfx?.('tap');
      return;
    }
    tried.current = true;
    if (!blocks.length) {
      playSfx?.('oops');
      say(SAY.start);
      return;
    }
    const acts = wake();
    playSfx?.(
      acts.includes('ride') || acts.includes('drive')
        ? 'whistle'
        : acts.includes('fly') || acts.includes('hover')
          ? 'launch'
          : 'sparkle',
    );
    if (!copying && blocks.length >= 8 && !save.cheered) {
      store({ cheered: true });
      onCelebrate?.('It’s alive!', 2, 0, 'blockbuilder', {
        quiet: true,
        rewardToken: rewardClaimToken('blockbuilder', 'first-go'),
      });
      onGameEvent?.('blockbuilder', 'level_completed');
    }
  };

  // ---- his builds, worlds and pictures --------------------------------------
  const drawThumbs = (list) => {
    const wanted = list.filter(([id]) => !thumbs[id]);
    if (!world.current || !wanted.length) return;
    const urls = world.current.pictures(
      wanted.map(([, items]) => items),
      220,
    );
    setThumbs((had) => ({ ...had, ...Object.fromEntries(wanted.map(([id], i) => [id, urls[i]])) }));
  };
  const roll = (not) => {
    const three = surprises(3, big, { not });
    setFresh(three);
    return three;
  };
  const openPicker = (which, { quiet = false, full: noRoom = false } = {}) => {
    rest();
    choosePicks(NONE);
    setBox(false);
    if (!quiet) playSfx?.('tap');
    const ground = new Set(['tree', 'pine', 'dino', 'person', 'lamp']);
    if (which === 'build') drawThumbs([...roll(), ...CHALLENGES].map((c) => [c.id, c.blocks]));
    else if (which === 'missions') drawThumbs(MISSIONS.map((m) => [missionKey(m.id), pictureOf(m)]));
    else if (which === 'places') drawThumbs(STARTS.map((s) => [s.id, s.make().filter((b) => b.y > 0 || !ground.has(b.k))]));
    setFull(noRoom);
    setOpen(which);
    if (!quiet && which !== 'mine' && which !== 'ours') say(SAY.choose);
  };
  const reroll = () => {
    playSfx?.('sparkle');
    drawThumbs(roll().map((c) => [c.id, c.blocks]));
  };
  const anew = (place) => {
    if (place) {
      setShelf(kitOf(place) ?? 'build');
      setTray(trayFor(place));
      setUsed(NONE);
    }
    setPiece('block');
    setTool('add');
    setHand(null);
    last.current = -1;
    choosePicks(NONE);
    world.current?.seeAll();
  };
  // From the first screen, or a menu, to the board.
  const enter = () => {
    setOpen(null);
    setHome(false);
  };
  // A ready-made he has not touched is not worth a place on his shelf, but what he has seen there (it has a name) stays.
  const tidied = () => {
    const now = shelfOf.currentBlocks(saved.current);
    return now && isPlain(now) && !isNamed()
      ? { ...saved.current, ...shelfOf.without(saved.current, shelfOf.currentId(saved.current)) }
      : saved.current;
  };
  const isFull = (from) => {
    if (shelfOf.hasRoom(from)) return false;
    playSfx?.('oops');
    openPicker('mine', { quiet: true, full: true });
    say(SAY.full);
    return true;
  };
  // Something new goes beside what he had; nothing he made is ever replaced.
  const begin = (next, animate, to) => {
    const from = { ...tidied(), ...(to ? { world: to } : {}) };
    if (isFull(from)) return false;
    enter();
    setCopying(null);
    anew(from.world);
    dropIn.current = animate;
    store({ ...from, ...shelfOf.withNew(from, next) });
    setUndoable(0);
    playSfx?.(animate ? 'pop' : 'whoosh');
    return true;
  };
  const goTo = (from, more) => {
    enter();
    setCopying(null);
    anew(more.world);
    store({ ...from, ...more });
    setUndoable(history.current[shelfOf.currentId(saved.current)]?.length ?? 0);
    playSfx?.('pop');
  };
  const startCopy = (challenge, picture) => {
    rest();
    enter();
    history.current.copy = [];
    setUndoable(0);
    const target = centred(challenge.blocks, size);
    // He carries on where he left off, unless that picture is already finished.
    const begun = saved.current.copies[challenge.id] ?? NONE,
      so = compare(target, begun, size);
    // Every block that is there belongs, or the next one would have no place to go.
    const blocksNow = so.done || so.extra.length ? NONE : begun;
    setCopying({ id: challenge.id, target, blocks: blocksNow, picture: picture ?? thumbs[challenge.id] });
    anew();
    say(SAY.together);
  };
  const startMission = (one, picture) => {
    rest();
    enter();
    history.current.copy = [];
    setUndoable(0);
    const laid = laidOut(one, size),
      id = missionKey(one.id),
      begun = saved.current.copies[id];
    const from = begun && keepsScene(laid, begun) ? begun : laid.scene;
    setCopying({ id, mission: laid, blocks: from, picture: picture ?? thumbs[id] });
    anew(one.world);
    const first = standing(laid, from, size).missing[0];
    if (big && first) hold(first);
    say(one.say);
  };
  // After a surprise comes another surprise. After the last mission, any of the others.
  const nextSurprise = () => {
    const { kind } = surpriseOf(copying.id, big) ?? {},
      [next] = surprises(1, big, { not: kind });
    playSfx?.('sparkle');
    startCopy(next, world.current?.pictures([next.blocks], 220)[0]);
  };
  const nextMission = () => {
    const here = MISSIONS.findIndex((m) => missionKey(m.id) === copying.id);
    const others = [...MISSIONS.slice(here + 1), ...MISSIONS.slice(0, here)];
    const to =
      others.find((m) => !saved.current.done.includes(missionKey(m.id))) ?? others[Math.floor(Math.random() * others.length)];
    startMission(to, world.current?.pictures([pictureOf(to)], 220)[0]);
  };
  const goHome = () => {
    rest();
    setBox(false);
    setCopying(null);
    anew(save.world);
    setHome(true);
    playSfx?.('tap');
  };
  // An empty board in the world he has picked. What stood there is among his builds.
  const freeBuild = () => {
    if (shelfOf.currentBlocks(saved.current)?.length) {
      if (begin(NONE, false)) say(SAY.start);
      return;
    }
    if (isFull(saved.current)) return;
    goTo(saved.current, { world: save.world });
    say(SAY.start);
  };
  const pickWorld = (id) => {
    if (id === save.world) {
      freeBuild();
      return;
    }
    playSfx?.('pop');
    store({ ...tidied(), world: id });
  };
  const turnNight = () => {
    store({ night: !save.night });
    playSfx?.('chime');
    say(save.night ? SAY.day : SAY.night);
  };
  // To the test track, with what is on his board or one of his creations.
  const testDrive = ({ id, name, blocks: list, world: to }) => {
    rest();
    playSfx?.('pop');
    setDriving({ id, name, vehicle: vehicleOf(list), beside: besideOf(shelfOf.onShelf(saved.current), HOUSES), world: to });
  };
  const leave = () => {
    cancelNarration?.();
    stopGuide();
    onBack?.();
  };
  // The bulb shows the next block to add, or the one that does not belong.
  const hint = () => {
    if (!result || done) return;
    const wrong = [...result.extra, ...(tried.current && !result.missing.length ? result.spare : [])].at(-1);
    if (mission && !result.missing.length && wrong === undefined) {
      say(result.live ? SAY.press : mission.say);
      return;
    }
    rest();
    say(SAY.hint);
    playSfx?.('sparkle');
    if (wrong !== undefined) {
      setTool('off');
      world.current?.flag(wrong);
      return;
    }
    const next = result.missing[0];
    setTool('add');
    hold(next);
    shown.current = next;
    world.current?.preview(next, true);
  };
  const turnView = () => {
    world.current?.turn(Math.PI / 4);
    playSfx?.('tap');
  };

  return (
    <div
      ref={root}
      className={`bk ${big ? '' : 'bk-little'}`}
      data-together={together || undefined}
      data-copying={Boolean(copying) || undefined}
      data-riding={riding || undefined}
    >
      <header className="bk-top">
        <GameBackButton label="Back" onClick={goHome} />
        <button type="button" className="bk-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
      </header>

      <main
        ref={host}
        className="bk-stage"
        data-night={night || undefined}
        data-tool={tool}
        style={{ backgroundImage: `url(${worldArt(place)})` }}
      >
        {broken && <p className="bk-broken">The blocks cannot be drawn just now. Go back and try again.</p>}
        {!riding && (
          <button type="button" className="bk-turn is-left" aria-label="Turn the board" onClick={turnView}>
            <Rotate3d aria-hidden="true" />
          </button>
        )}
        <span className="bk-spot" ref={spot} />
        {close && !riding && (
          <button
            type="button"
            className="bk-turn is-all"
            aria-label="See the whole board"
            onClick={() => {
              world.current?.seeAll();
              playSfx?.('swish');
            }}
          >
            <Shrink aria-hidden="true" />
          </button>
        )}
        {picks.length > 0 && !going && (
          <PickBar
            onWhole={() => {
              playSfx?.('sparkle');
              choosePicks(whole(blocks, picks));
            }}
            onCopy={withPicks(() => copied(blocks, picks, size), 'pop')}
            onDone={() => {
              playSfx?.('tap');
              choosePicks(NONE);
              setTool('add');
            }}
          />
        )}
        {tool === 'off' && !going && blocks.length > (mission?.scene.length ?? 0) && !done && (
          <ClearAll clearing={clearing > 0} onClear={clear} />
        )}
        {alive?.rides > 0 && !riding && !(copying && drives) && (
          <button type="button" className="bk-ride" aria-label="Ride inside" onClick={() => world.current?.ride()}>
            <SteeringWheel />
            <b aria-hidden="true">Ride</b>
          </button>
        )}
        {drives && !riding && !picks.length && (!going || copying) && (tool !== 'off' || going) && (
          <button
            type="button"
            className="bk-ride is-drive"
            aria-label="Test drive"
            onClick={() => testDrive({ id: context, ...save.items[context], blocks })}
          >
            <Flag aria-hidden="true" />
            <b aria-hidden="true">Drive</b>
          </button>
        )}
        {riding && (
          <div className="bk-inside">
            <Tool icon={LogOut} word="Out" label="Get out" className="bk-getout" onClick={() => world.current?.ride(null)} />
            {alive?.rides > 1 && (
              <Tool icon={SkipForward} word="Next" label="Ride in the next one" onClick={() => world.current?.ride()} />
            )}
          </div>
        )}
        {copying && !riding && (
          <div className="bk-target" data-done={done || undefined}>
            {mission ? (
              <button
                type="button"
                className="bk-ask"
                aria-label="Tell me again"
                onClick={() => {
                  say(mission.say);
                  playSfx?.('tap');
                }}
              >
                <img src={copying.picture} alt="" draggable={false} />
                <Volume2 aria-hidden="true" />
              </button>
            ) : (
              <img src={copying.picture} alt="The picture to copy" draggable={false} />
            )}
            <span className="bk-pips" aria-label={`${result.found} of ${result.total} right`}>
              {Array.from({ length: result.total > 1 ? result.total : 0 }, (_, i) => (
                <i key={i} data-on={i < result.found || undefined} />
              ))}
            </span>
            {done ? (
              <button
                type="button"
                className="bk-next"
                aria-label={mission ? 'Next mission' : 'Build something new'}
                onClick={() => (mission ? nextMission() : nextSurprise())}
              >
                <Star aria-hidden="true" />
                <b aria-hidden="true">Next</b>
              </button>
            ) : (
              big &&
              mission && (
                <button type="button" className="bk-hint" aria-label="Show me the next block" onClick={hint}>
                  <Lightbulb aria-hidden="true" />
                </button>
              )
            )}
          </div>
        )}
      </main>

      <SideTools
        {...{ big, tool, going, ready }}
        undoable={done ? 0 : undoable}
        onUndo={undo}
        onTool={chooseTool}
        onGo={toggleGo}
      />
      <BlockShelf
        pieces={inTray}
        iconOf={iconOf(colour, hand)}
        piece={tool === 'add' ? piece : null}
        painting={tool === 'paint'}
        colours={COLOURS}
        {...{ icons, colour }}
        onPiece={choose}
        onCarry={(phase, x, y) => world.current?.carry(phase, x, y)}
        onColour={chooseColour}
        onPaint={() => chooseTool('paint')}
        onBox={() => {
          rest();
          choosePicks(NONE);
          playSfx?.('tap');
          setBox(true);
        }}
      />
      {box && (
        <BlockBox
          shelves={shelvesIn(place)}
          pieces={boxed}
          iconOf={iconOf(colour, hand)}
          {...{ shelf, icons, piece }}
          onShelf={(id) => {
            setShelf(id);
            playSfx?.('tap');
          }}
          onPiece={choose}
          onClose={() => setBox(false)}
        />
      )}

      {home && (
        <BlockHome
          world={save.world}
          night={save.night}
          soundOn={soundOn}
          onBack={leave}
          onSound={onToggleSound}
          onFree={freeBuild}
          onChallenge={() => openPicker('build')}
          onMine={() => openPicker('mine')}
          onMyWorld={() => openPicker('ours')}
          onWorld={pickWorld}
          onNight={turnNight}
        />
      )}
      {open === 'ours' && (
        <BlockMyWorld
          {...{ playerId, save, store, playSfx, say }}
          onNew={freeBuild}
          onClose={() => {
            setOpen(null);
            playSfx?.('tap');
          }}
        />
      )}
      {open === 'mine' && (
        <BlockCreations
          boardRef={world}
          {...{ playerId, save, store, full, playSfx, say }}
          onNew={() => begin(NONE, false)}
          onOpen={(id) => {
            const from = id === shelfOf.currentId(saved.current) ? saved.current : tidied();
            goTo(from, shelfOf.withOpen(from, id));
          }}
          onBegin={(list, to) => begin(list, true, to)}
          onDrive={testDrive}
          onCode={(id) => {
            playSfx?.('launch');
            bring(id);
            onLaunchGame?.('codecadets');
          }}
          onRoom={() => setFull(!shelfOf.hasRoom(saved.current))}
          onClose={() => {
            playSfx?.('tap');
            setOpen(null);
          }}
        />
      )}
      <BlockPickers
        open={open === 'mine' || open === 'ours' ? null : open}
        {...{ thumbs, save, fresh }}
        onTab={openPicker}
        onDice={reroll}
        onClose={() => setOpen(null)}
        onStart={(s) => begin(centred(s.make(), size), true, s.world)}
        onCopy={(one) => startCopy(one)}
        onMission={(one) => startMission(one)}
      />
      {driving && (
        <BlockDrive
          name={driving.name}
          vehicle={driving.vehicle}
          beside={driving.beside}
          world={driving.world ?? place}
          night={night}
          playSfx={playSfx}
          onDone={() =>
            onCelebrate?.('You did it!', 1, 0, 'blockbuilder', {
              quiet: true,
              rewardToken: rewardClaimToken('blockbuilder', `drive-${driving.id}`),
            })
          }
          onClose={() => {
            setDriving(null);
            playSfx?.('tap');
          }}
        />
      )}
      <HandHint
        show={!touched && !home && !open && !box && (Boolean(glow) || !blocks.length)}
        mode="tap"
        from={() => root.current?.querySelector('.bk-spot')}
      />
    </div>
  );
}
