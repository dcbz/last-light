import {Vector3,Sphere} from './three.js'
import {floorY} from './layout.js'
import {fledgling} from './fledgling.js'
import {fledglingModel} from './fledgling-model.js'

// A single airborne hunter per hunt. It has no guard slot, downed body,
// execution or seal. Only the authority advances flight and awards hits.
export function fledglingHunt({scene,mobile,replica,open,visible,navigate,sun,targets,drain,
 sound,say,burst,fx,onLatch,health,heading}){
 const {g,pose}=fledglingModel(scene,mobile)
 const seat=replica?2:1,center=new Vector3(),sphere=new Sphere(),pt=new Vector3()
 const remote={state:'off',p:new Vector3()}
 let hp=0,time=0,flutter=0
 g.visible=false
 function cue(state,target,p){
  if(state==='wind'){
   sound('shriek',p)
   if(target===seat)say('Fledgling  ·  Sidestep the dive',.95)
  }else if(state==='latch'){
   if(target===seat)onLatch()
   sound('bite',p)
  }else if(state==='reel')sound('push',p)
  else if(state==='dive')sound('wings',p)
 }
 const ai=fledgling({open,visible,navigate,floorY,sun,targets,drain,heading,onState:cue})
 const flight=replica?remote:ai
 function latched(id=seat){return flight.state==='latch'&&flight.target===id}
 function reset(){
  hp=time=flutter=0;g.visible=false;remote.state='off';ai.reset()
 }
 function spawn(x,z){
  if(replica||!ai.spawn(x,z))return false
  hp=health()
  return true
 }
 function tick(dt){
  if(!replica&&hp)ai.tick(dt)
 }
 // The local close-up follows camera pitch. The world model and rescue
 // rays share one fixed point in front of the victim, on either seat.
 function worldCenter(){
  center.copy(flight.p)
  if(flight.state==='latch'){
   center.x-=Math.sin(flight.yaw)*.26;center.z-=Math.cos(flight.yaw)*.26
  }
  return center
 }
 function frame(dt,cam,vr){
  g.visible=hp>0
  if(!hp)return
  time+=dt
  const {state,p,yaw,progress,shake}=flight
  if(latched()){
   g.position.set(0,.016,vr?-.79:-.46).applyQuaternion(cam.quaternion).add(cam.position)
   g.quaternion.copy(cam.quaternion)
  }else{
   worldCenter()
   if(replica&&g.position.distanceToSquared(center)<2.25&&state==='fly'){
    g.position.lerp(center,1-Math.exp(-dt*24))
   }else g.position.copy(center)
   g.rotation.set(0,yaw,0)
  }
  if(state==='fly'&&(flutter-=dt)<=0){
   sound('wings',p);flutter=1.28
  }
  pose(time,state,progress,shake)
 }
 function ashes(){
  const p=g.position
  burst(p,3,15,1.25);fx.smoke(p,.78,0x51455c,.55);sound('ash',p)
  reset()
 }
 function hit(amount){
  if(!hp||replica)return false
  hp=Math.max(0,hp-amount)
  if(!hp){ashes();return true}
  sound('hit',g.position);burst(g.position,3,5,.85)
  ai.repel()
  return false
 }
 function shove(eye){
  if(hp&&!replica&&ai.p.distanceTo(eye)<2.5&&visible(eye,ai.p))ai.repel()
 }
 function trace(ray,best,shooter=seat){
  if(!hp||latched(shooter))return
  let zone
  sphere.center.copy(flight.state==='latch'?worldCenter():g.position)
  // Wings and fingers don't count. Test head and torso against the
  // nearest solid already found by the weapon ray.
  for(const head of [true,false]){
   sphere.radius=head?.17:.158
   if(!head)sphere.center.y-=.226
   if(!ray.intersectSphere(sphere,pt))continue
   const d=ray.origin.distanceTo(pt)
   if(d<best){best=d;zone=head?'head':'body'}
  }
  if(zone)return {target:api,best,zone}
 }
 function snapshot(){
  if(!hp)return
  const {state,p,yaw,target,progress,shake}=ai
  return [state,p.x,p.y,p.z,yaw,target,progress,shake,hp]
 }
 function mirror(row){
  if(!replica)return
  if(!row){if(hp)ashes();return}
  const [state,x,y,z,yaw,target,progress,shake,life]=row
  const changed=remote.state!==state
  remote.p.set(x,y,z)
  if(!hp)g.position.copy(remote.p)
  hp=life;Object.assign(remote,{state,yaw,target,progress,shake})
  if(changed)cue(state,target,remote.p)
 }
 const api={g,spawn,reset,tick,frame,hit,trace,shove,snapshot,mirror,latched,
  press:ai.press,release:ai.release,get hp(){return hp},get attached(){return latched()},
  get state(){return flight.state},get shake(){return flight.shake}}
 return api
}
