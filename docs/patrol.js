import * as T from './three.js'
import {patrols} from './layout.js'

const {sin,cos,atan2,hypot,abs,min,max}=Math
const {smoothstep:ease,clamp}=T.MathUtils
const turn=new T.Quaternion(),up=new T.Vector3(0,1,0)
const angle=a=>atan2(sin(a),cos(a))

// Circuits arrive from the active building. Each stop may carry an action
// beat and a focal point to face; hunters walk through the gaps between pews
// and tombs without pausing.
const speeds=[1.18,1.56,1.32,1.03,1.45,1.61,1.23]
const holds={listen:2.05,scent:2.38,claws:2.71,vigil:3.05}
const flat=(p,q)=>hypot(p.x-q.x,p.z-q.z)
export function resetPatrol(e){
 const path=patrols[e.id],p=e.g.position
 e.patrol=0;e.rest=0;e.travel=0;e.blocked=0;e.lap=0
 e.activity='';e.gesture=0;e.inspect=0;e.kneel=0;e.listen=0;e.scent=0
 e.scanPitch=0;e.scanYaw=0;e.patrolSpeed=0;e.patrolLow=0
 if(!path.length)return
 if(e.id===0){
  e.rest=e.hold=1.94;e.activity='vigil';e.stop=path[path.length-1];e.kneel=1
  e.g.rotation.y=Math.PI
 }else e.g.rotation.y=atan2(path[0].x-p.x,path[0].z-p.z)
}

export function faceHeading(e,yaw,dt,rate=3.1){
 turn.setFromAxisAngle(up,yaw)
 // Ease the last few degrees so tiny route changes cannot snap the hips.
 const q=e.g.quaternion
 q.rotateTowards(turn,min(dt*rate,q.angleTo(turn)*(1-Math.exp(-dt*12))))
}

// The first movement is a glance. Hips catch up only if the sound or
// object of interest is outside an easy head turn.
export function patrol(e,dt,navigate,sun){
 const path=patrols[e.id],p=e.g.position
 e.patrolSpeed=e.scanPitch=e.scanYaw=e.patrolLow=e.gesture=0
 if(!path.length||e.stun>0)return
 let goal=path[e.patrol],yaw=2*atan2(e.g.quaternion.y,e.g.quaternion.w)
 const investigating=e.heard>0||e.awaken>.12
 if(investigating){
  const where=atan2(e.memory.x-p.x,e.memory.z-p.z)
  e.scanYaw=clamp(angle(where-yaw),-1.1,1.1)
  const intent=ease(e.awaken,.12,.67)
  e.scanPitch=.1*intent;e.patrolLow=.11+.23*intent;e.travel=0
  faceHeading(e,where,dt,4.3)
  // Close a few steps while identifying movement. A sound alone gives
  // a direction to check, never the player's subsequent position.
  if(!e.heard&&intent&&abs(e.scanYaw)<.7&&flat(p,e.memory)>2){
   const x=p.x,z=p.z
   navigate(p,e.memory,dt*intent*1.46,e)
   e.patrolSpeed=clamp(hypot(p.x-x,p.z-z)/(dt*2.24+.00001),0,1)
  }
  return
 }
 if(!e.rest&&flat(goal,p)<.42){
  e.patrol=(e.patrol+1)%path.length
  if(!e.patrol)e.lap++
  if(goal.action){
   e.activity=goal.action;e.stop=goal;e.travel=0
   e.rest=e.hold=holds[goal.action]*(.94+.12*sin(e.anim+e.id))
  }
  goal=path[e.patrol]
 }
 if(e.rest>0){
  e.rest=max(0,e.rest-dt)
  const t=1-e.rest/e.hold,stop=e.stop,side=e.side
  const look=atan2(stop.fx-p.x,stop.fz-p.z)
  const next=atan2(goal.x-p.x,goal.z-p.z)
  const sweep=side*(.61*ease(t,.2,.45)-1.18*ease(t,.51,.79))
  const aim=look+angle(next-look)*ease(t,.69,.96)+sweep*(e.activity==='listen'?1:.28)
  const offset=angle(aim-yaw)
  e.scanYaw=clamp(offset,-1.04,1.04)
  const alreadyKneeling=e.id===0&&e.lap===0&&e.activity==='vigil'
  e.gesture=(alreadyKneeling?1:ease(t,.01,.28))*(1-ease(t,.66,.94))
  e.scanPitch=e.gesture*(e.activity==='vigil'?.39:e.activity==='claws'?-.39:e.activity==='scent'?.24:-.06)
  e.patrolLow=e.activity==='vigil'?(.9*(1-ease(t,.25,.74))*(alreadyKneeling?1:ease(t,0,.23))):e.activity==='scent'?.42*e.gesture:.065
  if(abs(offset)>.32||t>.76)faceHeading(e,aim,dt,t>.71?3.7:1.88)
  return
 }
 e.activity=''
 const dx=goal.x-p.x,dz=goal.z-p.z,range=hypot(dx,dz)
 e.travel=min(1,e.travel+dt*2.5)
 const pace=speeds[e.id]*(.94+.088*sin(e.anim*.43+e.id))*(.23+.77*e.travel)
 const speed=pace*(goal.action?.35+.65*ease(range,.38,1.31):1)
 const x=p.x,z=p.z
 navigate(p,goal,dt*speed,e)
 const moved=hypot(p.x-x,p.z-z)
 if(moved>.00001){
  const direction=atan2(p.x-x,p.z-z)
  faceHeading(e,direction,dt,3.95)
  e.patrolSpeed=clamp(moved/(dt*2.24),0,1)
  e.scanYaw=.68*clamp(angle(direction-yaw),-.95,.95)
 }
 e.patrolLow=.042
 // A newly opened shutter can invalidate the stop itself. Skip it
 // instead of repeatedly walking into the edge of a pool of light.
 e.blocked=moved<dt*.1?e.blocked+dt:0
 if(e.blocked>.56||sun.unsafe(goal.x,goal.z,.39)){
  e.patrol=(e.patrol+1)%path.length;e.blocked=0;e.travel=0
 }
}

export function gestureWeights(e,dt){
 const active=e.state==='idle'&&!e.active&&!e.fear&&!e.stun&&!e.heard&&e.awaken<.13
 const amount=active?e.gesture:0,blend=1-Math.exp(-dt*9)
 e.inspect+=((e.activity==='claws'?amount:0)-e.inspect)*blend
 e.kneel+=((e.activity==='vigil'?amount:0)-e.kneel)*blend
 const alert=e.state==='idle'&&!e.active&&!e.stun?(e.heard?.84:.62*ease(e.awaken,.08,.41)):0
 e.listen+=(max(e.activity==='listen'?amount:0,alert)-e.listen)*blend
 e.scent+=((e.activity==='scent'?amount:0)-e.scent)*blend
}
