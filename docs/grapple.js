import * as T from './three.js'
import {jacket} from './models.js'
import {V,group,oval,std,tex,compact} from './scene.js'

// Keep the hunter's simulation position fixed throughout the struggle.
// Only the temporary eye and the hands travel towards the attacker.
export function grapple(scene){
 const camera=new T.PerspectiveCamera(68,1,.022,160)
 const front=new V(),right=new V(),up=new V(0,1,0),eye=new V(),face=new V()
 const hands=group(scene),glove=std(0x382f2b)
 glove.normalMap=tex('leather-n.webp',false)
 const elbow=new V(),axis=new V(),along=new V(0,0,1),grips=[-1,1].map(s=>{
  const g=group(hands)
  const sleeve=jacket(hands,s<0)
  for(const part of sleeve.children)part.castShadow=false
  oval(g,glove,0,0,0,.061,.069,.049)
  for(let i=0;i<4;i++){
   const x=s*(i-1.5)*.025,y=.084-.008*Math.abs(i-1)
   oval(g,glove,x,y*.63,-.022,.016,.047,.019).rotation.x=-.44
   oval(g,glove,x,y,-.06,.015,.019,.034)
  }
  oval(g,glove,-s*.055,.003,-.012,.022,.049,.024).rotation.z=-s*.68
  compact(g)
  return {s,g,sleeve}
 })
 hands.visible=false
 let enemy=null,rate,age,effort,kick,pulse,held=false,returnTime=0
 function begin(e,cam,bonus=0){
  rate=1+bonus/100
  enemy=e;age=effort=kick=pulse=returnTime=0;held=false
  front.subVectors(cam.position,e.g.position).setY(0)
  if(front.lengthSq()<.001)cam.getWorldDirection(front).setY(0).negate()
  front.normalize();right.crossVectors(up,front)
  e.savePose()
 }
 function frame(dt,cam,motion){
  if(!enemy){
   if(returnTime<=0)return cam
   const t=Math.min(1,dt/returnTime)
   camera.position.lerp(cam.position,t);camera.quaternion.slerp(cam.quaternion,t)
   camera.fov+=(cam.fov-camera.fov)*t;returnTime-=dt
  }else{
   const e=enemy
   age+=dt;kick=Math.max(0,kick-dt*4);pulse=Math.max(0,pulse-dt*3)
   if(held)effort=Math.min(1,effort+dt*.44*rate)
   const blend=T.MathUtils.smoothstep(age,0,.24)
   const strain=kick+(held?.21*Math.sin(age*19):0)
   const bite=T.MathUtils.smoothstep(age,.18,.55)*(.7+.3*pulse)-.36*strain
   e.g.rotation.set(0,Math.atan2(front.x,front.z),0)
   e.pose(age*3,0,.7,0,0)
   e.torso.rotation.set(.1+.13*bite,.12*bite,.075*bite)
   e.head.rotation.set(-.09-.18*bite,.21*bite,-.45*bite+.06*strain)
   for(const {b,el,s} of e.arms){
    b.rotation.set(-1.35+.2*strain,0,s*.33);el.rotation.x=-.42
   }
   if(age<.24)e.blendFromPose(blend)
   const jaw=e.face?.mask?.morphTargetInfluences
   if(jaw)jaw[0]=.45+.42*pulse
   e.head.getWorldPosition(face)
   hands.visible=blend>.18;hands.position.copy(e.g.position);hands.quaternion.copy(e.g.quaternion)
   for(const {s,g} of grips){
    g.position.set(s*.17-.035*bite,1.445+.028*s+.035*strain,.255+.07*bite-.034*strain)
    g.rotation.set(.19*strain,-s*.28,-s*.24)
   }
   eye.copy(face).addScaledVector(front,.55-.245*bite).addScaledVector(right,.123*bite)
   eye.y+=.025+.013*strain
   camera.position.lerpVectors(cam.position,eye,blend)
   face.y-=.056;face.addScaledVector(right,.082*bite)
   camera.lookAt(face);camera.quaternion.slerp(cam.quaternion,1-blend)
   if(motion)camera.rotateZ(blend*(.069*bite+.027*strain))
   camera.fov=T.MathUtils.lerp(cam.fov,Math.max(68,cam.fov),blend)
   // During the grab the eye travels a full arm's length. Keep each cuff
   // connected to the corresponding shoulder through the whole transition.
   for(const {s,g,sleeve} of grips){
    elbow.set(s*.36,-.52,.08).applyQuaternion(camera.quaternion).add(camera.position)
    hands.worldToLocal(elbow)
    sleeve.position.set(s*.004,-.023,.016).applyQuaternion(g.quaternion).add(g.position)
    axis.subVectors(elbow,sleeve.position)
    sleeve.scale.z=Math.max(1,axis.length()/.92)
    sleeve.quaternion.setFromUnitVectors(along,axis.normalize())
   }
  }
  camera.aspect=cam.aspect;camera.far=cam.far;camera.updateProjectionMatrix()
  return camera
 }
 function reset(recoil=false){
  hands.visible=held=false;enemy=null;returnTime=recoil?.2:0
 }
 return {begin,frame,reset,get enemy(){return enemy},get effort(){return effort},
  press(){if(enemy&&!held){held=true;kick=1;effort=Math.min(1,effort+.2*rate)}},
  release(){held=false},bite(){pulse=1}}
}
