import {pool} from './scene.js'
import {Vector3,Sphere,MathUtils} from './three.js'
import {floorY} from './layout.js'
import {fledgling} from './fledgling.js'
import {fledglingModel} from './fledgling-model.js'

// Height of the head pivot when the folded wings touch the ground.
const restHeight=.122

// One fixed slot per sister, including during a tumble. Never compact live
// slots in a snapshot or a surviving sister inherits the dying one's pose.
export function fledglingHunt(options){
 const {scene,mobile}=options
 const recovery=[0,0,0]
 const pack={
  agents:[],
  recover(id){recovery[id]=1.05},
  ready(id){
   return !recovery[id]&&!this.agents.some(a=>a.target===id&&
    (a.state==='wind'||a.state==='dive'||a.state==='latch'))
  }
 }
 const first=fledglingModel(scene,mobile)
 const members=Array.from({length:options.capacity??3},(_,i)=>member(options,i%3,pack,i?first.copy(scene):first))
 const local=options.replica?2:1
 const holding=id=>members.find(f=>f.latched(id))
 const focus=()=>holding(local)||members.find(f=>f.hp)||members.find(f=>f.state==='fall')||members[0]
 function reset(){
  for(const f of members)f.reset()
  recovery.fill(0)
 }
 function spawnPack(points){
  if(options.replica||members.some(f=>f.hp)||points.length>members.length)return false
  reset()
  for(const [i,{x,z}] of points.entries()){
   if(!members[i].spawn(x,z)){reset();return false}
  }
  return true
 }
 return {
  // Descent keeps each room's brood in its own slots. Two hunters
  // can start separate fights without despawning a latched sister.
  enter(first,points){
   for(const [i,p] of points.entries())members[first+i].spawn(p.x,p.z)
  },
  members,reset,spawnPack,spawn:(x,z)=>spawnPack([{x,z}]),
  tick(dt){
   for(const id of [1,2])recovery[id]=Math.max(0,recovery[id]-dt)
   for(const f of members)f.tick(dt)
  },
  frame(dt,cam,vr){for(const f of members)f.frame(dt,cam,vr)},
  shove(eye){for(const f of members)f.shove(eye)},
  press:(seat=1)=>holding(seat)?.press(seat)??false,
  release:(seat=1)=>holding(seat)?.release(seat),
  latched:(seat=local)=>!!holding(seat),
  get attached(){return !!holding(local)},get shake(){return holding(local)?.shake||0},
  get hp(){return members.reduce((n,f)=>n+f.hp,0)},
  get state(){return focus().state},get g(){return focus().g},
  trace(ray,best,shooter){
   let result
   for(const f of members){
    const hit=f.trace(ray,best,shooter)
    if(hit){best=hit.best;result=hit}
   }
   return result
  },
  snapshot(){
   if(members.some(f=>f.state!=='off'))return members.map(f=>f.snapshot()??null)
  },
  mirror(rows){members.forEach((f,i)=>f.mirror(rows?.[i]))}
 }
}

