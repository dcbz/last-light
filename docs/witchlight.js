import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,lit,hardware,glow,pool,compact} from './scene.js'
import {floorY,sector} from './layout.js'

// Each firing lane has a clear shot to the suspended lantern. These are
// fixed rooms, independent of the moving walls in the labyrinth.
const sites={
 vesper:[[71.5,-17],[64.5,-17],[71.5,-12.4],[78,-17]],
 abbessberg:[[11,15.5],[5.5,14],[11,20],[16,14]],
 graveyard:[[16,-21.4],[11.6,-20.5],[21.6,-20.5],[15.1,-25]]
}
const hold=1.6,radius=1.48
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

function lantern(scene,p){
 const g=group(scene,p.x,p.y,p.z),cage=group(g)
 const brass=hardware(0xe4ad66),iron=hardware(0x544564)
 const violet=lit(0xab53ff),fire=lit(0xffcbff),gold=lit(0xffad32)
 violet.color.multiplyScalar(3);fire.color.multiplyScalar(4);gold.color.multiplyScalar(3)
 const core=mesh(g,new T.OctahedronGeometry(.245,1),fire)
 core.scale.y=1.62
 for(const s of [-1,1]){
  cyl(cage,brass,0,s*.43,0,.42,.42,.046,8)
  cyl(cage,iron,0,s*.55,0,s>0?.11:.43,s>0?.43:.11,.23,8)
  cyl(cage,brass,0,s*.71,0,.071,.071,.17,8)
  cyl(cage,violet,0,s*.39,0,.32,.32,.038,8)
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4,x=.345*Math.sin(a),z=.345*Math.cos(a)
  cyl(cage,brass,x,0,z,.024,.024,.88,6)
  for(const s of [-1,1]){
   cyl(cage,brass,x,s*.51,z,.002,.06,.32,6).rotation.z=s<0?PI:0
  }
 }
 compact(cage)
 const halo=glow(g,0,0,0,0xb251ff,3.7,3.7,.69)
 const locks=[0,1,2].map(i=>{
  const ring=mesh(g,new T.TorusGeometry(.64+i*.08,.021,6,48),violet)
  ring.rotation.set(.58+i*.38,i*PI/3,0,'YXZ')
  return ring
 })
 const pad=group(scene),etching=group(pad)
 for(const r of [radius,radius-.19]){
  mesh(etching,new T.TorusGeometry(r,.019,6,64),violet).rotation.x=PI/2
 }
 for(let i=0;i<24;i++){
  const a=i*PI/12,spoke=group(etching,0,0,0)
  spoke.rotation.y=a
  box(spoke,i%3?brass:violet,0,0,1.15,.052,.024,i%3?.18:.64)
  if(i%3===0)box(spoke,violet,0,0,.93,.27,.024,.048)
 }
 compact(etching)
 const wash=pool(pad,0,0,4,4,0xab32ff,.62,.012)
 const arc=mesh(pad,new T.RingGeometry(1.32,1.46,96),gold,0,.032,0)
 arc.rotation.x=-PI/2
 const sparks=group(pad)
 for(let i=0;i<22;i++){
  const a=i*2.4
  mesh(sparks,new T.OctahedronGeometry(.028),violet,1.35*Math.sin(a),.09+i%7*.095,1.35*Math.cos(a))
 }
 compact(sparks)
 g.visible=pad.visible=false
 return {g,draw(stage,point,charge,t,shown){
  g.visible=shown;pad.visible=shown&&!!point
  if(!shown)return
  cage.rotation.y=t*.48;core.rotation.y=-t*1.72
  core.position.y=.047*Math.sin(t*3)
  halo.material.opacity=.63+.14*Math.sin(4*t)
  halo.material.color.setHex(charge>=hold?0xffb438:0xb251ff)
  for(const [i,ring] of locks.entries()){
   ring.visible=i>=stage-1
   ring.rotation.y=t*(i===1?-.8:.61)+i*PI/3
   ring.material=charge>=hold?gold:violet
  }
  if(point){
   pad.position.copy(point);pad.position.y+=.07
   sparks.rotation.y=t*.93;sparks.position.y=.11+.1*Math.sin(t*4)
   wash.material.opacity=.54+.13*Math.sin(t*5)
   arc.geometry.setDrawRange(0,6*Math.round(96*charge/hold))
  }
 }}
}

