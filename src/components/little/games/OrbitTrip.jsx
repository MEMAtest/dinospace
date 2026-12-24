import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {useEffect,useRef,useState} from 'react';
import {Group,Scene,OrthographicCamera,WebGLRenderer,HemisphereLight,DirectionalLight} from 'three';
import {toolkit} from '../../shared/toyParts.js';
import {rocketModel} from './rocketModel.js';
import {variants} from './rocketWorkshop.js';
import {fly,starLanes,engineTime,wingResponse} from './orbitLogic.js';
import {sharpness} from '../../shared/graphics.js';
import './orbitTrip.css';

function release(root){
  const assets=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    assets.add(m.geometry);
    for(const material of [m.material].flat()){
      assets.add(material);
      for(const texture of Object.values(material))if(texture?.isTexture)assets.add(texture);
    }
  });
  assets.forEach(r=>r.dispose());
}

function buildSky(canvas,design,port,destination,refresh){
  const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  const scene=new Scene(),camera=new OrthographicCamera(-5,5,5,-5,.1,90);
  camera.position.z=35;
  const key=new DirectionalLight(0xfff7d7,2.4);
  key.position.set(6,8,6);
  const kit=toolkit(),{ball,ring}=kit;
  const world=new Group(),planet=new Group(),clouds=new Group(),stars=new Group();
  const rocket=rocketModel(design,'flight');
  scene.add(rocket.root,world,key,new HemisphereLight(0xffffff,0xa8a7ee,1.94));
  world.add(planet,clouds,stars);
  // Look out over the curved horizon at lift-off, then see the whole Earth.
  const globe=new Group();
  planet.add(globe);
  ball(globe,port.colour,0,0,0,1);
  for(const [a,b,r] of [[-.45,.54,.32],[-.26,.36,.21],[-.45,.2,.17],[-.24,-.16,.24],[-.24,-.41,.17],[-.31,-.57,.09],[.52,.45,.36],[.25,.21,.14],[.43,.02,.24],[.37,-.2,.15],[.71,-.32,.1]]){
    const patch=new Group();
    patch.position.set(a,b,Math.sqrt(1-a*a-b*b));
    patch.lookAt(patch.position.clone().multiplyScalar(2));
    globe.add(patch);
    ball(patch,port.shade,0,0,-.035,r*1.13,.82*r,.073);
  }
  let disposed=false;
  // Share the correctly mapped Earth model with Solar System Explorer.
  // Keep the lightweight globe for flights that start offline.
  if(port.name==="Earth" && navigator.onLine)new GLTFLoader().load('/models/solar-v3/earth.glb',({scene:model})=>{
    if(disposed){release(model);return;}
    globe.visible=false;
    model.rotation.y=-.28;
    planet.add(model);
    canvas.dataset.earth='globe';
    refresh();
  },undefined,()=>{canvas.dataset.earth='simple';});
  ring(planet,0xa6f7ff,0,1.015,.017,true).rotation.x=0;
  for(let i=0;i<9;i++){
    const puff=new Group();
    clouds.add(puff);
    for(let j=-1;j<=1;j++)ball(puff,0xf7faff,.65*j,j?0:.19,0,.68,j?.32:.5,.54);
  }
  const moon=new Group();
  stars.add(moon);
  ball(moon,destination.colour,0,0,0,1);
  for(const [x,y,r] of [[-.4,.3,.28],[.35,-.24,.33],[.24,.57,.16],[-.29,-.55,.1]])
    ball(moon,destination.shade,x,y,Math.sqrt(1-x*x-y*y)-.045,r,r,.085);

  for(let i=0;i<45;i++)ball(stars,0xfff3b2,0,0,-8,i%5?.034:.062,undefined,undefined,true);
  let w,h,s;
  return {
    resize(){
      const width=canvas.clientWidth||1,height=canvas.clientHeight||1;
      renderer.setPixelRatio(Math.min(sharpness(1.55),Math.sqrt(1250000/(width*height))));
      renderer.setSize(width,height,false);
      const aspect=width/height;
      h=Math.max(10,8/aspect);w=h*aspect;s=Math.min(h,w);
      Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
      camera.updateProjectionMatrix();
    },
    draw(state,target,ms,reduce){
      const {x,altitude:t}=state;
      const bank=reduce?0:Math.max(-.48,Math.min(.48,(x-target)*wingResponse[design[2]]*.24));
      const a=reduce?Math.floor(t*3)/3:t;
      const radius=(1.48-1.32*Math.sqrt(a))*s;
      planet.position.set(-w*a*.25,-h*(.28+.03*a)-radius*(1-a),-radius-3);
      planet.scale.setScalar(radius);
      planet.rotation.z=.45*a;
      clouds.children.forEach((p,i)=>{
        p.position.set(((i*.37)%1-.5)*w,(.66-(i%5)*.2-a*1.25)*h,-1.9);
        p.visible=port.name==="Earth"&&a<.85;
      });
      stars.visible=a>.38;
      stars.children.forEach((p,i)=>{
        if(p===moon){p.position.set(w*.28,h*.23,-6);p.scale.setScalar(s*(.04+.12*a*a));}
        else p.position.set(((i*.61803)%1-.5)*w,(.5-((i*i*.27317+a*.57)%1))*h,-8);
      });
      rocket.fly(ms,reduce,bank,engineTime[design[3]]);
      rocket.group.scale.setScalar(s*(.064+.011*(1-a)));
      rocket.group.position.set((x-.5)*w,(-.15+.15*a)*h,0);
      renderer.render(scene,camera);
    },
    dispose(){
      disposed=true;
      release(scene);
      renderer.dispose();
    }
  };
}

