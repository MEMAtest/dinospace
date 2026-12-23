import {
  WebGLRenderer, Scene, OrthographicCamera, HemisphereLight, DirectionalLight, Color, Group,
  InstancedMesh, MeshStandardMaterial, Object3D, SphereGeometry, ConeGeometry, CylinderGeometry, TorusGeometry,
} from 'three';
import { buildCreature } from './discoveryModel.js';

// The ground is projected onto the same normalised coordinates as the hit targets.
// This keeps the camera, player and landmarks together through device rotation.
const tilt = .56, rise = Math.sqrt(1-tilt*tilt);
export function createScene(canvas, species, biome, reduced) {
  const renderer = new WebGLRenderer({canvas, alpha:true, antialias:true});
  const scene = new Scene(), camera = new OrthographicCamera(-5,5,5,-5,.1,140);
  camera.position.set(0,tilt*55,rise*55);
  camera.lookAt(0,0,0);
  const sun = new DirectionalLight(0xffeed0,2.12);
  sun.position.set(5,9,6);
  scene.add(sun, new HemisphereLight(0xfffaff,0xaed5e0,1.88));
  const animal=buildCreature(species);
  scene.add(animal.group);
  const sea=biome==='sea', sky=biome==='sky', river=biome==='river';
  const objects=new Group(), land=new Group();
  scene.add(objects,land);
  const geo=[new SphereGeometry(1,12,9),new ConeGeometry(1,1,9),new CylinderGeometry(1,1,1,32),new TorusGeometry(1,.095,6,30)];
  const mat=new MeshStandardMaterial({roughness:.86});
  let w=10,h=10,unit=1,angle=-.54,margin=0,lastFrame=0;
  const x=u=>(u-.5)*w, z=v=>(v-.5)*h/tilt;
  function batch(layer,draw){
    for(const obj of [...layer.children]) { layer.remove(obj);obj.dispose(); }
    const instances=geo.map(()=>[]);
    function add(colour,a,b,c,sx,sy,sz,type=0,rz=0,rx=0){
      const item=new Object3D();
      item.position.set(a,b,c);
      item.scale.set(sx,sy,sz);
      item.rotation.set(rx,0,rz);
      item.updateMatrix();
      instances[type].push([item.matrix,new Color(colour)]);
    }
    draw(add);
    instances.forEach((items,i)=>{
      if(!items.length)return;
      const mesh=new InstancedMesh(geo[i],mat,items.length);
      items.forEach(([matrix,colour],j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,colour);});
      layer.add(mesh);
    });
  }
  function landscape(add){
    const water=sea||sky, green=water?0x36c8cd:0xaed657;
    add(green,0,-.2,z(.65),w,.4,h*.79,2);
    for(let i=0;i<16;i++){
      const a=x(i/14-.04),b=z(.29+Math.sin(i*4)*.025);
      const tall=(i===4||i===11?1.3:.58+.19*Math.sin(i))*unit;
      add(water?0x368ab4:0x429888,a,-.18,b,w*.115,tall*1.7,w*.09);
      if(!sea && i%3===0) {
        for (let j=-1;j<=1;j++)add(0xfffdf5,a+j*.5*unit,tall+.46,b-.4,.68*unit,j?.24:.38,.38);
      }
      add(water?0x47b9c7:0x65b54c,a,.04,b+unit*.83,w*.09,tall*.7,unit*.75);
    }
    for(let i=0;i<38;i++){
      const a=x((i*.618)%1),b=z(.32+.72*((i*.233)%1));
      add(water?0x4ad7cd:0xbddd60,a,.001,b,unit*(.3+i%4*.23),.009,.46*unit);
    }
    if(river||water) for(let i=0;i<48;i++){
      const a=x((i*.64)%1),b=z(.37+.65*((i*.21)%1));
      if(river)add(0x40c6e1,x(.46+.13*Math.sin(i*.18)),.014,z(i/54+.24),.19*w,.015,h*.1);
      else add(0x9eecee,a,.02,b,unit*.25,.016,.05);
    }
    for(let i=0;i<18;i++){
      const a=x(i<10?i*.112:i%2?.99:.01),b=z(i<10?.36+.02*Math.sin(i):.5+.13*Math.floor((i-10)/2));
      const s=unit*(i<10?.65+.32*(1+Math.sin(27*i)):.71);
      if(sky) add(0xb2d658,a,.04,b,s,.32*s,s);
      add(water?0x2aa4b8:0x73b735,a,.04,b,s*.83,.055,s*.53);
      if(sea){
        for(let j=-2;j<=2;j++)add(i%2?0xff8687:0x936ada,a+j*.16*s,.39*s,b,.115*s,(.74-Math.abs(j)*.17)*s,.14*s,0,-j*.23);
      }else if(i<10 && i%3!==0){
        add(0x885336,a,.68*s,b,.105*s,s*.87,.13*s);
        for(let j=-2;j<=2;j++){
          add(j%2?0x238e50:0x68be43,a+j*.27*s,(1.51-j*j*.07)*s,b+.08*j,.18*s,.6*s,.29*s,0,-j*.91);
        }
      }
      for(let j=-2;j<=2;j++)add(j%2?0x1b9665:0x5bba43,a+.17*s*j,.21*s,b+.22*s,.11*s,.46*s,.13*s,0,-j*.44);
      add(i%3?0xffbd37:0xff8395,a,.36*s,b+.38*s,.115*s,.14*s,.13*s);
    }
    for(let i=0;i<23;i++){
      const a=x((i*.422)%1),b=z(.97+.04*Math.cos(i));
      add(sea?0x058a9b:0x369c45,a,0,b,.73*unit,.24*unit,.43*unit);
      for(let j=-1;j<=1;j++)add(i%2?0x7bbe36:0x1b925a,a+j*.13*unit,.12*unit,b,.14*unit,.44*unit,.17*unit,0,-j*.72);
    }
  }
  function landmarks(list,eatenId,left=1){
    batch(objects,add=>{
      for(const {id,u,v} of list){
        const a=x(u),b=z(v);let s=unit*.91;
        const part=(color,dx,y,dz,r,t,d,type=0,rz=0,rx=0)=>add(color,a+dx*s,y*s,b+dz*s,r*s,t*s,d*s,type,rz,rx);
        part(0xd68f31,0,.064,0,.72,.12,.72,2);
        part(0xfff7c9,0,.14,0,.71,.06,.71,2);
        part(0xffcb28,0,.18,0,.71,.71,.65,3,0,Math.PI/2);
        // Each bite leaves a smaller helping on the plate.
        if(id===eatenId){if(left<=0)continue;s*=left;}
        if(id==='meat'){
          part(0xfff1da,.31,.72,0,.14,.43,.14,0,-.83);
          for(const j of [-1,1])part(0xfff8e5,.53+j*.08,.97-j*.07,0,.15,.16,.16);
          part(0xdc592b,-.11,.49,0,.53,.36,.38,0,.5);
          part(0xffaa51,-.18,.75,.12,.25,.06,.14,0,.45);
        }else if(id==='plants'){
          for(let j=-2;j<=2;j++)part(j%2?0x51a721:0x138151,j*.17,.6-.04*j*j,0,.21,.59,.17,0,-j*.58);
        }else if(id==='fish'){
          part(0x0489d2,.06,.54,0,.52,.33,.29);
          for(const j of [-1,1])part(0x1bc9eb,-.44,.55+j*.11,0,.12,.27,.1,0,j*.66);
          part(0xffffff,.31,.69,.21,.115,.115,.097);part(0x182850,.32,.72,.29,.06,.06,.06);
        }else if(id==='egg'){
          part(0xab6041,0,.32,0,.54,.54,.89,3,0,Math.PI/2);
          part(0xfff6cd,0,.58,0,.39,.53,.39);
          for(let j=-1;j<=1;j++)part(0xe3914d,.23*j,.73+.14*Math.cos(j*3),.29,.092,.09,.08);
        }else if(id==='tracks'){
          part(0x8a4e26,0,.19,.19,.32,.06,.27);
          for(let j=-1;j<=1;j++)part(0x8a4e26,j*.28,.21,-.21+.1*Math.abs(j),.11,.065,.21,0,-j*.2);
        }else if(id==='fossil'){
          part(0x8863b2,0,.48,0,.52,.52,.32);
          for(let i=0;i<33;i++){
            const r=.013*i;
            part(0xffe6b0,r*Math.cos(i*.32),.6+r*Math.sin(i*.32),.266,.069,.071,.062);
          }
        }else{
          for(let j=-1;j<=1;j++)part(j?0x9452e4:0x5964f3,.26*j,.58,0,.27,j?.92:1.49,.26,1,-j*.42);
        }
      }
    });
  }
  return {
    resize(width,height,list){
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1450000/(width*height))));
      renderer.setSize(width,height,false);
      const aspect=width/height;
      h=Math.max(8,8.9/aspect); w=h*aspect;
      Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
      camera.updateProjectionMatrix();
      unit=Math.min(h,w)/8.7;
      const length=species==='elasmo'?4.7:sky?3.95:species==='spino'||sea?3.45:3.14;
      const size=unit*Math.min(.91,2.47/length);
      margin=length*size-w*.18;
      animal.group.scale.setScalar(size);
      batch(land,landscape);
      landmarks(list);
    },
    landmarks,
    eat(list,id,progress){landmarks(list,id,1-Math.ceil(progress*4-.35)/4);},
    draw(pos,velocity,ms,feeding,steps){
      const moving=velocity.u||velocity.v;
      if(moving) angle=Math.atan2(-velocity.v*h/tilt,velocity.u*w);
      const a=animal.group;
      const diff=angle-a.rotation.y;
      a.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(reduced?1:1-Math.exp(-Math.min(.1,(ms-lastFrame)/1000)*10));
      lastFrame=ms;
      a.position.set(x(pos.u)-Math.max(0,margin)*(pos.u-.5)/.31,1.48*a.scale.y,z(pos.v));
      animal.pose(ms,reduced,1,{moving,call:feeding,steps});
      renderer.render(scene,camera);
    },
    dispose(){
      batch(land,()=>{});batch(objects,()=>{});
      const resources=new Set([...geo,mat]);
      animal.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
      resources.forEach(r=>r.dispose());
      renderer.dispose();
    }
  };
}
