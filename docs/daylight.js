// Navigation uses the same sloping shafts and wall cutoffs as damage.
// Allow for the chest moving forward and sideways over planted boots.
export function daylight(beams){
 const strips=[]
 function add(beam){
  // Ignore the part of a high shaft that passes over a standing hunter.
  const start=Math.max(beam.start,beam.start+(beam.y-2.17)/beam.fall)
  if(start>=beam.end)return
  // Convert a cardinal shaft into a world-space avoidance rectangle.
  const {x0=0,z0=beam.z,dx=1,dz=0,ground=0}=beam
  const x=x0+(start+beam.end)*dx/2,z=z0+(start+beam.end)*dz/2
  const w=dx?(beam.end-start)/2:.68,d=dz?(beam.end-start)/2:.68
  const strip={left:x-w,right:x+w,top:z-d,bottom:z+d,ground}
  strips.push(strip)
  return strip
 }
 function unsafe(x,z,pad=.32){
  for(const a of strips){
   if(x>a.left-pad&&x<a.right+pad&&z>a.top-pad&&z<a.bottom+pad)return true
  }
  return false
 }
 // An opening can appear inside a vampire's safety margin. Let it take
 // steps away from that edge without permitting a step further in.
 function retreat(x,z,X,Z){
  for(const a of strips){
   const from=Math.max(a.left-x,x-a.right,a.top-z,z-a.bottom)
   const to=Math.max(a.left-X,X-a.right,a.top-Z,Z-a.bottom)
   if(to<.32&&to<from)return false
  }
  return true
 }
 function overhead(x,y,z){
  for(const a of beams){
   const {x0=0,z0=a.z,dx=1,dz=0,ground=0}=a
   if(y>ground+4.6)continue
   const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
   if(u>a.start-.29&&u<a.end+.29&&Math.abs(v)<1.01&&
    Math.abs(y-ground-a.y+(u-a.start)*a.fall)<1.25)return true
  }
  return false
 }
 // A newly opened beam just outside the chest makes a vampire recoil.
 // Actual exposure is resolved first by the damage loop, even mid-stride.
 function scare(e){
  const p=e.g.position
  if(!strips.length||e.fearDelay>0)return false
  const forward=e.g.quaternion
  const dx=2*forward.y*forward.w,dz=1-2*forward.y*forward.y
  let best=1.08,beam=null
  for(const a of strips){
   if(e.lastBeam===a||p.y>a.ground+.05)continue
   const x=p.x-Math.max(a.left,Math.min(p.x,a.right))
   const z=p.z-Math.max(a.top,Math.min(p.z,a.bottom))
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
