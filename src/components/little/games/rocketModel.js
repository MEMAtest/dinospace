import { Group } from 'three';
import { toolkit, podium } from '../../shared/toyParts.js';
import { ROCKET_COLOURS } from '../../../data/littleGames.js';
import { stickers, timings, paints } from './rocketWorkshop.js';

export function rocketModel(design, phase, port) {
  const [body, nose, wing, engine, paint, badge] = design.map((v) => v ?? 0);
  const kit = toolkit(),
    { root, group, ball, band, ring, shell, bevel, label } = kit;
  const blue = 0x204fd1,
    white = 0xfaf7ff,
    gold = 0xffb217,
    metal = 0x354368;
  const accent = [blue, 0xf13795, 0x7625da, 0xf05d19, 0x00958f,0xffb621,0xf14f52,0x12cac4][body];
  const colour = [...ROCKET_COLOURS,...paints][paint].hex;
  const deck = podium(kit, -2.21, 1.79);
  // Scenery stays behind the rotating ship.
  if (port && port.name !== 'Earth') {
    for (const side of [-1,1]) {
      const ridge=new Group();
      ridge.position.set(side*2.65,-2.28,-2);
      root.add(ridge);
      for(let i=0;i<4;i++){
        const x=side*(i-.8)*.48;
        if(port.name==='Europa') {
          const ice=new Group();
          ridge.add(ice);
          ice.position.x=x;
          ice.rotation.z=-side*(.12+i*.06);
          band(ice,i%2?0x60caf9:0xaaf9ff,.55,.01,1.5+(i%3)*.62,.34);
        } else if(port.name==='Mars'){
          for(let j=0;j<=i;j++) band(ridge,j%2?0xba4938:0xef8257,j*.39,.42-j*.04,.4,.51-j*.04).position.x=x;
        } else {
          ball(ridge,port.shade,x,0,0,.56,.21+i*.17,.65);
          ball(ridge,port.colour,x,.13+i*.12,.25,.42,.16+i*.08,.39);
        }
      }
    }
  }
  // Raised docking rails and luminous running lights frame the launch pad.
  for (const side of [-1, 1]) {
    const rail = new Group();
    rail.position.set(side * 1.76, -2.06, -0.35);
    rail.scale.setScalar(0.47);
    root.add(rail);
    band(rail, metal, 0, 0.12, 1.6, 0.17);
    band(rail, blue, 0.65, 0.19, 0.24);
    ball(rail, 0x4cefff, 0, 0.84, 0, 0.11, 0.16, 0.11, true);
    for (let i = 0; i < 3; i++) ring(rail, gold, -0.38 + i * 0.26, 0.16, 0.025, true);
  }
  const ship = new Group();
  group.add(ship);
  shell(ship, body === 2 ? 0x9551f4 : body === 4 ? 0x32c8c5 : white, [
    [0, -1.47],
    [0.65, -1.47],
    [0.76, -1.32],
    [0.88, -0.57],
    [0.875, 0.06],
    [0.765, 0.87],
    [0.67, 1.1],
    [0, 1.1],
  ]);
  band(ship, accent, 0.91, 0.717, 0.31, 0.801);
  band(ship, accent, -1.29, 0.79, 0.24, 0.71);
  for (const [y, r] of [
    [1.09, 0.69],
    [0.75, 0.79],
    [-1.15, 0.81],
  ])
    ring(ship, gold, y, r, 0.026);
  if(body===5) shell(ship,accent,[[.75,-1.39],[1.24,-1.28],[1.19,-1.08],[.86,-.85]]);
  if(body===6) for(const side of [-1,1]){
    ball(ship,accent,side*.91,-.37,0,.32,1.04,.42);
    ball(ship,metal,side*.91,-1.23,0,.27,.25,.33);
  }
  if(body===7) for(const side of [-1,1]){
    const foil=ball(ship,accent,side*1.08,-.68,-.14,.92,.26,.43);
    foil.rotation.z=-side*.5;
  }
  if (body === 3)
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12;
      ball(ship, 0x181f42, 0.805 * Math.sin(a), -1.04 + 0.075 * (j % 2), 0.805 * Math.cos(a), 0.085);
    }
  for (const theta of [0, Math.PI]) {
    const frame = new Group();
    frame.rotation.y = theta;
    ship.add(frame);
    ball(frame, gold, 0, 0.16, 0.843, 0.492, 0.492, 0.138);
    ball(frame, 0x092783, 0, 0.16, 0.915, 0.409, 0.409, 0.126);
    ball(frame, 0x067af1, 0, 0.16, 0.951, 0.352, 0.352, 0.122);
    ball(frame, 0xc2ffff, -0.115, 0.31, 1.065, 0.081, 0.044, 0.012, true).rotation.z = 0.54;
    for (let i = 0; i < 8; i++)
      ball(
        frame,
        white,
        0.444 * Math.sin((i * Math.PI) / 4),
        0.16 + 0.444 * Math.cos((i * Math.PI) / 4),
        0.904,
        0.023,
      );
    if (design[5] != null) label(frame, stickers[badge], 0, -0.69, 0.918, 0.69, false);
    else ball(frame, accent, 0, -0.7, 0.864, 0.18, 0.18, 0.04);
  }
  const noseStart = ship.children.length;
  const tip = [1.21, 1.53, 0.78, 1.42, 1.01][nose];
  const shape = [0.55, 0.46, 0.66, 0.36, 0.64][nose];
  shell(ship, colour, [
    [0.68, 1.09],
    [shape, 1.09 + tip * 0.37],
    [shape * 0.63, 1.09 + tip * 0.74],
    [0.13, 1.09 + tip * 0.96],
    [0, 1.09 + tip],
  ]);
  const wingStart = ship.children.length;
  for (const side of [-1, 1]) {
    const fin = new Group();
    ship.add(fin);
    fin.rotation.y = side === 1 ? 0 : Math.PI;
    const w = [1.52, 1.64, 1.24, 1.76, 1.71][wing],
      h = [-0.21, 0.09, -0.53, -0.1, -0.47][wing];
    bevel(
      fin,
      colour,
      [
        [0.69, -1.13],
        [w, -1.67],
        [w - 0.05, h - 0.66],
        [0.89, h],
        [0.69, h - 0.13],
      ],
      0.26,
    );
    ball(fin, gold, w - 0.062, -1.55, 0, 0.065, 0.08, 0.17);
    for (const face of [-1, 1])
      ball(fin, white, (w + 0.79) / 2, h - 0.68, face * 0.18, (w - 0.78) * 0.4, 0.058, 0.022).rotation.z =
        -0.52;
  }
  const engineStart = ship.children.length;
  const jets = [1, 2, 3, 1, 1][engine],
    size = [0.36, 0.245, 0.196, 0.49, 0.24][engine],
    flames = [];
  for (let j = 0; j < jets; j++) {
    const jet = new Group();
    jet.position.set((j - (jets - 1) / 2) * (0.85 / (jets === 3 ? 2 : 1)), 0, 0);
    ship.add(jet);
    band(jet, metal, -1.62, size * 0.73, 0.43, size);
    band(jet, blue, -1.59, size * 0.95, 0.12);
    ring(jet, gold, -1.84, size, 0.05);
    flames.push(
      ball(jet, 0xff9419, 0, -1.88, 0, size, 0.01, size, true),
      ball(jet, 0xfffe7b, 0, -1.88, 0.08, size * 0.71, 0.01, size, true),
    );
  }
  // An unchosen part is a pale blueprint. Keep the body as a reference for the first choice.
  ship.children.forEach((part, i) => {
    const slot = i >= engineStart ? 3 : i >= wingStart ? 2 : i >= noseStart ? 1 : 0;
    if (!slot || design[slot] != null) return;
    part.traverse((child) => {
      if (!child.isMesh) return;
      child.material = child.material.clone();
      child.material.color.set(0x99dfff);
      child.material.opacity = 0.36;
      child.material.transparent = true;
    });
  });
  return {
    root,
    group,
    fly(ms,reduce,bank,seconds) {
      for(const child of root.children)child.visible=child===group;
      ship.rotation.z=bank;
      ship.rotation.y=.24+(reduce?0:.24*Math.sin(ms*.002));
      flames.forEach((f,i)=>{
        const len=(3.4/seconds)*(i%2?.52:.83)*(reduce?1:1+.09*Math.sin(ms*.035));
        f.visible=true;
        f.scale.y=len;
        f.position.y=-1.83-len*.83;
      });
    },
    height: 6.35,
    width: 7.45,
    pose(ms, reduced) {
      const t = Math.min(1, ms / (timings[phase]?.[0] ?? 550));
      const test = phase === 'testing',
        flight = phase === 'flight',
        land = phase === 'landing';
      const lift = flight ? t * t : land ? (1 - t) ** 2 : 0;
      ship.position.y = reduced ? (flight ? 1 : 0) : lift * 6.7 + (test ? 0.023 * Math.sin(ms * 0.055) : 0);
      ship.position.z = -lift * 3;
      ship.rotation.y = 0.16 + (reduced ? 0 : lift * Math.PI * 2 + 0.22 * Math.sin(t * Math.PI));
      deck.rotation.y = reduced ? 0 : lift * 0.6;
      flames.forEach((f, i) => {
        f.visible = test || flight || land;
        const len =
          (test || reduced ? 0.26 : Math.min(1.6, 0.29 + lift * 6)) *
          (i % 2 ? 0.7 : 1) *
          (reduced ? 1 : 1 + 0.1 * Math.sin(ms * 0.04));
        f.scale.y = len;
        f.position.y = -1.81 - len * 0.8;
      });
      return t < 1 && (test || flight || land || phase === 'build');
    },
  };
}
