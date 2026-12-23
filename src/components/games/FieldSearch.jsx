import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Search, Beef, Fish, Leaf, Egg, Mountain, Footprints, Check } from 'lucide-react';
import { DINO_SEARCH_SPOTS } from '../../data/dinoDetectiveBatch3.js';
import DinoIcon from '../shared/DinoIcon.jsx';
import ToyStage from '../shared/ToyStage.jsx';
import { buildCreature } from '../little/games/discoveryModel.js';
import { grove } from './trackGrove.js';
import { spotAt, glassPosition } from './trackClues.js';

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

function Clearing({ theme, snapshot }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const lost = () => {
      delete canvas.dataset.ready;
    };
    if (!canvas.getContext('webgl2', { antialias: true })) return;
    let dispose;
    try {
      dispose = grove(canvas, theme, source => {
        const copy=snapshot.current ?? document.createElement('canvas');
        copy.width=source.width;
        copy.height=source.height;
        copy.getContext('2d').drawImage(source,0,0);
        snapshot.current=copy;
      });
    } catch {
      lost();
      return;
    }
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      dispose();
    };
  }, [theme,snapshot]);
  return <canvas className="track-forest" ref={ref} aria-hidden="true" />;
}

import { expeditionFor } from "../../data/expedition.js";
const tokens=[null,Footprints,Egg,Mountain];
const finds=['Food','Footprints','Nest','Habitat'];
const footprint='M14 12Q15 -9 19 11L20 15Q35 0 26 18L22 25Q16 31 10 25L6 18Q-3 0 12 15Z';

function Glass({drag,snapshot,paws,shown,world}) {
  const glass=useRef(null);
  const {x,y,w,h}=drag;
  const {left,top,radius}=glassPosition(x,y,w,h);
  useLayoutEffect(()=>{
    const canvas=glass.current;
    const ctx=canvas.getContext('2d');
    const zoom=2;
    const scale=canvas.width/(2*radius);
    ctx.setTransform(scale*zoom,0,0,scale*zoom,(radius-x*zoom)*scale,(radius-y*zoom)*scale);
    ctx.fillStyle='#c9e99d';
    ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    if(snapshot.current)ctx.drawImage(snapshot.current,0,0,w,h);
    ctx.fillStyle='#ffe990';
    ctx.strokeStyle='#603415';
    ctx.lineWidth=1.8;
    const path=new Path2D(footprint);
    for(const point of paws){
      ctx.save();
      ctx.translate(point.x*w/100,point.y*h/100);
      ctx.translate(-16,-16);
      ctx.fill(path);
      ctx.stroke(path);
      ctx.restore();
    }
  },[x,y,w,h,radius,paws,snapshot]);
  return <div className="field-glass" aria-hidden="true" style={{left,top,width:radius*2}}>
    <canvas width="330" height="330" ref={glass}/>
    {shown && <DinoIcon species={world.targetSpecies} size={radius*1.4}/>}
  </div>;
}

export default function FieldSearch({ world, round, cluePlan, checked, discoveries, recall, paws, chooseSpot, children }) {
  const snapshot=useRef(null);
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
    } else setDrag({ x, y, w:width,h:height, over: spot?.id });
  }
  return (
    <div
      className="case-board"
      ref={area}
      role="group"
      aria-label={world.name + ' search area'}
      data-dino-search=""
    >
      <Clearing theme={world.ambientId} snapshot={snapshot} />
      {children}
      {DINO_SEARCH_SPOTS.map((spot, index) => {
        const shown = cluePlan.revealTarget && spot.id === round.targetSpotId;
        const missed = checked.includes(spot.id);
        const found=discoveries.indexOf(spot.id);
        const Token=found===0 ? ({meat:Beef, fish:Fish, plants:Leaf}[expeditionFor({id:world.targetSpecies}).food] || Search) : tokens[found];
        return (
          <button
            type="button"
            key={spot.id}
            onClick={() => chooseSpot(spot.id)}
            className="case-cover"
            data-shown={shown}
            data-miss={missed}
            data-found={found>=0}
            data-reading={recall===found}
            aria-disabled={missed || undefined}
            data-over={drag?.over === spot.id}
            aria-label={found>=0 ? 'Hear clue '+(found+1)+' again · '+finds[found] : `${shown ? world.targetName : 'Search behind ' + spot.label}, spot ${index + 1} of 5${missed ? ', not here' : ''}${shown ? ', clue points here' : ''}`}
            style={{ left: spot.x + '%', top: spot.y + '%' }}
          >
            <span aria-hidden="true" className="case-fallback">
              {index === 1 || index === 4 ? '🪨' : '🌿'}
            </span>
            {shown && <DinoIcon species={world.targetSpecies} size={68} />}
            {Token ? <span className="case-token"><Token/><Check/></span> :
              <b>{missed ? '×' : index + 1}</b>}
          </button>
        );
      })}
      {drag && <Glass drag={drag} snapshot={snapshot} world={world}
        paws={cluePlan.trail==='none'?[]:paws}
        shown={cluePlan.revealTarget && drag.over===round.targetSpotId}/>}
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
