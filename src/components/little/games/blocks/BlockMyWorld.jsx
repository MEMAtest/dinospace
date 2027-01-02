import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Compass, LogOut, Minus, Mountain, PawPrint, Plus, Rotate3d, RotateCw, Shapes, Square, Trash2, Undo2 } from 'lucide-react'; // prettier-ignore
import { PLAYERS, isLittleExplorer } from '../../../../data/players.js';
import { SteeringWheel, Tool } from './BlockTools.jsx';
import { GRID, PIECE, tileArt, worldArt, WORLDS } from './blockCatalog.js';
import * as land from './blockMyWorld.js';
import { LAB } from './blockPlans.js';
import * as shelfOf from './blockStore.js';
import { SAY } from './blockWords.js';
import { noiseOf } from './blockSwitch.js';
import { useBlockWorld } from './useBlockWorld.js';
import './blockMyWorld.css';

const OPEN = { open: true },
  UNDOS = 80,
  NOISES = { board: 'pop', off: 'pop', slide: 'swish', bounce: 'boing', hello: 'chime', picked: 'chime', sent: 'sparkle' };
// Single pieces that make a land come alive, whatever he has built.
const BITS = ['person', 'dog', 'dino', 'cat', 'robot', 'cow', 'duck', 'car', 'bus', 'bike', 'lorry', 'boat', 'tree', 'palm', 'pine', 'flower', 'bush', 'rock', 'campfire', 'snowman', 'swing', 'slide', 'fence', 'lamp']; // prettier-ignore
const NAMES = { glider: 'Sky glider', moonrover: 'Moon rover', dinobuddy: 'Dino buddy', riverbridge: 'River bridge', littlebase: 'Little base', littlehouse: 'Little house', drawbridge: 'Drawbridge', windmill: 'Windmill', gearbox: 'Gear wall', digger: 'Digger', firetruck: 'Fire truck', rescuerover: 'Rescue rover', lift: 'Lift', mybot: 'Robot', mydino: 'Dino', mylongneck: 'Long neck', myflyer: 'Flying dino', factory: 'Box factory', circuit: 'Light show', smarthouse: 'Clever house' }; // prettier-ignore
const READY = LAB.map(({ id, blocks }) => ({ id, name: NAMES[id], blocks }));
const LOOSE = BITS.map((k, i) => ({
  id: k,
  name: PIECE[k].word,
  blocks: [{ k, x: 0, y: 0, z: 0, c: PIECE[k].fixed ?? ['red', 'yellow', 'purple', 'blue'][i % 4], r: 0 }],
}));
const IDS = PLAYERS.map((p) => p.id);
const gridOf = (id) => (isLittleExplorer(id) ? GRID.little : GRID.big);

