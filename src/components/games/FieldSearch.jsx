import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { DINO_SEARCH_SPOTS } from '../../data/dinoDetectiveBatch3.js';
import DinoIcon from '../shared/DinoIcon.jsx';
import ToyStage from '../shared/ToyStage.jsx';
import { buildCreature } from '../little/games/discoveryModel.js';
import { grove } from './trackGrove.js';
import { spotAt } from './trackClues.js';

const walking = { moving: true };
export function Walker({ world }) {
  const model = useCallback(() => {
    const animal = buildCreature(world.targetSpecies);
    const step = animal.pose;
    animal.width += 0.6;
    animal.height += 0.8;
    animal.pose = (ms, reduced, aspect, state) => {
      const walkingIn = !reduced && ms < 1200;
      animal.root.position.x = walkingIn ? -2.5 * (1 - ms / 1200) ** 2 : 0;
      return step(ms, reduced, aspect, walkingIn ? state : { moving: false });
    };
    return animal;
  }, [world]);
  return (
    <div className="case-animal" data-dino-model="">
      <ToyStage
        name="detective"
        label={world.targetName + ' · Drag to turn'}
        model={model}
        turnable
        state={walking}
      />
      <div aria-hidden="true">
        <DinoIcon species={world.targetSpecies} size={160} />
      </div>
    </div>
  );
}

function Clearing({ theme }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const lost = () => {
      delete canvas.dataset.ready;
    };
    if (!canvas.getContext('webgl2', { antialias: true })) return;
    let dispose;
    try {
      dispose = grove(canvas, theme);
    } catch {
      lost();
      return;
    }
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      dispose();
    };
  }, [theme]);
  return <canvas className="track-forest" ref={ref} aria-hidden="true" />;
}

export default function FieldSearch({ world, round, cluePlan, wrongSpot, chooseSpot, children }) {
  const area = useRef(null);
  const [drag, setDrag] = useState(null);
  const active = useRef(null);
  function track(e, drop = false) {
    if (active.current !== e.pointerId) return;
    const { left, top, width, height } = area.current.getBoundingClientRect();
    const x = e.clientX - left,
      y = e.clientY - top;
    const spot = spotAt(x, y, width, height);
    if (drop) {
      active.current = null;
      setDrag(null);
      if (spot) chooseSpot(spot.id);
    } else setDrag({ x, y, over: spot?.id });
  }
  return (
    <div
      className="case-board"
      ref={area}
      role="group"
      aria-label={world.name + ' search area'}
      data-dino-search=""
    >
      <Clearing theme={world.ambientId} />
      {children}
      {DINO_SEARCH_SPOTS.map((spot, index) => {
        const shown = cluePlan.revealTarget && spot.id === round.targetSpotId;
        const missed = wrongSpot === spot.id;
        return (
          <button
            type="button"
            key={spot.id}
            onClick={() => chooseSpot(spot.id)}
            className="case-cover"
            data-shown={shown}
            data-miss={missed}
            data-over={drag?.over === spot.id}
            aria-label={`${shown ? world.targetName : 'Search behind ' + spot.label}, spot ${index + 1} of 5${missed ? ', not here' : ''}${shown ? ', clue points here' : ''}`}
            style={{ left: spot.x + '%', top: spot.y + '%' }}
          >
            <span aria-hidden="true" className="case-fallback">
              {index === 1 || index === 4 ? '🪨' : '🌿'}
            </span>
            {shown && <DinoIcon species={world.targetSpecies} size={68} />}
            <b>{missed ? '×' : index + 1}</b>
          </button>
        );
      })}
      <div
        className="detective-lens"
        aria-hidden="true"
        data-drag={!!drag}
        style={drag ? { left: drag.x, top: drag.y } : undefined}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          active.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          track(e);
        }}
        onPointerMove={(e) => track(e)}
        onPointerUp={(e) => track(e, true)}
        onPointerCancel={() => {
          active.current = null;
          setDrag(null);
        }}
        onLostPointerCapture={() => {
          active.current = null;
          setDrag(null);
        }}
      >
        <Search strokeWidth={3} />
      </div>
    </div>
  );
}