export function witchlight({scene,building,hero,ally,guest,horde,hunters,stats,state,sound,burst,say,collectSeal,refill}){
 const [p,...runes]=sites[building].map(([x,z])=>new V(x,floorY(x,z),z))
 p.y+=2.38
 const art=lantern(scene,p),target={kind:'witchlight',seal:true,g:art.g}
 const room=sector(p.x,p.z),eye=new V()
 let enabled,stage,seconds,charge,first
 const running=()=>stage>0&&stage<=3
 const point=()=>running()?runes[(first+stage-1)%3]:null
 function inside(h){
  const rune=point()
  return h&&!h.down&&h.hp!==0&&distance(h,rune)<=radius&&Math.abs(floorY(h.x,h.z)-rune.y)<.15
 }
 function draw(t){
  const shown=enabled&&stage<=3&&!state.awakened&&!state.escape
  art.draw(stage,point(),charge,t,shown)
  state.witchlight=shown?point()||p:null
 }
 function reset(contract){
  enabled=!!contract.journey
  first=Math.abs(contract.seed||0)%3
  stage=seconds=charge=0;draw(0)
 }
 function effects(){
  if(stage===5){sound('glass');say('Witchlight extinguished',1.6);return}
  burst(p,2,stage===4?48:18,2.2)
  if(stage===4){
   refill()
   say(stats().seals===3?'Witchlight  ·  Extract for a named weapon':'Witchlight  ·  Gold seal and supplies',2)
  }else{
   sound(stage===1?'bell':'glass')
   if(stage===1)say('Charge each circle and shoot the lantern',2)
  }
 }
 function hit(shooter=hero){
  if(guest||!art.g.visible||shooter.down||shooter.hp===0)return
  if(stage===0){
   if(distance(shooter,p)>12)return
   seconds=36
  }else if(charge<hold||!inside(shooter))return
  stage++;charge=0
  if(stage===4){
   collectSeal()
   horde.purge(p,7)
  }else horde.brood(room,3+stage+state.level,12,8+state.level)
  effects();draw(stats().time)
 }
 function tick(dt,t){
  if(!enabled)return
  if(!guest&&running()){
   seconds=Math.max(0,seconds-dt)
   if(!seconds||state.awakened||state.escape){
    stage=5;charge=0
    if(!seconds)effects()
   }else{
    const before=charge
    if(inside(hero)||inside(ally?.()))charge=Math.min(hold,charge+dt)
    if(before<hold&&charge===hold)sound('bell')
   }
  }
  draw(t)
 }
 function goal(){
  if(!running()||!art.g.visible)return
  const here=inside(hero)
  const label=!here?'Reach the rune':charge<hold?'Hold the rune':'Shoot the lantern'
  return [stage+'/3  ·  '+label+'  ·  '+Math.ceil(seconds)+'s',here?p:point()]
 }
 function hint(){
  if(!art.g.visible||stage||distance(hero,p)>8||!hunters.visible(eye.copy(hero),p))return ''
  return 'Shoot the violet lantern  ·  Optional trial for a gold seal'
 }
 // Absolute progress survives dropped packets. Only a transition into the
 // completed state grants the guest supplies. Seals already travel in stats.
 function mirror(row){
  if(!guest||!enabled||!row||row[0]<stage)return
  const before=stage,ready=charge>=hold
  ;[stage,seconds,charge,first]=row
  if(stage!==before)effects()
  else if(!ready&&charge>=hold)sound('bell')
  draw(stats().time)
 }
 return {target,reset,hit,tick,goal,hint,mirror,
  snapshot:()=>enabled&&stage?[stage,+seconds.toFixed(2),+charge.toFixed(3),first]:undefined}
}
