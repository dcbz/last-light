// The host owns hit tests and room state. Telegraphs, rigs and sounds run on
// both seats. Marks describe the locked aim, never the hunter's live position.
import {group,V} from './scene.js'
import {sector,floorY} from './descent.js'
import {halfWire} from './descent-bestiary.js'
import {shotCue} from './weapon-audio.js'
import {apparition} from './descent-apparitions.js'

const hunt=0,wind=1,strike=2,recover=3,flee=4,ritual=5
const specs={
 penitent:['Penitent',90,1.05,3.2,2.5,1.19,'bell','Gunfire draws the blind monk'],
 seamstress:['Seamstress',69,1.21,2.3,1.56,1.08,'unsheathe','Cut or shoot either silver spindle'],
 leech:['Leech',47,.42,3.6,1.49,.89,'siphon','Watch the shadow · dodge the drop'],
 mimic:['Mimic',76,.52,3.65,1.92,.64,'shriek','Back away from the jaws'],
 hollow:['Hollow',116,1.12,2.36,2.76,1.28,'unsheathe','Flank the armour or bait a swing'],
 double:['Doppelgänger',98,.94,3.21,.73,1.16,'rack','The impostor has no blue outline'],
 widow:['Widow',96,.49,4.37,2.16,1.06,'shadowTell','Watch the ceiling · dodge the dive'],
 procession:['Procession',110,1.05,1.76,2.54,1.55,'bell','Break the relic or strike the rear cantor'],
 cathedral:['Living Cathedral',190,1.71,0,1.36,1.79,'stormCall','Escape the red aisle'],
 huntsman:['Huntsman',115,.94,3.26,.78,1.04,'rack','Dodge the shot · destroy the jaw trap']
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const ground=a=>floorY(a.x,a.z)
const q=x=>Math.round(x*1000)/1000
const {min,max,sin,cos,abs}=Math

export function intruder(options,state,targets,team,r,index){
 const {scene,hero,open,hunters,navigate,damage,sound,burst,huntlink}=options
 const replica=!!huntlink?.replica,id=r.specialist,g=group(scene),p=g.position
 const [kind,hp,height,speed,radius,span,cue,hint]=specs[id]
 const blind=id==='penitent',stitch=id==='seamstress',leech=id==='leech',widow=id==='widow',fly=leech||widow
 const mimic=id==='mimic',hollow=id==='hollow',choir=id==='procession',church=id==='cathedral'
 const hunter=id==='huntsman',copy=id==='double',armed=hunter||copy
 const mark=new V(),trap=new V(),goal=new V(),previous=new V(),remote=new V(),centre=new V(r.x,r.y,r.z)
 const width=church?.86:fly||mimic?.56:hollow?.48:.36
 const e={id,kind,g,r,specialist:true,sentry:true,mark,trap,height,radius,span,hint,
  bounds:[width,height,width],cut,disarm}
 const animate=apparition(options,e,targets)
 targets.push(e)
 let delay,age,death,flinch,wake,spent,armedFor,tether,toll,healthUsed,turn,step
 function reset(){
  Object.assign(e,{hp:0,maxHp:Math.round(hp*(1+.22*state.level)*(state.seats===2?1.36:1)),stun:0,wet:0,
   hint,lift:fly?6.4:0,mode:hunt,time:0,gun:hunter?0:5,ammo:armed?6:0,growth:0,line:0,snared:0,
   guard:+choir,disguised:mimic,routeCell:-1})
  delay=fly?1.3:.87
  age=death=flinch=wake=spent=armedFor=tether=toll=turn=step=0
  healthUsed=false
  p.copy(centre);mark.copy(centre);trap.copy(centre);pose(0)
 }
 function enter(){
  const seats=team()
  let best=-Infinity
  for(let j=0;j<64;j++){
   const a=j*2.4,d=church?.078*j:1.58+.069*j,x=r.x+sin(a)*d,z=r.z+cos(a)*d
   if(!open(x,z,width+.08))continue
   // Keep the rose window clear of the overhead walkway.
   if(church&&r.spans.some(s=>abs(z-r.z-s.v)<s.width/2+.86))continue
   goal.set(x,floorY(x,z)+height,z)
   const range=min(...seats.map(h=>gap(h,goal)))
   const value=min(5.3,range)-d*(church?1.12:.26)+(seats.some(h=>hunters.visible(goal,h))?2:0)
   if(value>best){best=value;p.copy(goal)}
  }
  const a=seats.find(h=>sector(h.x,h.z)===r.i)||hero
  g.rotation.y=face(p,a);e.hp=e.maxHp
  if(copy)e.gun=seats.find(h=>h!==hero)?.gun??options.gun?.()??0
  if(mimic)mark.copy(p).setY(ground(p))
  pose(0)
 }
 function pose(dt){
  const floor=ground(p)
  p.y=floor+height+e.lift
  e.radius=armed?(e.gun===5?2.08:e.gun===2?1.15:radius):radius
  e.casting=e.mode===wind||e.mode===strike
  e.exposed=hollow&&(e.mode===strike||e.mode===recover)
  e.disguised=mimic&&!e.growth
  e.alert=blind||choir&&e.guard||hollow||e.line||armed||fly||e.mode===ritual
  e.hint=e.snared?'Snared · keep firing':e.mode===ritual?'Interrupt the Huntsman’s healing':e.exposed?'Strike the exposed heart':
   armed&&e.gun===5?'Dodge the cane sword':armed&&e.gun===2?'Shotgun · break line of sight':
   choir&&!e.guard?'The shield is broken':hint
  if(leech){
   e.bounds[0]=e.bounds[2]=width*(1+e.growth*.61)
   e.bounds[1]=height*(1+e.growth*.61)
  }
  animate(dt,floor,step,flinch,death)
 }
 function set(mode){
  e.mode=mode;e.time=0
  if(mode===wind)sound(armed&&e.gun===5?'unsheathe':cue,p)
  if(mode===ritual)sound('siphon',p)
  if(mode===strike){
   sound(armed&&e.gun!==5?shotCue(e.gun):leech?'drain':church?'thunderclap':'guillotine',p)
   burst(mark,church?4:2,14,2)
  }
 }
 function change(n){
  if(n<e.hp){
   flinch=1;burst(p,n?1:3,n?7:25,n?1.4:3.5);sound(n?'flesh':'shriek',p)
   if(!n){death=1;e.line=e.guard=e.snared=0}
  }
  e.hp=n
 }
 function recoverFor(seconds){
  set(recover);delay=seconds
 }
 function cut(){
  if(replica||!e.hp||!e.line)return
  e.line=0;burst(trap,2,14,2);sound('glass',trap);pose(0)
 }
 function disarm(){
  if(replica||!e.hp||!e.guard)return
  e.guard=0;sound('glass',p);burst(p,4,30,3);recoverFor(1.7);e.hit(35)
 }
 function hear(at,reach){
  if(blind&&e.hp&&!replica&&reach>7&&gap(at,p)<=reach&&sector(at.x,at.z)===r.i){
   wake=5;goal.copy(at)
  }
 }
 e.hit=(amount,dir)=>{
  if(replica||!e.hp)return false
  const front=dir&&dir.x*sin(g.rotation.y)+dir.z*cos(g.rotation.y)<-.2
  if(hollow&&front&&!e.exposed){amount*=.13;sound('impact',p);burst(p,2,7,1)}
  if(blind){wake=3;goal.copy(p);if(dir)goal.addScaledVector(dir,-1.6)}
  if(mimic)e.growth=1
  if(e.mode===ritual)recoverFor(1.2)
  change(max(0,e.hp-amount));pose(0)
  return !e.hp
 }
 function harm(a,n){
  const power=n+state.level*2
  return a===hero?damage(e,power):huntlink.hit(power,e)
 }
 function move(to,v,dt){
  previous.copy(p)
  if(fly&&e.lift>1)p.lerp(to,min(1,dt*v/max(.001,gap(p,to))))
  else navigate(p,to,dt*v,e)
  if(sector(p.x,p.z)!==r.i)p.copy(previous)
  step=min(1,gap(p,previous)/max(.001,v*dt))
  if(step>.03)g.rotation.y=face(previous,p)
 }
 function deploy(at){
  const axis=abs(p.x-at.x)>abs(p.z-at.z)?2:1
  trap.copy(at).lerp(p,hunter?0:.36)
  const dx=axis===1?1:0,dz=1-dx
  // Test from the centre out. Shorten both sides together where a
  // balustrade or change in grade would bury one of the spindles.
  let line=axis
  if(stitch){
   for(let k=0;k<=8;k++){
    if([-1,1].every(s=>{
     const x=trap.x+dx*s*k*.26,z=trap.z+dz*s*k*.26
     return open(x,z,.16)&&sector(x,z)===r.i&&abs(floorY(x,z)-ground(trap))<.39
    }))continue
    if(k<5){spent=2.7;return}
    line+=2*(9-k);break
   }
  }
  trap.y=ground(trap);e.line=line;armedFor=0;sound('latch',trap)
 }
 function traps(dt,seats){
  if(tether>0){tether-=dt;if(tether<=0)e.snared=0}
  if(!e.line)return
  armedFor+=dt
  if(armedFor>9){cut();return}
  if(armedFor<.78)return
  for(const a of seats){
   const dx=abs(a.x-trap.x),dz=abs(a.z-trap.z)
   const end=halfWire(e.line)+.09
   if(hunter?gap(a,trap)>.64:dx>(e.line%2?end:.31)||dz>(e.line%2?.31:end))continue
   e.snared|=a===hero?1:2;tether=.84;harm(a,hunter?9:4)
  }
  if(e.snared)cut()
 }
 function attack(seats){
  for(const a of seats){
   const d=gap(a,p),visible=hunters.visible(p,a)
   if(church){
    if(abs(turn%2?a.x-mark.x:a.z-mark.z)<radius)harm(a,22)
   }else if(armed&&e.gun!==5){
    if(visible&&gap(a,mark)<(e.gun===2?1.15:radius))harm(a,e.gun===2?19:12)
   }else if(d<e.radius&&visible){
    const dealt=harm(a,leech?9:hollow?23:blind?20:14)
    if(leech&&dealt!==0){
     e.growth=min(1,e.growth+.55);e.hp=min(e.maxHp,e.hp+12)
    }
   }
  }
  if(stitch&&!e.line)deploy(mark)
  if(armed&&e.gun!==5)e.ammo--
  if(hunter&&e.ammo>0&&!e.line)deploy(p)
 }
 function think(dt,seats){
  const a=seats.sort((a,b)=>gap(a,p)-gap(b,p))[0],d=gap(a,p)
  delay-=dt;age+=dt;wake-=dt;spent-=dt;toll-=dt
  traps(dt,seats)
  if(e.mode===ritual){
   if(e.time>=1.65){e.hp=min(e.maxHp,e.hp+39);recoverFor(.65)}
   return
  }
  if(e.mode===wind){
   if(e.time>=span)set(strike)
   return
  }
  if(e.mode===strike){
   if(fly){e.lift=max(0,e.lift-dt*24);p.y=ground(p)+height+e.lift}
   if(e.time>=.33){
    attack(seats)
    if(leech&&e.growth){
     goal.copy(p);goal.x+=p.x>=r.x?-4:4;goal.z+=p.z>=r.z?-4:4;set(flee)
    }else recoverFor(hollow?1.72:fly?1.38:.91)
   }
   return
  }
  if(e.mode===flee){
   if(e.time<1.75)move(goal,speed,dt)
   else recoverFor(.41)
   return
  }
  if(e.mode===recover){
   if(delay<=0){
    if(armed){
     const next=e.ammo?(hunter&&e.ammo<=3?2:e.gun):5
     if(next!==e.gun){e.gun=next;sound(next===5?'unsheathe':'rack',p)}
    }
    set(hunt);delay=armed?1.12:church?1.23:.42
   }
   return
  }
  if(hunter&&!healthUsed&&e.hp<e.maxHp*.42){
   healthUsed=true;set(ritual);return
  }
  if(blind){
   if(toll<0){toll=2.4;sound('bellDrag',p)}
   if(wake<=0&&d>1.42)return
   if(d>radius-.14){if(gap(goal,p)>.31)move(goal,speed,dt);return}
  }
  if(choir&&e.guard&&toll<=0){toll=4.35;sound('choir',p)}
  if(mimic&&e.disguised){
   if(d>2.28&&age<14)return
   e.growth=1
  }
  if(fly){
   if(toll<=0){toll=1.85;sound(widow?'wings':'drip',p)}
   // Follow the underside of a gallery when the hunter takes shelter.
   const span=r.spans.find(s=>abs(p.x-r.x-s.u)<(s.across?s.width:s.length)/2+.51&&
    abs(p.z-r.z-s.v)<(s.across?s.length:s.width)/2+.51)
   const clearance=max(1.37,r.y+(span?span.low-1.36:6.74)-ground(p))
   e.lift+=max(-dt*6.7,min(dt*4.4,clearance-e.lift))
   if(d>.32)move(a,speed,dt)
   if(delay>0||d>.82||abs(e.lift-clearance)>.23||!open(p.x,p.z,.26))return
  }
  const shooting=armed&&e.gun!==5
  const range=shooting?10:stitch&&!e.line&&spent<=0?6:e.radius-.12
  if(church||fly||d<=range&&hunters.visible(p,a)){
   if(!church)g.rotation.y=face(p,a)
   if(delay<=0){
    mark.copy(shooting||stitch&&!e.line||church?a:p);mark.y=ground(mark)
    if(church)e.growth=++turn%2
    set(wind);return
   }
   if(shooting&&d>2){
    const side=e.ammo%2?1:-1
    goal.set(p.x+side*cos(g.rotation.y)*2,p.y,p.z-side*sin(g.rotation.y)*2)
    move(goal,speed*.76,dt);g.rotation.y=face(p,a)
   }
  }else move(a,speed,dt)
 }
 function tick(dt){
  if(!e.hp&&!death)return
  step=0;death=max(0,death-dt);flinch=max(0,flinch-5*dt);e.wet=max(0,e.wet-dt)
  if(!e.hp)e.lift=max(0,e.lift-dt*13)
  else if(replica){
   step=min(1,gap(p,remote)*6);p.lerp(remote,1-Math.exp(-dt*28));e.time+=dt
   if(fly&&e.mode===strike)e.lift=max(0,e.lift-dt*24)
  }else{
   const seats=team().filter(h=>!h.down&&sector(h.x,h.z)===r.i)
   if(seats.length){
    e.time=min(6,e.time+dt);think(dt,seats)
   }else e.snared=0
  }
  pose(dt)
 }
 function snapshot(){
  return [index,max(.001,q(e.hp)),q(p.x),q(p.z),q(g.rotation.y),e.mode,q(e.time),q(mark.x),q(mark.z),
   e.ammo,q(e.lift),e.gun,q(e.growth),q(trap.x),q(trap.z),e.line,e.snared,e.guard]
 }
 function mirror(row){
  if(!row){if(e.hp){change(0);pose(0)}return}
  const [,n,x,z,yaw,mode,time,u,v,ammo,lift,gun,growth,tx,tz,line,snared,guard]=row
  remote.set(x,p.y,z)
  if(!e.hp||gap(p,remote)>2)p.copy(remote)
  g.rotation.y=yaw;mark.set(u,floorY(u,v),v);trap.set(tx,floorY(tx,tz),tz)
  if(e.line&&!line)sound('glass',trap)
  if(!e.line&&line)sound('latch',trap)
  if(e.hp&&armed&&gun!==e.gun)sound(gun===5?'unsheathe':'rack',p)
  if(e.guard&&!guard)sound('glass',p)
  Object.assign(e,{ammo,lift,gun,growth,line,snared,guard})
  if(mode!==e.mode)set(mode)
  e.time=time;change(n);pose(0)
 }
 function shove(at,reach){
  if(replica||!e.hp||church||hollow||p.distanceTo(at)>reach||!hunters.visible(p,at))return
  if(mimic)e.growth=1
  flinch=1;recoverFor(1.14)
 }
 function splash(at){
  if(replica||!e.hp)return
  if(e.line&&gap(at,trap)<3.2)cut()
  if(at.distanceTo(p)>3.2||!hunters.visible(at,p))return
  e.wet=2;recoverFor(1.29);e.hit(55)
 }
 function protect(foe){
  if(!e.guard||!e.hp||gap(foe.g.position,p)>4.3||sector(foe.g.position.x,foe.g.position.z)!==r.i)return false
  burst(foe.g.position,4,5,1);sound('impact',p);return true
 }
 return {e,reset,enter,tick,snapshot,mirror,shove,splash,hear,protect:choir?protect:null,fell(){}}
}
