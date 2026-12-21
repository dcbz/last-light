import {floorY,heightAboveFloor} from './layout.js'
import {V} from './scene.js'
import {MathUtils} from './three.js'

const {smoothstep}=MathUtils
const windup=.115,duration=.49,recovery=1.32

// One contact beat for the weapon animation, sound and crowd impulse.
// Each displacement is swept in small steps through the movement map.
export function shove({hero,cam,enemies,horde,hunters,moveBy,sound}){
 const pivot=new V(),offsetGrip=new V()
 const forward=new V(),offset=new V(),center=new V(),impulses=[]
 let age=recovery
 function reset(){
  for(const {e} of impulses)e.stagger=null
  age=recovery;impulses.length=0
 }
 function start(){
  if(age<recovery)return false
  age=0;sound('push')
  return true
 }
 function contact(e){
  if(e.thrall?!e.live||e.age<.53:e.hp<=0||e.ward||e.anchor||e.state==='down'||e.state==='swarm'||e.state==='jump'||e.state==='dive'||e.state==='drop'||heightAboveFloor(e.g.position)>.32)return
  offset.subVectors(e.g.position,hero).setY(0)
  const distance=offset.length()
  if(distance>2.35||offset.normalize().dot(forward)<.48)return
  if(e.thrall)center.copy(e.chest)
  else e.torso.getWorldPosition(center)
  if(!hunters.visible(hero,center))return
  const boss=!e.thrall&&e.id===7
  const swing=e.swing
  if(e.thrall){
   e.swing=0;e.wait=1.16;e.stun=Math.max(e.stun,.86)
   e.trail.copy(hero);e.track=2.7
  }else{
   e.savePose();e.rising=0
   e.active=true;e.memory.copy(hero);e.lost=e.sideStep=e.fear=0
   e.state='rush';e.clock=e.duration=2.4;e.flinch=false
   e.stun=Math.max(e.stun,boss?.29:.71)
   e.wait=Math.max(e.wait,boss?.54:.99);e.cooldown=Math.max(e.cooldown,1.2)
  }
  const power=(e.thrall?2.65:boss?.58:1.68)*(1-.15*distance)
  const stagger=e.stagger={
   dx:offset.x,dz:offset.z,lead:e.id%2?1:-1,force:boss?.56:e.thrall?1.12:1,
   swing,time:0,travel:0,duration:boss?.29:e.thrall?.84:.69
  }
  impulses.push({e,stagger,power,travelTime:boss?.205:e.thrall?.47:.40})
 }
 function tick(dt){
  if(age>=recovery)return
  const before=age
  age=Math.min(recovery,age+dt)
  if(before<windup&&age>=windup){
   cam.getWorldDirection(forward).setY(0).normalize()
   for(const e of enemies)contact(e)
   for(const e of horde.crowd)contact(e)
   if(impulses.length)sound('thud',impulses[0].e)
  }
  for(let i=impulses.length-1;i>=0;i--){
   const {e,stagger:s,power,travelTime}=impulses[i]
   const interrupted=e.thrall?!e.live:e.hp<=0||e.state==='down'||e.anchor
   if(interrupted||e.stagger!==s||age-windup>=s.duration){
    if(e.stagger===s)e.stagger=null
    impulses.splice(i,1)
    continue
   }
   const old=s.time
   s.time=age-windup
   if(old>=travelTime)continue
   // Ease into the catch step. Recovery continues after the last impulse.
   const a=1-old/travelTime,b=Math.max(0,1-s.time/travelTime)
   const distance=power*(a*a-b*b),steps=Math.ceil(distance/.105)
   const p=e.g.position,px=p.x,pz=p.z
   for(let j=0;j<steps;j++)moveBy(p,s.dx*distance/steps,s.dz*distance/steps,e.thrall?.245:.29)
   p.y=floorY(p.x,p.z)
   s.travel+=Math.hypot(p.x-px,p.z-pz)
  }
 }
 function pose(item,aspect){
  if(age>=duration)return 0
  const {g,bow,shotgun}=item
  const ready=smoothstep(age,0,.096)*(1-smoothstep(age,.196,duration))
  const drive=smoothstep(age,.043,windup)*(1-smoothstep(age,.137,.35))
  // Pivot between the palms instead of swinging the gun about the camera.
  // Left hand leads, right hand stays on the trigger side. The whole weapon
  // is rigid even on tall screens, where there's less room to turn broadside.
  const span=Math.min(1,aspect/1.53),z=shotgun?-.445:-.405
  pivot.set(0,0,z).applyQuaternion(g.quaternion).add(g.position)
  const rot=g.rotation
  rot.set(rot.x+(.16-rot.x)*ready-.043*drive,
          rot.y+((bow?1.01:1.25)*span-rot.y)*ready+.08*drive,
          rot.z+(-.19-rot.z)*ready+.076*drive,'YXZ')
  pivot.lerp(offsetGrip.set(-.018,-.18,-.59),ready)
  pivot.y+=.076*drive
  pivot.z-=(.24+(bow?.045:0)+.17*(1-smoothstep(aspect,1.18,1.76)))*drive
  g.position.copy(pivot).sub(offsetGrip.set(0,0,z).applyQuaternion(g.quaternion))
  return ready
 }
 return {start,reset,tick,pose,get busy(){return age<duration},get ready(){return age>=recovery}}
}
