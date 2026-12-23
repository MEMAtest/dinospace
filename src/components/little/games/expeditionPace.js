export const MEALS = ['meat', 'fish', 'plants'];
// Four bites, then the next search begins.
export const MEAL_MS = 1900;

// Screen fractions per second. The walk builds up over about a third of a
// second and eases off close to the target instead of stopping dead.
export const stride = (pace, distance, dt, reduced = false) => {
  if (reduced) return 1.45;
  const wanted = 0.72 * Math.min(1, 0.22 + distance / 0.16);
  return pace + (wanted - pace) * Math.min(1, dt * 7);
};

// Rotate towards the path before pushing off. Crossing the animal with a
// finger must not make it slide backwards while it turns through 180°.
export function steer(heading,du,dv,dt,reduced){
  if(!du&&!dv)return {heading,drive:0};
  const desired=Math.atan2(dv,du);
  const delta=desired-heading;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  const rotation=reduced?turn:Math.sign(turn)*Math.min(Math.abs(turn),dt*10);
  return {heading:heading+rotation,drive:Math.max(0,Math.cos(turn-rotation))};
}

export function nextFriend(roster,current,stickers){
  const index=roster.findIndex(item=>item.id===current);
  const others=[...roster.slice(index+1),...roster.slice(0,index)];
  return others.find(item=>!stickers.includes(item.id))||others[0];
}
