import {stopSpeaking} from '../../../data/speakOut.js';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import { Volume2, VolumeX, Palette } from 'lucide-react';
import {expeditionFor, discover, readTrail, recordFind} from '../../../data/expedition.js';
import {createScene} from './expeditionScene.js';
import {MEALS, MEAL_MS, stride, steer} from './expeditionPace.js';
import {useGuide} from '../../shared/useGuide.js';
import './expedition.css';

const labels={plants:['🌿','Plants'],fish:['🐟','Fish'],meat:['🍖','Meat'],tracks:['🐾','Tracks'],egg:['🥚','Nest'],fossil:['🐚','Fossil'],lookout:['💎','Crystal']};
const sites=[['tracks',.21,.43],['egg',.78,.41],['fossil',.23,.8],['lookout',.78,.79]];
const clothes=['#eb5244','#13a885','#7a59de','#08a1df'];
function readPreference(key, fallback) {
  try {return localStorage.getItem(key)||fallback;}catch{return fallback;}
}

function Ranger({player,scarf,onPaint,onClose}){
  const key=player+'_ranger_v1';
  const [look,setLook]=useState(()=>Number(readPreference(key,0))%6||0);
  function change(){
    const next=(look+1)%6;
    setLook(next);
    try{localStorage.setItem(key,String(next));}catch{/* The outfit stays available during play. */}
  }
  return <div className="trail-ranger">
    <button aria-label="Change explorer" onClick={change}>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="41" r="37" fill="#ffda7b"/>
        <ellipse cx="40" cy="69" rx="23" ry="10" fill="#1a7662"/>
        <ellipse cx="40" cy="39" rx="26" ry="26" fill={['#9f5737','#633629','#ffcb97'][look%3]}/>
        <path d="M13 39Q6 0 42 8Q71 7 67 37L58 25Q34 32 19 25Z" fill="#372434"/>
        <path d="M12 26Q14 -2 43 3Q65 3 69 26Z" fill={look<3?'#ffd546':'#49ceaa'}/>
        <path d="M4 26H75" stroke={look<3?'#e99d32':'#07988e'} strokeWidth="7" strokeLinecap="round"/>
        {[29,51].map(x=><g key={x}><ellipse cx={x} cy="40" rx="4" ry="6" fill="#211927"/><circle cx={x+1} cy="38" r="1.6" fill="white"/></g>)}
        <path d="M34 51Q40 57 46 51" stroke="#471f28" strokeWidth="3" strokeLinecap="round" fill="none"/>
        <path d="M19 59Q40 66 61 59L57 69L68 77L53 79L49 71Q28 76 19 67Z" fill={scarf} stroke="#fff" strokeWidth="1.5"/>
      </svg>
    </button>
    {onPaint&&<button aria-label="Paint my scarf" onClick={()=>{onClose();onPaint('colormix',{replace:true});}}><Palette size={20}/></button>}
  </div>;
}

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
function Habitat({creature,biome,targets,arrive,art,eating}){
  const canvas=useRef(null),api=useRef(),options=useRef();
  const [flat,setFlat]=useState(false);
  useLayoutEffect(()=>{
    options.current={targets,arrive};
    api.current?.update(targets);
  },[targets,arrive]);
  useEffect(()=>{
    const el=canvas.current;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scene;
    function fallback(){el.dataset.ready='fallback';setFlat(true);}
    function lost(e){e.preventDefault();scene?.dispose();scene=null;fallback();}
    try {scene=createScene(el,creature.id,biome,reduced);el.dataset.ready='true';}catch{fallback();}
    el.addEventListener('webglcontextlost',lost);
    const pos={u:.5,v:.665},dir={u:0,v:0},keys=new Set();
    let heading=.45, dest=null, last=0, frame, lastDraw=-100, stoppedAt=-2000, near=null, current, pace=0, steps=0, meal=null;
    function resize(){
      scene?.resize(el.clientWidth||1,el.clientHeight||1,options.current.targets);
      lastDraw=-100;
    }
    const observer=new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const go=t=>{dest=t;keys.clear();};
    api.current={
      go, keys, stop(){keys.clear();dest=null;},
      update(next){if(current!==next){scene?.landmarks(next);current=next;lastDraw=-100;}}
    };
    function tick(ms){
      frame=requestAnimationFrame(tick);
      const dt=Math.min((ms-last)/1000,.12);
      last=ms;
      const du=keys.size ? Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')) : dest?dest.u-pos.u:0;
      const dv=keys.size ? Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp')) : dest?dest.v-pos.v:0;
      const distance=Math.hypot(du,dv);
      // Ease away from a standstill and slow down before the target.
      pace=meal||!distance?0:stride(pace,keys.size?1:distance,dt,reduced);
      const turn=steer(heading,meal?0:du,meal?0:dv,dt,reduced);
      heading=turn.heading;
      const f=distance&&!meal?Math.min(1,dt*pace*turn.drive/distance):0;
      const u=clamp(pos.u+f*du,.19,.81), v=clamp(pos.v+f*dv,.4,.82);
      dir.u=u-pos.u; dir.v=v-pos.v;
      steps+=scene?.stepLength(dir)??0;
      pos.u=u;pos.v=v;
      el.dataset.x=pos.u.toFixed(4);el.dataset.z=pos.v.toFixed(4);
      if(!scene){
        el.parentNode.style.setProperty('--u',pos.u*100+'%');
        el.parentNode.style.setProperty('--v',pos.v*100+'%');
      }
      // Stop with the mouth over the plate, not standing on top of the food.
      const reached=meal?null:options.current.targets.find(t=>(!dest?.id||dest.id===t.id)&&Math.hypot(pos.u-t.u,pos.v-t.v)<(MEALS.includes(t.id)?.13:.045));
      if(reached&&reached.id!==near){
        near=reached.id;stoppedAt=ms;dest=null;
        if(options.current.arrive(reached.id)==='eat') meal={id:reached.id,from:ms};
      }else if(!reached&&!meal)near=null;
      const eaten=meal?Math.min(1,(ms-meal.from)/MEAL_MS):0;
      if(meal){
        scene?.eat(options.current.targets,meal.id,eaten);
        if(eaten===1)meal=null;
      }
      if(f===1||!distance)dest=null;
      if(scene && (distance || ms-lastDraw>(reduced?1000:75) || lastDraw<0 || ms-stoppedAt<1100||meal)){
        scene.draw(pos,dir,ms,meal?eaten*4%1:ms-stoppedAt<1100?(ms-stoppedAt)/1100:0,steps,heading,dest);
        lastDraw=ms;
      }
    }
    frame=requestAnimationFrame(tick);
    return ()=>{
      cancelAnimationFrame(frame); observer.disconnect();api.current=null;
      el.removeEventListener('webglcontextlost',lost);scene?.dispose();
    };
  },[creature,biome]);
  function ground(e){
    const el=canvas.current;
    if(e.type==='pointerdown'){if(!e.isPrimary)return;el.setPointerCapture(e.pointerId);}
    if(!el.hasPointerCapture(e.pointerId))return;
    const rect=el.getBoundingClientRect();
    api.current?.go({u:clamp((e.clientX-rect.x)/rect.width,.19,.81),v:clamp((e.clientY-rect.y)/rect.height,.4,.82)});
  }
  return <div className="expedition-world" data-biome={biome}>
    <canvas ref={canvas} tabIndex={0} aria-label={'Move '+creature.name+' by tapping the ground or using arrow keys'}
      onPointerDown={ground} onPointerMove={ground} onPointerCancel={()=>api.current?.stop()}
      onKeyDown={e=>{if(e.key.startsWith('Arrow')){e.preventDefault();if(api.current){if(!api.current.keys.size)api.current.stop();api.current.keys.add(e.key);}}}}
      onKeyUp={e=>{api.current?.keys.delete(e.key);}} onBlur={()=>api.current?.stop()}/>
    {flat&&<div className="trail-fallback">{art}</div>}
    {targets.map(({id,u,v})=><button type="button" data-find={id} key={id} style={{left:u*100+'%',top:v*100+'%'}}
      onClick={()=>api.current?.go({id,u,v})} aria-label={'Go to '+labels[id][1]}>
      {flat&&<span aria-hidden="true">{labels[id][0]}</span>}<b>{labels[id][1]}</b>
      {eating===id&&<em className="trail-yum" aria-hidden="true">😋 Yum!</em>}
    </button>)}
  </div>;
}

