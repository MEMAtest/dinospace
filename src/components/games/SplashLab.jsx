import RangerPortrait from '../shared/RangerPortrait.jsx';
import Cue from '../shared/Cue.jsx';
import { useLayoutEffect, useRef, useState } from 'react';
import { Check, Hand, FilePlus2, Star } from 'lucide-react';
import { colourName, packSheet, unpackSheet, paintBoard, pigments, quests, shades } from './splashPaint.js';
import './splashLab.css';
import { speakGuide } from '../../data/guideVoice.js';
import { useGuide } from '../shared/useGuide.js';

const colours = shades.map(hex => hex && parseInt(hex.slice(1), 16));
// Keep just the last sheet per child in this tab while visiting the expedition.
// A single mask byte per pixel avoids retaining the undo stack across games.
const lastSheet = new Map();
function loaded(key) {
  try {
    const discoveries = JSON.parse(localStorage.getItem(key));
    return quests.filter(q => discoveries?.includes?.(q.mask)).map(q=>q.mask);
  } catch {return [];}
}
function draw(canvas, sheet, frame) {
  const {pixels} = sheet;
  const data = frame.data;
  for (let i=0; i<pixels.length; i++) {
    const mask = pixels[i];
    const j=i*4;
    if (!mask) {data[j+3]=0;continue;}
    const rgb=colours[mask];
    const glow = pixels[i-canvas.width*3] !== mask ? 33 : pixels[i+canvas.width*4] !== mask ? -30 : 0;
    data[j]=(rgb>>16)+glow;
    data[j+1]=((rgb>>8)&255)+glow;
    data[j+2]=(rgb&255)+glow;
    data[j+3]=255;
  }
  canvas.getContext('2d').putImageData(frame,0,0);
}
export default function SplashLab({prior, playerId, onLessons, playSfx, soundOn, speak}) {
  const canvas = useRef(null);
  const active = useRef(null);
  const board = useRef(null);
  const key = playerId+'_splash_discoveries_v1';
  const draftKey=playerId+'_splash_paper_v1';
  const [draft]=useState(()=>{
    try{return lastSheet.get(playerId) ?? unpackSheet(JSON.parse(localStorage.getItem(draftKey) || '{}'));}
    catch{return undefined;}
  });
  function keep(sheet,shade){
    const {width,height}=canvas.current;
    try{
      if(!sheet.pixels.some(Boolean)){
        lastSheet.delete(playerId);
        localStorage.removeItem(draftKey);
        return;
      }
      lastSheet.set(playerId,{width,height,pixels:sheet.pixels.slice(),shade});
      localStorage.setItem(draftKey,JSON.stringify({width,height,shade,runs:packSheet(sheet.pixels)}));
    }catch{setStorageError('Painting kept in this tab only.');}
  }
  const [wins,setWins] = useState(()=>loaded(key));
  const [paint,setPaint] = useState(prior?.paint??1);
  const [result,setResult] = useState(prior?.result??draft?.shade??1);
  const [notice,setNotice] = useState(prior?.notice??(draft?colourName(draft.shade)+'!':''));
  const [painted,setPainted] = useState(prior?.painted??Boolean(draft));
  const [canUndo,setCanUndo] = useState(prior?.sheet.canUndo??false);
  const [celebrate,setCelebrate] = useState(false);
  const [storageError,setStorageError] = useState('');
  const [savedScarf,setSavedScarf] = useState(false);
  const [look] = useState(()=>{
    try{return Number(localStorage.getItem(playerId+'_ranger_v1'))%6||0;}
    catch{return 0;}
  });
  const made = blendedText(notice) && quests.find(q=>q.mask===result);
  const goal = made || quests.find(q=>!wins.includes(q.mask));
  useGuide('colormix',{speak,soundOn});
  const say = line=>speakGuide(line,{speak,soundOn});
  const sfx = name=>{if(soundOn!==false) playSfx?.(name);};

  useLayoutEffect(()=>{
    const el=canvas.current;
    const saved=draft;
    let sheet=prior?.sheet;
    if(!sheet && saved){
      sheet=paintBoard(saved.width,saved.height);
      sheet.pixels.set(saved.pixels);sheet.mark(saved.shade);
    }
    function resize(){
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(2,2000/Math.max(w,h),Math.sqrt(1500000/(w*h)));
      const width=Math.max(1,Math.round(w*scale));
      const height=Math.max(1,Math.round(h*scale));
      if(board.current?.sheet===sheet && sheet && el.width===width && el.height===height)return;
      if(active.current)finish(active.current.id);
      el.width=width;el.height=height;
      if(sheet)sheet.resize(width,height);
      else sheet=paintBoard(width,height);
      const frame=el.getContext('2d').createImageData(width,height);
      board.current={sheet,frame};
      draw(el,sheet,frame);
    }
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[prior,playerId]);

  function render(){
    const {sheet,frame}=board.current;
    draw(canvas.current,sheet,frame);
    setCanUndo(sheet.canUndo);
  }
  function position(e){
    const el=canvas.current;
    const r=el.getBoundingClientRect();
    return [(e.clientX-r.left)*el.width/r.width,(e.clientY-r.top)*el.height/r.height];
  }
  function begin(x,y,id){
    if(active.current)return;
    const {sheet}=board.current;
    const r=Math.min(canvas.current.width,canvas.current.height)*.135;
    sheet.checkpoint();
    const stroke={id,x,y,r,hits:{},paint};
    active.current=stroke;
    sheet.daub(x,y,r,paint,stroke.hits);
    for(let i=0;i<13;i++){
      const t=i*2*Math.PI/13;
      const distance=r*(i%3===0?1.4:.84);
      sheet.daub(x+distance*Math.cos(t),y+distance*Math.sin(t),r*(i%3===0?.1:.27+.12*Math.sin(i*4)),paint,stroke.hits);
    }
    setPainted(true);setCelebrate(false);setSavedScarf(false);setNotice('');setStorageError('');
    render();sfx('pop');
  }
  function move(e){
    const path=active.current;
    if(!path||path.id!==e.pointerId)return;
    const [x,y]=position(e);
    const steps=Math.ceil(Math.hypot(x-path.x,y-path.y)/(path.r*.18));
    for(let i=1;i<=steps;i++){
      board.current.sheet.daub(path.x+(x-path.x)*i/steps,path.y+(y-path.y)*i/steps,path.r*.52,path.paint,path.hits);
    }
    path.x=x;path.y=y;
    if(steps)render();
  }
  function finish(id){
    const stroke=active.current;
    if(!stroke||stroke.id!==id)return;
    active.current=null;
    const blends=Object.keys(stroke.hits).map(Number).filter(mask=>stroke.hits[mask]>=18).sort((a,b)=>stroke.hits[b]-stroke.hits[a]);
    const shade=blends[0]||board.current.sheet.sample(stroke.x,stroke.y)||stroke.paint;
    setResult(shade);board.current.sheet.mark(shade);
    keep(board.current.sheet,shade);
    const discoveries=quests.filter(q=>blends.includes(q.mask)&&!wins.includes(q.mask));
    setNotice(colourName(shade)+(blends.length?'!':''));
    if(blends.length&&shade!==stroke.paint)say(`It makes ${colourName(shade)}.`);
    if(discoveries.length){
      const next=[...wins,...discoveries.map(q=>q.mask)];
      setWins(next);setCelebrate(true);sfx('success');
      try{localStorage.setItem(key,JSON.stringify(next));}
      catch{setStorageError('Stars stay here until you leave.');}
    }
  }
  function changeSheet(clear){
    if(active.current)return;
    const {sheet}=board.current;
    if(clear){sheet.clear();lastSheet.delete(playerId);}else sheet.undo();
    render();setPainted(sheet.pixels.some(Boolean));setCelebrate(false);setSavedScarf(false);
    keep(sheet,sheet.lastShade||paint);setResult(sheet.lastShade||paint);setNotice(clear?'':'Undone');
  }
  function saveScarf(){
    if(active.current)return;
    try{localStorage.setItem(playerId+'_expedition_scarf_v1',shades[result]);}
    catch{setStorageError('Could not save this scarf. Try again.');return;}
    setSavedScarf(true);sfx('success');
  }
  function swatch(mask){
    return <span><i style={{backgroundColor:shades[mask]}}/>{colourName(mask)}</span>;
  }
  return <main className="splash-lab" data-board-focus="">
    <header>
      <h1>Colour Mixing Lab</h1>
      <button className="splash-draw" onClick={()=>onLessons({...board.current,playerId,paint,result,notice,painted},true)}>🎨 Draw &amp; colour</button>
      <button onClick={()=>onLessons({...board.current,playerId,paint,result,notice,painted})}><Cue kind="lessons">Lessons</Cue></button>
    </header>
    <div className="splash-goal">
      {goal?<><span className="splash-make">{made?'You made':'Make'} {goal.name.toLowerCase()}</span>
        <span aria-label={colourName(goal.a)+' plus '+colourName(goal.b)} className="splash-equation">
          {swatch(goal.a)}+{swatch(goal.b)}={swatch(goal.mask)}
        </span></>:<span>Rainbow artist!</span>}
      <strong><Star fill="#ffcd33"/>{wins.length}/{quests.length}</strong>
    </div>
    <div className="splash-paper">
      <canvas data-paint-pad="" ref={canvas} tabIndex={0} aria-label="Paint here. Tap or drag to paint. Press Space to splash in the middle."
        onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat){begin(canvas.current.width/2,canvas.current.height/2,'key');finish('key');}}}}
        onPointerDown={e=>{if(e.isPrimary&&e.button===0){e.currentTarget.setPointerCapture(e.pointerId);begin(...position(e),e.pointerId);}}}
        onPointerMove={move} onPointerUp={e=>{move(e);finish(e.pointerId);}}
        onPointerCancel={e=>finish(e.pointerId)} onLostPointerCapture={e=>finish(e.pointerId)}/>
      {!painted&&<div className="splash-ghost" aria-hidden="true">
        <div style={{'--colour':shades[paint]}}><Hand/></div>
        <b className="said">Tap or drag to paint!</b>
      </div>}
      {painted&&<div className="splash-toast" role="status">
        {celebrate&&<Star fill="#ffce31"/>}{notice} {storageError||(!blendedText(notice)&&'· Paint on top to mix.')}
      </div>}
      {!painted&&storageError&&<span role="alert">{storageError}</span>}
      <button className="splash-new" disabled={!painted} onClick={()=>changeSheet(true)} aria-label="New sheet"><FilePlus2/></button>
    </div>
    <div className="splash-paints" role="group" aria-label="Choose a paint">
      {pigments.map((name,i)=><button key={name} aria-label={name+' paint'} aria-pressed={paint===1<<i}
        onClick={()=>{if(active.current)return;setPaint(1<<i);setResult(1<<i);setNotice(name);setCelebrate(false);setSavedScarf(false);sfx('click');say(name);}}>
        <span style={{'--colour':shades[1<<i]}}>{paint===1<<i&&<Check strokeWidth={4}/>}</span>{name}
      </button>)}
    </div>
    <footer>
      <button disabled={!canUndo} onClick={()=>changeSheet(false)}><Cue kind="undo">Undo</Cue></button>
      <button aria-label="Save scarf" aria-describedby="scarf-feedback" data-scarf-colour={shades[result]} onClick={saveScarf}>
        <RangerPortrait look={look} scarf={shades[result]}/>
        <span aria-live="polite">
          {savedScarf?'✓ Scarf saved!':'Save scarf'}
          <small id="scarf-feedback">{colourName(result)} · Dino ranger</small>
        </span>
      </button>
    </footer>
  </main>;
}
function blendedText(text){return text.endsWith('!');}
