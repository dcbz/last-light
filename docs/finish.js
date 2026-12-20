import * as T from './three.js'
import {V,group,cyl,box,oval,line,compact,std,lit,tex,glow} from './scene.js'

const ease=T.MathUtils.smoothstep,up=new V(0,1,0),Z=new V(0,0,1)
export const duration=1.12
const contact=.44

// These objects share depth with the vampire. The point is the origin of
// the weapon, so the grip stays wrapped around the shaft during the thrust.
export function execution(scene){
 const g=group(scene),shaft=group(g),camera=new T.PerspectiveCamera()
 const wood=std(0xba7c4b,.03,.58),brass=std(0xeab569,.62,.38),leather=std(0x4c281e),glove=std(0x222122),cloth=std(0x48423d)
 wood.map=tex('wood_table_001.jpg');wood.color.multiplyScalar(3.8)
 glove.normalMap=tex('leather-n.webp',false);cloth.normalMap=tex('weave-n.webp',false)
 line(shaft,wood,[0,0,0],[0,0,.18],.001,.033,9)
 line(shaft,wood,[0,0,.18],[0,0,.59],.033,.04,10)
 for(let j=0;j<10;j++)line(shaft,leather,[0,0,.29+j*.022],[0,0,.314+j*.022],.038,.041,12)
 for(const z of [.2,.22,.283,.51,.568])line(shaft,brass,[0,0,z],[0,0,z+.012],.042,.042,14)
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4,r=.035
  box(shaft,brass,Math.sin(a)*r,Math.cos(a)*r,.252,.005,.005,.045)
 }
 compact(shaft)
 const hands=[]
 for(const s of [-1,1]){
  const fist=group(g)
  oval(fist,glove,.034*s,0,.007,.063,.071,.094)
  for(let j=0;j<4;j++){
   const z=j*.036-.054,x=(.035-Math.abs(j-1.6)*.006)*s
   oval(fist,glove,x,-.045,z,.046,.035,.022)
   oval(fist,glove,-.018*s,-.042,z,.044,.026,.02)
   oval(fist,glove,-.047*s,-.012,z,.022,.037,.019)
   box(fist,cloth,.072*s,-.04,z,.022,.028,.025).rotation.z=.5*s
  }
  oval(fist,glove,-.01*s,.042,-.04,.066,.027,.032).rotation.y=-s*.58
  compact(fist)
  const sleeve=group(g)
  cyl(sleeve,cloth,0,.55,0,.121,.065,.98,18)
  for(const y of [.05,.11,.18,.22,.41,.6])cyl(sleeve,y===.18?leather:glove,0,y,0,.073+y*.06,.068+y*.06,.053,18)
  if(s<0){
   cyl(sleeve,brass,0,.22,.082,.046,.046,.021,24).rotation.x=1.57
   cyl(sleeve,glove,0,.22,.097,.04,.04,.013,24).rotation.x=1.57
   box(sleeve,brass,0,.23,.106,.004,.029,.004).rotation.z=.61
  }
  compact(sleeve)
  hands.push({fist,sleeve,s})
 }
 const ember=glow(g,0,0,0,0xff590a,.64,.64,1)
 const wound=oval(g,lit(0xffbf61),0,0,0,.04,.04,.04)
 const heart=new V(),target=new V(),direction=new V(),right=new V(),axis=new V(),eye=new V(),arm=new V(),scratch=new V()
 const lock=new T.Quaternion()
 let distance=1.17
 g.visible=false
 function begin(v,cam,visible){
  direction.subVectors(cam.position,v.g.position).setY(0)
  if(direction.lengthSq()<.001)cam.getWorldDirection(direction).setY(0).negate()
  direction.normalize()
  right.crossVectors(up,direction)
  v.savePose()
  const p=v.g.position
  v.g.rotation.set(0,Math.atan2(direction.x,direction.z),0)
  distance=1.16
  // Avoid putting the temporary eye inside a pillar when the player
  // starts almost on top of the target.
  for(let i=0;i<6;i++){
   eye.copy(p).addScaledVector(direction,distance).setY(p.y+1.34)
   if(visible(cam.position,eye)&&visible(eye,target.copy(p).setY(p.y+1)))break
   distance-=.1
  }
 }
 function frame(e,t,cam,motion){
  g.visible=true
  const lift=ease(t,0,.32),drive=ease(t,.29,contact),sink=ease(t,contact,.506)
  const shock=Math.sin(Math.PI*ease(t,contact,.73)),release=ease(t,.71,1.04)
  const blend=ease(t,0,.29)*(1-ease(t,.78,duration))
  const slump=ease(t,.72,duration)
  e.pose(e.anim+t*3,0,.07+.67*shock,0,1)
  const body=e.torso
  body.position.y=.43+lift*.17-slump*.21
  body.rotation.set(1.39-lift*1.52-shock*.22-slump*.63,.09*lift-.22*slump,.035-.32*slump)
  e.head.rotation.set(-.68+.69*lift-.44*shock+.36*slump,-.07,.14-.29*shock+.42*slump)
  for(const {b,el,s} of e.arms){
   b.rotation.x=-.81-.33*lift+.2*s+.71*shock+1.61*slump
   b.rotation.z=s*(.74-.21*lift+.49*shock+.43*slump)
   el.rotation.x=-.61+.34*shock
  }
  if(t<.18)e.blendFromPose(ease(t,0,.18))
  body.updateWorldMatrix(true,false)
  heart.set(.062,.365,.203).applyMatrix4(body.matrixWorld)
  const punch=motion?.046*Math.sin(Math.PI*ease(t,contact,.57)):0
  eye.copy(e.g.position).addScaledVector(direction,distance-.088*drive+punch)
    .addScaledVector(right,motion?.065-.065*drive:0).setY(e.g.position.y+1.36-.095*drive+.25*slump)
  camera.position.lerpVectors(cam.position,eye,blend)
  target.copy(e.g.position).setY(e.g.position.y+1.092-.053*drive-.24*slump)
  camera.lookAt(target);lock.copy(camera.quaternion)
  camera.quaternion.copy(cam.quaternion).slerp(lock,blend)
  if(motion)camera.rotateZ(blend*(.034-.059*drive+.037*shock))
  camera.aspect=cam.aspect;camera.fov=T.MathUtils.lerp(cam.fov,Math.max(58,cam.fov-17),blend)
  camera.near=.025;camera.updateProjectionMatrix();camera.updateMatrixWorld()
  axis.copy(direction).multiplyScalar(.66).addScaledVector(right,.71).addScaledVector(up,.28+.17*(1-drive)).normalize()
  shaft.quaternion.setFromUnitVectors(Z,axis)
  shaft.position.copy(heart).addScaledVector(axis,.43*(1-drive)-.145*sink)
    .addScaledVector(up,.225*(1-drive)-.78*(1-lift))
    .addScaledVector(right,.19*(1-lift))
  const flare=ease(t,.433,.488)*(1-ease(t,.59,.94))
  ember.position.copy(heart).addScaledVector(axis,.034)
  ember.material.opacity=flare*.93;wound.visible=flare>.1
  wound.position.copy(heart);wound.scale.setScalar(.038*flare)
  for(const {s,fist,sleeve} of hands){
   if(s>0){
    fist.quaternion.copy(shaft.quaternion)
    fist.position.copy(shaft.position).addScaledVector(axis,.391)
   }else{
    fist.position.set(-.228,.477,.137).applyMatrix4(body.matrixWorld)
    fist.quaternion.copy(e.g.quaternion);fist.rotateX(.86);fist.rotateY(-.4)
    fist.position.addScaledVector(direction,.54*(1-lift)).addScaledVector(up,-.5*(1-lift))
   }
   fist.position.addScaledVector(right,s*.48*release).addScaledVector(up,-.6*release).addScaledVector(direction,.25*release)
   arm.copy(eye).addScaledVector(right,s*.41).addScaledVector(up,-.43)
   sleeve.position.copy(fist.position).addScaledVector(right,s*.043)
   scratch.subVectors(arm,sleeve.position)
   if(s<0){
    const grip=ease(t,.13,.345)*(1-ease(t,.55,.82))
    target.copy(sleeve.position).addScaledVector(scratch,.32).sub(e.g.position)
    e.resist(target,grip,ease(t,.25,.41)*(1-ease(t,.50,.65)))
   }
   sleeve.scale.y=scratch.length()
   sleeve.quaternion.setFromUnitVectors(up,scratch.normalize())
  }
  return camera
 }
 // Once the fingers release, keep the stake in the chest through the
 // rest of the fall. Recycle it on the next execution.
 const embedded=shaft.clone()
 // Let the stake fall away when the burn line passes through the heart.
 function consume(e){
  if(embedded.parent!==e.torso)return
  embedded.getWorldPosition(scratch)
  if(e.ash.value>=scratch.y+.09)embedded.removeFromParent()
 }
 function reset(){g.visible=false;embedded.removeFromParent()}
 function release(e){
  g.visible=false
  scene.add(embedded)
  embedded.position.copy(shaft.position);embedded.quaternion.copy(shaft.quaternion)
  e.torso.attach(embedded)
 }
 return {g,begin,frame,release,consume,reset,shaft,heart,camera,
  touching:()=>scratch.subVectors(shaft.position,heart).dot(axis)<=0
 }
}
