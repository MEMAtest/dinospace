import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CodeXml,
  Copy,
  Dices,
  Flag,
  Hammer,
  Heart,
  ListRestart,
  LogOut,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { getPlayer } from '../../../../data/players.js';
import { SteeringWheel, Tool } from './BlockTools.jsx';
import { tileArt, worldArt, WORLDS } from './blockCatalog.js';
import { centred } from './blockPlans.js';
import { stages } from './blockNames.js';
import { useBlockWorld } from './useBlockWorld.js';
import { vehicleOf } from './driveTrack.js';
import { codable } from '../../../games/pip/cadetBuilds.js';

const NOISES = { board: 'pop', off: 'pop', slide: 'swish', bounce: 'boing', hello: 'chime', picked: 'chime', sent: 'sparkle' };
const QUIET = { empty: [], turntable: { turntable: true } };

const QUICK = 450; // two quick taps are only one

// One creation, close up: he turns it with a finger, plays with it, sees how it grew, takes its photo, or goes on building.
export default function BlockViewer({
  item, // { id, name, blocks, world, heart, cover }
  owner,
  mine,
  size,
  canCopy,
  playSfx,
  onBack,
  onBuild, // (blocks or null): null goes on with the build itself, blocks start a new one from there
  onName,
  onHeart,
  onPhoto,
  onBin,
  onArm,
  onDrive, // (): takes it to the test track
  onCode, // (): takes it to Code Cadets
}) {
  const host = useRef(null),
    act = useRef({}),
    drop = useRef(false),
    rung = useRef(0);
  const { world, broken } = useBlockWorld(host, act, size, QUIET.turntable);
  const grew = useMemo(() => stages(centred(item.blocks, size)), [item.blocks, size]);
  const [step, setStep] = useState(grew.length - 1);
  const at = Math.min(step, grew.length - 1),
    blocks = grew[at],
    whole = at === grew.length - 1;
  const [alive, setAlive] = useState(null);
  const [riding, setRiding] = useState(false);
  const [studio, setStudio] = useState(null); // the world behind it while he takes a photo
  const [photo, setPhoto] = useState(null);
  const [armed, setArmed] = useState(0); // when he tapped the bin once
  const [pics, setPics] = useState(QUIET.empty);

  useEffect(() => {
    act.current = {
      now: () => ({ blocks, picks: [], size, tool: 'add', piece: 'block', colour: 'white', hand: null, locked: true }),
      drop: (left) => {
        if (left % 2 === 0) playSfx?.(left ? 'tap' : 'sparkle');
      },
      press: ({ kind }) => playSfx?.(kind === 'switch' ? 'clank' : kind === 'door' ? 'doorbell' : 'tock'),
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
    world.current?.setWorld(item.world);
  }, [world, item.world]);
  // The camera stays on all of it, also while only the first blocks are there.
  useEffect(() => {
    world.current?.frame(grew.at(-1));
  }, [world, grew]);
  useEffect(() => {
    world.current?.setBlocks(blocks, drop.current);
    drop.current = false;
  }, [world, blocks]);
  useEffect(() => {
    const urls = grew.length > 1 ? world.current?.pictures(grew, 200) : null;
    if (urls) queueMicrotask(() => setPics(urls));
  }, [world, grew]);
  const drives = useMemo(() => Boolean(vehicleOf(item.blocks)), [item.blocks]);
  const codes = useMemo(() => mine && Boolean(codable(item.blocks)), [mine, item.blocks]);
  const inStudio = Boolean(studio);
  useEffect(() => {
    world.current?.setBare(inStudio);
  }, [world, inStudio]);
  useEffect(() => {
    if (!photo) return undefined;
    const timer = setTimeout(() => setPhoto(null), 2200);
    return () => clearTimeout(timer);
  }, [photo]);

  const still = () => {
    world.current?.live(false);
    setAlive(null);
    setRiding(false);
    setArmed(0);
  };
  const play = () => {
    if (alive) {
      still();
      playSfx?.('tap');
      return;
    }
    setStep(grew.length - 1);
    // All of it has to stand there before it comes alive.
    requestAnimationFrame(() => {
      const found = world.current?.live(true);
      if (!found) return;
      setAlive(found);
      playSfx?.(found.acts.includes('fly') || found.acts.includes('hover') ? 'launch' : found.rides ? 'whistle' : 'sparkle');
    });
  };
  const show = (i) => {
    still();
    playSfx?.('pop');
    setStep(i);
  };
  // Piece by piece, as he built it.
  const again = () => {
    still();
    playSfx?.('swish');
    world.current?.setBlocks([]);
    if (whole) world.current?.setBlocks([...blocks], true);
    else {
      drop.current = true;
      setStep(grew.length - 1);
    }
  };
  const snap = () => {
    const a = world.current?.angle() ?? 0.55,
      [url] = world.current?.pictures([grew.at(-1)], 480, [a]) ?? [];
    playSfx?.('tock');
    setPhoto({ url, w: studio });
    onPhoto({ a, w: studio });
    setStudio(null);
  };
  const back = () => {
    if (studio) {
      setStudio(null);
      playSfx?.('tap');
    } else onBack();
  };
  const maker = getPlayer(owner)?.name;

  return (
    <section
      className="bv"
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      data-studio={inStudio || undefined}
      data-riding={riding || undefined}
    >
      <header className="bg-top">
        <button type="button" className="bg-round" aria-label={studio ? 'No photo' : 'Back'} onClick={back}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1 key={item.name}>{item.name}</h1>
        {mine && !studio && (
          <button type="button" className="bg-round is-dice" aria-label="Another name" onClick={onName}>
            <Dices aria-hidden="true" />
          </button>
        )}
      </header>
      <main ref={host} className="bv-stage" style={{ backgroundImage: `url(${worldArt(studio ?? item.world)})` }}>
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
        {studio && <i className="bv-frame" aria-hidden="true" />}
        {photo && (
          <figure className="bv-photo" style={{ backgroundImage: `url(${worldArt(photo.w)})` }} aria-label="Your photo">
            <img src={photo.url} alt="" draggable={false} />
          </figure>
        )}
      </main>
      {studio ? (
        <div className="bv-studio">
          <div className="bv-places" role="group" aria-label="Behind it">
            {WORLDS.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-label={w.word}
                aria-pressed={studio === w.id}
                onClick={() => {
                  setStudio(w.id);
                  playSfx?.('pop');
                }}
              >
                <img src={tileArt(w)} alt="" draggable={false} />
              </button>
            ))}
          </div>
          <button type="button" className="bv-snap" aria-label="Take the photo" onClick={snap}>
            <Camera aria-hidden="true" />
          </button>
        </div>
      ) : (
        <aside className="bv-side">
          <p className="bv-who" data-who={owner}>
            {maker} made it
          </p>
          {mine && (
            <button type="button" className="bv-main" onClick={() => onBuild(whole ? null : blocks)}>
              <Hammer aria-hidden="true" />
              <b>{whole ? 'Keep building' : 'Build from here'}</b>
            </button>
          )}
          {!mine && canCopy && (
            <button type="button" className="bv-main" onClick={() => onBuild(blocks)}>
              <Copy aria-hidden="true" />
              <b>Make my own</b>
            </button>
          )}
          <button type="button" className="bv-play" aria-pressed={Boolean(alive)} onClick={play}>
            {alive ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            <b>{alive ? 'Stop' : 'Play with it'}</b>
          </button>
          {drives && (
            <button
              type="button"
              className="bv-play is-drive"
              onClick={() => {
                still();
                onDrive();
              }}
            >
              <Flag aria-hidden="true" />
              <b>Test drive</b>
            </button>
          )}
          {codes && (
            <button
              type="button"
              className="bv-play is-code"
              onClick={() => {
                still();
                onCode();
              }}
            >
              <CodeXml aria-hidden="true" />
              <b>Code it</b>
            </button>
          )}
          <div className="bv-small">
            <button
              type="button"
              aria-label="Take a photo"
              hidden={!mine}
              onClick={() => {
                still();
                setStep(grew.length - 1);
                setStudio(item.cover?.w ?? item.world);
                playSfx?.('tap');
              }}
            >
              <Camera aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Make another one like it"
              hidden={!mine || !canCopy}
              onClick={() => onBuild(blocks)}
            >
              <Copy aria-hidden="true" />
            </button>
            <button
              type="button"
              className="is-heart"
              aria-label="I love it"
              aria-pressed={Boolean(item.heart)}
              hidden={!mine}
              onClick={onHeart}
            >
              <Heart aria-hidden="true" />
            </button>
            <button
              type="button"
              className="is-bin"
              data-armed={armed || undefined}
              aria-label={armed ? 'Yes, throw it away' : 'Throw it away'}
              hidden={!mine}
              onClick={() => {
                if (armed && performance.now() - armed < QUICK) return;
                if (armed) onBin();
                else {
                  setArmed(performance.now());
                  onArm();
                }
              }}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
      {!studio && grew.length > 1 && (
        <nav className="bv-grew" aria-label="How it grew">
          <button type="button" className="bg-round" aria-label="Build it again, piece by piece" onClick={again}>
            <ListRestart aria-hidden="true" />
          </button>
          {grew.map((_, i) => (
            <button
              key={i}
              type="button"
              className="bv-step"
              aria-label={`Step ${i + 1}`}
              aria-pressed={i === at}
              onClick={() => show(i)}
            >
              {pics[i] && <img src={pics[i]} alt="" draggable={false} />}
              <b>{i + 1}</b>
            </button>
          ))}
        </nav>
      )}
    </section>
  );
}
