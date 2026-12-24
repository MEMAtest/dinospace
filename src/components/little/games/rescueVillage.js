import {
  Group, Scene, OrthographicCamera, WebGLRenderer, HemisphereLight, DirectionalLight,
  Mesh, MeshStandardMaterial, SphereGeometry, Shape, ExtrudeGeometry, CylinderGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { sharpness } from '../../shared/graphics.js';
// The camera looks straight at the windows. All distances are CSS pixels,
// so the tip of the water stream and the keyboard targets stay aligned.
export function rescueVillage(canvas, layout, colour) {
  const {width:W,height:H,x,bottom,w,h,roof,size,windows,truck:t,truckX,truckY,nozzle}=layout;
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(sharpness(1.5),Math.sqrt(1500000/(W*H))));
  renderer.setSize(W,H,false);
  const scene=new Scene();
  const camera=new OrthographicCamera(0,W,0,-H,1,6000);
  camera.position.z=3000;
  const light=new DirectionalLight(0xfff5df,2.1);
  light.position.set(-4,7,5);
  scene.add(light,new HemisphereLight(0xfffaff,0xbcd3ff,1.95));
  const mats=new Map(), geometries=new Map();
  const unit=new SphereGeometry(1,20,14);
  const group=(parent,x,y,z)=>{
    const g=new Group();
    parent.add(g);
    g.position.set(x,-y,z);
    return g;
  };
  function mesh(parent,c,geometry,x,y,z){
    if(!mats.has(c))mats.set(c,new MeshStandardMaterial({color:c,roughness:.46}));
    const m=new Mesh(geometry,mats.get(c));
    m.position.set(x,-y,z);
    parent.add(m);
    return m;
  }
  function ball(p,c,x,y,z,r,ry=r,rz=r){
    const m=mesh(p,c,unit,x,y,z);
    m.scale.set(r,ry,rz);
    return m;
  }
  function box(p,c,x,y,z,a,b,d,r=Math.min(a,b,d)*.23){
    const key=[a,b,d,r].join(',');
    if(!geometries.has(key))geometries.set(key,new RoundedBoxGeometry(a,b,d,2,r));
    return mesh(p,c,geometries.get(key),x,y,z);
  }
  const white=0xfff4d9,navy=0x183461,red=0xe82535,gold=0xffbc19;
  const hill=group(scene,0,0,-1150);
  for(let i=0;i<8;i++){
    const u=W*((i*5)%8)/7,v=H*(.17+(i%4)*.105),s=Math.min(W,H)*(.055+(i%3)*.018);
    for(let j=-1;j<2;j++)ball(hill,0xf4faff,u+j*s*.77,v+(j?0:-.26*s),-10,s*.76,s*(j?.38:.69),s*.44);
  }
  for(let i=0;i<6;i++){
    ball(hill,i%2?0x5cce98:0x5bc4b7,W*i*.21,H*(.8+.05*(i%3)),i*52,.31*W,.33*H,40);
  }
  const tree=(u,v,s)=>{
    const tree=group(scene,u,v,-570);
    box(tree,0xad572a,0,-.4*s,0,s*.12,s*.79,s*.14);
    for(let i=-1;i<=1;i++)ball(tree,i===0?0x92d734:0x40b543,i*s*.16,-s*(i?.62:.87),i===0?15:0,s*.205,s*.30,s*.18);
  };
  for(const [u,s] of [[.05,.36],[.17,.52],[.29,.35],[.96,.48],[.86,.38]])tree(u*W,Math.min(H*.78,bottom-.04*h),s*Math.min(H,W*1.3));
  box(scene,0x78c645,W/2,H*.88,-670,W*1.2,H*.31,12);
  box(scene,0xffedba,W/2,H*.88,-625,W*1.2,H*.14,12);
  box(scene,0x696c94,W/2,H*.96,-600,W*1.2,H*.23,12);
  for(let i=0;i<9;i++)box(scene,white,W*i/8,H*.946,-563,W*.066,H*.013,5);
  box(scene,0x6fbe47,W*.5,bottom+H*.062,-425,W*1.1,H*.15,12);
  box(scene,0xffe3ac,W*.5,H*.828,-390,W*1.1,H*.04,8);
  if (W<H){
    for(let i=0;i<8;i++){
      const u=W*(.075+.122*i), v=bottom+H*(i%2?.036:.069);
      for(let j=0;j<5;j++)ball(scene,i%3?0xfffbf2:0xff7882,u+Math.sin(j*1.257)*6,v+Math.cos(j*1.257)*6,-260,5);
      ball(scene,gold,u,v,-252,4.5);
    }
  }
  const house=group(scene,x,bottom,0);
  ball(house,0x458162,0,0,-200,w*.54,h*.034,10);
  const wall=h-roof;
  box(house,colour,0,-wall/2,-.06*w,w*.96,wall,.12*w,.027*w);
  for(const side of [-1,1]){
    box(house,white,side*.448*w,-wall*.49,0,w*.046,wall*.96,w*.039);
    for(let j=0;j<4;j++)ball(house,j%2?0x53ae47:0x98cf36,side*(.355+j*.041)*w,-.017*h,28+j*4,w*.048,h*(.034+.011*(j%2)),w*.04);
  }
  for(const sign of [-1,1]){
    for(const row of [.23,.74]){
      for(let j=-1;j<2;j++){
        box(house,0xffebcb,sign*w*(.153+j%2*.014),-wall*row+j*w*.037,3,w*.054,w*.023,6);
      }
    }
  }
  if (!layout.ladder) box(house,0xe07043,0,-wall*.49,4,w*.97,h*.034,24);
  if (!layout.ladder) box(house,white,0,-wall*.5,11,w*.98,h*.026,23);
  box(house,0xd94938,w*.32,-wall-roof*.48,-35,w*.092,roof*.76,32);
  box(house,white,w*.32,-wall-roof*.85,-30,w*.121,roof*.14,43);
  const shape=new Shape();
  shape.moveTo(-w*.505,0); shape.lineTo(0,roof); shape.lineTo(w*.505,0);shape.closePath();
  const gable=new ExtrudeGeometry(shape,{depth:38,bevelThickness:4,bevelSize:4,bevelSegments:3});
  mesh(house,0xdf4144,gable,0,-wall,-21);
  for(const s of [-1,1]){
    box(house,0xff7146,s*w*.255,-wall-roof/2,20,Math.hypot(w*.52,roof),w*.039,26).rotation.z=-s*Math.atan2(roof,w*.505);
  }
  box(house,white,0,-wall,21,w*1.035,h*.038,24);
  ball(house,white,0,-wall-roof*.43,25,roof*.297,roof*.297,10);
  ball(house,0x2489ac,0,-wall-roof*.43,35,roof*.215,roof*.215,9);
  for(const spot of windows){
    const frame=group(scene,spot.x,spot.y,35);
    frame.scale.setScalar(size);
    box(frame,0xbd6540,0,.033,-.04,1.02,1.04,.14,.065);
    box(frame,white,0,0,0,1,1,.16,.073);
    box(frame,0x2278a2,0,0,.072,.84,.84,.115);
    box(frame,0x88deed,0,.15,.134,.8,.43,.02);
    box(frame,0x97dfec,0,-.19,.14,.8,.044,.04);
    box(frame,white,0,.46,.15,1.1,.115,.21);
    box(frame,white,0,-.01,.14,.046,.8,.025);
  }

  // Toy engine with working turret, glazed cab and twin chrome wheels.
  const truck=group(scene,truckX,truckY,610);
  truck.scale.setScalar(t);
  ball(truck,0x333451,0,-.009,-.11,.49,.046,.025);
  box(truck,navy,0,-.116,0,.915,.106,.25);
  box(truck,red,-.167,-.249,0,.607,.276,.27,.047);
  box(truck,red,.293,-.287,.012,.35,.357,.32,.071);
  box(truck,0xaf1025,0,-.158,.16,.934,.112,.09);
  box(truck,white,-.182,-.184,.21,.575,.037,.023);
  box(truck,0x96e4fb,.293,-.327,.168,.27,.19,.075,.037);
  box(truck,white,.29,-.44,.146,.347,.048,.123);
  const eyes=[];
  for(const s of [-1,1]){
    const eye=.293+s*.064;
    ball(truck,white,eye,-.317,.21,.046,.062,.025);
    const pupil=group(truck,eye,-.312,.236);
    ball(pupil,navy,0,0,0,.025,.036,.018);
    ball(pupil,0xffffff,-.008,-.013,.019,.008);
    eyes.push(pupil);
    ball(truck,gold,.29+s*.113,-.17,.213,.03,.024,.021);
    box(truck,s===1?0xff3148:0x3d91ff,.29+s*.045,-.488,.1,.078,.056,.092,.019);
  }
  ball(truck,navy,.305,-.18,.227,.062,.037,.012);
  ball(truck,red,.305,-.2,.239,.065,.025,.008);
  box(truck,white,.31,-.105,.22,.36,.047,.059);
  for(let i=0;i<2;i++){
    const px=-.314+i*.247;
    box(truck,0xffcc43,px,-.295,.145,.21,.155,.04);
    for(let j=0;j<4;j++)box(truck,0xe35b26,px,-.337+j*.029,.171,.165,.012,.02);
  }
  for(const u of [-.293,.116]){
    ball(truck,0x1f253c,u,-.108,.26,.114,.114,.07);
    ball(truck,0x9aa7cd,u,-.108,.32,.073,.073,.022);
    ball(truck,white,u,-.108,.343,.048,.048,.011);
    ball(truck,red,u,-.108,.357,.026,.026,.01);
  }
  box(truck,navy,-.095,-.417,0,.12,.094,.11);
  const turret=group(truck,-.095,-.495,.16);
  ball(turret,0x285692,0,0,0,.069);
  const barrel=new CylinderGeometry(.032,.039,.185,20);
  mesh(turret,0x488bd9,barrel,.112,0,0).rotation.z=-Math.PI/2;
  box(turret,gold,.193,0,0,.042,.101,.095);
  ball(turret,0xb9f6ff,0,0,.062,.033);
  // Rails rotate about the engine's pivot. Resize the rails along the local x axis
  // and reveal equally spaced rungs as the ladder telescopes.
  const rails=[],rungs=[];
  if(layout.ladder){
    turret.children[1].visible=false;
    turret.children[2].visible=false;
    for(const sign of [-1,1])rails.push(box(turret,white,0,sign*.046,.20,1,.022,.045));
    for(let i=0;i<56;i++)rungs.push(box(turret,gold,0,0,.21,.018,.097,.026));
  }
  return {
    aim(point){
      const angle=Math.atan2(nozzle.y-point.y,point.x-nozzle.x);
      turret.rotation.z=angle;
      if(layout.ladder){
        const length=Math.hypot(nozzle.y-point.y,point.x-nozzle.x)/t;
        for(const rail of rails){
          rail.scale.x=length;
          rail.position.x=length/2;
        }
        const spacing=Math.max(.071,length/rungs.length);
        rungs.forEach((rung,i)=>{
          rung.position.x=(i+.5)*spacing;
          rung.visible=rung.position.x<length;
        });
      }
      for(const eye of eyes){eye.position.y=.315+Math.sin(angle)*.014;eye.children[0].position.x=Math.cos(angle)*.01;}
      renderer.render(scene,camera);
    },
    dispose(){
      for(const m of mats.values())m.dispose();
      for(const g of [unit,barrel,gable,...geometries.values()])g.dispose();
      renderer.dispose();
    },
  };
}
