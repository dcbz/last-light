import {floorY} from './layout.js'
import {MathUtils} from './three.js'

const {abs,min,max,atan2}=Math
const {smoothstep:ease,lerp}=MathUtils
const surfaces=new Set(['pew','bench','tomb','grave','coffin','headstone'])

// Index just the approaches. The walking field remains intact, so runners
// behind a busy crossing keep flowing around the ends of the obstacle.
export function crossings(cover,idx,open,walkable,crowd){
 const nearby=new Map()
 function rebuild(){
  nearby.clear()
  for(const c of cover){
   if(!surfaces.has(c.kind)||c.radius)continue
   const across=c.w<c.d,depth=min(c.w,c.d),span=max(c.w,c.d)
   const base=floorY(c.x,c.z),height=c.h-base
   if(height<.55||height>1.75||depth>.86||span<.45)continue
   const lane={c,across,depth,span,base,height}
   const cells=new Set()
   for(let side=-1;side<=1;side+=2){
    for(let a=-span-.25;a<span+.51;a+=.25)for(let b=.12;b<1.56;b+=.25){
     const offset=side*(depth+b)
     cells.add(idx(c.x+(across?offset:a),c.z+(across?a:offset)))
    }
   }
   for(const key of cells){
    if(!nearby.has(key))nearby.set(key,[])
    nearby.get(key).push(lane)
   }
  }
 }
 // Reject a whole swept corridor if another collider protrudes into it,
 // even when both ends are clear (e.g. a jamb beside a tomb).
 function clear(c,p,x,z){
  const mx=(p.x+x)/2,mz=(p.z+z)/2,w=abs(x-p.x)/2+.25,d=abs(z-p.z)/2+.25
  for(const o of cover)if(o!==c&&abs(mx-o.x)<w+(o.radius||o.w)&&abs(mz-o.z)<d+(o.radius||o.d))return false
  return true
 }
 function start(e,goal,grid){
  const p=e.g.position,k=idx(p.x,p.z),options=nearby.get(k)
  if(!options||e.age<e.nextClimb||e.stagger)return false
  for(const {c,across,depth,span,base,height} of options){
   const along=across?c.x-p.x:c.z-p.z,sign=along>0?1:-1
   const gap=abs(along)-depth,lateral=across?p.z-c.z:p.x-c.x
   if(gap<.24||gap>1.22||abs(lateral)>span-.08||abs(p.y-base)>.04)continue
   const dx=across?sign:0,dz=across?0:sign
   const forward=(goal.x-c.x)*dx+(goal.z-c.z)*dz
   if(forward<depth+.31||abs(across?goal.z-p.z:goal.x-p.x)>forward*1.45)continue
   const lane=max(.3-span,min(span-.3,lateral))
   const x=c.x+dx*(depth+.6)+(across?0:lane),z=c.z+dz*(depth+.6)+(across?lane:0)
   const end=idx(x,z)
   if(!walkable[end]||(grid&&grid[end]>=grid[k])||abs(floorY(x,z)-base)>.04||!open(x,z,.32)||!clear(c,p,x,z))continue
   if(crowd.some(f=>f.live&&f!==e&&(f.climb?.c===c&&abs(f.climb.lane-lane)<.76||
    (f.g.position.x-x)**2+(f.g.position.z-z)**2<.59**2)))continue
   e.climb={c,lane,base,height,depth,dx,dz,x,z,gap,sx:p.x,sz:p.z,t:0,
    lip:gap,angle:atan2(dx,dz),duration:(.39+.22*height+.28*depth+.16*gap)*(1.25-.07*e.speed)}
   return true
  }
  return false
 }
 rebuild()
 return {rebuild,start}
}

export function climbStep(e,dt){
 const a=e.climb,p=e.g.position
 // A shove knocks the climber back down the approach, never into the solid.
 const t=a.t=max(0,min(1,a.t+dt*(a.back?-2.3:1)/a.duration))
 const turn=a.angle-e.angle
 e.angle+=atan2(Math.sin(turn),Math.cos(turn))*min(1,dt*19)
 const plant=ease(t,0,.21),rise=ease(t,.13,.41),drop=ease(t,.77,.97)
 const lip=a.lip=lerp(a.gap,.43,plant)-.17*rise-(2*a.depth+.86)*ease(t,.39,.88)
 const offset=2*a.depth+.6+lip
 p.set(a.dx?a.x-a.dx*offset:lerp(a.sx,a.x,plant),a.base+a.height*rise*(1-drop),
       a.dz?a.z-a.dz*offset:lerp(a.sz,a.z,plant))
 e.pace*=max(0,1-dt*9)
 e.stun=max(0,e.stun-dt)
 if(t===1||a.back&&!t){
  e.climb=null;e.nextClimb=e.age+.48;e.wait=max(.12,e.wait)
  return true
 }
}
