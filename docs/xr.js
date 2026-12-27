import {glove} from './hunter.js'
import * as T from './three.js'
import {V,PI,mesh,group,box,oval,cyl,line,std,lit,compact} from './scene.js'
import {floorY} from './layout.js'
import {pockets,pocket,trackedInput,stickCenter} from './xr-input.js'

// A single XR session uses the existing cathedral, actors, guns and physics.
// Never put the monoscopic post-processing targets in the headset.
function display(parent,width,height,w,h,overlay=false){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:!overlay,toneMapped:false,fog:false})
 const plane=mesh(parent,new T.PlaneGeometry(w,h),m)
 plane.renderOrder=overlay?110:88
 const ctx=canvas.getContext('2d')
 let previous=''
 function write(rows){
  const key=rows.join('|')
  if(previous===key)return
  previous=key
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle='rgba(13,15,19,.85)';ctx.fillRect(0,0,width,height)
  ctx.fillStyle='#db8f4a';ctx.fillRect(0,0,width,4)
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(let i=0;i<rows.length;i++){
   ctx.font='bold '+(i===0?34:28)+'px sans-serif'
   ctx.fillStyle=['#ffd28a','#fff4dc','#9cdef6'][i]
   ctx.fillText(rows[i],width/2,(i+.5)*height/rows.length+2,width-22)
  }
  tex.needsUpdate=true
 }
 return {plane,write}
}

function gearModel(parent){
 const leather=std(0x30241c),steel=std(0x56554e,.55,.46),brass=std(0xbd8544,.52,.43)
 const white=lit(0xfed591),blue=lit(0x60ccff),red=std(0xb31f14),oak=std(0x965631)
 const items={}
 for(const id of ['mag','bolt','shell','water','stake','gadget']){
  const g=items[id]=group(parent)
  if(id==='mag'){
   box(g,steel,0,0,0,.045,.18,.077)
   for(let i=-1;i<2;i++)box(g,leather,0,-.018,.022*i,.048,.116,.011)
   for(let i=0;i<3;i++)cyl(g,brass,0,.087,.023*i,.007,.007,.038).rotation.z=PI/2
  }else if(id==='shell'){
   cyl(g,red,0,0,0,.017,.017,.094)
   cyl(g,brass,0,-.045,0,.018,.019,.024)
  }else if(id==='bolt'){
   line(g,steel,[0,0,.085],[0,0,-.31],.006)
   line(g,brass,[0,0,-.31],[0,0,-.36],.014,0)
   box(g,red,0,0,.057,.005,.033,.061)
  }else if(id==='water'){
   oval(g,std(0x6aa1c5,.4,.23),0,.03,0,.054,.068,.054)
   cyl(g,brass,0,.109,0,.02,.017,.065)
   for(const side of [-1,1]){
    box(g,blue,0,.036,side*.054,.01,.07,.006)
    box(g,blue,0,.051,side*.054,.042,.01,.006)
   }
  }else if(id==='stake'){
   line(g,oak,[0,0,.075],[0,0,-.22],.027,.022)
   line(g,oak,[0,0,-.22],[0,0,-.36],.022,0)
   for(const z of [.07,-.079,-.091])cyl(g,brass,0,0,z,.029,.029,.008).rotation.x=PI/2
  }else{
   box(g,steel,0,0,0,.067,.12,.075)
   for(const y of [-.057,.057])box(g,brass,0,y,0,.074,.01,.083)
   for(let i=-1;i<=1;i++)box(g,white,i*.016,.062,-.006,.009,.005,.042)
  }
  compact(g);g.visible=false
 }
 return items
}