// My World: one big land that both boys fill with what they have made. Tap a picture to put it there, drag it, turn it,
// and then go exploring: everything comes alive.
export default function BlockMyWorld({ playerId, save, store, playSfx, say, onNew, onClose }) {
  const host = useRef(null),
    act = useRef({});
  const { world, broken } = useBlockWorld(host, act, land.WORLD_SIZE, OPEN);
  const shelves = useMemo(
    () =>
      Object.fromEntries(
        IDS.map((id) => {
          const his = id === playerId ? save : shelfOf.readSave(id, gridOf(id));
          return [id, { ...his, ...shelfOf.withNames(his) }];
        }),
      ),
    [playerId, save],
  );
  useEffect(() => {
    const next = shelfOf.withNames(save);
    if (next.items !== save.items) store(next);
  }, [save, store]);
  const [now, setNow] = useState(() => {
    const kept = land.readWorld(IDS);
    return { ...kept, things: land.refreshed(kept.things, shelves) };
  });
  const live = useRef(now),
    past = useRef([]),
    held = useRef(null), // what his finger is moving
    fresh = useRef(-1), // the first block of something new, which drops in
    rung = useRef(0);
  const [undoable, setUndoable] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [alive, setAlive] = useState(null);
  const [riding, setRiding] = useState(false);
  const [close, setClose] = useState(false);
  const [nope, setNope] = useState(null); // the one there was no room for
  const [looks, setLooks] = useState(false); // choosing what the land looks like
  const lists = useMemo(
    () => ({
      ...Object.fromEntries(IDS.map((id) => [id, shelfOf.onShelf(shelves[id])])),
      ready: READY,
      bits: LOOSE,
    }),
    [shelves],
  );
  const [tab, setTab] = useState(() => [playerId, ...IDS].find((id) => lists[id].length) ?? 'ready');
  const [pics, setPics] = useState({});
  const { blocks, owner } = useMemo(() => land.laidOutWorld(now.things, now.look), [now]);
  const thing = now.things.find((t) => t.id === chosen);

  // What is on the screen, and kept when a change is finished.
  const put = (next, { keep = true, before = live.current } = {}) => {
    live.current = next;
    setNow(next);
    if (!keep) return;
    past.current = [...past.current.slice(1 - UNDOS), before];
    setUndoable(past.current.length);
    land.writeWorld(next);
  };
  const putThings = (things, how) => put({ ...live.current, things }, how);

  const noise = (name) => {
    if (performance.now() - rung.current < 120) return;
    rung.current = performance.now();
    playSfx?.(name);
  };
  useEffect(() => {
    const spotOf = ({ origin, dir }) => {
      const far = -origin[1] / Math.min(dir[1], -0.05);
      return [origin[0] + dir[0] * far, origin[2] + dir[2] * far];
    };
    // What he points at, or a small thing right beside his finger.
    const whose = (hit) => {
      if (!hit) return undefined;
      if (owner[hit.index] !== undefined) return owner[hit.index];
      const [x, , z] = hit.cell,
        small = live.current.things.filter((t) => t.blocks.length < 3 && Math.abs(t.x - x) < 2 && Math.abs(t.z - z) < 2);
      return small.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]?.id;
    };
    act.current = {
      grab: (hit) => whose(hit) !== undefined,
      finger: (phase, hit, line) => {
        if (phase === 'down') {
          const id = whose(hit),
            one = live.current.things.find((t) => t.id === id);
          setChosen(one ? id : null);
          held.current = null;
          if (!one) return null;
          const [x, z] = spotOf(line);
          held.current = { id, x: x - one.x, z: z - one.z, before: live.current };
          playSfx?.('tap');
        } else if (phase === 'move' && held.current && line) {
          const { id, x, z } = held.current,
            [gx, gz] = spotOf(line),
            next = land.moved(live.current.things, id, Math.round(gx - x), Math.round(gz - z));
          if (next !== live.current.things) {
            noise('tock');
            putThings(next, { keep: false });
          }
        } else if (held.current) {
          const { before } = held.current;
          held.current = null;
          if (before !== live.current) {
            playSfx?.('pop');
            put(live.current, { before });
          }
        }
        return null;
      },
      drop: (left) => {
        if (left % 2 === 0) noise(left ? 'tap' : 'sparkle');
      },
      close: (on) => setClose(on),
      press: ({ kind }) => playSfx?.(noiseOf(kind)),
      ring: () => playSfx?.('doorbell'),
      ride: (inside) => {
        setRiding(inside);
        if (inside) playSfx?.('whistle');
      },
      horn: (kind) => playSfx?.(kind === 'track' ? 'whistle' : 'boing'),
      station: () => playSfx?.('chime'),
      couple: () => playSfx?.('clank'),
      folk: (what) => {
        if (performance.now() - rung.current < 900 || !NOISES[what]) return;
        rung.current = performance.now();
        playSfx?.(NOISES[what]);
      },
    };
  });
  useEffect(() => {
    world.current?.setWorld(now.look);
  }, [world, now.look]);
  useEffect(() => {
    world.current?.setBlocks(blocks, fresh.current >= 0, blocks.length - fresh.current);
    fresh.current = -1;
  }, [world, blocks]);
  useEffect(() => {
    const one = now.things.find((t) => t.id === chosen);
    world.current?.setMat(
      [...new Set(one?.blocks.map((b) => `${one.x + b.x},${one.z + b.z}`))].map((at) => at.split(',').map(Number)),
    );
  }, [world, chosen, now]);

  // A page of pictures is drawn when he opens it for the first time.
  const shown = lists[tab];
  const draw = useCallback(
    (whose, list) => {
      const urls = world.current?.pictures(
        list.map((item) => item.blocks),
        180,
        list.map((item) => item.cover?.a),
      );
      if (urls) setPics((had) => ({ ...had, [whose]: urls }));
    },
    [world],
  );
  const drawn = Boolean(pics[tab]);
  useEffect(() => {
    if (drawn) return undefined;
    const frame = requestAnimationFrame(() => draw(tab, shown));
    return () => cancelAnimationFrame(frame);
  }, [drawn, draw, tab, shown]);

  const still = () => {
    world.current?.live(false);
    setAlive(null);
    setRiding(false);
  };
  const bring = (item) => {
    const from = IDS.includes(tab) ? { by: tab, from: item.id } : {},
      next = land.added(
        live.current.things,
        { name: item.name, blocks: item.blocks, ...from },
        close ? world.current?.middle() : undefined,
      );
    if (!next) {
      playSfx?.('oops');
      setNope({ id: item.id, at: performance.now() });
      return;
    }
    fresh.current = item.blocks.length;
    putThings(next);
    setChosen(next.at(-1).id);
    playSfx?.('swish');
  };
  const turn = () => {
    const next = land.spunRound(live.current.things, chosen);
    playSfx?.(next === live.current.things ? 'oops' : 'swish');
    if (next !== live.current.things) putThings(next);
  };
  const away = () => {
    putThings(land.removed(live.current.things, chosen));
    setChosen(null);
    playSfx?.('whoosh');
  };
  const undo = () => {
    const before = past.current.pop();
    if (!before) return;
    live.current = before;
    setNow(before);
    land.writeWorld(before);
    setUndoable(past.current.length);
    setChosen(null);
    playSfx?.('whoosh');
  };
  const nearer = (grow) => {
    const { blocks: list = [], x, z } = thing ?? {},
      [wide, deep] = thing ? land.wideOf(list) : [];
    world.current?.nearer(grow, thing && [x + wide / 2, z + deep / 2]);
    playSfx?.('tap');
  };
  const explore = () => {
    setChosen(null);
    setLooks(false);
    if (alive) {
      still();
      playSfx?.('tap');
      return;
    }
    const found = world.current?.live(true);
    if (!found) return;
    setAlive(found);
    playSfx?.('launch');
    if (found.rides) say(SAY.ride);
    else if (found.folk) say(SAY.friend);
  };
  const back = () => {
    if (alive) explore();
    else onClose();
  };

  return (
    <section className="bw" role="dialog" aria-modal="true" aria-label="My world" data-alive={Boolean(alive) || undefined}>
      <header className="bg-top">
        <button type="button" className="bg-round" aria-label="Back" onClick={back}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1>My world</h1>
        {!alive && (
          <button
            type="button"
            className="bg-round is-dice"
            aria-label="Change the land"
            aria-pressed={looks}
            onClick={() => {
              setLooks(!looks);
              playSfx?.('tap');
            }}
          >
            <Mountain aria-hidden="true" />
          </button>
        )}
        <button type="button" className="bw-explore" aria-pressed={Boolean(alive)} onClick={explore}>
          {alive ? <Square aria-hidden="true" /> : <Compass aria-hidden="true" />}
          <b>{alive ? 'Stop' : 'Explore'}</b>
        </button>
      </header>
      <main ref={host} className="bw-stage" style={{ backgroundImage: `url(${worldArt(now.look)})` }}>
        {broken && <p className="bk-broken">The blocks cannot be drawn just now. Go back and try again.</p>}
        {alive?.rides > 0 && !riding && (
          <button type="button" className="bk-ride" aria-label="Ride inside" onClick={() => world.current?.ride()}>
            <SteeringWheel />
            <b aria-hidden="true">Ride</b>
          </button>
        )}
        {riding && (
          <div className="bk-inside">
            <Tool icon={LogOut} word="Out" label="Get out" className="bk-getout" onClick={() => world.current?.ride(null)} />
          </div>
        )}
        {thing && !alive && (
          <div className="bw-tools" role="group" aria-label={thing.name || 'This one'}>
            <button type="button" aria-label="Turn it" onClick={turn}>
              <RotateCw aria-hidden="true" />
            </button>
            <button type="button" className="is-bin" aria-label="Take it out" onClick={away}>
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        )}
        {!alive && undoable > 0 && (
          <button type="button" className="bw-round is-undo" aria-label="Undo" onClick={undo}>
            <Undo2 aria-hidden="true" />
          </button>
        )}
        {!riding && (
          <>
            <button
              type="button"
              className="bw-round is-view"
              aria-label="Turn the land"
              onClick={() => {
                world.current?.turn(Math.PI / 4);
                playSfx?.('tap');
              }}
            >
              <Rotate3d aria-hidden="true" />
            </button>
            <div className="bw-zoom" role="group" aria-label="Closer or further">
              <button type="button" aria-label="Closer" onClick={() => nearer(1.45)}>
                <Plus aria-hidden="true" />
              </button>
              <button type="button" aria-label="Further" disabled={!close} onClick={() => nearer(1 / 1.45)}>
                <Minus aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </main>
      {!alive && looks && (
        <div className="bw-tray is-looks" role="group" aria-label="What the land looks like">
          {WORLDS.map((w) => (
            <button
              key={w.id}
              type="button"
              className="bw-look"
              aria-label={w.word}
              aria-pressed={now.look === w.id}
              onClick={() => {
                if (now.look !== w.id) put({ ...live.current, look: w.id });
                playSfx?.('pop');
              }}
            >
              <img src={tileArt(w)} alt="" draggable={false} />
            </button>
          ))}
        </div>
      )}
      {!alive && !looks && (
        <div className="bw-tray">
          <div className="bw-tabs" role="group" aria-label="Whose">
            {PLAYERS.map((p) => (
              <button key={p.id} type="button" aria-pressed={tab === p.id} onClick={() => setTab(p.id)}>
                <b>{p.name}</b>
              </button>
            ))}
            <button type="button" aria-label="Ready made" aria-pressed={tab === 'ready'} onClick={() => setTab('ready')}>
              <Shapes aria-hidden="true" />
            </button>
            <button type="button" aria-label="Friends and more" aria-pressed={tab === 'bits'} onClick={() => setTab('bits')}>
              <PawPrint aria-hidden="true" />
            </button>
          </div>
          <div className="bw-cards" key={tab}>
            {shown.map((item, i) => (
              <button
                key={nope?.id === item.id ? `${item.id}-${nope.at}` : item.id}
                type="button"
                className="bw-card"
                data-nope={nope?.id === item.id || undefined}
                data-full={!land.hasRoomFor(now.things, item.blocks) || undefined}
                aria-label={`Put ${item.name} here`}
                onClick={() => bring(item)}
              >
                {pics[tab]?.[i] && <img src={pics[tab][i]} alt="" draggable={false} />}
                <b>{item.name}</b>
                {IDS.includes(tab) && now.things.some((t) => t.by === tab && t.from === item.id) && (
                  <i>
                    <Check aria-hidden="true" />
                  </i>
                )}
              </button>
            ))}
            {IDS.includes(tab) && tab === playerId && (
              <button type="button" className="bw-card is-new" aria-label="Build something new" onClick={onNew}>
                <Plus aria-hidden="true" />
                <b>New build</b>
              </button>
            )}
            {!shown.length && tab !== playerId && <p>Nothing yet</p>}
          </div>
        </div>
      )}
    </section>
  );
}
