import * as T from './three.js'
import {V,PI} from './scene.js'
import {rifleman} from './cultist-model.js'
import {sector,floorY} from './layout.js'
import {blinds,inWood} from './abbessberg.js'
import {solidBox,hitSolid} from './solids.js'

const HIDE=0,STEP=1,AIM=2,RETURN=3
const q=n=>Math.round(n*100)/100
export function cultists({scene,hero,ally,open,visible,damage,hurtAlly,sound,fx,burst,replica,colliders,sites}){
 const posts=sites??blinds.map(([x,z])=>({x:x-1.05,z,yaw:PI/2}))
 const members=posts.map(({x,z,yaw,room},i)=>{
  const e={...rifleman(scene,i%3,hero),cultist:true,x,z,room,heading:yaw,i,aim:new V(),end:new V()}
  e.hit=amount=>{
   if(replica||!e.hp)return false
   e.hp=Math.max(0,e.hp-amount)
   e.recoil=.24
   burst(e.torso.getWorldPosition(point),0,14)
   sound('hit',e.g.position)
   // A hard hit spoils the shot. Chip damage still lets them return fire.
   if(amount>=20||!e.hp)retreat(e)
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
 function place(e,z){
  e.base=floorY(e.x,z)
  e.g.position.set(e.x,e.base,z)
 }
 function reset(scale){
  time=0;life=Math.round(34*scale)
  for(const e of members){
   Object.assign(e,{hp:sites?0:life,mode:HIDE,timer:.25+e.i*.47,side:e.i===1?1:-1,
    recoil:0,pitch:0,yaw:e.heading,walk:0,duck:.31,fall:sites?2:0,shots:0,lastShot:-1})
   place(e,e.z);e.end.set(0,0,0);pose(e)
  }
 }
 function enter(room){
  if(replica||!sites)return
  for(const e of members)if(e.room===room){
   e.hp=life;e.fall=0;pose(e)
  }
 }
 function retreat(e){
  e.mode=RETURN;e.side*=-1;e.timer=1.32+e.i*.24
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
 function move(e,z,dt){
  const p=e.g.position,d=z-p.z
  place(e,p.z+Math.sign(d)*Math.min(Math.abs(d),dt*2.76))
  e.walk=Math.min(1,Math.abs(d)*6)
  return Math.abs(d)<.03
 }
 function clearLane(e,z){
  // The far end can be open on a stair with a solid curb in between.
  const steps=Math.max(1,Math.ceil(Math.abs(z-e.z)/.45))
  for(let i=1;i<=steps;i++)if(!open(e.x,e.z+(z-e.z)*i/steps,.3))return false
  return true
 }
 function think(e,dt,a,b){
  const p=e.g.position
  if(!a&&!b&&e.mode!==HIDE&&e.mode!==RETURN)retreat(e)
  if(e.mode===RETURN){
   if(move(e,e.z,dt)){e.mode=HIDE;sound('rack',p)}
   return
  }
  if(!a&&!b)return
  if(e.mode===HIDE){
   if((e.timer-=dt)>0)return
   // Try the opposite edge first on successive sorties. A hunter who
   // has circled behind the stone can catch them in their hiding spot.
   for(const side of [e.side,-e.side,0]){
    const z=e.z+side*1.83
    if(!clearLane(e,z))continue
    point.set(e.x,floorY(e.x,z)+1.45,z)
    const left=a&&visible(point,a),right=b&&visible(point,b)
    if(!left&&!right)continue
    e.guest=right&&(!left||b.distanceToSquared(point)<a.distanceToSquared(point))
    e.destination=z;e.mode=STEP
    if(side)e.side=side
    break
   }
   e.timer=.27
   if(e.mode!==STEP)return
  }
  const target=e.guest?b:a
  if(!target){retreat(e);return}
  if(e.mode===STEP){
   e.yaw=Math.atan2(target.x-p.x,target.z-p.z)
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
  return members.map(e=>[q(e.hp),q(e.g.position.z),q(e.yaw),e.mode,q(e.timer),q(e.pitch),e.shots,...e.end.toArray().map(q)])
 }
 function mirror(rows){
  if(!replica||!rows)return
  rows.forEach(([hp,z,yaw,mode,timer,pitch,shots,x,y,v],i)=>{
   const e=members[i]
   if(!e||sites&&Math.abs(z-e.z)>1.86)return
   const entering=!e.hp&&hp>0
   if(entering)e.fall=0
   if(e.hp||hp||shots>e.shots)place(e,z)
   if(e.hp>hp){burst(e.torso.getWorldPosition(point),0,12);e.recoil=.21}
   Object.assign(e,{hp,yaw,mode,timer,pitch,walk:+(mode===STEP||mode===RETURN)})
   if(entering||shots>e.shots)pose(e)
   if(shots>e.shots){e.end.set(x,y,v);report(e);e.shots=shots}
  })
 }
 return {members,enter,reset,tick,trace,splash,snapshot,mirror}
}
