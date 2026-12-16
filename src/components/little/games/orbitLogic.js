// Play values in fractions of the sky per second. A broad wing turns
// gently and a delta wing banks sharply. Every combination reaches orbit.
export const wingResponse=[5,6,7,3.5,9];
export const engineTime=[4.4,3.7,3.2,2.6,5.4];
export const starLanes=[.23,.77,.4];
export function fly(state,target,seconds,wing,engine){
  const x=state.x+(Math.min(.88,Math.max(.12,target))-state.x)*(1-Math.exp(-seconds*wingResponse[wing]));
  const count=state.count;
  const altitude=Math.min(1,state.altitude+seconds/engineTime[engine]);
  const hit=count<3&&Math.abs(x-starLanes[count])<.036&&altitude>=(count+1)/3-1e-8;
  return {x,altitude,count:count+Number(hit)};
}
