import {floorY} from './layout.js'

const {sin,cos,abs,atan2,hypot,min,max}=Math
const backs=new Set(['wall','pier','screen','shelf','buttress','niches'])
const ledges=new Set(['tomb','grave','coffin','headstone','pew','bench'])
export const BACK=1,BRACE=2,SIT=3,SPRAWL=4

// Look for a real support only when a runner loses its trail. Check the
// short approach as well as the final footprint and reserve room for limbs.
export function restingPlaces(cover,crowd,open,moveBy){
 function vacant(e,x,z,r){
  for(const f of crowd)if(f!==e&&f.live){
   const q=f.rest||f.g.position
   if((q.x-x)**2+(q.z-z)**2<r*r)return false
  }
  return true
 }
 function choose(e){
  const p=e.g.position
  let best=2.25,spot
  for(const c of cover){
   const dx=p.x-c.x,dz=p.z-c.z
   if(c.radius||abs(dx)>c.w+2.8||abs(dz)>c.d+2.8)continue
   const back=backs.has(c.kind),h=c.h-p.y
   if(back?h<1.65:!ledges.has(c.kind)||h<.85||h>1.65)continue
   // Project onto the closest face. Stay away from the exposed corners.
   const across=abs(dx)-c.w>abs(dz)-c.d,span=across?c.d:c.w
   if(span<.33)continue
   const side=(across?dx:dz)>0?1:-1
   if(c.kind==='pew'&&(across||side<0))continue
   if(c.kind==='bench'&&(across!==(c.d>c.w)||side>0))continue
   const offset=max(.31-span,min(span-.31,across?dz:dx))
   const gap=back?.29:.52
   const x=c.x+(across?side*(c.w+gap):offset),z=c.z+(across?offset:side*(c.d+gap))
   const d=hypot(x-p.x,z-p.z)
   if(d>=best||!vacant(e,x,z,1.48))continue
   const count=max(1,Math.ceil(d/.16))
   let clear=true
   for(let i=1;i<=count;i++){
    const X=p.x+(x-p.x)*i/count,Z=p.z+(z-p.z)*i/count
    if(!open(X,Z,.26)||abs(floorY(X,Z)-p.y)>.025){clear=false;break}
   }
   if(!clear)continue
   best=d
   const facing=back?side:-side
   spot={x,z,kind:back?BACK:BRACE,angle:across?facing*Math.PI/2:facing>0?0:Math.PI,
    height:back?0:h,support:c}
  }
  if(spot)return spot
  if(!vacant(e,p.x,p.z,1.65))return
  // Leave a clear strip for the head, outstretched leg and the hand that
  // takes the weight on the way up. Never lie across a stair break.
  for(let i=0;i<4;i++){
   const angle=e.offset+i*Math.PI/2,dx=sin(angle)*.68,dz=cos(angle)*.68
   const clear=s=>open(p.x+s*dx,p.z+s*dz,.36)&&abs(floorY(p.x+s*dx,p.z+s*dz)-p.y)<.025
   if(open(p.x,p.z,.45)&&clear(1)&&clear(-1))
    return {x:p.x,z:p.z,angle,kind:e.drag<.5?SIT:SPRAWL,height:0}
  }
 }
 return function rest(e,dt,quiet){
  const p=e.g.position
  let a=e.rest
  if(!a){
   if(!quiet||e.age<e.nextRest)return false
   e.nextRest=e.age+2+e.drag
   a=choose(e)
   if(!a)return false
   e.rest=a;a.weight=0;a.until=e.age+6+e.flail*6
  }
  const dx=a.x-p.x,dz=a.z-p.z,d=hypot(dx,dz)
  if(!quiet||e.age>a.until||a.weight&&d>.1||a.support&&!cover.includes(a.support))a.wake=true
  if(a.wake){
   a.weight=max(0,a.weight-dt*(a.kind>=SIT?2.35:4.6))
   if(a.weight)return true
   e.rest=null;e.nextRest=e.age+2.3+e.drag
   return false
  }
  const facing=d>.025?atan2(dx,dz):a.angle
  const turn=atan2(sin(facing-e.angle),cos(facing-e.angle))
  e.angle+=turn*min(1,dt*7)
  if(d>.025&&!a.weight){
   const step=min(d,dt*(1+e.flail*.45)),x=p.x,z=p.z
   moveBy(p,dx*step/d,dz*step/d,.245)
   const travel=hypot(p.x-x,p.z-z)
   e.phase+=travel*4.2
   e.pace+=(.42-e.pace)*min(1,dt*8)
   if(dt&&travel<step*.5)a.wake=true
  }else{
   e.pace*=max(0,1-dt*9)
   if(abs(turn)<.25)a.weight=min(1,a.weight+dt*(a.kind>=SIT?.88:1.55))
  }
  return true
 }
}
