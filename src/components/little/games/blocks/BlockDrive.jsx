import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Play, RotateCcw, Square } from 'lucide-react';
import { createDrive } from './driveScene.js';
import { CRYSTALS, finished } from './driveTrack.js';
import './blockDrive.css';

const START = { went: false, bridge: false, flag: false, got: [] };
const Wheel = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="21" fill="#3d4058" strokeDasharray="6 4.9" stroke="#3d4058" strokeWidth="5" />
    <circle cx="24" cy="24" r="12" fill="#f5ecdf" />
    <circle cx="24" cy="24" r="5" fill="#ffc53a" />
  </svg>
);
const Bridge = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M4 35C10 12 38 12 44 35" fill="none" stroke="#6f8fc4" strokeWidth="5" strokeLinecap="round" />
    <path d="M14 23v11M24 18v16M34 23v11" stroke="#6f8fc4" strokeWidth="3.4" />
    <rect x="2" y="32" width="44" height="7" rx="3.5" fill="#4e6da3" />
  </svg>
);
const Gem = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 3 39 20 24 45 9 20Z" fill="#a678ec" />
    <path d="M24 3 17 20 24 45 9 20Z" fill="#c8a5f8" />
    <path d="M9 20h30" stroke="#fff" strokeWidth="2" opacity=".6" />
  </svg>
);
const Flag = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M12 5v39" stroke="#5d6a8c" strokeWidth="5" strokeLinecap="round" />
    <path d="M13 7h28l-6 9 6 9H13Z" fill="#ffc53a" />
  </svg>
);

// A button that also hears a second finger, while the first one rests on an arrow. That makes no click.
const Tap = ({ onTap, ...rest }) => (
  <button type="button" onClick={onTap} onPointerUp={(e) => !e.isPrimary && onTap()} {...rest} />
);

// Takes what he built for a drive. Nothing moves until he presses something; from then on it follows the road by itself,
// and the arrows are for steering, hurrying and going back.
export default function BlockDrive({ name, vehicle, beside, world, night, playSfx, onDone, onClose }) {
  const host = useRef(null),
    scene = useRef(null),
    done = useRef(false),
    fingers = useRef(new Map()); // finger -> arrow
  const [going, setGoing] = useState(false);
  const [list, setList] = useState(START);
  const [won, setWon] = useState(0);
  const [broken, setBroken] = useState(false);
  const act = useRef({});
  useEffect(() => {
    act.current = {
      news(news, car) {
        setList({ went: car.went, bridge: car.bridge, flag: car.flag, got: car.got });
        if (news.includes('went')) playSfx?.(vehicle.flies ? 'launch' : 'whistle');
        if (news.includes('crystal')) playSfx?.(car.got.length === CRYSTALS.length ? 'chime' : 'sparkle');
        if (news.includes('cone')) playSfx?.('boing');
        if (news.includes('bridge')) playSfx?.('chime');
        if (finished(car) && !done.current) {
          done.current = true;
          setWon((n) => n + 1);
          playSfx?.('complete');
          onDone?.();
        }
      },
    };
  });
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'The test track');
    host.current.prepend(canvas);
    let made = null;
    try {
      made = createDrive(canvas, {
        vehicle,
        beside,
        world,
        night,
        reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
        onNews: (...news) => act.current.news(...news),
        onLost: () => setBroken(true),
      });
      scene.current = made;
    } catch (error) {
      console.warn('The test drive needs 3D pictures', error);
      queueMicrotask(() => setBroken(true));
    }
    return () => {
      scene.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [vehicle, beside, world, night]);

  const held = useCallback(
    (go) => scene.current?.press({ go, ...Object.fromEntries([...fingers.current.values()].map((way) => [way, true])) }),
    [],
  );
  const arrow = (way) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      fingers.current.set(e.pointerId, way);
      held(going);
    },
    onPointerUp: (e) => {
      fingers.current.delete(e.pointerId);
      held(going);
    },
    onLostPointerCapture: (e) => {
      fingers.current.delete(e.pointerId);
      held(going);
    },
    onContextMenu: (e) => e.preventDefault(),
  });
  const go = (on) => {
    if (!on) fingers.current.clear();
    setGoing(on);
    held(on);
    playSfx?.(on ? 'pop' : 'tap');
  };
  const again = () => {
    go(false);
    done.current = false;
    setList(START);
    scene.current?.reset();
    playSfx?.('whoosh');
  };
  const ways = [
    ['up', ArrowUp, 'Faster'],
    ['left', ArrowLeft, 'Left'],
    ['right', ArrowRight, 'Right'],
    ['down', ArrowDown, 'Back'],
  ];
  return (
    <section className="bd" role="dialog" aria-modal="true" aria-label="Test drive">
      <header className="bg-top">
        <Tap className="bg-round" aria-label="Back" onTap={onClose}>
          <ArrowLeft aria-hidden="true" />
        </Tap>
        <h1>{name || 'Test drive'}</h1>
      </header>
      <main ref={host} className="bd-stage">
        {broken && <p className="bk-broken">The track cannot be drawn just now. Go back and try again.</p>}
        <ul className="bd-list" aria-label="To try">
          <li data-done={list.went || undefined} aria-label="The wheels turn">
            <Wheel />
            <i>{list.went && <Check aria-hidden="true" />}</i>
          </li>
          <li data-done={list.got.length === CRYSTALS.length || undefined} aria-label="Find the crystals">
            <Gem />
            <b>
              {list.got.length}/{CRYSTALS.length}
            </b>
          </li>
          <li data-done={list.bridge || undefined} aria-label="Cross the bridge">
            <Bridge />
            <i>{list.bridge && <Check aria-hidden="true" />}</i>
          </li>
          <li data-done={list.flag || undefined} aria-label="Reach the flag">
            <Flag />
            <i>{list.flag && <Check aria-hidden="true" />}</i>
          </li>
        </ul>
        {won > 0 && (
          <div className="bd-party" key={won} aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => (
              <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--n': i }} />
            ))}
          </div>
        )}
        <div className="bd-pad" role="group" aria-label="Steer">
          {ways.map(([way, icon, word]) => (
            <button key={way} type="button" data-way={way} aria-label={word} {...arrow(way)}>
              {createElement(icon, { 'aria-hidden': true })}
            </button>
          ))}
        </div>
        <div className="bd-go">
          <Tap className="bd-drive" aria-pressed={going} onTap={() => go(!going)}>
            {going ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            <b>{going ? 'Stop' : 'Drive'}</b>
          </Tap>
          <Tap className="bd-reset" aria-label="Start again" onTap={again}>
            <RotateCcw aria-hidden="true" />
          </Tap>
        </div>
      </main>
    </section>
  );
}
