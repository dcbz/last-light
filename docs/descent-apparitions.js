import * as T from './three.js'
import {V,group,glow,lit,mesh,pool,box} from './scene.js'
import {halfWire} from './descent-bestiary.js'
import {floorY} from './descent.js'
import {denLight} from './den-light.js'
import {hunterModel} from './hunter-model.js'
import {palette,hoop,sweep,gold,steel} from './descent-sculpt.js'
import {pad,stud,batch} from './character-mesh.js'
import {orders} from './descent-orders.js'
import {chest,crawler,cathedral} from './descent-monstrosities.js'
import {warning} from './descent-hunter-art.js'
const {sin,cos,PI,min,max,abs}=Math
const {smoothstep,damp}=T.MathUtils

function snares(scene,e,m,targets){
 const wire=e.id==='seamstress',silver=lit(0xcbfaff),red=lit(0xff4b13)
 const thread=group(scene)
 if(wire){
  for(const h of [-.039,.039])box(thread,silver,0,h,0,4.16,.013,.013)
  for(let j=-4;j<=4;j++)box(thread,red,j*.412,0,0,.068,.068,.068).rotation.z=PI/4
 }
 const pins=(wire?[-1,1]:[0]).map(s=>{
  const g=group(scene)
  if(wire){
   pad(g,m.iron,steel,0,-149,0,63,1072,63,18)
   for(const y of [-241,212])hoop(g,m.iron,gold,0,y,0,131,19).rotation.x=PI/2
   stud(g,m.fire,0x93eaff,0,0,0,104,197,104)
  }else{
   hoop(g,m.iron,steel,0,-83,0,388,58).rotation.x=PI/2
   for(let j=0;j<16;j++){
    const a=j*PI/8
    sweep(g,m.iron,gold,[[368*sin(a),-76,368*cos(a),52],[329*sin(a),112,329*cos(a),1]],8)
   }
   stud(g,m.fire,m.heat,0,-62,0,137,28,137)
  }
  batch(g,[]);g.scale.setScalar(.001)
  glow(g,0,0,0,wire?0x88ffff:m.heat,662,662,.52)
  targets.push({g,seal:true,bounds:wire?[.18,.65,.18]:[.41,.22,.41],unlock:e.cut})
  return {g,s}
 })
 return ()=>{
  thread.visible=!!e.line
  thread.position.copy(e.trap);thread.position.y+=wire?.68:.14
  const span=halfWire(e.line)
  thread.rotation.y=e.line%2?0:PI/2
  thread.scale.x=span/2.08
  for(const {g,s} of pins){
   g.visible=!!e.line;g.position.copy(thread.position)
   if(e.line%2)g.position.x+=s*span
   else g.position.z+=s*span
  }
 }
}

function shield(scene,e,targets){
 const handles=[e.cantor,e.relic].map((o,j)=>{
  const g=group(scene)
  targets.push({g,seal:true,bounds:j?[.32,.32,.21]:[.47,.86,.26],unlock:e.disarm})
  return {g,o}
 })
 const halo=mesh(scene,new T.SphereGeometry(4.3,36,16,0,2*PI,0,PI*.5),
  new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'varying vec3 p;void main(){float band=exp(-36.*abs(p.y-.19))+.42*exp(-27.*abs(p.y-.31));gl_FragColor=vec4(1.,.64,.14,.054+.85*band);}'}))
 return ()=>{
  halo.visible=!!e.guard&&!!e.hp
  halo.position.copy(e.g.position);halo.position.y-=e.height
  for(const {g,o} of handles){g.visible=halo.visible;if(g.visible)o.getWorldPosition(g.position)}
 }
}

function aisle(scene,e,m){
 const {r,radius}=e,grouping=group(scene),red=lit(0xff3917),wash=lit(0xff2912)
 wash.transparent=true;wash.opacity=.19;wash.depthWrite=false
 // One tessellated surface across steps and galleries. Rebuild only when
 // the chosen lane changes, keeping the cue independent of the frame rate.
 const ground=new T.PlaneGeometry(radius*2,15.86,12,72)
 ground.rotateX(-PI/2)
 const border=new T.PlaneGeometry(.057,15.86,1,72)
 border.rotateX(-PI/2)
 const parts=[mesh(grouping,ground,wash),mesh(grouping,border,red,-radius),mesh(grouping,border.clone(),red,radius)]
 let lastX,lastZ,lastAxis
 const jaws=[-1,1].map(s=>{
  const arch=group(grouping)
  for(let j=-8;j<=8;j++){
   const x=j*149,y=2264+991*cos(x*.00127)
   sweep(arch,m.bone,0xe4cb9f,[[x,y,0,88],[x*.93,y-252,86,66],[x*.85,y-569-156*sin(j*5),174,2]],9)
   stud(arch,m.fire,m.heat,x,y+114,0,86,141,84)
  }
  batch(arch,[]);arch.scale.setScalar(.001);arch.rotation.y=s<0?0:PI
  return arch
 })
 return load=>{
  grouping.visible=e.casting&&!!e.hp
  if(!grouping.visible)return
  const x=e.growth?e.mark.x:r.x,z=e.growth?r.z:e.mark.z
  grouping.position.set(x,0,z);grouping.rotation.y=e.growth?0:PI/2
  const elevation=(a,b)=>floorY(x+(e.growth?a:b),z+(e.growth?b:-a))
  if(x!==lastX||z!==lastZ||e.growth!==lastAxis){
   lastX=x;lastZ=z;lastAxis=e.growth
   for(const part of parts){
    const attr=part.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
     const y=elevation(attr.getX(i)+part.position.x,attr.getZ(i))
     attr.setY(i,y+(part.material===red?.14:.114))
    }
    attr.needsUpdate=true
    part.geometry.computeBoundingSphere()
   }
  }
  for(let j=0;j<2;j++){
   const z=(2*j-1)*7.22
   jaws[j].position.set(0,elevation(0,z)+.21-1.22*load,z)
  }
  wash.opacity=.085+.22*load
 }
}

