import * as T from './three.js'
import {attacks,flightProgress} from './coven-attacks.js'
import {staggerPose,staggerFoot,staggerArms} from './stagger.js'
import {floorY} from './layout.js'
import {V,PI} from './scene.js'
import {sampleRun,sampleStrike,contact as damageBeat} from './choreography.js'
const {sin,cos,abs,min,max}=Math
const {clamp,smoothstep:ease,lerp:mix}=T.MathUtils
const down=new V(0,-1,0)
const axis=new V(),bend=new V(),bone=new V(),inv=new T.Quaternion(),q=new T.Quaternion()

// The target, socket and pole vector are all in the same local space.
// Bend the knee towards the toes, or the elbow away from the rib cage.
export function reach(thigh,shin,target,pole,l1,l2){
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
 const beast=feral&&id!==7
 const cadence=beast?2.38:feral?2.13:elder?1.96:2.06
 const runLimb=[new Float32Array(6),new Float32Array(6)]
 let stalk=0,shield=0,carve=0,surge=0
 const track=new Float32Array(8),aimHand=new T.Quaternion(),palm=new T.Euler(0,0,0,'YXZ')
 const previousForward=new V(),footPosition=new V()
 let turnLag=0,scan=0,quiet=0,alert=0,beat=0,breathing=0,gait=0,grip=0
 for(const l of legs){
  l.ankle=new V()
  l.plant=new V();l.planted=false;l.yaw=0
  l.anchor=new V();l.anchored=false;l.pivot=0
 }
 const standingHip=legs[0].thigh+legs[0].shin+.076
 const fromB=new T.Quaternion(),fromEl=new T.Quaternion()
 const old=new V(),velocity=new V(),heading=new V(0,0,1),target=new V(),pole=new V(),delta=new V()
 let travelSpeed=0,phase=0,velocityBlend=0,landing=0,impact=0,impulse=0,side=1,headHit=false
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
  face.sight.z=1-ease(f,0,.38);face.sight.w=face.sight.z
  for(const eye of face.eyesFX)eye.material.opacity=.42*(1-ease(f,0,.4))
  shadow.material.opacity=.9*(1-drop)
  ash.value=g.position.y-.27+2.29*ease(f,.08,1)
 }
 function resetMotion(){
  ash.value=-100;ash.clear();shadow.material.opacity=.91
  face.sight.set(0,0,1,.72);face.expression(0,0)
  for(const eye of face.eyesFX)eye.material.opacity=.11
  old.copy(g.position);heading.set(0,0,1)
  travelSpeed=0;phase=id%2*.5;finishing=0;velocityBlend=landing=impact=slash=weight=climb=clothLag=latency=0
  hand=id%2?1:-1;lastState=''
  quiet=0
  for(const leg of legs){leg.planted=leg.anchored=false;leg.pivot=0}
  previousForward.set(0,0,1).applyQuaternion(g.quaternion)
  stalk=shield=carve=surge=0;turnLag=scan=alert=beat=gait=grip=0;breathing=id*1.78;track.fill(0)
 }
 function react(point,part,power){
  if(point){
   delta.subVectors(point,g.position).applyQuaternion(inv.copy(g.quaternion).invert())
   side=delta.x<0?-1:1
  }else side*=-1
  headHit=part==='head';impulse=power;impact=.31
 }
 function placeHand({b,el,wrist},pin){
  fromB.copy(b.quaternion);fromEl.copy(el.quaternion)
  target.sub(torso.position).applyQuaternion(inv.copy(torso.quaternion).invert())
  pole.applyQuaternion(inv)
  reach(b,el,target,pole,-el.position.y,-wrist.position.y)
  // Keep the palm facing along the arc regardless of elbow bend.
  q.copy(torso.quaternion).multiply(b.quaternion).multiply(el.quaternion).invert()
  aimHand.setFromEuler(palm).premultiply(q)
  wrist.quaternion.slerp(aimHand,pin)
  b.quaternion.slerp(fromB,1-pin);el.quaternion.slerp(fromEl,1-pin)
 }
 // Lock the free claw to a point on the hunter's moving sleeve during
 // the struggle. Use actor space so this works from any approach angle.
 function resist(sleeve,weight,grasp){
  const arm=arms[0]
  target.copy(sleeve).applyQuaternion(inv.copy(g.quaternion).invert())
  target.x-=.126;target.y+=.134
  pole.set(-1,-.36,-.19)
  palm.set(1.48,0,1.44,'XYZ')
  placeHand(arm,weight)
  for(const o of arm.flex)o.morphTargetInfluences[0]=mix(o.morphTargetInfluences[0],.075+.61*grasp,weight)
 }
 function pose(t,pace,attack,stun,low=0,air=0,warn=0,look=0,dt=0){
  const e=this,state=e.state
  const airborne=['jump','dive','drop','swarm','findLanding'].includes(state)
  const onWall=state==='wall'||state==='ceiling'||state==='warn'
  const change=state!==lastState,falling=state==='down'
  const stagger=e.stagger&&!falling&&!airborne&&!e.anchor?staggerPose(e):null
  const blend=1-Math.exp(-dt*14)
  let strideLength=1.24
  e.footfall=0
  if(dt){
   velocity.subVectors(g.position,old).applyQuaternion(inv.copy(g.quaternion).invert())
   const travel=velocity.setY(0).length()
   const step=stagger||airborne||state==='pounce'||falling||travel>.42?0:travel
   if(step>.0001){
    velocity.normalize()
    // A reversal must change the stepping direction even when the two
    // unit vectors are precisely opposite (backing away from a swipe).
    if(velocity.dot(heading)<-.92)heading.copy(velocity)
    else heading.lerp(velocity,1-Math.exp(-dt*16)).normalize()
   }
   // A walking pace has a shorter stride. A sideways dodge leads with
   // the outside foot rather than crossing both knees through each other.
   travelSpeed=mix(travelSpeed,step/dt,blend)
   const hunting=state==='stalk'||state==='search'
   stalk=mix(stalk,+hunting,1-Math.exp(-dt*7))
   gait=mix(gait,ease(travelSpeed,1.67,2.98),blend)
   surge=mix(surge,clamp(step/(dt*3.8)-velocityBlend,-1,1),blend)
   shield=mix(shield,ease(e.fear||0,0,.31),1-Math.exp(-dt*22))
   carve=mix(carve,heading.x*velocityBlend,1-Math.exp(-dt*10))
   strideLength=onWall?1.06:mix(.76+.65*ease(travelSpeed,.08,1.62),cadence,gait)*(1-.26*abs(heading.x))
   const before=phase
   phase=(phase+step/strideLength)%1
   if(!onWall&&step>dt*.58&&Math.floor(before*2)!==Math.floor(phase*2))e.footfall=phase<.5?-1:1
   previousForward.applyQuaternion(inv)
   const turn=clamp(Math.atan2(-previousForward.x,previousForward.z),-.22,.22)
   turnLag=mix(turnLag,onWall||airborne?0:clamp(turn/dt,-4,4),1-Math.exp(-dt*9))
   previousForward.set(0,0,1).applyQuaternion(g.quaternion)
   breathing+=dt*(2.4+.12*(id%3)+1.35*velocityBlend)
   const waiting=state==='idle'||state==='withdraw'||state==='search'||state==='recover'||state==='stalk'&&e.hidden||onWall&&!warn
   quiet=mix(quiet,waiting&&!stun&&!shield?1:0,1-Math.exp(-dt*8))
   scan=mix(scan,+(state==='idle'||state==='search')*(1-ease(low,.6,.98)),blend)
   alert=mix(alert,+(state==='stalk'||state==='search'),blend)
   grip=mix(grip,e.chant>0?1:0,1-Math.exp(-dt*7))
   velocityBlend=mix(velocityBlend,clamp(step/(dt*2.75),0,1),blend)
   if(change&&state==='recover'&&['jump','dive','drop'].includes(lastState))landing=.45
   if(change&&state==='strike'){hand*=-1;e.swipeHand=hand;beat++;finishing=0}
   if(change&&lastState==='strike'&&state==='recover')finishing=.35
   finishing=max(0,finishing-dt)
   impact=max(0,impact-dt);landing=max(0,landing-dt)
   climb=mix(climb,+onWall,blend);weight=mix(weight,low,blend)
   clothLag=mix(clothLag,clamp(velocityBlend+air*.85,0,1),1-Math.exp(-dt*5))
   latency=mix(latency,look,1-Math.exp(-dt*11))
   lastState=state
  }else{stalk=travelSpeed=quiet=scan=alert=shield=carve=surge=gait=0;weight=low;climb=0;velocityBlend=0;finishing=slash=landing=impact=0}
  old.copy(g.position)
  const stride=phase*2*PI,walk=clamp(max(pace*.75,velocityBlend),0,1)*(1-(stagger?.weight||0))
  const run=gait*walk*(1-climb)*(1-air)*(1-shield)*(1-.77*abs(carve))
  // Ground travel drives the walk, including slow patrols between stops.
  const walking=ease(travelSpeed,.035,.61)*(1-gait)*(1-climb)*(1-air)*(1-ease(weight,.59,.94))*(1-shield)
  // Alertness can change the lean and arm swing, never the step cycle.
  const prowl=stalk*walking
  const drive=run*(1-ease(weight,.53,.89))
  const evade=-(e.glareSide||-1)*shield
  const front=cos(stride-.31),support=sin(stride+.19)
  const impactWave=cos(2*stride-1.46)
  e.push=1-.073*drive*sin(2*stride+.31)
  sampleRun(runLimb[0],phase)
  sampleRun(runLimb[1],(phase+.5)%1)
  const flight=airborne&&e.duration?clamp(1-e.clock/e.duration,0,1):0
  const plunge=state==='dive'?ease(flight,.03,.38)*(1-ease(flight,.73,1)):0
  const vault=state==='jump'?sin(PI*flight):0
  const spring=state==='warn'?ease(1-e.clock/e.duration,.34,.98):state==='dive'?1-ease(flight,0,.16):0
  const brace=ease(landing,0,.31)*(1-ease(landing,.36,.46))
  const crouch=clamp(weight+brace*.44,0,1)
  const groundMotion=stagger||falling||onWall||airborne?0:(1-brace)*(1-warn)*(1-stun)
  const moving=groundMotion*min(1,walking+drive)
  const breathPhase=dt?breathing:.79*t+id*1.22
  const breath=sin(breathPhase)+.23*sin(breathPhase*1.91+.54)
  // A deliberate glance leads the body. Let an occupied hand or an
  // interesting sound take priority over incidental eye-line changes.
  const idle=quiet*(1-walking)*(1-walk)*(1-warn)*(1-air)
  const inspect=(e.inspect||0)*quiet,prayer=(e.prayer||0)*quiet
  const listen=(e.listen||0)*quiet,scent=(e.scent||0)*quiet
  const busy=max(inspect,prayer,listen,scent)
  const free=idle*(1-busy)
  const shift=Math.tanh(2.24*sin(.53*breathing+.8*id))*free
  const lift=free*max(0,cos(.84*breathing+id))**4
  const curlSide=id%2?-1:1
  const glance=clamp((e.glance||0)+scan*(1-busy)*(1-.74*moving)*(.31*Math.tanh(2.9*sin(.84*breathing))+.112*sin(1.8*breathing))+
   .24*curlSide*inspect+.15*shift+.18*climb*idle*sin(.71*breathing),-1.12,1.12)
  const recoil=impact?impulse*sin(PI*pow01(1-impact/.31,.58)):0
  const searing=e.scorchTime>0&&!falling?sin(PI*e.scorchTime/.33):0
  const shock=stun*.26+recoil
  const wind=state==='strike'?clamp(1-e.clock/e.duration,0,1):0
  const striking=state==='strike'||finishing>0
  const time=finishing?1+.5*(1-finishing/.35):wind
  const extension=min(1,(e.reachLimit??1.25)/1.25)
  const underhand=beat%2===0
  if(striking)sampleStrike(track,time,underhand)
  else track.fill(0)
  const coil=ease(time,0,.32)*(1-ease(time,.97,1.5))
  const contact=ease(time,.37,damageBeat)*(1-ease(time,damageBeat,.87))
  slash=track[4]
  const cast=e.cast?.kind===state?e.cast:null
  const beatTime=cast?cast.elapsed-cast.wind:0
  const gather=cast?ease(cast.elapsed,0,cast.wind*.6)*ease(e.clock,0,.35):0
  const release=cast?ease(beatTime,-.19,.09):0
  const maul=state==='maul'&&cast,pounce=state==='pounce'&&cast
  const first=maul?ease(beatTime,-.13,.13):0,second=maul?ease(beatTime-attacks.maul.follow,-.13,.13):0
  const leap=pounce?sin(PI*flightProgress(beatTime)):0
  const land=pounce?ease(beatTime,-.11,.045)*(1-ease(beatTime,.045,.4)):0
  // Lead with the shoulder, then let the heavy rib cage catch up. The
  // head stays aimed forward as the spine rolls under alternating loads.
  const wild=beast&&!falling?(1-climb)*(1-air)*(1-shield)*(1-(stagger?.weight||0))*(1-.86*searing):0
  const bound=wild*drive*(1-coil)*(1-gather)
  const scenting=wild*free*max(0,cos(.73*breathing+id))**8
  const heave=sin(2*stride-1.04)
  const haunch=wild*(.094+.039*prowl+.037*breath*idle+.04*scenting)+bound*(.057+.044*heave)
    +(pounce?gather*(.215-.245*leap+.096*land):0)
  const arch=wild*(.299+.046*breath*(1-walking)+.066*prowl-.145*scenting-.137*coil)+bound*(.188+.064*heave)
    +(pounce?gather*(.34+.26*leap+.14*land):0)
  const roar=state==='dive'?1:warn*(.52+.47*spring)
  const stridePose=elder?.38:feral?.93:widow?.64:.71
  const rest=(1-walk)*(1-climb)*(1-air)*(1-coil)*(1-crouch)
  const lateral=heading.x*walk
  // Shift over the planted leg. Compress after contact and rise in
  // flight. The shoulders and head absorb part of the vertical travel.
  const sway=-.011*walking*sin(stride-.19)+.047*shift+.051*listen*curlSide-.027*inspect*curlSide-support*(.023*walk+.018*drive)+.011*breath+.016*rest+.044*lateral+.031*hand*slash
  const hip=-haunch-(stagger?.bend||0)+walking*(-.017-.008*cos(2*stride-.65))+.017*idle*breath-.034*abs(shift)-.036*listen-.022*lift+mix(standingHip,.58,crouch)-.082*walk+(.044-.028*walking)*walk*sin(stride)**2+drive*(.012-.028*impactWave+.013*cos(2*stride))+.005*breath-.082*air-.052*coil-.079*climb-.064*spring-.088*brace-.064*shield
  const chanting=id===7?grip:0
  const pitch=arch+.11*listen+.114*scent+.042*idle*breath-.093*prayer+.076*inspect+.027+.076*feral-.037*elder+.57*crouch+.033*prowl+(.109+.135*feral)*walk*stridePose+.29*air+.57*climb+.13*spring-.27*shock+track[6]-.105*chanting+.29*brace+.12*plunge+drive*(.061+.018*cos(stride*2-1.94))+.16*surge-.24*shield
  torso.position.set(sway+side*recoil*.048,hip,.038*idle*breath+.052*listen+.01+track[5]*extension-.095*recoil+.01*breath-.12*spring-.085*shield+.028*drive*sin(stride*2-.35))
  torso.rotation.set(pitch,.113*shift-.21*curlSide*inspect+.074*idle*breath-.019*walking*cos(stride-.38)-(.165-.086*walking)*front*walk+.032*drive*cos(stride+.12)+.34*evade+.23*carve+.032*breath+.082*rest+hand*slash-side*recoil*.21-.057*turnLag+.2*glance+.14*hand*brace,
   -.077*shift-.105*listen*curlSide-(.052-.034*walking)*sin(stride)*walk+.017*drive*sin(stride+.57)+hand*slash*.14+side*recoil*.15+.018*breath-.028*rest-.14*lateral-.1*evade-.022*turnLag-.13*hand*brace,'YXZ')
  head.position.set(.007*breath+.018*listen*curlSide,.752+.007*(1-.77*moving)*breath,.052+.036*prowl+.02*walk+.022*drive+.056*attack+.014*feral+.045*scent+.028*listen)
  head.rotation.set(.096*free*sin(.74*breathing)+.13*inspect-.065*scent+.112*lift-pitch*.89-.74*latency-.24*roar+.038*(1-.86*moving)*sin(t*.64)-.23*chanting+.33*shield-recoil*(headHit?.68:.18),
   -.86*torso.rotation.y+.45*shield+.034*sin(breathing*.56)*(1-walk)+side*recoil*.35+glance+.036*turnLag,
   .28*listen*curlSide+.134*scent-.15*inspect*curlSide-.77*torso.rotation.z+.26*shield+(widow?.14:.055)*(1-.84*moving)*sin(breathing*.79)+side*recoil*.24)
  if(beast){
   const snap=scenting*sin(9*breathing)
   torso.rotation.y+=.162*bound*cos(stride-.52)
   torso.rotation.z+=.084*bound*sin(stride)-.08*wild*idle
   head.position.y-=.064*wild
   head.position.z+=.094*wild+.028*snap
   head.rotation.x+=.046*wild-.11*scenting+.064*snap
   head.rotation.z+=.15*scenting-.054*bound*sin(stride)
   head.rotation.y-=.15*bound*cos(stride-.52)
   e.push+=.205*bound*cos(stride*2-.3)
  }
  if(stagger){
   const {x,z,lead,recoil,force,twist,catch:brace}=stagger
   // First the chest snaps away, then the head follows and the torso
   // folds over bent knees as the trailing foot catches the fall.
   torso.rotation.x+=force*(.64*z*recoil+.45*brace)
   torso.rotation.y+=force*twist
   torso.rotation.z+=force*(-.47*x*recoil+.19*lead*(recoil-brace))
   head.rotation.x+=force*(-.28*recoil+.18*brace)
   head.rotation.y-=force*twist*.54
   head.rotation.z+=lead*force*(.16*recoil-.11*brace)
  }
  // Special moves plant both feet. Rotate from the ribs into the lead
  // shoulder, then drive both IK targets through the release beat.
  if(gather){
   const twist=state==='ambush'?.67-1.38*release:maul?.62-1.34*first+1.48*second:state==='sweep'?.91-1.86*release:0
   const lean=state==='ambush'?-.29+1.03*release:pounce?0:maul?-.14+.33*first-.17*second:state==='rupture'?-.22+.94*release:-.12+.36*release
   torso.rotation.y+=twist*gather;head.rotation.y-=twist*gather*.82
   torso.rotation.x+=lean*gather;head.rotation.x-=lean*gather*.72
  }
  const jaw=clamp(.14*wild+.25*bound+.34*scenting+.83*searing+(stagger?.recoil||0)*.58+(e.speech||0)+.192*lift+.23*scent+.171*prayer+.052+.051*breath+roar*.83+chanting*.63+attack*.91+shock*.42,0,1)
  const snarl=clamp(.29*wild+.26*bound+.08+.19*lift+.36*scent+.074*breath+.93*attack+.92*roar+.35*shock+.38*chanting,0,1)
  face.expression(jaw,snarl)
  // Eyes lead the idle head turn. Strikes interrupt blinking; impacts
  // make the lids pinch shut independently of the jaw animation.
  const blink=pow01(max(0,cos(breathPhase*.58+id+1.16)),184)*(1-attack)*(1-roar)
  const open=clamp(1-blink-.39*shield-.61*shock-.16*snarl,.015,1)
  face.sight.set(clamp(glance*.34-turnLag*.056,-.29,.29),clamp(latency*.18-.09*inspect,-.16,.16),
   open,.67+.25*alert+1.4*attack+1.5*roar+.86*chanting)
  if(face.locks)face.locks.morphTargetInfluences[0]=clamp(.115+.065*breath+.53*clothLag+.34*abs(slash)+.45*shock+.24*attack,0,1)
  for(const eye of face.eyesFX){
   eye.material.opacity=open*clamp(.11+.04*breath+.26*roar+.19*attack+.31*chanting-.17*shield,0,1)
   eye.scale.set(.048+.13*roar+.025*attack,.026+.05*roar,1)
  }
  const {cloth,mantle}=train
  cloth.rotation.set(-pitch*.96+.235*clothLag,.08*sin(breathing*.76)-.32*torso.rotation.y-.126*turnLag-.19*carve+.079*drive*cos(stride-.71),.115*sin(stride-.8)*walk+.06*breath)
  if(stagger)cloth.rotation.x-=.68*(torso.rotation.x-pitch)
  cloth.scale.y=(feral?.69:1)*(1-.46*crouch-.2*air)
  const gust=.165+.65*clothLag+.115*sin(t*.37+id)
  mantle.morphTargetInfluences[0]=gust*(.5+.5*sin(t*.8))
  mantle.morphTargetInfluences[1]=gust-mantle.morphTargetInfluences[0]
  if(elder)for(const panel of cloth.children)if(panel!==mantle){
   panel.morphTargetInfluences[0]=mantle.morphTargetInfluences[0]
   panel.morphTargetInfluences[1]=mantle.morphTargetInfluences[1]
  }
  // Both legs share one pelvis. Find each ankle first, then raise
  // the hips over the loaded foot before solving either knee.
  // Keep the support leg engaged at rest and throughout speed changes.
  // Weighting this by walk speed used to drop both knees at every stop.
  const upright=(1-wild*(1-walking))*groundMotion*(1-coil)*(1-climb)*(1-air)*(1-shield)*(1-ease(crouch,.04,.6))
  let supportHeight=Infinity
  const bodyYaw=2*Math.atan2(g.quaternion.y,g.quaternion.w)
  for(const leg of legs){
   const {a,s,thigh,shin}=leg
   const u=(phase+(s>0?.5:0))%1
   const keys=runLimb[s>0?1:0]
   const stance=onWall?.5:mix(.59,.35,gait)
   const lift=clamp((u-stance)/(1-stance),0,1)
   const swing=sin(PI*lift),roll=sin(2*PI*lift)
   const swingTime=lift-.029*drive*sin(2*PI*lift)
   const step=(stance*.5-u+ease(swingTime,0,1))*strideLength
   const amount=max(walking,ease(walk,0,.46))
   // A walking foot rolls from heel to toe, then clears the floor
   // early in swing and extends ankle-first for the next heel strike.
   const strideRoll=walking*max(0,heading.z)
   const rollAngle=-.18*(1-ease(u,0,.105))+.39*ease(u,.38,.61)*(1-ease(u,.61,.82))-.18*ease(u,.84,.98)
   const angle=mix(mix(.33*swing+.38*roll,keys[2],drive)*amount,rollAngle,strideRoll)
   const clearance=mix(swing*(.101+.16*gait+.047*roll),max(0,keys[1]),drive)
   const liftHeight=mix(clearance,.068*swing*(1+.24*roll),walking)
   a.position.set(.099*s+torso.position.x,hip+s*(.018*drive-.014*walking)*support,torso.position.z-cos(stride)*s*(walk*.048+.018*walking))
   target.set(s*(.111-.029*walking+.079*crouch+.193*climb+.063*abs(lateral)),.094+amount*liftHeight,
    s*(.088+.13*crouch)*(1-amount)-.17*climb)
   target.addScaledVector(heading,step*amount)
   if(beast){
    target.x+=s*(.085*wild+.05*gather)
    target.z-=.118*bound+.1*wild*(1-amount)
    if(leap)target.lerp(delta.set(s*.29,.34+.125*s,-.53+.21*s),leap)
   }
   if(!onWall){
    target.z+=s*hand*.21*coil
    target.x+=s*.059*coil
    if(abs(lateral)>.19){
     target.z+=s*.104*abs(lateral)*ease(abs(lateral),.19,.47)
     target.x=s*max(.055,target.x*s)
    }
   }
   // Keep a supporting sole fixed in world coordinates through turns,
   // releasing it at toe-off or if the actor is forced out of reach.
   if(amount>.001&&!onWall&&!airborne){
    footPosition.copy(target).applyQuaternion(g.quaternion).add(g.position)
    target.y+=amount*clamp(floorY(footPosition.x,footPosition.z)-g.position.y,-.21,.21)
   }
   let toeYaw=s*.125+.22*lateral
   if(dt&&u<stance&&amount>.39&&!airborne&&!onWall&&!falling&&air<.04&&coil<.1){
    if(!leg.planted){
     leg.plant.copy(target).applyQuaternion(g.quaternion).add(g.position)
     leg.yaw=bodyYaw+toeYaw
    }
    footPosition.subVectors(leg.plant,g.position).applyQuaternion(inv.copy(g.quaternion).invert())
    leg.planted=footPosition.distanceToSquared(target)<.055&&footPosition.x*s>.025
    if(leg.planted){
     target.copy(footPosition)
     // Keep the sole facing its landing direction while the body turns,
     // then unwind the ankle over toe-off. Limit twist on a sudden dodge.
     const turn=leg.yaw-bodyYaw-toeYaw
     toeYaw+=clamp(Math.atan2(sin(turn),cos(turn)),-.49,.49)*(1-ease(u,stance-.13,stance))
    }
   }else leg.planted=false
   // Step around a planted foot when turning to look behind. Hold
   // the other sole until the first one has taken the weight.
   if(dt&&idle>.42&&!onWall&&walk<.19&&travelSpeed<.07&&!falling){
    footPosition.copy(target).applyQuaternion(g.quaternion).add(g.position)
    const other=legs[leg===legs[0]?1:0]
    if(!leg.anchored){leg.anchor.copy(footPosition);leg.anchored=true}
    if(!leg.pivot&&!other.pivot&&leg.anchor.distanceToSquared(footPosition)>.012)leg.pivot=.235
    if(leg.pivot>0){
     leg.pivot=max(0,leg.pivot-dt)
     leg.anchor.lerp(footPosition,min(1,dt/max(.001,leg.pivot)))
    }
    footPosition.subVectors(leg.anchor,g.position).applyQuaternion(inv.copy(g.quaternion).invert())
    footPosition.y=target.y+.084*sin(PI*leg.pivot/.235)
    if(s*footPosition.x>.026)target.copy(footPosition)
    else leg.anchored=false
   }else{leg.anchored=false;leg.pivot=0}
   // The plant tracks the sole. Rotate the ankle about the contact
   // patch so the boot tip never drives through the stone on push-off.
   if(walking>0){
    target.y+=walking*((angle>0?.212:-.088)*sin(angle)-.094*(1-cos(angle)))
    target.z+=strideRoll*.084*sin(angle)
   }
   if(air>0)target.lerp(delta.set(s*.28,.36+s*hand*.147,-.38+.24*s*hand+.37*vault*s*hand),air*(1-brace))
   if(falling)target.lerp(delta.set(.245*s,.122,-.47),low)
   if(stagger){
    leg.planted=leg.anchored=false
    staggerFoot(e,s,delta)
    target.lerp(delta,stagger.weight)
   }
   leg.ankle.copy(target)
   leg.pitch=angle+.53*air*(1-brace)
   leg.toeYaw=toeYaw
   if(upright>0){
    // Leave a little flex at heel strike, yield under load and
    // extend at midstance. The swinging ankle can bend freely.
    const load=ease(u,0,.12)*(1-ease(u,.12,.32))
    const length=thigh+shin-.002-.009*load-.022*drive
    const dx=target.x-a.position.x,dz=target.z-a.position.z
    const height=target.y+Math.sqrt(max(0,length*length-dx*dx-dz*dz))-(a.position.y-hip)
    // Round off the handover between feet to avoid a sudden knee
    // snap as the other heel descends. Stay inside both legs’ reach.
    const softness=.012+.037*min(1,walking+drive)
    const overlap=max(0,1-abs(height-supportHeight)/softness)
    supportHeight=min(supportHeight,height)-.25*softness*overlap*overlap
   }
  }
  const rise=upright*(min(standingHip+.015,supportHeight)-hip)
  torso.position.y+=rise
  // The neck absorbs the short vertical and lateral pulses of walking.
  // Work in actor space so a leaning chest does not tip the correction.
  const steady=moving*(1-coil)*(1-chanting)
  if(steady>0){
   const level=standingHip-.01-.027*drive
   const adjust=clamp(level-torso.position.y,-.043,.043)*.79*steady
   delta.copy(head.position).applyQuaternion(torso.quaternion)
   const offset=clamp(torso.position.x+delta.x,-.052,.052)
   delta.set(-offset*.52*steady,adjust,0).applyQuaternion(inv.copy(torso.quaternion).invert())
   head.position.add(delta)
  }
  for(const leg of legs){
   const {a,k,foot,s,thigh,shin}=leg
   a.position.y+=rise
   pole.set(s*(.145+.34*wild+crouch*.72),0,1)
   reach(a,k,leg.ankle,pole,thigh,shin)
   q.copy(a.quaternion).multiply(k.quaternion).invert()
   foot.rotation.set(leg.pitch,leg.toeYaw,0,'YXZ')
   foot.quaternion.premultiply(q)
  }
  for(const arm of arms){
   const {b,el,wrist,flex,s}=arm
   // Counter-swing the arm opposite the advancing foot, with the
   // shoulder leading the wrist by a small part of the stride.
   const lead=s===hand,cycle=-cos(stride-.19)*s*stridePose
   const reachOut=lead?-.18*coil+.21*contact:.46*coil-.87*contact
   b.position.y=.486+.019*idle*breath+.035*lift*(s===curlSide?1:0)+.026*listen*s*curlSide+.016*s*sin(stride)*walk+.035*warn+.044*coil*(lead?1:-.3)
   b.position.z=-.012+.035*s*cos(stride)*walk+.08*(lead?contact:0)
   b.rotation.set(.087+.122*s*rest-pitch*.81+.83*cycle*walk-.09*feral-.2*crouch-reachOut-.71*air+.28*s*shock-.85*chanting-.088*widow-.2*alert,
    s*(-.25+.21*walk*cycle),
    s*(.205+.026*breath+.26*crouch+.68*air+.42*warn+shock*.23+1.16*chanting+.06*elder+.28*coil+.12*alert))
   el.rotation.set(-.31-.11*rest*(1-s)-.64*walk-.086*sin(breathing*.55+s)+.29*cycle*walk-.55*warn-.128*widow-.65*chanting-.19*alert,s*.07,-s*(.127+.22*attack))
   wrist.rotation.set(.14+.22*cycle*walk-.49*attack+.41*climb,-s*(.94-.74*attack-.62*chanting-.81*climb+.09*sin(breathing*.66+s)),s*.057)
   // Loose wrists, changing shoulder tension and a hand drawn up to
   // listen give a waiting hunter a silhouette distinct from a sprint.
   b.rotation.x+=.13*shift*s-.31*listen-.16*lift
   b.rotation.z+=s*(.098*free*sin(breathing*.73+s)+.14*listen)
   el.rotation.x-=.21*lift+.17*free*(1+sin(.68*breathing+s))+.26*listen
   wrist.rotation.x+=.29*free*sin(breathing*.93+s)+.32*listen
   wrist.rotation.z+=s*.27*shift
   wrist.rotation.y-=s*.39*rest*(1-busy)
   el.rotation.x+=.105*rest*(1-busy)
   // The arm trails the opposite leg. Keep the elbow soft on the
   // backswing and let the forearm and hand follow the shoulder in turn.
   // Blend once so the run and walk cannot both drive a partial stride.
   if(steady>0){
    const arc=s*cos(stride-.23),follow=s*cos(stride-.55)
    const range=(feral?.174:elder?.134:.155)*(1-.38*stalk)
    const keys=runLimb[s>0?1:0]
    const shoulder=mix(.077-range*arc,.38+.46*(keys[3]-.28),gait)
    const elbow=mix(-.31-.05*follow-.08*stalk,-.99+.58*(keys[4]+1.25),gait)
    b.position.z=mix(b.position.z,-.012+.009*arc,steady)
    b.position.y=mix(b.position.y,.486+.004*follow,steady)
    b.rotation.x=mix(b.rotation.x,shoulder-pitch,steady)
    b.rotation.y=mix(b.rotation.y,-s*(.105+.04*follow),steady)
    b.rotation.z=mix(b.rotation.z,s*(.135+.056*gait+.014*follow),steady)
    el.rotation.x=mix(el.rotation.x,elbow,steady)
    el.rotation.z=mix(el.rotation.z,-s*(.076+.048*gait),steady)
    wrist.rotation.x=mix(wrist.rotation.x,.047-.055*s*cos(stride-.86)+.24*keys[5]*gait,steady)
    wrist.rotation.y=mix(wrist.rotation.y,-s*(1.46-.24*gait),steady)
   }
   if(wild){
    // The long forearms hang outside the knees at a walk. At a run
    // the elbows flare and pull back before the wrists whip forward.
    const arc=s*cos(stride-.45),whip=s*cos(stride-.94)
    const weight=wild*(1-.65*coil)*max(0,1-.77*shock)
    b.position.z+=.084*bound*arc
    b.position.y+=.042*bound*whip
    b.rotation.x=mix(b.rotation.x,.28-pitch-.41*arc*walk-.29*whip*drive,weight)
    b.rotation.z=mix(b.rotation.z,s*(.43+.07*breath+.19*walk+.22*arc*drive),weight)
    b.rotation.y=mix(b.rotation.y,-s*(.24+.15*whip),weight)
    el.rotation.x=mix(el.rotation.x,-.88-.21*s*idle+.22*whip*walk-.17*drive,weight)
    el.rotation.z=mix(el.rotation.z,-s*(.21+.085*whip),weight)
    wrist.rotation.set(.37-.32*whip*walk,-s*(.78+.18*arc),s*.153)
   }
   let pin=0
   if(gather){
    pin=gather
    if(pounce){
     target.set(s*(.54+.24*leap-.13*land),.38+.13*s*leap+.72*leap-.032*land,.58+.69*leap+.13*land)
    }else if(maul){
     const cut=s<0?first:second
     const pull=s<0?ease(beatTime,.12,.36):1-ease(beatTime,-.21,.14)
     target.set(s*(.76-1.21*cut+.84*pull*cut),1.84-.91*cut-.59*pull,.24+.98*sin(PI*cut)+.34*cut)
    }else if(state==='ambush'){
     // Draw the claws apart above the hood, then rake diagonally down.
     const cut=ease(beatTime-(s>0?.04:0),-.16,.11)
     target.set(.09+s*(.48-.26*cut)-.49*cut,1.99+s*.15-1.2*cut,.08+1.02*sin(PI*.79*cut))
    }else if(state==='sweep'){
     // Left claw winds back, cuts across the chest and follows through.
     const a=1.52-2.88*release
     if(s<0)target.set(-.83*sin(a),1.64-.55*release,.96*cos(a))
     else target.set(.28+.46*release,1.21+.15*release,.49-.68*release)
    }else if(state==='rupture'){
     target.set(s*(.25+.34*release),2.08-1.43*release,.09+.72*release)
    }else{
     const spread=.27-.13*release+.036*sin(9*beatTime)
     target.set(spread*s,1.48+.13*s*(1-release),.32+.48*release)
    }
    pole.set(s,-.43,-.24)
    // Pronate about the local forearm so the hooks track down into the hit.
    if(pounce||maul)palm.set(pounce?-.52-.72*leap:-1.31,-s*2.83,s*.26,'ZXY')
    else palm.set(state==='rupture'?-2.48+2*release:-1.46,-s*.31,s*.49,'YXZ')
   }else if(shield>.01&&s===e.glareSide&&!striking){
    // Throw the forearm between the eyes and the west windows.
    target.copy(head.position).add(delta.set(-s*.021,-.014,.222))
    target.applyQuaternion(torso.quaternion).add(torso.position)
    pole.set(s,-.46,.03)
    palm.set(-.14,s*.28,-s*1.98,'XYZ');pin=shield
   }else if(lead&&striking){
    pin=ease(time,0,.245)*(1-ease(time,.92,1.5))
    target.set(s*track[1],track[2]-.065*recoil,track[3]*extension-.18*recoil)
    pole.set(s,-.43,-.26)
    palm.set(-1.24+.38*(1-contact),s*track[7],s*(underhand?-.72:.76),'YXZ')
   }else if(brace>0&&lead){
    target.set(s*.41,.219,.63);pole.set(s,0,-.46)
    palm.set(-.52,-s*.32,s*.18,'YXZ');pin=brace
   }else if(plunge>0||vault>0){
    pin=plunge||vault
    target.set(s*(.73-.44*pin),lead?1.36:1.08,lead?1.12:.91)
    pole.set(s,-.24,-.6)
    palm.set(-1.09,-s*.24,s*.32,'YXZ')
   }else if(climb>.01){
    // Diagonal hand/foot pairs move together on walls and ceilings.
    const u=(phase+(s<0?.5:0))%1,z=(.25-u+ease(u,.5,1))*1.06
    const h=u>.5?.14*sin((u-.5)*2*PI):0
    target.set(.405*s+.026*shift,.212+h*walk+.043*lift*(s===curlSide?1:0),.755+z*walk-.14*spring+.086*s*idle*breath)
    pole.set(s,0,-.21)
    palm.set(-.46,-s*.31,s*.19,'YXZ');pin=climb
   }else if(prayer>.005){
    // Gather the hands at the sternum, then lower them as the vigil ends.
    pin=prayer
    target.set(.086*s,.325+.035*breath,.334)
    target.applyQuaternion(torso.quaternion).add(torso.position)
    pole.set(s,-.78,-.14)
    palm.set(-1.82,-.36*s,-.52*s,'YXZ')
   }else if(s===curlSide&&(inspect>.005||scent>.005)){
    const examine=inspect>scent
    pin=max(inspect,scent)
    target.copy(head.position).add(delta.set(s*(examine?.216:.074),examine?-.23+.046*breath:-.143,examine?.428:.245))
    target.applyQuaternion(torso.quaternion).add(torso.position)
    pole.set(s*.66,-1,-.24)
    palm.set(examine?-1.96:-1.46,s*(examine?.63+.35*breath:1.06),s*(examine?.62:1.33),'YXZ')
   }
   if(searing){
    b.rotation.x-=searing*(s===side?1.13:.72)
    b.rotation.z+=s*.86*searing
    el.rotation.x-=1.16*searing
   }
   if(pin>0)placeHand(arm,pin)
   if(stagger)staggerArms(stagger,s,b,el,wrist)
   const curl=clamp(.28*inspect*sin(breathing*2.9+s)+.19*free*sin(breathing*1.24+s)-.21*prayer+.44+.12*sin(.64*t+s)+.23*walk-.359*attack-.32*climb-.22*brace-.12*plunge-.27*shield-.16*drive-.23*chanting+.19*shock,0,1)
   for(const o of flex)o.morphTargetInfluences[0]=curl
  }
  if(leap){
   const rise=.57*leap
   torso.position.y+=rise
   for(const {a} of legs)a.position.y+=rise
  }
  if(searing&&e.repel&&!onWall&&!airborne){
   const hop=.174*searing
   torso.position.y+=hop
   for(const {a} of legs)a.position.y+=hop
  }
  if(stagger&&stagger.time<.072)e.blendFromPose(ease(stagger.time,0,.072))
 }
 return {pose,react,resist,resetMotion,savePose,blendFromPose,collapse}
}
const pow01=(x,p)=>Math.pow(clamp(x,0,1),p)