export default function OrbitTrip({design,port,target,land,soundOn,playSfx}){
  const ref=useRef(),aim=useRef(.5),sound=useRef();
  const [score,setScore]=useState(0),[space,setSpace]=useState(0);
  const [flat,setFlat]=useState(false);
  useEffect(()=>{sound.current=soundOn?playSfx:null;},[soundOn,playSfx]);
  useEffect(()=>{
    const canvas=ref.current;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sky,frame,previous=performance.now(),state={x:.5,altitude:0,count:0},redraw=true;
    const fallback=()=>{setFlat(true);canvas.dataset.ready='fallback';};
    try{sky=buildSky(canvas,design,port,target,()=>{redraw=true;});sky.resize();}catch{fallback();}
    function lost(e){e.preventDefault();sky?.dispose();sky=null;fallback();}
    canvas.addEventListener('webglcontextlost',lost);
    const resize=new ResizeObserver(()=>{sky?.resize();redraw=true;});
    resize.observe(canvas);
    function tick(now){
      frame=requestAnimationFrame(tick);
      const seconds=Math.min(.2,(now-previous)*.001);
      if(!redraw&&seconds<.025)return;
      previous=now;
      if(!redraw&&state.altitude===1&&Math.abs(state.x-aim.current)<.001)return;
      redraw=false;
      const next=fly(state,aim.current,seconds,design[2],design[3]);
      if(next.count!==state.count){
        setScore(next.count);sound.current?.('success');
      }
      if(next.altitude!==state.altitude)setSpace(Math.floor(next.altitude*3));
      state=next;
      canvas.dataset.rocketX=state.x.toFixed(4);
      canvas.parentElement.style.setProperty('--ship',state.x*100+'%');
      canvas.parentElement.style.setProperty('--night',String(state.altitude));
      if(sky){sky.draw(state,aim.current,now,reduced);canvas.dataset.ready='true';}
    }
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();canvas.removeEventListener('webglcontextlost',lost);sky?.dispose();};
  },[design,port,target]);
  const landing=useRef(land);
  useEffect(()=>{landing.current=land;});
  useEffect(()=>{
    if(space!==3)return;
    const timer=setTimeout(()=>landing.current(),score===3?900:4800);
    return ()=>clearTimeout(timer);
  },[space,score===3]);
  function steer(e){
    const el=e.currentTarget;
    if(e.type==='pointerdown'&&e.isPrimary)el.setPointerCapture(e.pointerId);
    if(!el.hasPointerCapture(e.pointerId))return;
    const box=el.getBoundingClientRect();
    aim.current=Math.max(.12,Math.min(.88,(e.clientX-box.left)/box.width));
  }
  return <section className="orbit-trip" data-board-focus="" data-flight="flight" tabIndex={0}
    aria-label="Space flight. Drag or use left and right arrows to steer."
    onKeyDown={e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        aim.current=Math.max(.12,Math.min(.88,aim.current+(e.key==='ArrowLeft'?-.06:.06)));
      }
    }}>
    <canvas ref={ref} onPointerDown={steer} onPointerMove={steer} aria-label={port.name+" to "+target.name}/>
    {flat&&<span className="orbit-flat" aria-hidden="true">🚀</span>}
    <header><h1>{port.name+' → '+target.name}</h1>
      <b data-orbit-count="" role="status">★ {score}/3</b>
    </header>
    {score>0&&<span className="orbit-spark" aria-hidden="true" key={score} style={{left:100*starLanes[score-1]+'%'}}>✦ ★ ✦</span>}
    {score<3&&<button className="orbit-star" data-star-lane={starLanes[score]} aria-label={'Fly to star '+(score+1)}
      style={{left:100*starLanes[score]+'%'}} onClick={()=>{aim.current=starLanes[score];}}>★</button>}
    <footer>
      <p>{score===3?'You caught every star!':space===3?'Landing soon!':score===0?'Tap the star to fly there!':'Steer to the next star!'}</p>
      {space<3?<small>{space<2 ? variants[3][design[3]]+' engine · '+['Steady climb','Quick climb','Fast climb','Fastest climb','Gentle climb'][design[3]] : variants[2][design[2]]+' wings · '+['Steady turns','Quick turns','Sharp turns','Gentle turns','Sharpest turns'][design[2]]}</small>
        :<button onClick={land}>Land on {target.name} ↓</button>}
    </footer>
  </section>;
}