function fallen(options,e){
 // Use an isolated parent for the hostile hunter. Never reuse the co-op
 // partner's WeakMap entry, weapons, animation state or outline.
 const {hero,arsenal}=options,model=hunterModel(group(e.g),false,arsenal)
 const data=model.userData,hood=model.getObjectByName('head')
 if(hood&&e.id==='huntsman'){
  for(const s of [-1,1])glow(hood,s*27,117,108,0xff1807,81,53,.89)
  hood.parent.traverse(o=>{
   if(o.isMesh&&o.material?.userData.finish==='wool'){
    o.material.color.setHex(0x902424)
   }
  })
 }
 const sight=box(e.g,lit(0xff3022),0,0,0,.014,.014,1)
 const heal=glow(e.g,0,.19,.34,0x73ffad,1.63,1.97,.88)
 let mode=-1
 return ({dt,fall,hit,wind})=>{
  model.position.y=-e.height
  if(e.mode!==mode&&e.mode===2)data.gear?.act(e.gun===5?'sweep':'shot',e.gun,false)
  mode=e.mode
  data.pose(dt,0,!e.hp,max(5.9,hero.distanceTo(e.g.position)),[e.gun,0,wind,0,+(mode===5)],e.g.position)
  model.rotation.x=-hit*.13+fall*.96
  heal.visible=e.hp>0&&mode===5
  sight.visible=!!e.hp&&e.casting&&e.gun!==5
  if(sight.visible){
   const d=Math.hypot(e.mark.x-e.g.position.x,e.mark.z-e.g.position.z)
   const drop=e.g.position.y+.43-e.mark.y
   sight.scale.z=Math.hypot(d,drop)
   sight.position.set(0,.43-drop*.5,d*.5);sight.rotation.x=Math.atan2(drop,d)
  }
 }
}

export function apparition(options,e,targets){
 const {hero,scene,lights,flamesOut}=options,{id,g,r,height}=e,p=g.position
 const cathedralFight=id==='cathedral',widow=id==='widow',ceiling=widow||id==='leech',armed=id==='huntsman'||id==='double'
 const rig=group(g),root=group(rig),levels=[],m=id==='double'?null:palette(id)
 rig.name=e.kind;rig.scale.setScalar(.001)
 const pose=armed?fallen(options,e):ceiling?crawler(root,e,m,levels):cathedralFight?cathedral(root,e,m,levels):
  id==='mimic'?chest(root,e,m,levels):orders(root,e,m,levels).pose
 if(!armed){
  denLight(rig)
  m.iron.envMapIntensity=.61;m.wool.envMapIntensity=m.hide.envMapIntensity=.33
 }
 const devices=id==='seamstress'||id==='huntsman'?snares(scene,e,m,targets):id==='procession'?shield(scene,e,targets):null
 const lane=cathedralFight?aisle(scene,e,m):null
 const warn=lane?null:warning(scene,e)
 const floorShadow=pool(scene,0,0,1.9,1.65,0,.78)
 const lamps=widow?lights?.filter(l=>abs(l.x-r.x)<8&&abs(l.z-r.z)<8):null
 const drip=ceiling?glow(scene,0,0,0,widow?0xcd69ff:0xff1713,.098,.33,.89):null
 const motion={t:0,phase:0,stride:0},prev=new V()
 let active=false,close=true,dark=false,follow=0
 return (dt,floor,step,hit,death)=>{
  g.visible=!!(e.hp||death);floorShadow.visible=g.visible
  const load=e.mode===1?smoothstep(e.time/e.span,0,1):e.mode===2?1:0
  if(lane)lane(load)
  else warn(motion.t,load,false)
  if(lamps){
   const off=!!e.hp&&e.lift>1
   if(off!==dark){dark=off;flamesOut?.(r.x,r.z,off)}
   for(const l of lamps)l.shade=off?(l.burning?.02:.41):1
  }
  if(drip){
   drip.visible=!!e.hp&&e.lift>1
   drip.position.set(p.x,floor+e.lift*(1-(motion.t*1.53)%1),p.z)
  }
  if(!g.visible){active=false;devices?.();return}
  if(!active){
   motion.phase=motion.t=motion.stride=follow=0
   prev.copy(p);active=true
  }
  const near=hero.distanceToSquared(p)<(close?54:42)
  if(near!==close){close=near;for(const set of levels)set(near)}
  motion.phase+=min(.29,Math.hypot(p.x-prev.x,p.z-prev.z))*(ceiling?6:4.86)
  prev.copy(p);motion.t+=dt
  motion.stride=damp(motion.stride,step,13,dt)
  const u=e.mode===2?min(1,e.time/.33):0
  follow=e.mode===2?1:max(0,follow-dt*2.8)
  motion.swing=e.mode===2?smoothstep(u,.04,.91):smoothstep(follow,0,1)
  motion.wind=load*(1-motion.swing)
  motion.release=sin(PI*u);motion.dt=dt;motion.walk=sin(motion.phase)*motion.stride
  motion.hit=hit;motion.fall=e.hp?0:1-death
  const tilt=motion.fall*(cathedralFight?.5:1.43)
  rig.rotation.x=tilt
  rig.position.set(0,-height*(1-cos(tilt))-.56*smoothstep(motion.fall,.72,1),.59*sin(tilt))
  pose(motion);devices?.()
  floorShadow.position.set(p.x,floor+.038,p.z)
  floorShadow.material.opacity=(1-motion.fall)*(.74+.12*load)
 }
}