export default function Expedition({playerId,creature,onChoose,onPaint,onAlbum,collected,collect,say,soundOn,toggle,art,titleRef,little,next,visit}){
  const trail=useMemo(()=>expeditionFor(creature),[creature]);
  const [scarf]=useState(()=>{const hex=readPreference(playerId+'_expedition_scarf_v1','');return /^#[a-f0-9]{6}$/i.test(hex)?hex:clothes[0];});
  const [keys,setKeys]=useState(()=>{try{return readTrail(localStorage,playerId,creature.id);}catch{return [];}});
  const [line,setLine]=useState('');
  const [failed,setFailed]=useState(false);
  const [eating,setEating]=useState(null);
  const settle=useRef();
  useEffect(()=>()=>clearTimeout(settle.current),[]);
  useGuide('dinodiscovery',{soundOn,enabled:!keys.length});
  const count=Object.keys(trail.facts).filter(k=>keys.includes(k)).length;
  const food=keys.includes('food'),done=count===5;
  const [replay,setReplay]=useState(()=>count===5);
  const targets=useMemo(()=>{
    const meals=[[trail.food==='fish'?'fish':'meat',.79,.61],['plants',.21,.61]];
    const list=replay ? [...sites,...meals] : food ? sites.filter(([id])=>!keys.includes(id)) : meals;
    return list.map(([id,u,v])=>({id,u,v}));
  },[food,keys,trail,replay]);
  const meal=trail.food==='fish'?'fish':'meat';
  const prompt=done?'All five found!':food?'Follow the golden rings!':little&&trail.food!=='both'?'Find the '+trail.food+'!':'Plants or '+meal+'?';
  const message=line||(!food?'Tap the ground to move. Find my food!':'Move to a treasure to learn about me.');
  function arrive(id){
    const key=discover(trail,id);
    if(!key){
      const clue='I eat '+trail.food+'. Can you find some?';
      setLine(clue);say(clue);return;
    }
    const fact=trail.facts[key];
    setLine(fact);say(fact);
    try{
      const saved=recordFind(localStorage,playerId,creature.id,key);
      // The find is saved at once. The plate stays until the meal is finished.
      if(key==='food'){
        setEating(id);
        clearTimeout(settle.current);
        settle.current=setTimeout(()=>{setEating(null);setKeys(saved);},MEAL_MS);
      }else setKeys(saved);
      const complete=Object.keys(trail.facts).every(k=>saved.includes(k));
      setFailed(complete&&(!done||failed||!collected)&&!collect(creature.id));
    }catch{setFailed(true);}
    return key==='food'?'eat':undefined;
  }
  return <main className="trail-game" data-board-focus="" data-scarf={scarf}>
    <div className="trail-top">
      <Ranger player={playerId} scarf={scarf} onPaint={onPaint} onClose={stopSpeaking}/>
      <h1 tabIndex={-1} ref={titleRef}>{creature.name}</h1>
      <button aria-label={soundOn?'Turn sound off':'Turn sound on'} onClick={toggle}>{soundOn?<Volume2/>:<VolumeX/>}</button>
    </div>
    <div className="trail-stage">
      <Habitat creature={creature} biome={trail.biome} targets={targets} arrive={arrive} art={art} eating={eating}/>
      {done&&<button className="trail-next" onClick={()=>visit(next)}><span aria-hidden="true">🦕</span> Meet {next.name} →</button>}
      <div className="trail-prompt"><strong>{eating?'Munch, munch, munch!':prompt}</strong><span data-fact-count="">★ {count}/5</span></div>
    </div>
    <div className="trail-footer">
      <button className="trail-fact" aria-live="polite" onClick={()=>say(message)}>{soundOn&&<Volume2 size={20}/>} <span className={little&&soundOn&&!line?'said':undefined}>{message}</span></button>
      {failed&&<p role="alert">Couldn’t save. Move away and try again.</p>}
      <div className="trail-actions">
        <button onClick={onChoose}><span aria-hidden="true">🦕 </span>{little?<span className="said">Choose a creature</span>:'Choose a creature'}</button>
        {done&&!replay&&<button onClick={()=>{setReplay(true);setLine('Move to any treasure to hear its story.');}}>Explore again</button>}
        <button onClick={onAlbum}>{done&&collected?'★ My sticker':little?<>⭐<span className="said">Stickers</span></>:'⭐ Stickers'}</button>
      </div>
    </div>
  </main>;
}