function member({scene,mobile,replica,open,visible,navigate,sun,targets,drain,
 sound,say,burst,fx,onLatch,health,heading},slot,pack,model){
 const {g,pose,collapse}=model
 const shadow=pool(scene,0,0,1,1,0,.6)
 shadow.visible=false
 const seat=replica?2:1,center=new Vector3(),sphere=new Sphere(),pt=new Vector3()
 const remote={state:'off',p:new Vector3()}
 let hp=0,time=0,flutter=0,call=.12+.94*slot,fall=null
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
 const ai=fledgling({open,visible,navigate,floorY,sun,targets,drain,heading,onState:cue,slot,pack})
 pack.agents.push(ai)
 const flight=replica?remote:ai
 function latched(id=seat){return flight.state==='latch'&&flight.target===id}
 function reset(){
  hp=time=0;flutter=slot*.36;call=.12+.94*slot;g.visible=shadow.visible=false;remote.state='off';ai.reset()
  fall=null;g.rotation.set(0,0,0);pose(0)
 }
 function spawn(x,z){
  if(replica)return false
  if(fall)reset()
  if(!ai.spawn(x,z))return false
  hp=health()
  g.position.copy(ai.p)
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
  if(fall){fall.age+=dt;drawFall();return}
  g.visible=hp>0
  if(!hp)return
  time+=dt*(1+.036*slot)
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
   sound('wings',api);flutter=1.28
  }
  if(state==='fly'&&(call-=dt)<=0){
   sound('giggle',api)
   call=5.4+.57*slot+.71*Math.sin(time*1.61)
  }
  // Look up from a low bank or down from an overhead approach.
  const eye=flight.target===seat?cam.position:targets()[1]
  const distance=g.position.distanceTo(cam.position)
  const pitch=eye&&!latched()?MathUtils.clamp(Math.atan2(g.position.y-eye.y,
   Math.hypot(g.position.x-eye.x,g.position.z-eye.z)),-.52,.52):0
  pose(time+.413*slot,state,progress,shake,distance,pitch)
  const y=floorY(g.position.x,g.position.z)
  shadow.visible=distance<9&&!latched()
  shadow.position.set(g.position.x,y+.019,g.position.z)
  shadow.material.opacity=.42*(1-MathUtils.smoothstep(g.position.y-y,.2,2.8))
 }
 // Resolve a short knockback once on the host. The same two endpoints
 // drive the tumble on both screens, even after missed world samples.
 function kill(direction){
  const {yaw,state,p}=ai
  const from=p.clone(),to=p.clone()
  const latch=state==='latch'
  const angle=!latch&&direction&&Math.hypot(direction.x,direction.z)>.01
   ?Math.atan2(-direction.x,-direction.z):yaw
  const reach=latch?2.1:state==='dive'?1.48:1.05
  for(let i=1;i<=16;i++){
   const d=reach*i/16,x=p.x-Math.sin(angle)*d,z=p.z-Math.cos(angle)*d
   if(!open(x,z,.21))break
   pt.set(x,p.y,z)
   if(!visible(p,pt))break
   to.copy(pt)
   if(latch&&d<=.46)from.copy(to)
  }
  to.y=floorY(to.x,to.z)+restHeight
  beginFall(from,to,yaw,0)
 }
 function beginFall(from,to,yaw,age){
  // Release the face and retire all damage and collision immediately.
  hp=0;ai.reset();remote.state='off'
  // Solve y(t)=y0+lift*t-gravity*t²/2 for contact with the landing.
  const lift=1.5,gravity=10
  const air=(lift+Math.sqrt(lift*lift+2*gravity*Math.max(0,from.y-to.y)))/gravity
  const side=Math.sin(from.x*7+from.z*3+yaw)<0?-1:1
  fall={from,to,yaw,age,air,gravity,side,pose:collapse(),landed:false,ashed:false}
  sound('hit',from)
  drawFall()
 }
 function drawFall(){
  const {age,air,from,to,yaw,side,gravity}=fall
  const u=Math.min(1,age/air),land=age-air
  const settle=Math.max(0,land)
  const bounce=Math.max(0,settle*(.84-5*settle))
  const turn=MathUtils.smoothstep(u,.08,1),ground=to.y-restHeight
  g.visible=true
  g.position.lerpVectors(from,to,1-(1-u)**2)
  g.position.y=MathUtils.lerp(from.y,to.y,u)+.5*gravity*air*air*u*(1-u)+bounce
  g.rotation.set(-Math.PI*.5*turn+.14*Math.sin(31*settle)*Math.exp(-12*settle),
   yaw+side*1.84*turn,side*.62*Math.sin(Math.PI*turn),'YXZ')
  fall.pose(age,air,side,ground)
  const y=floorY(g.position.x,g.position.z)
  shadow.visible=true
  shadow.position.set(g.position.x,y+.019,g.position.z)
  shadow.material.opacity=.74*(1-MathUtils.smoothstep(g.position.y-y,.15,1.5))*
   (1-MathUtils.smoothstep(land,.15,.51))
  if(land>=0&&!fall.landed){
   fall.landed=true;sound('thud',to);fx.smoke(to,.54,0x61564b,.27)
  }
  if(land>=.19&&!fall.ashed){
   fall.ashed=true
   burst(to,3,15,1.25);fx.smoke(to,.78,0x51455c,.55);sound('ash',to)
  }
  if(land>=.61)reset()
 }
 function hit(amount,direction){
  if(!hp||replica)return false
  hp=Math.max(0,hp-amount)
  if(!hp){kill(direction);return true}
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
  if(fall)return ['fall',...fall.from.toArray(),fall.yaw,...fall.to.toArray(),fall.age]
  if(!hp)return
  const {state,p,yaw,target,progress,shake}=ai
  return [state,p.x,p.y,p.z,yaw,target,progress,shake,hp]
 }
 function mirror(row){
  if(!replica)return
  if(!row){
   // Losing every sample of the fall should still play the local ending.
   if(hp){
    const from=worldCenter().clone(),to=from.clone()
    to.y=floorY(to.x,to.z)+restHeight
    beginFall(from,to,remote.yaw,0)
   }
   return
  }
  if(row[0]==='fall'){
   if(fall)fall.age=Math.max(fall.age,row[8])
   else if(hp)beginFall(new Vector3().fromArray(row,1),new Vector3().fromArray(row,5),row[4],row[8])
   return
  }
  if(fall)reset()
  const [state,x,y,z,yaw,target,progress,shake,life]=row
  const changed=remote.state!==state
  remote.p.set(x,y,z)
  if(!hp)g.position.copy(remote.p)
  hp=life;Object.assign(remote,{state,yaw,target,progress,shake})
  if(changed)cue(state,target,remote.p)
 }
 const api={fledgling:true,g,spawn,reset,tick,frame,hit,trace,shove,snapshot,mirror,latched,
  press:ai.press,release:ai.release,get hp(){return hp},get attached(){return latched()},
  get state(){return fall?'fall':flight.state},get shake(){return flight.shake}}
 return api
}
