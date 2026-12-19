// Navigation uses the same sloping shafts and wall cutoffs as damage.
// Allow for the chest moving forward and sideways over planted boots.
export function daylight(beams){
 const strips=[]
 function add(beam){
  // Ignore the part of a high shaft that passes over a standing hunter.
  const start=Math.max(beam.start,beam.start+(beam.y-2.17)/beam.fall)
  if(start<beam.end)strips.push({start,end:beam.end,z:beam.z})
 }
 function unsafe(x,z,pad=.32){
  if(x> -3.08+pad)return false
  for(const a of strips){
   if(x>a.start-pad&&x<a.end+pad&&Math.abs(z-a.z)<.68+pad)return true
  }
  return false
 }
 // An opening can appear inside a vampire's safety margin. Let it take
 // steps away from that edge without permitting a step further in.
 function retreat(x,z,X,Z){
  for(const a of strips){
   const from=Math.max(a.start-x,x-a.end,Math.abs(z-a.z)-.68)
   const to=Math.max(a.start-X,X-a.end,Math.abs(Z-a.z)-.68)
   if(to<.32&&to<from)return false
  }
  return true
 }
 function overhead(x,y,z){
  if(x> -2||y>4.6)return false
  for(const a of beams){
   if(x>a.start-.29&&x<a.end+.29&&Math.abs(z-a.z)<1.01&&
    Math.abs(y-a.y+(x-a.start)*a.fall)<1.25)return true
  }
  return false
 }
 // A newly opened beam just outside the chest makes a vampire recoil.
 // Actual exposure is resolved first by the damage loop, even mid-stride.
 function scare(e){
  const p=e.g.position
  if(!strips.length||e.fearDelay>0||p.y>.05||p.x> -1.95)return false
  const forward=e.g.quaternion
  const dx=2*forward.y*forward.w,dz=1-2*forward.y*forward.y
  let best=1.08,beam=null
  for(const a of strips){
   if(e.lastBeam===a)continue
   const x=p.x-Math.max(a.start,Math.min(p.x,a.end))
   const z=p.z-Math.max(a.z-.68,Math.min(p.z,a.z+.68))
   const d=Math.hypot(x,z)
   if(d>=best||d<.001||d>.58&&dx*x+dz*z>-.33*d)continue
   e.awayX=x/d;e.awayZ=z/d;best=d;beam=a
  }
  if(!beam)return false
  e.lastBeam=beam
  e.glareSide=e.awayX*dz-e.awayZ*dx>0?-1:1
  e.fear=.56;e.fearDelay=2.1;e.sideStep=0
  return true
 }
 return {add,unsafe,retreat,overhead,scare,clear(){strips.length=0}}
}
