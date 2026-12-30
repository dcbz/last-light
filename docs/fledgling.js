import {Vector3 as V,MathUtils} from './three.js'

const {sin,cos,hypot,atan2,exp,min,max}=Math
const clamp=MathUtils.clamp
const wind=.72,reel=1.35,body=.28

// Only the host advances a fledgling. Flight shares the vampire navigation
// grid, but sweeps actual eye-height segments under arches and on stairs.
export function fledgling({open,visible,navigate,floorY,targets,sun,onState,drain,heading,slot=0,pack}){
 const p=new V(),next=new V(),locked=new V(),launch=new V(),route={}
 let state='off',target=1,yaw=0,shake=0,held=false
 let elapsed=0,duration=0,phase=0,cool=0,bite=0,side=1
 function change(name,seconds=0){
  if(state==='latch')pack?.recover(target)
  if(name==='latch')yaw=heading?.(target)??yaw
  state=name;elapsed=0;duration=seconds;held=false;shake=0
  onState(name,target,p)
 }
 function reset(){
  if(state==='latch')pack?.recover(target)
  state='off';held=false;shake=elapsed=duration=yaw=0;target=1
  route.routeCell=undefined
 }
 function spawn(x,z){
  if(state!=='off'||!open(x,z,body)||sun.unsafe(x,z))return false
  p.set(x,floorY(x,z)+1.72,z)
  phase=x*1.78+z*.93
  side=sin(phase)<0?-1:1
  cool=1.15+slot*.34
  const [a,b]=targets()
  target=b&&(!a||p.distanceToSquared(b)<p.distanceToSquared(a))?2:1
  if(slot&&a&&b&&Math.abs(p.distanceTo(a)-p.distanceTo(b))<4)target=slot===1?2:1
  const eye=target===1?a:b
  if(eye)yaw=atan2(eye.x-x,eye.z-z)
  change('fly')
  return true
 }
 function repel(){
  if(state==='off'||state==='reel')return false
  side=-side
  change('reel',reel)
  return true
 }
 function press(seat=1){
  if(state!=='latch'||target!==seat||held)return false
  held=true;shake+=.25
  if(shake>=1-1e-8)repel()
  return true
 }
 function release(seat=1){if(target===seat)held=false}
 function step(x,y,z){
  if(!open(x,z,body)||!sun.retreat(p.x,p.z,x,z))return false
  next.set(x,max(y,floorY(x,z)+.58),z)
  if(!visible(p,next))return false
  p.copy(next)
  return true
 }
 function lift(y,dt){
  const h=p.y+clamp((y-p.y)*(1-exp(-dt*6)),-dt*4,dt*4)
  if(h!==p.y&&visible(p,next.set(p.x,h,p.z)))p.y=h
 }
 function advance(dt,eyes){
  elapsed+=dt;phase+=dt
  if(state==='reel'){
   // Knockback falls off quickly. Leave a low, stationary window to fire.
   const d=dt*10*exp(-5*elapsed)
   if(d>.001)step(p.x-sin(yaw)*d,p.y,p.z-cos(yaw)*d)
   lift(floorY(p.x,p.z)+.71+.9*exp(-elapsed*4),dt)
   if(elapsed>=duration){cool=2.65;change('fly')}
   return
  }
  let eye=eyes[target-1]
  if(state==='fly'){
   const other=eyes[2-target]
   if(other&&(!eye||p.distanceTo(other)+1.7<p.distanceTo(eye)&&visible(p,other))){
    target=3-target;eye=other
   }
   if(!eye)return
  }else if(!eye){repel();return}
  if(state==='latch'){
   p.copy(eye)
   if(sun.unsafe(p.x,p.z,.05)){repel();return}
   if(held)shake+=dt*.5
   if(shake>=1-1e-8){repel();return}
   bite-=dt
   if(bite<=0){bite+=.68;drain(target,5)}
   return
  }
  if(state==='dive'){
   // Aim stays fixed. Strafing, ducking, or getting behind cover after
   // the tell makes the attacker overshoot and tumble.
   const t=min(1,elapsed/duration)
   next.lerpVectors(launch,locked,t)
   if(!step(next.x,next.y+.13*sin(Math.PI*t),next.z)){repel();return}
   if(p.distanceToSquared(eye)<.53**2&&visible(p,eye)&&!sun.unsafe(eye.x,eye.z,.05)){
    p.copy(eye);bite=.45;change('latch')
   }else if(t===1)repel()
   return
  }
  if(state==='wind'){
   if(elapsed<.32)locked.copy(eye)
   yaw=atan2(locked.x-p.x,locked.z-p.z)
   const d=dt*1.16*(1-elapsed/duration)
   step(p.x-sin(yaw)*d,p.y,p.z-cos(yaw)*d)
   lift(floorY(p.x,p.z)+2.36+.25*sin(elapsed/wind*Math.PI),dt)
   if(elapsed>=duration){
    if(!visible(p,locked)||p.distanceTo(locked)>5.9){repel();return}
    launch.copy(p)
    change('dive',clamp(p.distanceTo(locked)/11.8,.2,.5))
   }
   return
  }
  cool-=dt
  const dx=eye.x-p.x,dz=eye.z-p.z,d=hypot(dx,dz)
  if(d>.01)yaw=atan2(dx,dz)
  const sight=visible(p,eye)
  if(cool<=0&&sight&&(!pack||pack.ready(target))&&p.distanceToSquared(eye)<4.3**2&&!sun.unsafe(eye.x,eye.z)){
   locked.copy(eye);change('wind',wind);return
  }
  // Swoop on approach and circle between passes. Route to the hunter
  // when the bank would clip masonry; duck low to cross a doorway.
  const rush=5.55+.96*sin(phase*4.3)
  const forward=clamp((d-2.6)*2.8,-3.3,rush)
  const bank=side*(2.15+sin(phase*3.7))*(d<4.5?1:.68*sin(phase*2.43))
  const sx=sin(yaw),sz=cos(yaw)
  let vx=forward*sx+bank*sz,vz=forward*sz-bank*sx
  // Give circling sisters room for their wings. Committed dives stay
  // ballistic so banking never steers a telegraphed attack into a dodge.
  if(pack)for(const sibling of pack.agents){
   if(sibling.p===p||sibling.state==='off')continue
   const x=p.x-sibling.p.x,z=p.z-sibling.p.z,r=hypot(x,z)
   if(r>=1.8)continue
   const push=3.8*(1.8-r)/max(.05,r)
   vx+=x*push;vz+=z*push
  }
  const y=floorY(p.x,p.z)+1.86+.66*sin(phase*3.2)+.23*sin(phase*6.4+.9)
  if(sight&&step(p.x+dt*vx,p.y,p.z+dt*vz)){
   lift(y,dt)
  }else{
   next.copy(p)
   navigate(next,eye,dt*rush,route)
   const ground=floorY(next.x,next.z)
   const h=clamp(p.y,ground+1,ground+2.3)
   step(next.x,h,next.z)
   lift(floorY(p.x,p.z)+1.53,dt)
  }
 }
 function tick(dt){
  if(state==='off'||!(dt>0))return
  const eyes=targets()
  // Keep each swept dive step shorter than the body radius, even after
  // a dropped frame. Inputs still get the same hold duration on mobile.
  const count=Math.ceil(dt*60)
  for(let i=0;i<count&&state!=='off';i++)advance(dt/count,eyes)
 }
 return {p,spawn,reset,tick,repel,press,release,
  get state(){return state},get target(){return target},get yaw(){return yaw},
  get shake(){return shake},get progress(){return duration?min(1,elapsed/duration):0}}
}
