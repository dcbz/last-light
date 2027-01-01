import {Ray,Vector3,MathUtils} from './three.js'
import {floorY} from './layout.js'
import {hitSolid} from './solids.js'

// One clock for the rig, ground marks, sound and damage. The final part
// of each animation is recovery and can never deal another hit.
export const attacks={
 ambush:{reach:3.15,angle:.27,wind:.95,tail:.74,power:36,hint:'Shadow strike  ·  Sidestep'},
 pounce:{reach:1.58,angle:Math.PI,wind:1.14,flight:.44,tail:.72,power:25,hint:'Pounce  ·  Leave the landing circle'},
 maul:{reach:2.26,angle:1.34,wind:.73,follow:.39,tail:.98,power:13,hint:'Twin claws  ·  Dodge both swings'},
 sweep:{reach:3.95,angle:1.34,wind:.97,tail:.52,power:23,hint:'Rending arc  ·  Get behind it'},
 rupture:{reach:3.4,angle:Math.PI,wind:1.24,tail:.59,power:26,hint:'Blood quake  ·  Leave the ring'},
 funnel:{reach:12,width:.78,wind:1.16,tail:1.01,hint:'Blood siphon  ·  Sidestep or take cover'}
}
export const casting=e=>e.cast?.kind===e.state&&e.cast
export function chooseAttack(e,d){
 if(e.kind==='Shadow'||e.id===7||e.specialWait>0||e.wait>0||e.stagger||e.sideStep>0)return
 if(e.kind==='Ravager'){
  if(d<=2.14)return 'maul'
  if(e.state==='rush'&&d>=4.15&&d<=6.7)return 'pounce'
 }
 if(d>=4.6&&d<=10.7&&(e.kind==='Elder'||e.id===2||e.id===6||e.id===9))return 'funnel'
 if(d>3.2||d<1.52)return
 if(e.kind==='Elder'||e.id===5)return 'rupture'
 if(e.kind==='Ravager'||e.id===0||e.id===8)return 'sweep'
}

// The wire format already carries the locked origin, yaw and reach.
// For a leap, reach is the distance travelled, not the radius of the hit.
export const pounceTravel=d=>Math.max(0,d-.68)
export const flightProgress=beat=>MathUtils.smoothstep(beat,-attacks.pounce.flight,0)
export function landing(c,out){
 return out.copy(c.origin).setX(c.origin.x+Math.sin(c.yaw)*c.reach).setZ(c.origin.z+Math.cos(c.yaw)*c.reach)
}
export function windSound(kind){
 return kind==='ambush'?'shadowTell':kind==='pounce'?'growl':kind==='maul'?'snarl':kind==='funnel'?'bloodCall':kind==='sweep'?'rakeWind':'quakeWind'
}
export function hitSound(kind){
 return kind==='ambush'?'shadowCut':kind==='maul'?'claw':kind==='funnel'?'bloodRush':kind==='sweep'?'guillotine':'thunderclap'
}
const center=new Vector3()
const line=new Ray(),point=new Vector3(),eye=new Vector3()
export function beginAttack(e,kind,target,obstacles,mobile){
 const p=e.g.position,def=attacks[kind]
 const yaw=Math.atan2(target.x-p.x,target.z-p.z)
 const wind=def.wind+(mobile?.15:0)
 const origin=p.clone();origin.y+=1.37
 const c=e.cast={kind,wind,yaw,origin,reach:def.reach,elapsed:0,pulses:0,drained:0}
 if(kind==='pounce')c.reach=pounceTravel(Math.hypot(target.x-p.x,target.z-p.z))
 if(kind==='funnel'){
  line.origin.copy(origin);line.direction.set(Math.sin(yaw),0,Math.cos(yaw))
  for(const box of obstacles)if(hitSolid(line,box,point))c.reach=Math.min(c.reach,origin.distanceTo(point))
 }
 e.connected=false;e.specialWait=kind==='funnel'?10:kind==='maul'?5.6:7.5
 return wind+def.tail
}
export function inAttack(c,p,visible){
 const leap=c.kind==='pounce',origin=leap?landing(c,center):c.origin
 const def=attacks[c.kind],dx=p.x-origin.x,dz=p.z-origin.z
 if(Math.abs(floorY(p.x,p.z)+1.37-c.origin.y)>.67)return false
 const z=dx*Math.sin(c.yaw)+dz*Math.cos(c.yaw)
 if(def.width){
  if(z<0||z>c.reach||Math.abs(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))>def.width)return false
 }else{
  const r=Math.hypot(dx,dz)
  if(r>(leap?def.reach:c.reach)||z<r*Math.cos(def.angle))return false
 }
 return visible(origin,eye.set(p.x,floorY(p.x,p.z)+1.37,p.z))
}

export function advanceAttack(e,{hero,ally,visible,damage,health,hurtAlly,sound,warning}){
 const c=e.cast,def=attacks[c.kind],funnel=c.kind==='funnel'
 c.elapsed=e.duration-e.clock
 const release=c.elapsed-c.wind
 if(release<0){warning(e);return}
 const count=def.follow&&release>=def.follow?2:funnel?Math.min(3,1+Math.floor(release/.25)):1
 while(c.pulses<count){
  if(!c.pulses||def.follow)sound(hitSound(c.kind),e)
  c.pulses++
  const partner=ally?.()
  const amount=hp=>funnel?Math.ceil(hp*7/100):def.power
  let lost=0
  if(inAttack(c,hero,visible))lost=damage(e,amount(health()))||0
  if(partner?.hp>0&&inAttack(c,partner,visible))lost+=hurtAlly(amount(partner.hp),e)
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
