import * as T from './three.js'
import {V,PI} from './scene.js'
const {sin,cos,abs,min,max}=Math
const {clamp,smoothstep:ease,lerp:mix}=T.MathUtils
const down=new V(0,-1,0)
const axis=new V(),bend=new V(),bone=new V(),inv=new T.Quaternion(),q=new T.Quaternion()

// The target, socket and pole vector are all in the same local space.
// Bend the knee towards the toes, or the elbow away from the rib cage.
function reach(thigh,shin,target,pole,l1,l2){
 axis.subVectors(target,thigh.position)
 const distance=clamp(axis.length(),abs(l1-l2)+.001,l1+l2-.0001)
 axis.normalize()
 const x=(l1*l1-l2*l2+distance*distance)/(2*distance)
 bend.copy(pole).projectOnPlane(axis).normalize().multiplyScalar(Math.sqrt(max(0,l1*l1-x*x)))
 bone.copy(axis).multiplyScalar(x).add(bend)
 thigh.quaternion.setFromUnitVectors(down,bone.normalize())
 bone.copy(axis).multiplyScalar(distance-x).sub(bend).normalize()
 shin.quaternion.setFromUnitVectors(down,bone).premultiply(inv.copy(thigh.quaternion).invert())
}

export function performanceRig({g,torso,head,legs,arms,face,train,ash,shadow},id,type){
 const feral=type===1,elder=type===3,widow=type===2
 const cadence=feral?1.63:elder?1.27:1.45
 const standingHip=legs[0].thigh+legs[0].shin+.076
 const fromB=new T.Quaternion(),fromEl=new T.Quaternion()
 const old=new V(),velocity=new V(),heading=new V(0,0,1),target=new V(),pole=new V(),delta=new V()
 let phase=0,velocityBlend=0,landing=0,impact=0,impulse=0,side=1,headHit=false
 let finishing=0,slash=0,hand=1,lastState='',weight=0,climb=0,clothLag=0,latency=0
 const joints=[torso,head,...legs.flatMap(l=>[l.a,l.k,l.foot]),...arms.flatMap(a=>[a.b,a.el,a.wrist])]
 const saved=joints.map(b=>({b,rotation:new T.Quaternion(),position:new V()}))
 function savePose(){
  for(const {b,rotation,position} of saved){rotation.copy(b.quaternion);position.copy(b.position)}
 }
 function blendFromPose(t){
  for(const {b,rotation,position} of saved){
   b.quaternion.slerp(rotation,1-t);b.position.lerp(position,1-t)
  }
 }
 function collapse(f,standing){
  const jerk=sin(PI*ease(f,0,.33)),drop=ease(f,.09,.76),roll=id%2?1:-1
  blendFromPose(0)
  torso.rotation.x+=-.3*jerk+(standing?.44:-.51)*drop
  torso.rotation.z+=roll*(.16*jerk+.54*drop)
  torso.position.y-=(standing?.43:.17)*drop
  head.rotation.x+=-.43*jerk+.85*drop
  head.rotation.z+=roll*.41*drop
  for(const {s,b,el,wrist} of arms){
   b.rotation.z+=s*(.36*jerk-.31*drop)
   b.rotation.x+=.54*drop
   el.rotation.x-=.57*jerk
   wrist.rotation.x+=.82*drop
  }
  for(const {a,k,s} of legs){
   a.rotation.x-=drop*(.48+s*.23)
   k.rotation.x+=.83*drop
  }
  for(const eye of face.eyesFX)eye.material.opacity=.72*(1-ease(f,0,.4))
  shadow.material.opacity=.9*(1-drop)
  ash.value=g.position.y-.27+2.29*ease(f,.08,1)
 }
 function resetMotion(){
  ash.value=-100;shadow.material.opacity=.91
  old.copy(g.position);heading.set(0,0,1)
  phase=id%2*.5;finishing=0;velocityBlend=landing=impact=slash=weight=climb=clothLag=latency=0
  hand=id%2?1:-1;lastState=''
 }
 function react(point,part,power){
  if(point){
   delta.subVectors(point,g.position).applyQuaternion(inv.copy(g.quaternion).invert())
   side=delta.x<0?-1:1
  }else side*=-1
  headHit=part==='head';impulse=power;impact=.31
 }
 function pose(t,pace,attack,stun,low=0,air=0,warn=0,look=0,dt=0){
  const e=this,state=e.state
  const airborne=['jump','dive','drop','swarm','findLanding'].includes(state)
  const onWall=state==='wall'||state==='ceiling'||state==='warn'
  const change=state!==lastState,falling=state==='down'
  const blend=1-Math.exp(-dt*14)
  if(dt){
   velocity.subVectors(g.position,old).applyQuaternion(inv.copy(g.quaternion).invert())
   const travel=velocity.setY(0).length()
   const step=airborne||falling||travel>.42?0:travel
   if(step>.0001)heading.lerp(velocity.normalize(),1-Math.exp(-dt*22)).normalize()
   const stride=onWall?1.06:cadence
   phase=(phase+step/stride)%1
   velocityBlend=mix(velocityBlend,clamp(step/(dt*2.75),0,1),blend)
   if(change&&state==='recover'&&['jump','dive','drop'].includes(lastState))landing=.45
   if(change&&state==='strike')hand*=-1
   if(change&&lastState==='strike'&&state==='recover')finishing=.32
   finishing=max(0,finishing-dt)
   impact=max(0,impact-dt);landing=max(0,landing-dt)
   climb=mix(climb,+onWall,blend);weight=mix(weight,low,blend)
   clothLag=mix(clothLag,clamp(velocityBlend+air*.85,0,1),1-Math.exp(-dt*5))
   latency=mix(latency,look,1-Math.exp(-dt*11))
   lastState=state
  }else{weight=low;climb=0;velocityBlend=0;finishing=slash=landing=impact=0}
  old.copy(g.position)
  const stride=phase*2*PI,walk=clamp(max(pace*.75,velocityBlend),0,1)
  const depth=clamp(weight+landing*.44,0,1)
  const breath=sin(.79*t+id*1.22)+.23*sin(1.4*t+.54)
  const recoil=impact?impulse*sin(PI*pow01(1-impact/.31,.58)):0
  const shock=stun*.26+recoil
  const wind=state==='strike'?clamp(1-e.clock/e.duration,0,1):0
  // Coil, cut across the camera at the damage frame, then follow through.
  const tail=ease(finishing,0,.32)
  const coil=ease(wind,0,.39)+tail,cut=ease(wind,.39,.655)+tail,follow=ease(wind,.65,1)+tail
  if(state==='strike')slash=coil-2.07*cut+.68*follow
  else slash*=Math.exp(-dt*12)
  const lunge=cut-.73*follow
  const roar=state==='dive'?1:warn*.9
  const stridePose=elder?.38:feral?.93:widow?.64:.71
  // Commit to a deep fold only when perching, landing or kneeling.
  const crouch=clamp(depth*(onWall||airborne||falling||!dt||state==='idle'||state==='recover'?1:stridePose),0,1)
  const rest=(1-walk)*(1-climb)*(1-air)*(1-coil)*(1-crouch)
  const sway=sin(stride)*.038*walk+.008*breath+.016*rest
  const hip=mix(standingHip,.58,crouch)-.075*walk+.048*walk*sin(stride)**2+.005*breath-.1*air-.055*coil-.084*climb
  const chanting=elder&&e.chant>0?ease(e.chant,0,.35):0
  const pitch=.027+.076*feral-.037*elder+.57*crouch+(.109+.135*feral)*walk*stridePose+.29*air+.57*climb+.1*warn-.27*shock+.34*lunge-.077*coil-.105*chanting
  torso.position.set(sway+side*recoil*.048,hip,.01+.176*lunge-.095*recoil-.055*coil+.01*breath)
  torso.rotation.set(pitch,-.151*cos(stride)*walk+.032*breath+.082*rest+hand*slash*.62-side*recoil*.21,
   -.08*sin(stride)*walk+hand*slash*.15+side*recoil*.15+.018*breath-.028*rest,'YXZ')
  head.position.set(.007*breath,.752+.007*breath,.052+.02*walk+.056*attack+.014*feral)
  head.rotation.set(-pitch*.89-.74*latency-.24*roar+.038*sin(t*.64)-.23*chanting-recoil*(headHit?.68:.18),
   -.83*torso.rotation.y+.084*sin(t*.56+id)*(1-walk)+side*recoil*.35,
   -.59*torso.rotation.z+(widow?.19:.071)*sin(t*.79+id)+side*recoil*.24)
  const jaw=clamp(.052+.051*breath+roar*.83+chanting*.63+attack*.91+shock*.42,0,1)
  face.mask.morphTargetInfluences[0]=jaw
  face.mask.morphTargetInfluences[1]=clamp(.08+.074*breath+.93*attack+.92*roar+.35*shock+.38*chanting,0,1)
  if(face.locks)face.locks.morphTargetInfluences[0]=clamp(.115+.065*breath+.53*clothLag+.34*abs(slash)+.45*shock+.24*attack,0,1)
  for(const eye of face.eyesFX){
   eye.material.opacity=clamp(.23+.07*breath+.53*roar+.27*attack+.49*chanting,0,1)
   eye.scale.set(.048+.13*roar+.025*attack,.026+.05*roar,1)
  }
  const {cloth,mantle}=train
  cloth.rotation.set(-pitch*.96+.235*clothLag,.08*sin(t*.76)-.27*torso.rotation.y,.115*sin(stride-.8)*walk+.06*breath)
  cloth.scale.y=(feral?.69:1)*(1-.46*crouch-.2*air)
  const gust=.165+.65*clothLag+.115*sin(t*.37+id)
  mantle.morphTargetInfluences[0]=gust*(.5+.5*sin(t*.8))
  mantle.morphTargetInfluences[1]=gust-mantle.morphTargetInfluences[0]
  if(elder)for(const panel of cloth.children)if(panel!==mantle){
   panel.morphTargetInfluences[0]=mantle.morphTargetInfluences[0]
   panel.morphTargetInfluences[1]=mantle.morphTargetInfluences[1]
  }
  for(const {a,k,foot,s,thigh,shin} of legs){
   const u=(phase+(s>0?.5:0))%1,replant=ease(u,.5,1)
   const swing=u<.5?0:sin(PI*(u-.5)*2)
   const step=(.25-u+replant)*(onWall?1.06:cadence)
   const amount=clamp(walk*1.68,0,1)
   a.position.set(.099*s+torso.position.x,hip,torso.position.z-cos(stride)*s*walk*.044)
   target.set(s*(.111+.112*crouch+.193*climb),.094+amount*swing*(.106+.132*walk),
    s*(.088+.15*crouch)*(1-amount)-.17*climb)
   target.addScaledVector(heading,step*amount)
   if(air>0)target.lerp(delta.set(s*.32,.33+s*.139,-.4+.24*s),air)
   if(falling)target.lerp(delta.set(.245*s,.122,-.47),low)
   pole.set(s*(.145+crouch*.72),0,1)
   reach(a,k,target,pole,thigh,shin)
   q.copy(a.quaternion).multiply(k.quaternion).invert()
   foot.rotation.set(.62*swing*amount+.53*air,s*.125,0)
   foot.quaternion.premultiply(q)
  }
  for(const {b,el,wrist,flex,s} of arms){
   // Counter-swing the arm opposite the advancing foot, with the
   // shoulder leading the wrist by a small part of the stride.
   const lead=s===hand,cycle=-cos(stride-.19)*s*stridePose
   const reachOut=lead?coil*.5+cut*.84-follow*.81:-coil*.21+.29*cut
   b.position.y=.486+.016*s*sin(stride)*walk+.035*warn
   b.position.z=-.012+.035*s*cos(stride)*walk+.074*(lead?lunge:0)
   b.rotation.set(.087+.122*s*rest-pitch*.81+.76*cycle*walk-.09*feral-.2*depth-reachOut-.71*air+.28*s*shock-.85*chanting-.088*widow,
    s*(-.25+.21*walk*cycle)-(lead?hand*.49*cut:0),
    s*(.205+.026*breath+.26*depth+.68*air+.42*warn+shock*.23+1.16*chanting+.06*elder+(lead?.98*coil-1.45*cut:.16*coil)))
   el.rotation.set(-.31-.11*rest*(1-s)-.47*walk-.086*sin(t*.55+s)+.34*cycle*walk-.55*warn-.128*widow-.65*chanting+(lead?-.37*coil+.62*cut:0),s*.07,-s*(.127+.22*attack))
   if(climb>.01){
    // Diagonal hand/foot pairs move together on walls and ceilings.
    const u=(phase+(s<0?.5:0))%1,z=(.25-u+ease(u,.5,1))*1.06
    const h=u>.5?.14*sin((u-.5)*2*PI):0
    fromB.copy(b.quaternion);fromEl.copy(el.quaternion)
    target.set(.405*s,.212+h*walk,.755+z*walk)
    target.sub(torso.position).applyQuaternion(inv.copy(torso.quaternion).invert())
    pole.set(s,0,-.21)
    reach(b,el,target,pole,.349,.322)
    b.quaternion.slerp(fromB,1-climb);el.quaternion.slerp(fromEl,1-climb)
   }
   wrist.rotation.set(.14+.22*cycle*walk-.49*attack+.41*climb,-s*(.94-.74*attack-.62*chanting-.81*climb+.09*sin(t*.66+s)),s*.057)
   const curl=clamp(.44+.12*sin(.64*t+s)+.23*walk-.359*attack-.32*climb-.23*chanting+.19*shock,0,1)
   for(const o of flex)o.morphTargetInfluences[0]=curl
  }
 }
 return {pose,react,resetMotion,savePose,blendFromPose,collapse}
}
const pow01=(x,p)=>Math.pow(clamp(x,0,1),p)
