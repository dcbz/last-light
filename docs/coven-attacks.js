import {Ray,Vector3} from './three.js'
import {floorY} from './layout.js'
import {hitSolid} from './solids.js'

// One clock for the rig, ground marks, sound and damage. The final part
// of each animation is recovery and can never deal another hit.
export const attacks={
 sweep:{reach:3.95,angle:1.34,wind:.97,tail:.52,power:23,hint:'Rending arc  ·  Get behind it'},
 rupture:{reach:3.4,angle:Math.PI,wind:1.24,tail:.59,power:26,hint:'Blood quake  ·  Leave the ring'},
 funnel:{reach:12,width:.78,wind:1.16,tail:1.01,hint:'Blood siphon  ·  Sidestep or take cover'}
}
export const casting=e=>e.cast?.kind===e.state&&e.cast
export function chooseAttack(e,d){
 if(e.id===7||e.specialWait>0||e.wait>0||e.stagger||e.sideStep>0)return
 if(d>=4.6&&d<=10.7&&(e.kind==='Elder'||e.id===2||e.id===6||e.id===9))return 'funnel'
 if(d>3.2||d<1.52)return
 if(e.kind==='Elder'||e.id===5)return 'rupture'
 if(e.kind==='Ravager'||e.id===0||e.id===4||e.id===8)return 'sweep'
}

const line=new Ray(),point=new Vector3(),eye=new Vector3()
export function beginAttack(e,kind,target,obstacles,mobile){
 const p=e.g.position,def=attacks[kind]
 const yaw=Math.atan2(target.x-p.x,target.z-p.z)
 const wind=def.wind+(mobile?.15:0)
 const origin=p.clone();origin.y+=1.37
 const c=e.cast={kind,wind,yaw,origin,reach:def.reach,elapsed:0,pulses:0,drained:0}
 if(kind==='funnel'){
  line.origin.copy(origin);line.direction.set(Math.sin(yaw),0,Math.cos(yaw))
  for(const box of obstacles)if(hitSolid(line,box,point))c.reach=Math.min(c.reach,origin.distanceTo(point))
 }
 e.connected=false;e.specialWait=kind==='funnel'?10:7.5
 return wind+def.tail
}
export function inAttack(c,p,visible){
 const def=attacks[c.kind],dx=p.x-c.origin.x,dz=p.z-c.origin.z
 if(Math.abs(floorY(p.x,p.z)+1.37-c.origin.y)>.67)return false
 const z=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw)
 if(def.width){
  if(z<0||z>c.reach||Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))>def.width)return false
 }else{
  const r=Math.hypot(dx,dz)
  if(r>c.reach||z<r*Math.cos(def.angle))return false
 }
 return visible(c.origin,eye.set(p.x,floorY(p.x,p.z)+1.37,p.z))
}

export function advanceAttack(e,{hero,ally,visible,damage,health,hurtAlly,sound,warning}){
 const c=e.cast,def=attacks[c.kind],funnel=c.kind==='funnel'
 c.elapsed=e.duration-e.clock
 const release=c.elapsed-c.wind
 if(release<0){warning(e);return}
 const count=funnel?Math.min(3,1+Math.floor(release/.25)):1
 while(c.pulses<count){
  if(!c.pulses)sound(funnel?'bloodRush':c.kind==='sweep'?'guillotine':'thunderclap',e)
  c.pulses++
  const partner=ally?.()
  const amount=hp=>funnel?Math.ceil(hp*7/100):def.power
  let lost=0
  if(inAttack(c,hero,visible))lost=damage(e,amount(health()))||0
  if(partner?.hp>0&&inAttack(c,partner,visible))lost+=hurtAlly(amount(partner.hp))
  if(lost>0){
   e.connected=true
   if(funnel){
    if(!c.drained)sound('drain',e)
    c.drained+=lost
    e.hp=Math.min(e.maxHp,e.hp+lost)
   }
  }
 }
}
