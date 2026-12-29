import * as T from './three.js'
import {group,mesh,box,cyl,compact,lit,hardware,glow,pool,V,PI} from './scene.js'
import {duel} from './duel.js'
import {lords,huntStage,rites} from './contracts.js'
import {floorY,sector,annex} from './graveyard.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const location=(id,height)=>{
 const {x,z}=rites[id]
 return new V(x,floorY(x,z)+height,z)
}
export function graveRites(context){
 const {scene,hero,enemies,ally,horde,sound,say,burst,fx,restore}=context
 const state={},boss=()=>enemies[7],fight=duel(context,state,boss)
 const gate=new V(),arena=new V()
 const iron=hardware(0x645655),bronze=hardware(0xffb961),blue=lit(0x5dedff),red=lit(0xff1632)
 const waypoints={lantern:location('lantern',1.31),vigil:location('vigil',.17)}
 let hunt
 const lamp=group(scene,...waypoints.lantern.toArray())
 cyl(lamp,blue,0,0,0,.18,.15,.51,8)
 for(const y of [-.3,.3])cyl(lamp,bronze,0,y,0,.26,.21,.09,8)
 for(let i=0;i<6;i++)cyl(lamp,iron,.18*Math.cos(i*PI/3),0,.18*Math.sin(i*PI/3),.019,.02,.54,6)
 cyl(lamp,iron,0,.42,0,.06,.24,.19,8)
 mesh(lamp,new T.TorusGeometry(.138,.027,5,20),bronze,0,.62,0)
 compact(lamp)
 const gleam=glow(lamp,0,0,0,0x60eaff,3.8,4.2,.68)
 const lampLight=new T.PointLight(0x61dfff,6,6)
 scene.add(lampLight)
 const stands=group(scene)
 for(const id of ['lantern','thorn','marrow']){
  const p=location(id,0)
  cyl(stands,iron,p.x,p.y+.48,p.z,.22,.34,.96,8)
  for(const y of [.14,.92])cyl(stands,bronze,p.x,p.y+y,p.z,.38,.41,.1,8)
 }
 compact(stands)
 const targets=['thorn','marrow'].map(id=>{
  const g=group(scene,...location(id,1.76).toArray())
  waypoints[id]=g.position
  mesh(g,new T.OctahedronGeometry(.44),red).scale.set(.62,1.37,.62)
  for(const r of [.56,.64])mesh(g,new T.TorusGeometry(r,.038,6,36),bronze)
  for(let i=0;i<12;i++){
   const a=i*PI/6
   cyl(g,iron,.7*Math.sin(a),.7*Math.cos(a),0,.007,.102,.37,5).rotation.z=-a
  }
  compact(g)
  return {g,id,seal:true,halo:glow(g,0,0,.1,0xff1d35,3.5,3.5,.65)}
 })
 const {x,z}=waypoints.vigil
 const circle=group(scene,x,floorY(x,z)+.027,z)
 for(const radius of [1,2.29,2.4])mesh(circle,new T.RingGeometry(radius-.037,radius,80),blue).rotation.x=-PI/2
 for(let i=0;i<16;i++){
  const a=i*PI/8
  box(circle,blue,1.96*Math.sin(a),.01,1.96*Math.cos(a),.054,.02,i%4?.26:.62).rotation.y=a
 }
 compact(circle)
 const poolLight=pool(circle,0,0,5,5,0x3cdfff,.36)
 const exit=group(scene)
 pool(exit,0,0,5,5,0x8affcb,.75)
 glow(exit,0,1,0,0x7effc1,2,4,.5)
 const needed=id=>state.required.includes(id)&&!state[id]
 function near(id,r){
  const p=waypoints[id],guest=ally?.()
  return distance(hero,p)<r||!!guest&&!guest.down&&distance(guest,p)<r
 }
 const inNest=p=>p&&!p.down&&sector(p.x,p.z)===hunt.room&&!annex(p.x,p.z)
 const nearTomb=()=>needed('vigil')&&near('vigil',2.4)
 function place(time){
  lamp.visible=needed('lantern')
  lampLight.position.copy(state.lantern?hero:waypoints.lantern)
  lampLight.position.y+=state.lantern?-.41:.07
  lampLight.intensity=state.lantern?2.9:6
  gleam.material.opacity=.65+.095*Math.sin(time*4.1)
  circle.visible=needed('vigil')
  poolLight.material.opacity=.23+.36*state.hold+.047*Math.cos(4*time)
  for(const t of targets){
   t.g.visible=needed(t.id)
   t.g.rotation.y=Math.atan2(hero.x-t.g.position.x,hero.z-t.g.position.z)
   t.halo.material.opacity=.61+.12*Math.sin(time*6)
  }
  exit.visible=state.escape
 }
 function reset(contract){
  hunt=huntStage('graveyard',contract.level)
  const [x,z]=hunt.boss
  gate.set(hunt.exit[0],1.2,hunt.exit[1]);exit.position.set(gate.x,0,gate.z)
  arena.set(x,floorY(x,z)+1.23,z)
  Object.assign(state,{level:0},contract,{waypoints,lantern:false,thorn:false,marrow:false,vigil:false,
   guards:0,count:0,progress:0,hold:0,ambush:false,awakened:false,escape:false,beat:3,next:3.8})
  const e=boss(),lord=lords[state.lord]
  state.warning=lord.warning
  e.kind=lord.name;e.maxHp=Math.round(lord.hp*hunt.bossHp)
  e.hp=0;e.g.visible=false;e.sealed=true
  fight.clear();place(0)
 }
 function complete(id,message){
  state[id]=true
  sound('bless');burst(waypoints[id],2,24,2.41);say(message,2)
  if(state.level)horde.brood(rites[id].room,3+state.level*2)
 }
 function shatter(t){
  if(!needed(t.id))return
  t.g.visible=false;sound('glass')
  burst(t.g.position,3,32,2.7)
  horde.purge(t.g.position,5)
  complete(t.id,'Blood seal broken  ·  The nearby dead fall still')
 }
 function wake(){
  const e=boss()
  state.awakened=true;e.g.visible=true;e.hp=e.maxHp;e.active=true;e.sealed=false
  fight.wake();fx.smoke(arena,4,0x5a1425,.91)
  sound('cantor',e);say(e.kind+'  ·  '+state.warning,2.4)
 }
 function escaped(){
  state.escape=true;fight.clear();exit.visible=true
  sound('escape');say('The nest is waking  ·  Run to the '+hunt.exitName.toLowerCase(),3)
  for(const e of enemies)if(e.hp>0){e.active=true;e.guard=9}
 }
 function tick(dt,time){
  const room=sector(hero.x,hero.z)
  if(needed('lantern')&&near('lantern',1.8)){
   complete('lantern','Grave light  ·  Health and flasks restored')
   restore()
  }
  if(nearTomb()){
   if(!state.ambush){
    state.ambush=true;horde.brood(4,5)
    say('Hold the circle  ·  The crypt stirs',2)
   }
   state.hold=Math.min(1,state.hold+dt/5)
   if(state.hold>=1)complete('vigil','The crypt is consecrated')
  }
  place(time)
  const prev=state.count,guards=state.guards
  state.count=state.required.filter(id=>state[id]).length
  state.guards=state.level===2?enemies.filter(e=>e.id<7&&e.hp>0).length:0
  if(state.count===state.required.length&&!state.journey?.locked&&!state.awakened){
   if(prev<state.count||guards&&!state.guards)say(state.guards?'Eliminate the remaining wardens':'Enter the vampire nest',2)
   if(!state.guards&&(inNest(hero)||inNest(ally?.())))wake()
  }
  if(state.awakened&&!state.escape)fight.tick(dt,time,room)
  if((state.beat-=dt)<=0){
   const danger=state.awakened||horde.near
   sound(danger?'pursuit':room<3?'choir':'pulse')
   state.beat=danger?.83:1.73
  }
 }
 function goal(){
  if(state.escape)return ['Escape  ·  '+hunt.exitName,gate]
  if(state.awakened)return ['Slay '+boss().kind,boss().g.position]
  const pending=state.required.filter(needed)
  if(pending.length){
   const id=pending.reduce((a,b)=>distance(hero,waypoints[a])<=distance(hero,waypoints[b])?a:b)
   return [state.count+'/'+state.required.length+'  ·  '+rites[id].label,waypoints[id]]
  }
  if(state.guards){
   const live=enemies.filter(e=>e.id<7&&e.hp>0).sort((a,b)=>distance(hero,a.g.position)-distance(hero,b.g.position))
   if(live.length)return ['Break the ward  ·  '+live.length+' left',live[0].g.position]
  }
  return ['Enter the vampire nest',arena]
 }
 return {state,reset,tick,goal,wake,escaped,fight,gate,targets,shatter,nearTomb,
  bell:new V(0,-100,0),nearCord:()=>false,nearFont:()=>false,ring(){},splash(){},
  atExit:()=>state.escape&&distance(hero,gate)<2.2,
  flags:()=>state.required.map(id=>Number(state[id])),keys:()=>state.required.slice()}
}
