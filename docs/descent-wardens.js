import * as T from './three.js'
import {group,mesh,cyl,oval,line,lit,glow,pool,compact,hardware,limestone,PI,V} from './scene.js'
import {rooms,sector,floorY} from './descent.js'

const wind=2.35,fire=3.92,cycle=4.8
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const hoop=(p,m,r,w)=>mesh(p,new T.TorusGeometry(r,w,6,36),m)

// The Eye has an iris on a gimbal and two counter-rotating ranks of
// bladed feathers. The Weaver walks on alternating groups of four legs.
function sculpt(root,eye){
 const shell=hardware(0x382737),gold=hardware(0xca9344),bone=limestone(0xd8c0a6)
 const heat=lit(0xff3e12),core=group(root),parts=[]
 if(eye){
  mesh(core,new T.SphereGeometry(.386,32,24),bone)
  for(const [r,z,m] of [[.255,.289,gold],[.207,.346,shell],[.157,.366,heat]]){
   hoop(core,m,r,.031).position.z=z
  }
  oval(core,heat,0,0,.366,.166,.166,.072)
  oval(core,shell,0,0,.434,.041,.131,.021)
  for(const side of [-1,1]){
   const wing=group(root,0,0,-.11)
   hoop(wing,gold,.49,.027)
   for(let i=0;i<9;i++){
    const a=i*PI*2/9,blade=group(wing)
    blade.rotation.z=a
    line(blade,gold,[0,.43,0],[side*.14,.68,0],.048,.086,5)
    line(blade,bone,[side*.14,.68,0],[side*.29,.91,-.14],.089,.004,6)
    oval(blade,heat,0,.488,.031,.034,.043,.03)
   }
   compact(wing);parts.push(wing)
  }
 }else{
  oval(core,shell,0,.02,-.21,.4,.38,.56)
  for(let j=0;j<4;j++){
   const rib=hoop(core,bone,.365-j*.023,.031)
   rib.position.z=-j*.14;rib.scale.y=1.12
  }
  oval(core,bone,0,.09,.28,.34,.31,.259)
  for(const s of [-1,1]){
   oval(core,shell,s*.14,.109,.481,.133,.117,.068)
   oval(core,heat,s*.14,.107,.534,.069,.061,.029)
   line(core,bone,[s*.224,0,.38],[s*.32,-.19,.52],.09,.052)
   line(core,bone,[s*.32,-.19,.52],[s*.16,-.31,.63],.058,.003)
   for(let j=0;j<4;j++){
    const leg=group(root,s*.22,0,.22-j*.18)
    const x=s*(.53+Math.sin(j*1.04)*.21),z=(1.5-j)*.35
    line(leg,bone,[0,0,0],[x,.39,z],.064,.043)
    oval(leg,shell,x,.39,z,.088,.086,.082)
    line(leg,bone,[x,.39,z],[x*1.36,-.27,z*1.37],.083,.038)
    line(leg,shell,[x*1.36,-.27,z*1.37],[x*1.23,-.57,z*1.42],.047,.006)
    compact(leg);parts.push(leg)
   }
  }
 }
 compact(core)
 const halo=glow(root,0,0,.45,0xff350e,1.62,1.62,.5)
 return (t,charge,flinch)=>{
  core.rotation.x=flinch*.34-.12*charge
  halo.material.opacity=.33+.55*charge
  if(eye)for(const [j,p] of parts.entries()){
   p.rotation.z=(j?1:-1)*(t*1.3+charge*2)
   p.rotation.y=(j?1:-1)*(.65-.44*charge)
  }
  else for(const [j,p] of parts.entries()){
   const stride=t*15+PI*((j+(j>>2))%2)
   p.rotation.y=.23*Math.cos(stride)*(1-charge)
   p.position.y=Math.max(0,Math.sin(stride))*.16*(1-charge)
   p.rotation.z=(j<4?-1:1)*charge*.26
  }
 }
}