const up=new V(0,1,0),local=new V(),delta=new V(),angles=new T.Euler(0,0,0,'YXZ')
const vel=new V(),fwd=new V(),handLine=new V(),zero=new V()
const prevGrip=new V()
const basis=new T.Matrix4(),two=new T.Quaternion(),qi=new T.Quaternion()
const ammoModel=['mag','bolt','shell','mag','mag']
export function headset(renderer,scene,rig,arsenal,pref){
 const xr=renderer.xr,input=trackedInput()
 const root=group(scene),camera=new T.PerspectiveCamera(75,1,.045,80)
 root.add(camera)
 const belt=group(root),left=group(root),right=group(root),head=group(root),offhand=group(root)
 const ghost=group(root),loadMark=mesh(ghost,new T.TorusGeometry(.058,.004,6,24),lit(0x74f3de))
 loadMark.rotation.x=PI/2
 const hand=glove(left,'support')
 const gear=gearModel(left),hud=display(head,900,146,1.04,.17,true)
 hud.plane.position.set(0,-.59,-1.3)
 hud.plane.rotation.x=-.42
 const holsters={},leather=std(0x483428),brass=std(0xb68143,.62,.38)
 const strap=group(belt)
 for(let i=0;i<=28;i++){
  const a=(i-14)*.093
  box(strap,leather,.36*Math.sin(a),-.542,-.36*Math.cos(a),.038,.074,.022).rotation.y=-a
  for(const y of [-.57,-.515])box(strap,brass,.372*Math.sin(a),y,-.372*Math.cos(a),.032,.004,.004).rotation.y=-a
 }
 compact(strap)
 for(const [id,x,y,z] of pockets){
  const g=holsters[id]=group(belt,x,y,z)
  g.rotation.y=Math.atan2(-x,-z)
  box(g,leather,0,-.057,0,.133,.1,.083)
  for(const u of [-.056,.056])box(g,brass,u,-.057,0,.009,.113,.086)
  compact(g)
  const tag=display(g,224,55,.139,.034)
  tag.write([id.toUpperCase()])
  tag.plane.position.set(0,.085,-.104);tag.plane.rotation.x=-.84
 }
 const models={}
 for(const [name,item] of Object.entries(gear)){
  const g=models[name]=item.clone()
  const id=ammoModel.includes(name)?'ammo':name
  holsters[id].add(g);g.scale.setScalar(.68)
  if(id==='stake'||name==='bolt'){g.rotation.x=1.67;g.scale.setScalar(.47)}
 }
 // Keep the hands readable in the crypt without adding a shadowless
 // world lamp. Share these variants across re-entries, never alter the
 // original materials used by the armory or the flat weapon camera.
 const variants=new Map(),originals=new Map()
 function fill(o){
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  const m=o.material
  if(!variants.has(m)){
   const copy=m.clone()
   copy.emissive.add(m.color.clone().multiplyScalar(.2))
   if(m.map)copy.emissiveMap=m.map
   variants.set(m,copy)
  }
  originals.set(o,m);o.material=variants.get(m)
 }
 const grip=new V(),leftRot=new T.Quaternion()
 const prev=new V(),eye=new V(),origin=new V(),rayRotation=new T.Quaternion(),headRotation=new T.Quaternion()
 const gripPoints={left:new V(),right:new V()}
 let session=null,onExit,initial,tracking,referenceY,turn,look,beltYaw,oldTone,oldShadows
 let leftPad,rightPad,focused,held,near,braced,gripped,lastWeapon,gripKnown
 root.visible=false
 // A held thumbstick must not spin a paused player or snap the view
 // on the first frame after an overlay closes or a controller reconnects.
 let waitForCenter=false
 function suspendTurn(){waitForCenter=true}
 const active=()=>session&&session.visibilityState!=='hidden'&&session.visibilityState!=='visible-blurred'
 function ended(){
  if(!session)return
  const fn=onExit
  session.removeEventListener('visibilitychange',suspendTurn)
  onExit=null;session.removeEventListener('end',ended);session=null
  root.visible=false;input.reset()
  for(const [o,m] of originals)o.material=m
  originals.clear()
  xr.setAnimationLoop(null);xr.enabled=false
  renderer.toneMapping=oldTone;renderer.shadowMap.autoUpdate=oldShadows;renderer.shadowMap.needsUpdate=true
  for(const arm of arsenal){
   rig.add(arm.g);arm.g.scale.setScalar(1);arm.setTracked(false)
  }
  fn?.()
 }
 function stop(){
  if(!session)return
  onExit=null
  const current=session
  ended()
  current.end().catch(()=>{})
 }
 async function enter(s,yaw,exit){
  session=s;onExit=exit;initial=true;tracking=braced=gripped=false;held=near=lastWeapon=null
  gripKnown=false;waitForCenter=false
  input.setup({turn:pref?.vrTurn,speed:pref?.vrSpeed})
  oldTone=renderer.toneMapping;oldShadows=renderer.shadowMap.autoUpdate
  // Local tracking works seated or standing. First valid pose establishes
  // the hunter's height. All subsequent crouching and leaning are physical.
  xr.enabled=true;xr.setReferenceSpaceType('local')
  xr.setFramebufferScaleFactor(.8)
  try{
   await xr.setSession(s)
   if(!xr.isPresenting||xr.getSession()!==s)throw Error('Headset disconnected during setup')
   s.addEventListener('end',ended)
   s.addEventListener('visibilitychange',suspendTurn)
   renderer.toneMapping=T.ACESFilmicToneMapping
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
   root.traverse(fill)
   for(const arm of arsenal){arm.setTracked(true);arm.g.traverse(fill)}
   root.visible=true;turn=yaw
  }catch(e){stop();throw e}
 }
 function poll(frame,hero,moveBy,allowMove,dt=1/90){
  const space=xr.getReferenceSpace(),pose=active()&&frame?.getViewerPose(space)
  if(!pose){input.reset();tracking=false;suspendTurn();return false}
  const transform=pose.transform
  eye.copy(transform.position);head.quaternion.copy(transform.orientation)
  head.position.copy(eye)
  look=angles.setFromQuaternion(head.quaternion).y
  if(initial){
   referenceY=eye.y
   turn-=look;beltYaw=look;initial=false
  }
  if(!tracking){prev.copy(eye);tracking=true}
  delta.subVectors(eye,prev).setY(0).applyAxisAngle(up,turn)
  prev.copy(eye)
  // Bound tracking discontinuities on recenter and never tunnel walls.
  if(allowMove&&delta.length()<.42){
   const steps=Math.ceil(delta.length()/.065)
   for(let i=0;i<steps;i++)moveBy(hero,delta.x/steps,delta.z/steps,.34)
  }
  leftPad=rightPad=null;left.visible=right.visible=false
  for(const source of session.inputSources){
   const side=source.handedness
   if(!['left','right'].includes(side)||!source.gamepad||source.targetRayMode!=='tracked-pointer')continue
   const aim=frame.getPose(source.targetRaySpace,space)
   if(!aim)continue
   const grip=(source.gripSpace&&frame.getPose(source.gripSpace,space))||aim
   gripPoints[side].copy(grip.transform.position)
   const hand=side==='left'?left:right
   hand.position.copy(grip.transform.position);hand.quaternion.copy(aim.transform.orientation)
   hand.visible=true
   if(side==='left'){leftPad=source.gamepad;offhand.quaternion.copy(aim.transform.orientation)}
   else rightPad=source.gamepad
  }
  // Keep a stable waist orientation while looking down at the belt.
  if(Math.abs(angles.x)<.85)beltYaw=look
  belt.position.copy(eye);belt.rotation.y=beltYaw
  function atBelt(side){
   local.subVectors(gripPoints[side],eye).applyAxisAngle(up,-beltYaw)
   return pocket(local,side==='right')
  }
  near=leftPad?atBelt('left'):null
  const swap=rightPad?atBelt('right'):null
  const distance=leftPad&&rightPad?left.position.distanceTo(ghost.position):Infinity
  // Distance to the last posed secondary grip on the weapon, updated by
  // pose each frame. Left squeeze here joins both hands instead of drawing.
  const forend=leftPad&&right.visible?left.position.distanceTo(grip):Infinity
  // Forward hand speed drives the motion stake. Grip poses are raw room
  // scale, so walking never registers while a deliberate thrust does.
  let thrust=0
  if(leftPad&&held==='stake'&&gripKnown&&pref?.vrStab!==false){
   vel.subVectors(gripPoints.left,prevGrip).multiplyScalar(1/Math.max(dt,1/240))
   thrust=vel.dot(fwd.set(0,0,-1).applyQuaternion(head.quaternion))
  }else gripKnown=false
  if(leftPad){prevGrip.copy(gripPoints.left);gripKnown=true}
  const controls=input.sample(leftPad,rightPad,near,swap,distance,!!rightPad&&lastWeapon!=null,dt,thrust,forend)
  held=controls.held;gripped=controls.grip
  focused=!!(leftPad&&rightPad)
  if(!focused)waitForCenter=true
  else if(Math.abs(rightPad.axes[2]||0)<=stickCenter)waitForCenter=false
  if(!waitForCenter)turn+=controls.turn
  root.rotation.y=turn
  headRotation.multiplyQuaternions(root.quaternion,head.quaternion)
  return controls
 }
 function pose(hero,id,other,motion){
  hero.y=floorY(hero.x,hero.z)+T.MathUtils.clamp(1.65+eye.y-referenceY,.55,2.25)
  root.position.copy(eye).applyQuaternion(root.quaternion).negate().add(hero)
  const gun=arsenal[id],stowed=arsenal[other]
  for(const item of arsenal)item.g.visible=item===stowed||item===gun&&right.visible
  if(lastWeapon!==id){
   right.add(gun.g);holsters.swap.add(stowed.g)
   gun.rightHand.visible=true;stowed.rightHand.visible=false
   stowed.g.scale.setScalar(.25);stowed.g.position.set(0,.03,-.055)
   stowed.g.rotation.set(-1.2,0,0)
   stowed.flash.visible=stowed.dot.visible=stowed.halo.visible=stowed.glint.visible=false
   gun.g.scale.setScalar(.77);lastWeapon=id
  }
  const g=gun.g
  g.rotation.set(motion.lift,motion.drift,0,'YXZ')
  g.position.set(-.02,.105,.14+.028*motion.kick)
  if(gripped){
   // Both hands on the weapon: the barrel points along the line from
   // the rear hand through the forend, blended so the right hand leads.
   handLine.subVectors(left.position,right.position).applyQuaternion(qi.copy(right.quaternion).invert())
   if(handLine.lengthSq()>.01){
    basis.lookAt(zero,handLine.setLength(1),up)
    g.quaternion.slerp(two.setFromRotationMatrix(basis),.55)
   }
  }
  grip.set(-.03,-.084,-.59).multiplyScalar(.77).applyQuaternion(g.quaternion).add(g.position)
  grip.applyQuaternion(right.quaternion).add(right.position)
  braced=!!(focused&&(!held||gripped)&&grip.distanceTo(left.position)<.165)
  ghost.position.set(0,id===1?.09:-.15,-.403).multiplyScalar(.77).applyQuaternion(g.quaternion).add(g.position).applyQuaternion(right.quaternion).add(right.position)
  ghost.quaternion.multiplyQuaternions(right.quaternion,g.quaternion)
  ghost.visible=right.visible&&!!(held==='ammo'||gripped)
  // The stake, loose bolt and fore-end run along the controller's axis.
  // Wrap the same hand around the upright items from underneath.
  const axial=gripped||held==='stake'||(held==='ammo'&&id===1)
  const narrow=held==='stake'||(held==='ammo'&&(id===1||id===2))
  hand.rotation.x=axial?0:PI/2
  hand.scale.set(narrow?.5:.77,narrow?.53:.77,.77)
  hand.morphTargetInfluences[0]=held||gripped?0:.48
  for(const [name,item] of Object.entries(gear)){
   const key=ammoModel.includes(name)?'ammo':name
   const use=key!=='ammo'||name===ammoModel[id]
   item.visible=use&&held===key
   models[name].visible=use&&held!==key
  }
  const q=right.quaternion
  origin.set(0,id===2?.029:.002,-.25).multiplyScalar(.77).applyQuaternion(g.quaternion).add(g.position).applyQuaternion(q).add(right.position).applyQuaternion(root.quaternion).add(root.position)
  rayRotation.multiplyQuaternions(root.quaternion,ghost.quaternion)
  root.updateMatrixWorld(true)
 }
 function render(world,objective,angle,metres,notice,status){
  const degrees=Math.round(T.MathUtils.radToDeg(Math.atan2(Math.sin(angle),Math.cos(angle)))/5)*5
  const bearing=Math.abs(degrees)<10?'◆':(degrees<0?'◀ ':'▶ ')+Math.abs(degrees)+'°'
  const help=held==='ammo'?'Bring ammo to the glowing ring':held==='stake'?'Draw back and thrust to stab':held?'Left trigger · '+held:gripped?'Both hands · release the left grip':near?'Grip · '+near:braced?'Braced':'Look down for belt · A push · X trap · B exit'
  hud.write([objective+'   '+bearing+'   '+metres,status,focused?notice||help:'Paused · Connect both tracked controllers'])
  renderer.clear()
  renderer.render(world,camera)
 }
 return {enter,stop,poll,pose,render,origin,rayRotation,headRotation,
  get ready(){return focused},get yaw(){return turn+look},get braced(){return braced},get gripped(){return gripped},
  get leftPosition(){return left.getWorldPosition(local)},
  get leftRotation(){return offhand.getWorldQuaternion(leftRot)}}
}
