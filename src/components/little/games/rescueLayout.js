// Pixel coordinates shared by the WebGL models and the accessible hit targets.
// Stack the truck below the house in portrait, park beside it in landscape.
export function rescueLayout(width, height) {
  const wide = width > height * 1.08;
  const top = Math.min(height * .23, Math.max(60, height * .13));
  const usable = height - top;
  const w = Math.min(width * (wide ? .54 : .91), usable * (wide ? 1.33 : 1.04));
  const h = Math.min(usable * (wide ? .84 : .64), w * 1.27);
  const roof = Math.min(h * .25, w * .23);
  const x = wide ? width * .70 : width * .5;
  const bottom = top + usable * (wide ? .86 : .66);
  const size = Math.min(w * .217, (h - roof) * .388);
  const windows = Array.from({length:6}, (_,i)=>({
    x: x + ((i % 3) - 1) * w * .304,
    y: bottom - (h - roof) * (i < 3 ? .74 : .265),
  }));
  const truck = Math.min(width * (wide ? .42 : .72), usable * (wide ? .82 : .59));
  const truckX = wide ? width * .226 : Math.max(truck * .52, width * .385);
  const truckY = height - usable * .042;
  return {width,height,top,x,bottom,w,h,roof,size,windows,truck,truckX,truckY,
    nozzle:{x:truckX - truck*.095,y:truckY - truck*.495}};
}

// One jet cannot cool two windows at once. Use the same radius in both axes.
export function sprayTarget(layout, fires, aim) {
  let nearest = null;
  let distance = Math.max(24, layout.size * .69);
  for (const fire of fires) {
    if (fire.health <= 0) continue;
    const spot = layout.windows[fire.slot];
    const d = Math.hypot(spot.x - aim.x, spot.y - aim.y);
    if (d <= distance) {
      nearest = fire.id;
      distance = d;
    }
  }
  return nearest;
}
