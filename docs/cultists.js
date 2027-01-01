import * as T from './three.js'
import {V,PI} from './scene.js'
import {coverRoutes} from './cultist-routes.js'
import {rifleman} from './cultist-model.js'
import {sector,floorY} from './layout.js'
import {blinds,inWood} from './abbessberg.js'
import {solidBox,hitSolid} from './solids.js'

const HIDE=0,STEP=1,AIM=2,RETURN=3,FLANK=4
const q=n=>Math.round(n*100)/100
export function cultists({scene,hero,ally,open,visible,damage,hurtAlly,sound,fx,burst,replica,colliders,sites}){
 const posts=sites??blinds.map(([x,z])=>({x:x-1.05,z,yaw:PI/2}))
 const routes=new Map()
 const members=posts.map(({x,z,yaw,room},i)=>{
  const e={...rifleman(scene,i%3,hero),cultist:true,x,z,room,heading:yaw,i,aim:new V(),end:new V()}
  if(!replica){
   if(!routes.has(room))routes.set(room,coverRoutes(room,colliders,open,visible))
   e.routes=routes.get(room)
   const cover=colliders.find(c=>(c.kind==='menhir'||c.kind==='blind')&&Math.hypot(c.x-x,c.z-z)<1.2)
   e.home={x,z,cover,edges:[{x,z:z-1.83},{x,z:z+1.83}]}
  }
  e.hit=amount=>{
   if(replica||!e.hp)return false
   e.hp=Math.max(0,e.hp-amount)
   e.recoil=.24
   burst(e.torso.getWorldPosition(point),0,14)
   sound('hit',e.g.position)
   // A hard hit spoils the shot. Chip damage still lets them return fire.
   if(e.hp&&e.mode!==FLANK){
    e.rethink=true
    if(amount>=20)retreat(e)
   }
   return e.hp===0
  }
  return e
 })
 const point=new V(),guest=new V(),start=new V(),impact=new V(),ray=new T.Ray()
 const boxes=colliders.map(solidBox)
 let time=0,life=0
 const pose=e=>e.pose(e,time,e.mode===AIM,e.mode===HIDE)
 // Both maps and both seats sample the active terrain. Keep the pose,
 // shot origin and hit boxes on the same floor before any combat query.
 function place(e,x,z){
  e.base=floorY(x,z)
  e.g.position.set(x,e.base,z)
 }
 function reset(scale){
  time=0;life=Math.round(34*scale)
  for(const e of members){
   Object.assign(e,{hp:sites?0:life,mode:HIDE,timer:.25+e.i*.47,side:e.i===1?1:-1,
    recoil:0,pitch:0,yaw:e.heading,walk:0,duck:.31,fall:sites?2:0,shots:0,lastShot:-1})
   Object.assign(e,{post:e.home,previous:null,edge:null,path:null,nextMove:0,rethink:false,foot:0,follow:null})
   place(e,e.x,e.z);e.end.set(0,0,0);pose(e)
  }
 }
 function enter(room){
  if(replica||!sites)return
  for(const e of members)if(e.room===room){
   e.hp=life;e.fall=0;pose(e)
  }
 }
 function retreat(e){
  e.mode=RETURN;e.rethink=true;e.side*=-1;e.timer=1.32+e.i*.24
 }
 function report(e){
  e.muzzle.getWorldPosition(start)
  fx.trail(start,e.end,false);fx.smoke(start,.34,0xc6c0b2,.32)
  burst(start,1,9);burst(e.end,1,5)
  sound('shot',start);e.recoil=.27;e.lastShot=time
 }
 // The aim locks before discharge. Trace that exact line against the
 // scenery again, so stepping aside or breaking sight really works.
 function fire(e,target){
  e.muzzle.getWorldPosition(start)
  const chest=e.torso.getWorldPosition(point)
  if(!visible(chest,start)){retreat(e);return}
  if(chest.distanceTo(e.aim)<1.3)start.copy(chest)
  ray.origin.copy(start);ray.direction.subVectors(e.aim,start).normalize()
  let range=29
  for(const box of boxes)if(hitSolid(ray,box,point))range=Math.min(range,start.distanceTo(point))
  if(target&&visible(start,target)){
   ray.closestPointToPoint(target,impact)
   const d=start.distanceTo(impact)
   if(d<range&&impact.distanceTo(target)<.43){
    range=d
    if(target===hero)damage(e,11)
    else hurtAlly(11,e)
   }
  }
  ray.at(range,e.end)
  e.shots++;report(e);retreat(e)
 }
 function face(e,x,z,dt){
  const angle=Math.atan2(x-e.g.position.x,z-e.g.position.z)-e.yaw
  e.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*13))
 }
 function move(e,to,dt,speed=2.76){
  const p=e.g.position,x=to.x-p.x,z=to.z-p.z,d=Math.hypot(x,z)
  const u=d?Math.min(1,dt*speed/d):1
  place(e,p.x+x*u,p.z+z*u)
  e.walk=u===1?0:1
  return u===1
 }
 function relocate(e,target,a,b){
  // One runner per pack. Leave another rifle in place to cover the move.
  if(time<e.nextMove||members.some(f=>f.hp&&f.room===e.room&&f.mode===FLANK))return false
  e.nextMove=time+1
  const plan=e.routes.choose(e,target,[a,b].filter(Boolean),members)
  if(!plan)return false
  e.previous=e.post.cover
  e.post=plan.post;e.path=plan.path;e.edge=plan.edge
  e.mode=FLANK;e.foot=0;e.rethink=false;e.pitch=0
  return true
 }
 function think(e,dt,a,b){
  const p=e.g.position
  if(e.mode===FLANK){
   const next=e.path[0]
   face(e,next.x,next.z,dt)
   if(move(e,next,dt,3.45))e.path.shift()
   if(!e.path.length){
    e.mode=HIDE;e.timer=.38;e.nextMove=time+3.65
    sound('rack',p)
   }
   return
  }
  if(!a&&!b&&e.mode!==HIDE&&e.mode!==RETURN)retreat(e)
  if(e.mode===RETURN){
   if(move(e,e.post,dt)){e.mode=HIDE;sound('rack',p)}
   return
  }
  if(!a&&!b)return
  if(e.mode===HIDE){
   const target=!a||b&&p.distanceToSquared(b)<p.distanceToSquared(a)?b:a
   face(e,target.x,target.z,dt)
   if((e.timer-=dt)>0)return
   if(e.rethink&&relocate(e,target,a,b))return
   const edges=e.post.edges
   const first=e.edge??edges[e.side>0?1:0]??edges[0]
   for(const edge of [first,...edges.filter(v=>v!==first),e.post]){
    if(!e.routes.lane(p,edge))continue
    point.set(edge.x,floorY(edge.x,edge.z)+1.45,edge.z)
    const left=a&&visible(point,a),right=b&&visible(point,b)
    if(!left&&!right)continue
    e.guest=right&&(!left||b.distanceToSquared(point)<a.distanceToSquared(point))
    e.destination=edge;e.mode=STEP;e.edge=null
    break
   }
   if(e.mode!==STEP){
    e.timer=.42
    relocate(e,target,a,b)
    return
   }
  }
  const target=e.guest?b:a
  if(!target){retreat(e);return}
  if(e.mode===STEP){
   face(e,target.x,target.z,dt)
   if(!move(e,e.destination,dt))return
   e.mode=AIM;e.timer=1.18;e.walk=0;sound('click',p)
  }
  if(e.timer>.42){
   if(!visible(point.set(p.x,e.base+1.45,p.z),target)){retreat(e);return}
   e.aim.copy(target)
   const dx=target.x-p.x,dz=target.z-p.z
   e.yaw=Math.atan2(dx,dz);e.pitch=Math.atan2(target.y-e.base-1.46,Math.hypot(dx,dz))
  }
  if((e.timer-=dt)<=0)fire(e,target)
 }
 function tick(dt){
  time+=dt
  const s=replica?null:ally()
  const b=s&&!s.down&&s.hp>0?guest.set(s.x,floorY(s.x,s.z)+1.65,s.z):null
  const present=(p,e)=>sites?sector(p.x,p.z)===e.room:inWood(p.x,p.z)
  for(const e of members){
   if(!e.hp)e.fall+=dt
   else if(!replica)think(e,dt,present(hero,e)?hero:null,b&&present(b,e)?b:null)
   else if(e.follow&&move(e,e.follow,dt,4.2))e.follow=null
   if(e.hp&&e.mode===FLANK&&(e.foot-=dt)<=0){sound('step',e.g.position);e.foot=.34}
   e.recoil=Math.max(0,e.recoil-dt*2)
   e.duck=T.MathUtils.damp(e.duck,e.mode===HIDE?.31:0,10,dt)
   pose(e)
  }
 }
 function trace(ray,best){
  let result
  for(const e of members)if(e.hp){
   const {x,y,z}=e.g.position
   for(const [zone,low,high,w] of [['head',1.48,1.95,.18],['body',.61,1.48,.282],['limb',0,.61,.24]]){
    hit.min.set(x-w,y+Math.max(0,low-e.duck),z-w)
    hit.max.set(x+w,y+high-e.duck,z+w)
    if(ray.intersectBox(hit,point)){
     const d=point.distanceTo(ray.origin)
     if(d<best){best=d;result={target:e,zone,best}}
    }
   }
  }
  return result
 }
 const hit=new T.Box3()
 function splash(p){
  let n=0
  for(const e of members)if(e.hp&&e.torso.getWorldPosition(point).distanceTo(p)<3.2&&visible(p,point)){
   e.hit(36);n++
  }
  return n
 }
 function snapshot(){
  return members.map(e=>[q(e.hp),q(e.g.position.z),q(e.yaw),e.mode,q(e.timer),q(e.pitch),e.shots,...e.end.toArray().map(q),q(e.g.position.x)])
 }
 function mirror(rows){
  if(!replica||!rows)return
  rows.forEach(([hp,z,yaw,mode,timer,pitch,shots,x,y,v,px],i)=>{
   const e=members[i]
   if(!e||!Number.isFinite(px)||(sites?sector(px,z)!==e.room:!inWood(px,z)))return
   const entering=!e.hp&&hp>0
   if(entering)e.fall=0
   // Ease short motion samples only. Initial placement, fire, damage and
   // the end of a run use the authoritative position immediately.
   const moving=mode===STEP||mode===RETURN||mode===FLANK
   const p=e.g.position
   if(hp&&hp===e.hp&&moving&&shots===e.shots&&Math.hypot(px-p.x,z-p.z)<.65&&open((px+p.x)/2,(z+p.z)/2,.30)){
    e.follow={x:px,z}
   }else{
    e.follow=null
    if(e.hp||hp||shots>e.shots)place(e,px,z)
   }
   if(e.hp>hp){burst(e.torso.getWorldPosition(point),0,12);e.recoil=.21}
   Object.assign(e,{hp,yaw,mode,timer,pitch,walk:+moving})
   if(entering||shots>e.shots)pose(e)
   if(shots>e.shots){e.end.set(x,y,v);report(e);e.shots=shots}
  })
 }
 return {members,enter,reset,tick,trace,splash,snapshot,mirror}
}