// Only the host acquires a mark and applies damage. A four-number state
// per warden reproduces its path, warning and recovery on the other seat.
export function wardens({scene,hero,huntlink,hunters,damage,sound,burst},state,targets,team){
 const list=rooms.filter(r=>r.notes||r.suns).map(r=>{
  const eye=!!r.suns,g=group(scene),pose=sculpt(g,eye)
  const shadow=pool(scene,r.x,r.z,eye?2.1:2.45,eye?1.45:1.96,0,eye?.46:.87,r.y+.026)
  const e={g,r,sentry:true,kind:eye?'Eclipse Eye':'Bone Weaver',hp:0,stun:0}
  targets.push(e)
  const mark=new V(),delta=new V()
  const tell=group(scene),ember=lit(0xff4620),pale=lit(0xffbc72),radius=eye?.77:2.32
  const circle=hoop(tell,ember,radius,.038),countdown=hoop(tell,pale,radius,.022)
  circle.rotation.x=countdown.rotation.x=PI/2
  const spikes=group(tell)
  if(!eye){
   for(let j=0;j<24;j++){
    const a=j*PI/12
    cyl(spikes,j%2?pale:ember,Math.cos(a)*2.19,.67,Math.sin(a)*2.19,.005,.109,1.34,5).rotation.z=.17*Math.cos(a)
   }
   compact(spikes)
  }
  // The telegraph is a thin, luminous thread. Keep its outer halo
  // translucent even if a dodging hunter crosses the line at eye level.
  const beam=eye?group(scene):null
  let thread
  if(beam){
   thread=cyl(beam,ember,0,0,0,.014,.014,1,10)
   thread.rotation.x=PI/2
   const aura=new T.MeshBasicMaterial({color:0xff3219,transparent:true,opacity:.22,
    blending:T.AdditiveBlending,depthWrite:false})
   cyl(beam,aura,0,0,0,.052,.052,1,12).rotation.x=PI/2
  }
  let age=0,flinch=0,lastSync=0
  function draw(){
   const p=g.position,live=e.hp>0
   g.visible=shadow.visible=live
   e.casting=live&&age>=wind&&age<fire
   tell.visible=live&&age>=wind&&age<fire+.33
   if(beam)beam.visible=tell.visible
   if(!live)return
   // Stop moving at lock-on. Both paths stay within the clear centre.
   const a=2*PI*Math.min(1,age/wind)
   p.set(r.x+(eye?2.16:2.84)*Math.sin(a),r.y+(eye?1.94+.26*Math.sin(2*a):.59+.039*Math.sin(age*15)),r.z+(eye?1.97*Math.cos(a):1.32*Math.sin(2*a)))
   shadow.position.set(p.x,r.y+.026,p.z)
   g.rotation.y=Math.atan2(mark.x-p.x,mark.z-p.z)
   const charge=T.MathUtils.clamp((age-wind)/(fire-wind),0,1)
   pose(age,charge,flinch)
   if(!tell.visible)return
   tell.position.copy(mark);tell.position.y=floorY(mark.x,mark.z)+.095
   countdown.scale.setScalar(1-charge)
   spikes.visible=age>=fire
   spikes.scale.y=Math.max(.02,Math.sin((age-fire)*PI/.33))
   if(beam){
    beam.position.copy(p).lerp(mark,.5)
    beam.lookAt(mark)
    const w=age<fire?.82+.61*charge+.11*Math.sin(age*34):4.3
    beam.scale.set(w,w,p.distanceTo(mark))
    thread.material=age<fire?ember:pale
   }
  }
  function health(n){
   if(n<e.hp){
    flinch=1
    burst(g.position,n?1:3,n?7:36,n?1.3:3.6)
    sound(n?'flesh':'shriek',g.position)
   }
   e.hp=n
  }
  e.hit=amount=>{
   if(!e.hp||huntlink?.replica)return false
   health(Math.max(0,e.hp-amount))
   draw()
   return !e.hp
  }
  function attack(seats){
   const p=g.position
   delta.subVectors(mark,p).setY(0)
   const len=delta.length()
   delta.normalize()
   for(const a of seats){
    const x=a.x-p.x,z=a.z-p.z,d=x*delta.x+z*delta.z
    const inside=eye?d>=0&&d<=len+.5&&Math.abs(x*delta.z-z*delta.x)<radius:distance(a,mark)<radius
    if(!inside||!hunters.visible(eye?p:mark,a))continue
    const n=(eye?17:21)+state.level*3
    if(a===hero)damage(e,n)
    else huntlink.hit(n,e)
   }
  }
  function cue(before){
   if(before<wind&&age>=wind)sound(eye?'stormCall':'broodCall',g.position)
   if(before<fire&&age>=fire){
    burst(mark,3,24,2.7);sound(eye?'thunderclap':'guillotine',mark)
   }
  }
  return {e,reset(){
   e.hp=flinch=age=lastSync=0
   e.maxHp=(eye?73:88)*(1+state.level*.23)*(state.seats===2?1.4:1)
   mark.set(r.x,r.y+1.15,r.z+4);draw()
  },enter(){e.hp=e.maxHp;draw()},tick(dt){
   if(!e.hp)return
   flinch=Math.max(0,flinch-dt*5)
   if(huntlink?.replica){age=Math.min(cycle,age+dt);draw();return}
   const seats=team().filter(a=>sector(a.x,a.z)===r.i&&!a.down)
   if(!seats.length)return
   const before=age
   age=(age+dt)%cycle
   if(before<wind){
    const aim=seats.filter(a=>hunters.visible(g.position,a)).sort((a,b)=>distance(a,g.position)-distance(b,g.position))[0]
    if(aim)mark.set(aim.x,floorY(aim.x,aim.z)+1.15,aim.z)
    else if(age>=wind)age=0
   }
   draw()
   cue(before)
   if(before<fire&&age>=fire)attack(seats)
  },snapshot:()=>[e.hp,age,mark.x,mark.z],mirror(row,i){
   const before=lastSync
   health(row[i]);lastSync=age=row[i+1]
   const x=row[i+2],z=row[i+3]
   mark.set(x,floorY(x,z)+1.15,z)
   draw()
   if(e.hp)cue(before)
  }}
 })
 const guard=r=>list.find(w=>w.e.r===r)
 return {reset(){for(const w of list)w.reset()},enter:r=>guard(r)?.enter(),
  live(r){const e=guard(r)?.e;return e?.hp?e:null},
  tick(dt){for(const w of list)w.tick(dt)},
  splash(p){for(const {e} of list)if(e.hp&&p.distanceTo(e.g.position)<3.2&&hunters.visible(p,e.g.position))e.hit(55)},
  snapshot:()=>list.flatMap(w=>w.snapshot()),
  mirror(row){if(row.length===51+list.length*4)list.forEach((w,i)=>w.mirror(row,51+i*4))}
 }
}
