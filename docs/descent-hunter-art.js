import * as T from './three.js'
import {PI,group,glow,pool,lit,mesh} from './scene.js'
import {denLight} from './den-light.js'
import {stud,pad,batch} from './character-mesh.js'
import {joint,palette,gold,hoop} from './descent-sculpt.js'
import {vestments} from './descent-vestments.js'
import {bloodhound} from './descent-bloodhound.js'

const {sin,cos,min,max}=Math
const {damp,smoothstep}=T.MathUtils
export function warning(scene,e){
 const mark=group(scene),color=e.id==='witch'?0xc660ff:e.id==='confessor'?0xff8618:0xff2912
 const fire=lit(color)
 const circle=w=>mesh(mark,new T.TorusGeometry(e.radius,w,6,52),fire)
 const rim=circle(.021),tick=circle(.014)
 rim.rotation.x=tick.rotation.x=PI/2
 const ash=group(mark)
 if(e.id==='confessor')for(let i=0;i<16;i++)glow(ash,sin(i*2.4)*(1+i%3*.66),0,cos(i*2.4)*(1+i%3*.66),0xff7520,1.72,1.9)
 return (t,charge,cloud)=>{
  mark.visible=e.hp>0&&(e.casting||cloud)
  if(!mark.visible)return
  mark.position.copy(e.mark);mark.position.y+=.065
  rim.scale.setScalar(e.radius/rim.geometry.parameters.radius)
  tick.scale.setScalar((1-charge)*rim.scale.x)
  ash.visible=cloud
  if(cloud)for(const [j,o] of ash.children.entries()){
   const f=(t*.72+j*.17)%1
   o.position.y=f*1.23
   o.material.opacity=.34*sin(f*PI)
  }
 }
}

function manacle(scene,anchor,e,m,targets,j){
 const g=joint(scene,'Coffin lock '+j),bit=1<<j
 hoop(g,m.iron,gold,0,65,0,70,21)
 pad(g,m.gilt,gold,0,-24,0,192,159,86,21)
 pad(g,m.iron,0x64322a,0,-24,42,135,135,29,17).rotation.z=PI/4
 pad(g,m.fire,m.heat,0,-24,61,91,91,18,9).rotation.z=PI/4
 for(const s of [-1,1])stud(g,m.iron,gold,s*69,-24,57,10)
 batch(g,[]);denLight(g)
 glow(g,0,-21,93,m.heat,512,512,.56)
 g.scale.setScalar(.001)
 targets.push({g,seal:true,bounds:[.16,.186,.147],unlock:()=>e.breakLock(bit)})
 return ()=>{
  g.visible=!!(e.hp&&e.locks&bit)
  if(g.visible){
   anchor.getWorldPosition(g.position)
   anchor.getWorldQuaternion(g.quaternion)
  }
 }
}

export function sculpt(scene,e,targets,viewer){
 const {g,id,height}=e,dog=id==='hound'
 const m=palette(id),levels=[],rig=joint(g,e.kind)
 rig.scale.setScalar(.001)
 const {pose,anchors=[]}=dog?bloodhound(rig,e,m,levels):vestments(rig,e,m,levels)
 denLight(rig)
 m.wool.envMapIntensity=.28;m.hide.envMapIntensity=.28;m.iron.envMapIntensity=.61
 const locks=anchors.map((a,j)=>manacle(scene,a,e,m,targets,j))
 const shade=pool(scene,0,0,dog?1.34:1.92,dog?2.05:1.53,0,.76)
 const tell=warning(scene,e)
 const motion={t:0,phase:0,stride:0,wind:0,swing:0,release:0,hit:0,fall:0,frozen:false}
 let near=true,active=false,angle=0,lastX=0,lastZ=0,follow=0
 const p=g.position
 return (dt,floor,step,load,strike,hit,frozen,cloud,death)=>{
  const live=e.hp>0
  g.visible=live||death>0
  tell(motion.t,load,cloud)
  shade.visible=g.visible
  if(!g.visible){
   active=false
   for(const sync of locks)sync()
   return
  }
  const dist=viewer.distanceToSquared(p),close=dist<(near?56:42)
  if(close!==near){near=close;for(const set of levels)set(near)}
  rig.visible=dist<900
  if(!active){
   lastX=p.x;lastZ=p.z;angle=g.rotation.y;active=true
   motion.wind=motion.swing=motion.release=motion.hit=0
   motion.t=motion.stride=motion.phase=follow=0
  }
  const delta=Math.hypot(p.x-lastX,p.z-lastZ)
  lastX=p.x;lastZ=p.z
  const fall=live?0:1-death
  if(!frozen||!live){
   motion.t+=dt
   motion.phase+=min(delta,.29)*(dog?3.25:id==='bearer'?5.72:4.88)
   motion.stride=damp(motion.stride,live?step:0,13,dt)
   angle+=Math.atan2(sin(g.rotation.y-angle),cos(g.rotation.y-angle))*(1-Math.exp(-dt*(dog?19:12)))
   const through=strike?1-strike:0
   if(strike)follow=1
   else follow=max(0,follow-dt*2.56)
   motion.wind=live?(strike?1-smoothstep(through,.08,.89):smoothstep(load,0,1)):0
   motion.swing=live?(strike?smoothstep(through,.1,.94):smoothstep(follow,0,1)):0
   motion.release=live&&strike?sin(PI*through):0
   motion.hit=hit
  }
  motion.fall=fall;motion.frozen=frozen
  // Fall about the feet and settle below the floor after contact.
  const tip=smoothstep(fall,.19,.82)*(dog?1.46:id==='witch'?.86:1.39)
  const y=height*1000*(1-cos(tip))+(id==='witch'?497:0)*fall
  rig.position.set(dog?sin(tip)*.441:0,-y*.001-.401*smoothstep(fall,.8,1),dog?0:sin(tip)*.612)
  rig.rotation.set(dog?0:tip,angle-g.rotation.y,e.bank*(1-fall)+(dog?tip:0),'YXZ')
  pose(motion)
  for(const sync of locks)sync()
  shade.position.set(p.x,floor+.033,p.z)
  shade.rotation.z=angle
  shade.material.opacity=.78*(1-fall)/(1+max(0,p.y-height-floor))
 }
}
