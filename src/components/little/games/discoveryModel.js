import { Group, Mesh, MeshStandardMaterial, SphereGeometry, ConeGeometry } from 'three';

// Articulated expedition animals. Every joint pivots in its parent's local coordinates.
export const discoveryColours = { trex: 0x64bc34, trike: 0xe87535, spino: 0xf57919, stego: 0x9680de,
  brachio:0x438fb4,ankyl:0xbe7b52,para:0x38aa97,raptor:0x5988c4,allo:0xbd5740,dillo:0xf69938,
  carno:0xd25a46,cory:0xc286e0,pachy:0xfdac33,iguano:0x76a943,galli:0xdf9246,compy:0x58b172,
  theri:0x357e90,sauro:0xc68930,ovira:0x5575c9,elasmo:0x339fc1,mosa:0x4685af,ichthyosaurus:0x616dba,
  ptero:0xf29736,pteranodon:0xb568d7,
};

export function buildCreature(species) {
  const trike = species === 'trike', stego = species === 'stego', spino = species === 'spino';
  const sea = ['elasmo','mosa','ichthyosaurus'].includes(species);
  const sky = ['ptero','pteranodon'].includes(species);
  const rex = species === 'trex';
  const fourFeet = trike || stego || ['ankyl','sauro','brachio','para','cory','iguano'].includes(species);
  const fins = [];
  const skin = discoveryColours[species], tummy = 0xffe497, cream = 0xfff5d9;
  const accent = trike ? 0xad4131 : stego ? 0xff975c : spino ? 0xb73916 : 0x35853e;
  const root = new Group();
  const ball = new SphereGeometry(1, 16, 12);
  const cone = new ConeGeometry(1, 1, 20);
  const materials = new Map();
  function joint(parent, x, y, z) {
    const node = new Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  function shape(parent, colour, x, y, z, w, h, d, geo = ball) {
    if (!materials.has(colour)) materials.set(colour, new MeshStandardMaterial({ color: colour, roughness: .54 }));
    const mesh = new Mesh(geo, materials.get(colour));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const group = joint(root, 0, 0, 0), body = joint(group, 0, fourFeet ? -.15 : -.03, 0);
  shape(body, skin, 0, 0, 0, 1.24, .76, .69);
  shape(body, tummy, .22, -.32, 0, .9, .49, .55);
  const shadow = shape(group, 0x22573c, 0, -1.45, 0, 1.9, .04, .71);
  shadow.material.transparent = true;
  shadow.material.opacity = .23;
  const tail = [];
  for (let i = 0; i < 7; i++) {
    const section = joint(tail.at(-1) || body, i ? sky ? -.07 : rex ? -.31 : -.24 : -.8, i ? .05 : .03, 0);
    const r = .47 - i * .061;
    shape(section, skin, -.09, 0, 0, .39 - i * .035, r, r);
    if (stego && i > 4) for (const s of [-1, 1]) shape(section, cream, 0, .13, s * .15, .08, .52, .08, cone).rotation.x = s;
    tail.push(section);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .24, y = Math.sqrt(1 - x * x / 1.65);
    if (spino || stego) {
      shape(body, accent, x, .59 * y, 0, stego ? .19 : .22, (spino ? .94 : .68) * y, .095)
        .rotation.z = x * -.56;
    }
    for (const side of [-1, 1]) {
      shape(body, spino ? 0x973719 : stego ? 0x6635af : accent, x, .36 * y, side * .566 * y, .084, i % 2 ? .15 : .08, .07);
    }
  }
  if (species === 'ankyl') shape(tail.at(-1),0x764935,0,0,0,.33,.21,.44);
  if (['ankyl','sauro'].includes(species)) for (let i=-3;i<=3;i++) for(const side of [-1,1]){
    shape(body,0x784122,i*.3,.51,side*.29,.2,.22,.22);
    shape(body,cream,i*.3,.42,side*.58,.13,species==='sauro'?.89:.4,.13,cone).rotation.x=side*1.1;
  }
  if (sea && species!=='elasmo') {
    shape(body,skin,-.43,.74,0,.32,.85,.09,cone).rotation.z=.46;
    shape(tail.at(-1),skin,0,0,0,.18,.65,.11).rotation.z=.35;
  }
  const neck = joint(body, .73, .15, 0);
  shape(neck, skin, .28, fourFeet ? 0 : .4, 0, .52, .73, .5).rotation.z = -.42;
  const head = joint(neck, .72, fourFeet ? .09 : .8, 0);
  if (['stego','compy','galli','raptor'].includes(species)) head.scale.setScalar(.71);
  if (sky || sea) {
    head.position.set(1.01,.29,0);
    head.scale.setScalar(.78);
    shape(neck,skin,.44,.2,0,.81,.42,.42);
    shadow.position.y=-1.45;
  }
  if (species==='brachio'||species==='elasmo'){
    const tall=species==='brachio';
    for(let i=0;i<9;i++)shape(neck,skin,.15+i*(tall?.09:.26),i*(tall?.25:.1),0,.42-i*.015,.46-i*.015,.4-i*.015);
    head.position.set(tall?1.02:2.4,tall?2.24:.94,0);
    head.scale.setScalar(.63);
  }
  if (species==='para'||species==='pteranodon') shape(head,0xfa9f28,-.72,.62,0,.94,.17,.15).rotation.z=-.42;
  if (['cory','pachy','ovira'].includes(species)) shape(head,species==='pachy'?cream:0xf85b37,-.13,.63,0,.5,.35,species==='pachy'?.51:.16);
  if(rex) {
    for(let i=-3;i<=3;i++)shape(body,0x397742,i*.29,.6-.02*i*i,0,.15,.17,.35);
    head.scale.set(1.1,.95,1);
  }
  if (trike) {
    shape(head, accent, -.37, .26, 0, .23, .83, .92).rotation.z = .35;
    for (let i = -4; i <= 4; i++) shape(head, tummy, -.44 - .19 * Math.cos(i * .4), .26 + .79 * Math.cos(i * .4), .85 * Math.sin(i * .4), .11, .11, .11);
    shape(head, cream, .85, .28, 0, .105, .38, .105, cone).rotation.z = -.35;
  }
  shape(head, skin, 0, .08, 0, .66, .64, .61);
  const reach = sky ? 1.21 : spino || sea ? .97 : rex ? .83 : .67;
  if (sky) shape(head,0xffaa12,1.18,0,0,.34,1.9,.41,cone).rotation.z=-Math.PI/2;
  else
  shape(head, skin, reach * .66, -.01, 0, reach, spino ? .24 : .36, spino ? .39 : .55);
  const jaw = joint(head, -.08, -.24, 0);
  if (!sky) shape(jaw, tummy, reach * .72, -.11, 0, reach, .2, spino ? .39 : .5);
  if (!sky) shape(jaw, 0xcb505a, reach * .76, .01, 0, reach * .89, .11, spino ? .33 : .45);
  const eyes = [], legs = [];
  for (const side of [-1, 1]) {
    if (trike) shape(head, cream, .23, .72, side * .32, .16, .84, .16, cone).rotation.z = -.65;
    const eye = joint(head, .12, .27, side * .535);
    shape(eye, 0xffffff, 0, 0, 0, .2, .23, .095);
    shape(eye, 0x182044, .046, .015, side * .06, .145, .18, .09);
    shape(eye, 0xffffff, .078, .086, side * .14, .054, .055, .028);
    eyes.push(eye);
    shape(head, 0x353033, reach * 1.35, .08, side * (spino ? .27 : .37), .06, .046, .04);
    if (species==='carno') shape(head,cream,.07,.69,side*.38,.18,.63,.16,cone).rotation.x=side*.45;
    if (species==='dillo') shape(head,0xeb3b28,.1,.65,side*.25,.47,.33,.085);
    if (species==='allo'||rex) shape(head, rex?0x408233:0xff9d44,.06,.52,side*.41,.31,.09,.12).rotation.z=-.09;
    if (sky || sea) {
      for (const x of sky?[.3]:[-.67,.58]) {
        const fin=joint(body,x,-.11,side*.45);
        shape(fin,skin,-.18,0,side*(sky?1.12:.65),sky?.65:.3,.12,sky?1.48:.88).rotation.y=-side*.35;
        if (sky) shape(fin,tummy,-.13,.01,side*1.42,.39,.095,1.34).rotation.y=-side*.12;
        fins.push({fin,side,x});
      }
      continue;
    }
    if (!fourFeet || species==='iguano') {
      if (!['ovira','galli','theri','pachy','iguano'].includes(species))
      for (let i = 0; i < 4; i++) shape(head, cream, (.5 + .22 * i) * reach, spino ? -.21 : -.30, side * (spino ? .27 : .36), .064, .21, .059, cone).rotation.z = Math.PI;
      const arm = joint(body, .77, 0, side * .46);
      shape(arm, skin, .11, -.2, 0, .13, .3, .13).rotation.z = .5;
      if(species==='theri'||species==='iguano') for(let i=0;i<(species==='theri'?3:1);i++) shape(arm,cream,.62,-.39,i*.1,.06,.75,.05,cone).rotation.z=-1.74;
      if(species==='raptor'||species==='ovira') for(let i=0;i<5;i++)shape(arm,0x274588,-.12,-.09*i,.21*side,.44,.075,.11).rotation.z=i*.15;
      shape(arm, skin, .32, -.34, 0, .2, .095, .1);
    }
    for (const x of fourFeet ? [-.65, .65] : [-.33]) {
      const hip = joint(body, x, -.07, side * .49);
      shape(hip, skin, .04, -.23, 0, fourFeet ? .28 : .39, .52, .32);
      const knee = joint(hip, .15, -.55, 0);
      shape(knee, skin, -.07, -.26, 0, .19, .41, .22).rotation.z = -.24;
      const foot = joint(knee, -.13, fourFeet ? -.53 : -.65, 0);
      shape(foot, skin, .13, 0, 0, .37, .17, .27);
      for (let toe = -1; toe < 2; toe++) shape(foot, cream, .43 - Math.abs(toe) * .04, -.051, toe * .133, .1, .08, .068);
      if (species==='raptor')shape(foot,0x382e49,.43,.12,0,.088,.41,.08,cone).rotation.z=-.25;
      legs.push({ hip, knee, foot, phase: side * (x > 0 ? -1 : 1) });
    }
  }
  return {
    root, group, width: spino ? 7.15 : 6.55, height: 4.65,
    pose(time, reduced, aspect, state) {
      const t = reduced ? .55 : time / 1000;
      const active = state.moving && !reduced;
      // Feet follow the ground covered, so they do not skate while speeding up.
      const step = active ? state.steps ?? t * 8 : 0;
      for(const {fin,side,x} of fins)fin.rotation.x=side*(sky?.65:.35)*Math.sin((active?6:2)*t+x);
      const call = reduced ? 0 : Math.sin((state.call || 0) * Math.PI);
      body.rotation.y = -.09 + .075 * Math.sin(t * 2);
      body.position.y = (fourFeet ? -.15 : -.03) + .045 * Math.abs(Math.cos(step));
      head.rotation.y = -.12 - .35 * call;
      neck.rotation.z = .05 * Math.sin(t*3) - .64 * call;
      jaw.rotation.z = -.16 - .46 * call - .045 * Math.sin(t * 3);
      eyes.forEach(e => { e.scale.y = t % 3.6 < .13 ? .13 : 1; });
      tail.forEach((node, i) => { node.rotation.y = .075 * Math.sin(t * 3 - i * .32); });
      for (const { hip, knee, foot, phase } of legs) {
        const lift = Math.max(0, phase * Math.sin(step));
        hip.rotation.z = phase * (active ? .32 : .035) * Math.cos(step) + lift * .37;
        knee.rotation.z = -lift * .68;
        foot.rotation.z = -hip.rotation.z - knee.rotation.z;
      }
      return true;
    },
  };
}
