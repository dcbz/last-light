// Shared weapon geometry, independent animation and world-space ignition.
// Hunter joints are in pattern units. Gun models use metres and face -Z.
import * as T from './three.js'
import {ignition} from './powder.js'
import {halfArc,sweepProgress,sweepTime,recovery,cant} from './cane.js'
import {caneBlade} from './models.js'
import {reach} from './motion.js'

const {sin,PI,exp}=Math
const tips=[1.14,.96,1.104,.811,.828,.84]
export function partnerRig(trunk,sides,arsenal,unit){
 const mount=new T.Group(),flash=new T.Group()
 mount.name='Partner weapon'
 trunk.add(mount)
 mount.scale.setScalar(.64/unit)
 const guns=arsenal.map(item=>{
  const gun=new T.Group()
  // Clone transforms only. No second copy of the geometry or textures.
  for(const part of [item.g.getObjectByName('Receiver'),item.magazine,item.slide,item.bolt])gun.add(part.clone())
  gun.visible=false
  mount.add(gun)
  return gun
 })
 const blade=caneBlade(mount)
 blade.visible=false;blade.scale.setScalar(1.4);guns.push(blade)
 mount.add(flash);flash.visible=false
 const flame=ignition(flash,0)
 const down=new T.Vector3(0,-1,0),pole=new T.Vector3(),target=new T.Vector3()
 const bind=dir=>new T.Quaternion().setFromUnitVectors(dir.normalize(),down)
 for(const arm of sides){
  arm.upper=bind(arm.elbow.position.clone())
  arm.inverse=arm.upper.clone().invert()
  arm.lower=bind(new T.Vector3(44*arm.s,-255,49))
 }
 let reloadProgress=0
 let kick=0,light=0,quiet=false,action='',time=0,aim=0,raise=0,gunId=0
 function act(kind,id,silent){
  if(kind==='shot'){
   kick=1;light=id===1?0:.082;quiet=silent
   flame.flashRoll()
   flash.visible=light>0
   if(flash.visible)flame.flashLife(1,quiet)
  }else{action=kind;time=0}
 }
 function update(dt,pose,step,breath,fall){
  const [id,pitch,ads,progress]=pose,sword=id===5,reload=sword?0:progress
  // Use replicated animation progress for the sounds of seating and
  // locking the weapon. A cancelled reload never reaches those cues.
  if(gunId===id&&reload>reloadProgress)rig.onReload?.(id,reloadProgress,reload)
  reloadProgress=reload
  guns[gunId].visible=false
  gunId=guns[id]?id:0
  guns[gunId].visible=true
  mount.visible=fall<.65
  aim+=(pitch-aim)*(1-exp(-dt*24))
  raise+=(ads-raise)*(1-exp(-dt*14))
  time+=dt
  const shove=action==='push'?sin(PI*Math.min(1,time/.38)):0
  const toss=action==='water'||action==='trap'||action==='tool'?sin(PI*Math.min(1,time/.51)):0
  const jab=action==='stake'?sin(PI*Math.min(1,time/.47)):0
  const load=sin(PI*reload)
  const tilt=aim*.92-.15*(1-raise)*(1-kick)-load*.48-.47*toss+.16*kick-.48*fall
  mount.rotation.set(-tilt,PI,-load*.64+.04*step,'XYZ')
  mount.position.set(-86+10*step,216+raise*49+breath*3+sin(2*step)*6-43*load,
   96+37*shove+45*jab-34*kick)
  if(sword){
   const poke=action==='poke'?sin(PI*Math.min(1,time/.31)):0
   const sweeping=action==='sweep'&&time<recovery.sweep
   const u=sweeping?sweepProgress(time):0
   const weight=sweeping?1-T.MathUtils.smoothstep(time,sweepTime+.04,recovery.sweep):progress
   const dodge=action==='dodge'?sin(PI*Math.min(1,time/.22)):0
   mount.position.set(-214+118*poke+weight*(-161+535*u),
    112+breath*4+step*12+raise*65+poke*64-95*dodge+weight*(98-172*(1-weight)),
    245+124*poke+41*shove+weight*(125*sin(PI*u)-45))
   blade.rotation.set(T.MathUtils.lerp(-.86-.67*poke+.61*raise,-PI/2,weight),.1*(1-weight),
    T.MathUtils.lerp(.13+1.24*raise,halfArc*(2*u-1),weight))
   if(weight)blade.rotateX(cant*weight)
   light=0
  }
  mount.updateMatrix()
  for(const {s,shoulder,elbow,upper,inverse,lower} of sides){
   const pistol=gunId===3
   if(s<0)target.set(0,pistol?-.17:-.13,pistol?-.12:-.18)
   else target.set(-.045,pistol?-.18:-.08,pistol?-.19:-.48)
   if(sword)target.set(0,0,0)
   target.applyMatrix4(mount.matrix)
   if(sword&&s>0)target.set(258+28*step,42+105*raise,116+114*raise)
   if(s>0){
    target.x+=110*toss
    target.y+=122*toss-88*load
    target.z+=70*(shove+toss)-121*load
   }
   pole.set(s*.65,-1,-.28)
   reach(shoulder,elbow,target,pole,186,263)
   // Convert the solver's vertical bones back into the sculpt's bind axes.
   shoulder.quaternion.multiply(upper)
   elbow.quaternion.premultiply(inverse).multiply(lower)
  }
  flash.position.set(0,gunId===3?.03:gunId===2?.029:gunId===1?.076:0,-tips[gunId])
  flash.visible=light>0&&mount.visible
  if(flash.visible)flame.flashLife(light/.082,quiet)
  light=Math.max(0,light-dt)
  kick*=exp(-dt*16)
 }
 const rig={act,update,muzzle:out=>flash.getWorldPosition(out)}
 return rig
}
