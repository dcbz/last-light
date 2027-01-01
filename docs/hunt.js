import {attacks,casting,chooseAttack,beginAttack,advanceAttack,windSound,hitSound,pounceTravel,flightProgress} from './coven-attacks.js'
import {rooms as chambers} from './descent.js'
import {ceilings} from './graveyard.js'
import {ambushes} from './ambush.js'
import {solidBox,hitSolid} from './solids.js'
import {resetPatrol,patrol,faceHeading,gestureWeights} from './patrol.js'
import {annex,floorY,heightAboveFloor,inside,sector,inTorchlight,floors,currentMap} from './layout.js'
import * as T from './three.js'
import {V,rand} from './scene.js'
import {shadowSmoke} from './shadow.js'
import {bats} from './bats.js'
import {contact} from './choreography.js'

const clamp=T.MathUtils.clamp,ground=new V(0,1,0),roof=new V(0,-1,0)
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const tmp=new V(),forward=new V(),side=new V(),basis=new T.Matrix4(),facing=new T.Quaternion()
// Wall and ceiling anchors belong to the main rooms. In the stairwells
// stay on foot, including the bends before the first riser.
const inAnnex=p=>annex(p.x,p.z)
const surface=s=>s==='wall'||s==='ceiling'
const airborne=s=>s==='jump'||s==='dive'||s==='swarm'||s==='drop'
const change=(e,state,time=0)=>{e.state=state;e.clock=e.duration=time;e.prowl='';e.hidden=false}

export function hunt({scene,mobile,enemies,hero,cam,open,moveBy,sun,navigate,colliders,sound,fx,damage,warning,grab=()=>false,ally,hurtAlly,health=()=>100,replica=()=>false}){
 const host=hero,partnerEye=new V(),descent=currentMap()==='descent'
 const combat={hero,ally,visible,damage,health,hurtAlly,sound,warning}
 const tactics=ambushes({enemies,hero,open,sun,visible,colliders,sound})
 const gaze=new V(),line=new T.Ray(),hit=new V()
 const obstacles=[],pillars=[],barriers=[]
 // The capstone's world-build hook calls this after it reshapes the hall:
 // the three views below are the hunters' whole memory of the geometry.
 function rebuild(){
  obstacles.length=0;obstacles.push(...colliders.map(solidBox))
  pillars.length=0;pillars.push(...colliders.filter(c=>!c.kind&&c.h>6||c.kind==='pier'||c.kind==='screen'))
  barriers.length=0;barriers.push(...colliders.filter(c=>!c.raised&&c.h-(c.low??0)>1.7))
  tactics.rebuild?.()
 }
 rebuild()
 function visible(a,b){
  line.origin.copy(a);line.direction.subVectors(b,a)
  const len=line.direction.length()
  line.direction.normalize()
  return !obstacles.some(box=>hitSolid(line,box,hit)&&a.distanceTo(hit)<len-.025)
 }
 function turn(e,normal,dt,target=hero){
  // Local +Y always points away from the surface. Projecting the target
  // into its tangent plane keeps the feet planted, including upside down.
  forward.subVectors(target,e.g.position).projectOnPlane(normal)
  if(forward.lengthSq()<.001)forward.set(0,0,1)
  forward.normalize()
  side.crossVectors(normal,forward).normalize()
  facing.setFromRotationMatrix(basis.makeBasis(side,normal,forward))
  e.g.quaternion.slerp(facing,1-Math.exp(-dt*12))
 }
 function reset(e){
  e.scorchTime=0;e.repel=false
  e.network=null;e.followGuest=false;e.attackPose=0;e.cast=null;e.specialWait=.55+.12*(e.id%4)
  e.speech=e.hush=e.rethink=0;e.ignoreLure=0;e.investigate=false;e.settle=0;e.connected=false;e.lastBeam=null;e.glareSide=-1;e.glance=0
  e.fear=e.fearDelay=e.awayX=e.awayZ=e.drive=0
  e.rising=0;e.landed=false;e.reachLimit=1.25;e.resetMotion()
  e.flock??=e.kind==='Shadow'?shadowSmoke(scene,mobile):bats(scene,mobile)
  e.flock.cloud.visible=false;e.shadow.visible=true
  e.g.quaternion.identity()
  Object.assign(e,{memory:e.g.position.clone(),trailSpeed:new V(),observing:false,heard:0,lost:0,sideStep:0,dodge:0,ambush:0,normal:ground,wet:0,pin:0,anchor:null,down:0,escaped:false,guard:0,side:e.g.position.x<0?-1:e.g.position.x>0?1:Math.random()<.5?-1:1,
   home:sector(e.g.position.x,e.g.position.z),awaken:0,breath:1.1+e.id*.23,to:null,goal:null,cooldown:0,watch:0,stalled:0,chain:0,crouch:0,air:0,pace:0,flinch:false,round:0,
   wait:0})
  change(e,'idle');resetPatrol(e);e.pose(e.anim,0,0,0)
 }
 function release(e){
  e.active=e.investigate=e.hidden=e.flinch=false
  e.awaken=e.heard=e.rest=e.travel=e.blocked=e.sideStep=e.guard=0
  e.settle=4.2
  change(e,'idle')
 }
 function search(e){
  e.hidden=e.investigate=false
  e.flinch=false;e.sideStep=0
  e.sweep=2*Math.atan2(e.g.quaternion.y,e.g.quaternion.w)
  const p=e.g.position
  const crossing=inAnnex(p)||inAnnex(e.memory)
  // Allow time to round the landing and check the last known position.
  const travel=crossing?Math.min(9,(flat(p,e.memory)+4)/(1.52*e.speed)):0
  change(e,'search',Math.max(travel,3.1+.43*(e.id%4)))
 }
 // Commit to a short detour, then re-evaluate from the new angle.
 // Cover is optional. In an open aisle the hunter can still arc wide.
 function prowl(e){
  const cover=tactics.hide(e),goal=cover||tactics.circle(e)
  e.rethink=11+e.id%4
  if(!goal)return false
  // Slower walkers need time to round the end of a screen and
  // brake into cover. A blocked path still trips the stall check.
  const approachTime=cover?Math.max(4.65,7.25/e.speed):3.05
  change(e,'stalk',approachTime)
  e.prowl=cover?'hide':'circle';e.goal=goal;e.stalled=e.watch=e.sideStep=0
  return true
 }
 function flank(e){
  // Seek a pillar that hides the approach, on this hunter's preferred
  // side of the player. Other hunters reserve their own ambush spots.
  let best=-Infinity,goal
  for(const c of pillars){
   if(sector(c.x,c.z)!==sector(hero.x,hero.z))continue
   const d=flat(c,hero)
   if(d<2.5||d>14)continue
   const v=new V(c.x-hero.x,0,c.z-hero.z).normalize()
   const loc=new V(c.x,.98,c.z).addScaledVector(v,1.59)
   loc.y+=floorY(loc.x,loc.z)
   if(!open(loc.x,loc.z,.34)||sun.unsafe(loc.x,loc.z)||visible(hero,loc))continue
   const claimed=enemies.some(f=>f!==e&&f.hp>0&&f.state==='stalk'&&flat(f.goal,loc)<1.9)
   const score=-.68*flat(loc,e.g.position)-.5*Math.abs(d-6)+e.side*v.x*2.2
    -gaze.dot(v)*1.2-(claimed?9:0)+rand(0,1.3)
   if(score>best){goal=loc;best=score}
  }
  if(!goal){change(e,'rush',3);return}
  e.goal=goal;e.hidden=false;e.stalled=0
  change(e,'stalk',rand(3.1,5.5))
 }
 // A failed lunge or a completed melee pass breaks the attack. Give the
 // player time to reload or slip away while the hunter circles to cover.
 function breakAway(e){
  e.side*=-1;e.cooldown=4.4;e.wait=1.7
  flank(e)
  if(e.state==='stalk')change(e,'withdraw',rand(3.2,4.7))
 }
 function perch(e,type){
  const p=e.g.position,s=e.side
  const room=sector(p.x,p.z)
  const grove=descent&&colliders.some(c=>c.kind==='tree'&&c.i===room)
  if(grove||currentMap()==='graveyard'||currentMap()==='abbessberg'&&room===8){
   if(grove||room<3||room>=6){
    // Cling to a real trunk in the open air. There is no outdoor ceiling.
    const tree=colliders.filter(c=>c.kind==='tree'&&sector(c.x,c.z)===room)
     .sort((a,b)=>flat(p,a)-flat(p,b))[0]
    const n=new V(p.x-tree.x,0,p.z-tree.z).normalize()
    return {point:new V(tree.x,(tree.low||0)+2.74,tree.z).addScaledVector(n,.83),normal:n,type:'wall'}
   }
   const [l,t,r,b]=floors[room]
   const x=clamp(p.x,l+1.7,r-1.7)
   if(type==='ceiling')return {point:new V(x,ceilings[room]-.48,clamp(p.z-2,t+1.4,b-1.4)),normal:roof,type}
   return {point:new V(x,ceilings[room]-1.64,t+.87),normal:new V(0,0,1),type}
  }
  if(descent){
   const [l,t,r,b]=floors[room]
   // Above the doors the vault is solid. Stay off the central chandelier.
   const x=p.x<(l+r)/2?l+3.7:r-3.7
   if(type==='ceiling')return {point:new V(x,chambers[room].y+7.51,clamp(p.z,t+2,b-2)),normal:roof,type}
   const north=p.z<(t+b)/2
   return {point:new V(x,chambers[room].y+3.35,north?t+.8:b-.8),normal:new V(0,0,north?1:-1),type}
  }
  if(currentMap()!=='vesper'){
   // Other grounds ledge on the faces of their own room rectangle.
   const [l,tt,r,b]=floors[room]||floors[0]
   const w=Math.max(3,r-l)
   if(type==='ceiling')return {point:new V(clamp(p.x,l+1.5,r-1.5),3.4,clamp(p.z,tt+1.6,b-1.6)),normal:roof,type}
   const east=p.x>(l+r)/2
   const dz=Math.abs(p.z-(tt+b)/2)>w*.45
   return {point:new V(east?r-1.05:l+1.05,3.3,clamp(p.z,tt+1.2,b-1.2)),
    normal:dz?new V(0,0,p.z>(tt+b)/2?-1:1):new V(east?-1:1,0,0),type}
  }
  if(room===6&&p.z< -24)return {point:new V(clamp(p.x,57,83),3.4,-35.7),normal:new V(0,0,1),type:'wall'}
  if(room>=6){
   const z=clamp(p.z,room===6?-22:-7,room===6?-11:5)
   return {point:new V(clamp(p.x,57,83),room===6?7.35:8.35,z),normal:roof,type:'ceiling'}
  }
  if(room===5){
   // Stay inside the current bay. A sealed partition in the next bay
   // must not become an invisible shortcut through the maze.
   const x=41+4*clamp(Math.floor((p.x-39)/4),0,3)
   const z=p.z< -4?-7:p.z< -.25?-2.125:p.z<3.25?1.5:5.125
   return {point:new V(x,4.43,z),normal:roof,type:'ceiling'}
  }
  if(room===4){
   const z=clamp(hero.z+(p.z>hero.z?3:-3),-22.44,-11.6)
   if(type==='ceiling')return {point:new V(clamp(p.x,44.6,53.4),7.18,z),normal:roof,type}
   return {point:new V(clamp(p.x,44.5,53),4.45,z< -17?-23.25:-10.75),normal:new V(0,0,z< -17?1:-1),type}
  }
  if(room===3){
   // Stay in the same vault. The cross walls go right up to the roof.
   const [lo,hi]=p.z< -15?[-23.4,-16.6]:p.z< -4?[-13.4,-5.6]:[-2.4,5.5]
   const z=clamp(hero.z+(p.z>hero.z?3:-3),lo,hi)
   if(type==='ceiling')return {point:new V(clamp(p.x,24.4,37.7),5.18,z),normal:roof,type}
   const right=p.x>31
   return {point:new V(right?38.27:23.74,3.47,z),normal:new V(right?-1:1,0,0),type}
  }
  if(room===1){
   if(type==='ceiling'){
    const x=hero.x>16.7?20.7:12.65
    return {point:new V(x,5.68,clamp(hero.z-2.8,-7.9,4.3)),normal:roof,type}
   }
   const right=p.x>16.5
   return {point:new V(right?22.38:10.62,4.65,clamp(hero.z-2.6,-10.2,4.95)),normal:new V(right?-1:1,0,0),type}
  }
  if(room===2){
   const x=clamp(hero.x+(hero.x>7?-3.65:3.65),-6.1,17.6)
   if(type==='ceiling')return {point:new V(x,5.48,-21.4),normal:roof,type}
   return {point:new V(x,3.55,-23.73),normal:new V(0,0,1),type}
  }
  if(type==='ceiling'){
   let x=Math.abs(hero.x)>4.9?6.72*Math.sign(hero.x):1.86*s
   const dir=p.z>hero.z?1:-1
   let z=clamp(hero.z+dir*rand(3,6),-12,12)
   const busy=()=>enemies.some(f=>f!==e&&f.hp>0&&f.to?.y===11.45&&f.to.x===x&&Math.abs(f.to.z-z)<3.5)
   if(busy())x=Math.abs(x)>4?Math.sign(x)*1.86:-x
   if(busy())z=clamp(z+dir*4.5,-12,12)
   return {point:new V(x,11.45,z),normal:roof,type}
  }
  const flank=Math.abs(hero.x)>5&&Math.sign(hero.x)===s
  const wall=flank||e.id===1&&e.round===1||e.round>1&&Math.random()<.48
  const x=wall?(s>0?9.45:-9.74):s*(Math.abs(hero.x)>5?4.7:3.3)
  const ahead=hero.z+(hero.z>0?-5:5)
  const min=wall?-10:-12.5,max=wall?10:12.5
  let z=clamp(Math.round((ahead-(wall?0:2.5))/5)*5+(wall?0:2.5),min,max)
  const busy=v=>enemies.some(f=>f!==e&&f.hp>0&&f.to&&Math.abs(f.to.x-x)<.5&&Math.abs(f.to.z-v)<1)
  if(busy(z))z=[z-5,z+5,z-10,z+10].find(v=>v>=min&&v<=max&&!busy(v))??z
  const y=rand(3.65,5.25)
  const normal=new V(wall||Math.abs(x)<4?-s:s,0,0)
  if(sun.overhead(x+normal.x*.6,y,z))return perch(e,'ceiling')
  return {point:new V(x,y,z),normal,type}
 }
 // Sample the same arc used by the animation. Bend a leap around a
 // pillar when possible, and change perches if the dive is obstructed.
 function corridor(from,to,arc,smoke=false){
  const count=Math.max(12,Math.ceil(from.distanceTo(to)*4))
  const across=new V(to.z-from.z,0,from.x-to.x).normalize()
  for(const amount of smoke?[1.36,-1.36,2.6,-2.6,.83,-.83]:[0,1.4,-1.4,2.9,-2.9,4.4,-4.4]){
   let clear=true
   for(let i=1;i<count;i++){
    const u=i/count,w=4*u*(1-u)
    tmp.lerpVectors(from,to,u).addScaledVector(across,w*amount)
    tmp.y+=arc*w
    if(smoke&&(!open(tmp.x,tmp.z,.21)||sun.unsafe(tmp.x,tmp.z,.36)||flat(tmp,hero)<.56||
       Math.abs(floorY(tmp.x,tmp.z)-from.y)>.4)){
     clear=false;break
    }
    if(sun.overhead(tmp.x,tmp.y+.78,tmp.z)||!inside(tmp.x,tmp.z)||barriers.some(c=>Math.abs(tmp.x-c.x)<c.w&&
     Math.abs(tmp.z-c.z)<c.d&&tmp.y<c.h&&tmp.y+1.12>(c.low??c.base??0))){
     clear=false;break
    }
   }
   if(clear)return across.multiplyScalar(amount)
  }
 }
 // An interrupted pounce needs another landing on this side of the wall.
 // Cap the search per frame, even when all the nearby tiles are blocked.
 function drop(e){
  change(e,'findLanding')
  e.dropIndex=0
  findLanding(e)
 }
 function findLanding(e){
  const p=e.g.position,room=sector(p.x,p.z)
  const limit=Math.min(e.dropIndex+8,13*14)
  while(e.dropIndex<limit){
   const i=e.dropIndex++,r=.4+Math.floor(i/14)*.44,a=(i%14)*Math.PI/7
   const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r
   if(!open(x,z,.33)||sun.unsafe(x,z)||sector(x,z)!==room)continue
   const point=new V(x,floorY(x,z),z),bend=corridor(p,point,.12)
   if(bend){travel(e,{point,normal:ground,type:'ground',bend},'drop');return}
  }
  if(e.dropIndex===13*14){
   change(e,'wall',.8);e.crawl=p.clone();e.to=p.clone()
  }
 }
 function travel(e,target,mode){
  e.from=e.g.position.clone();e.to=target.point;e.destination=target.type
  e.depart=e.normal;e.arrive=target.normal
  e.launch=e.g.quaternion.clone()
  const length=e.from.distanceTo(e.to)
  e.arc=mode==='drop'?.12:mode==='swarm'?1.24:mode==='dive'?.5:target.type==='ceiling'?.72:1.55
  if(sector(e.from.x,e.from.z)>=2)e.arc=Math.min(e.arc,.27)
  e.bend=target.bend??corridor(e.from,e.to,e.arc)
  if(!e.bend){
   if(heightAboveFloor(e.from)>.1){drop(e);return}
   e.cooldown=2.6;change(e,'rush',3);return
  }
  if(mode==='dive')e.locked=hero.clone()
  if(mode==='swarm'){
   e.skipFlock=false
   e.source=e.torso.getWorldPosition(new V())
   e.sink=e.to.clone().addScaledVector(e.arrive,.82)
   if(e.kind!=='Shadow'){
    e.cooldown=rand(7,10);sound('wings',e);fx.smoke(e.source,2.65,0x271824,.89)
   }
  }else if(mode==='jump')sound('climb',e)
  e.shadow.visible=false
  change(e,mode,mode==='swarm'?clamp(.95+length*.054,1.25,1.95):clamp(length/13,.51,1.12))
 }
 // Use a clear, shaded arc to a flank. If the room is too tight,
 // fall back to casting in place or returning to the nearest floor.
 function relocate(e,phase){
  const p=e.g.position,a=Math.atan2(p.x-hero.x,p.z-hero.z),room=sector(p.x,p.z)
  if(!inAnnex(p)&&room===sector(hero.x,hero.z)){
   for(const r of [5.6,4.1,3.2])for(let i=0;i<24;i++){
    const delta=(i*7%24+5)*Math.PI/12
    const angle=a+delta*(phase===2?1:-1),x=hero.x+r*Math.sin(angle),z=hero.z+r*Math.cos(angle)
    if(sector(x,z)!==room||!open(x,z,.48)||inAnnex({x,z})||sun.unsafe(x,z,.55))continue
    const point=new V(x,floorY(x,z),z)
    if(flat(point,p)<2||!visible(hero,tmp.copy(point).add(ground)))continue
    const bend=corridor(p,point,room>=2?.27:1.24)
    if(bend){travel(e,{point,normal:ground,type:'ground',bend},'swarm');return}
   }
  }
  if(heightAboveFloor(p)>.1)drop(e)
  else change(e,'rush',2.5)
 }
 // Use the intended victim's actual facing, including the remote hunter.
 // The destination is committed before departure. Turning or running
 // during the approach can foil the flank before the audible warning.
 function slip(e,t){
  const p=e.g.position,room=sector(hero.x,hero.z)
  const rear=Math.atan2(-gaze.x,-gaze.z)
  for(const offset of [0,.48,-.48,.92,-.92]){
   for(const range of [1.93,1.47]){
    const x=hero.x+range*Math.sin(rear+offset),z=hero.z+range*Math.cos(rear+offset)
    if(!open(x,z,.46)||sector(x,z)!==room||sun.unsafe(x,z,.56)||inAnnex({x,z}))continue
    const point=new V(x,floorY(x,z),z)
    if(flat(p,point)<1.2||Math.abs(point.y-p.y)>.38||!visible(hero,tmp.copy(point).add(ground)))continue
    if(enemies.some(f=>f!==e&&f.hp>0&&flat(f.g.position,point)<.85))continue
    const bend=corridor(p,point,.18,true)
    if(!bend)continue
    travel(e,{point,normal:ground,type:'ground',bend},'swarm')
    e.clock=e.duration=clamp(.58+flat(p,point)*.055,.77,1.22)
    e.arc=.18;e.cooldown=8;e.flinch=false;e.sideStep=0;e.g.visible=false
    flight(e,t);sound('shadowSlip',e)
    return true
   }
  }
  e.cooldown=.73
  return false
 }
 function vanish(e){
  if(e.kind==='Shadow'){
   e.flinch=false;e.cooldown=Math.max(.8,e.cooldown);change(e,'rush',2.8);return
  }
  if(inAnnex(hero)||inAnnex(e.g.position)||sector(hero.x,hero.z)!==sector(e.g.position.x,e.g.position.z)){
   e.cooldown=2;change(e,'rush',2.8);return
  }
  e.round++;e.chain=0;e.flinch=false
  travel(e,perch(e,'wall'),'swarm')
 }
 function landing(e){
  // Lock in the aim before the wind-up. A sidestep can evade the dive.
  const p=e.g.position
  const angle=Math.atan2(p.x-hero.x,p.z-hero.z)
  for(const offset of [0,.65,-.65,1.4,-1.4,2.4,-2.4,Math.PI]){
   const x=hero.x+Math.sin(angle+offset)*.98,z=hero.z+Math.cos(angle+offset)*.98
   if(open(x,z,.33)&&!sun.unsafe(x,z,.47))return new V(x,floorY(x,z),z)
  }
  if(open(hero.x,hero.z,.25)&&!sun.unsafe(hero.x,hero.z,.47))return new V(hero.x,floorY(hero.x,hero.z),hero.z)
 }
 function pressure(e){
  return enemies.filter(f=>f!==e&&f.hp>0&&(casting(f)||['warn','dive','strike'].includes(f.state))).length
 }
 function warn(e){
  e.goal=landing(e)
  if(!e.goal){drop(e);return}
  change(e,'warn',mobile?1.04:.79)
  sound('shriek',e)
 }
 function arrive(e){
  e.normal=e.arrive;e.g.visible=true;e.g.scale.setScalar(1);e.flock.cloud.visible=false
  e.g.position.copy(e.to);turn(e,e.normal,1)
  if(e.state==='swarm'&&e.kind==='Shadow'){
   e.shadow.visible=true;e.landed=false;e.pace=0
   fx.smoke(e.sink,2.08,0x100d1d,.96)
   if(e.wet||e.pin||e.stun||sun.unsafe(e.to.x,e.to.z,.36)){
    change(e,'recover',.7);return
   }
   change(e,'ambush',beginAttack(e,'ambush',hero,obstacles,mobile))
   sound(windSound('ambush'),e);warning(e)
   return
  }
  if(e.state==='swarm')fx.smoke(e.sink,1.65,0x332330,.79)
  if(surface(e.destination)){
   change(e,e.destination,rand(1.18,2.14));sound('climb',e)
   e.crawl=e.g.position.clone()
   if(e.state==='wall')e.crawl.y+=e.crawl.y<4.5?1.03:-1.21
   else e.crawl.z+=Math.sign(hero.z-e.crawl.z)*2.43
   if(!corridor(e.to,e.crawl,0))e.crawl.copy(e.to)
  }else{
   e.shadow.visible=true
   e.connected=e.state==='dive'&&flat(e.goal,hero)<1.78&&!e.stun&&visible(hero,tmp.copy(e.goal).setY(e.goal.y+1.05))
   if(e.connected){const n=e.kind==='Elder'?26:22;if(hero===partnerEye)hurtAlly(n,e);else damage(e,n)}
   e.dove=e.state==='dive';e.landed=true;e.wait=1.45;change(e,'recover',.82)
   if(flat(e.g.position,hero)<7)sound('land',e)
  }
 }
 function flight(e,t){
  const u=clamp(1-e.clock/e.duration,0,1),p=e.g.position
  if(e.state==='swarm'){
   // A failed cosmetic effect must not strand the hunter mid-transition.
   if(!e.skipFlock){
    try{e.flock.fly(t,u,e.source,e.sink,e.arc,e.bend)}
    catch(error){
     e.skipFlock=true;e.flock.cloud.visible=false
     console.warn('Skipping this bat effect',error)
    }
   }
   if(e.kind==='Shadow'){
    swarmCenter(e,p)
    p.y=floorY(p.x,p.z)
    e.g.visible=false
    if(e.clock<=0)arrive(e)
    return
   }
   const scale=Math.max(0,1-Math.min(u,1-u)*5)
   e.g.visible=scale>.02;e.g.scale.setScalar(scale)
   if(u>.5){
    p.copy(e.to).addScaledVector(e.arrive,.82*(1-scale));turn(e,e.arrive,1)
   }else p.lerpVectors(e.source,e.from,scale)
  }else{
   p.lerpVectors(e.from,e.to,u).addScaledVector(e.bend,4*u*(1-u));p.y+=4*e.arc*u*(1-u)
   turn(e,e.arrive,1)
   if(e.state==='dive'){
    // Lead head-first through the descent, then bring the feet under the body.
    forward.subVectors(e.locked,p);forward.y=Math.min(0,forward.y-.6)
    if(Math.hypot(forward.x,forward.z)<.01)forward.z=.02
    forward.normalize();side.crossVectors(ground,forward).normalize()
    tmp.crossVectors(forward,side)
    facing.setFromRotationMatrix(basis.makeBasis(side,tmp,forward))
    e.g.quaternion.slerp(facing,clamp((1-u)*4,0,1))
    e.g.quaternion.slerp(e.launch,clamp(1-u*4,0,1))
   }else e.g.quaternion.slerp(e.launch,1-u*u*(3-2*u))
  }
  if(e.clock<=0)arrive(e)
 }
 // Resolve a knockdown against the floor of this room, including when
 // the hit interrupts an inverted pose above a pew or a pillar.
 function down(e,seconds){
  e.rising=0;e.savePose()
  if(e.anchor){e.anchor=null;e.pin=0}
  const p=e.g.position,room=sector(p.x,p.z)
  e.g.visible=true;e.g.scale.setScalar(1);e.flock.cloud.visible=false
  e.active=true;e.hp=1;e.down=seconds;e.normal=ground;e.stun=0;e.flinch=false
  e.fallFrom=p.clone();e.floor=p.clone().setY(floorY(p.x,p.z))
  if(!open(p.x,p.z,.31)){
   for(let i=0;i<140;i++){
    const r=.38+Math.floor(i/14)*.42,a=i*Math.PI/7
    const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r
    if(open(x,z,.31)&&sector(x,z)===room){e.floor.set(x,floorY(x,z),z);break}
   }
  }
  change(e,'down',.28+Math.sqrt(Math.max(0,p.y-e.floor.y)/18))
  // The nearest active pack member breaks cover to punish a finisher.
  const ally=enemies.filter(f=>f!==e&&f.hp>0&&f.active&&f.state!=='down'&&flat(f.g.position,p)<9)
   .sort((a,b)=>flat(a.g.position,p)-flat(b.g.position,p))[0]
  if(ally)ally.guard=3.2
 }
 function recover(e,dt){
  const p=e.g.position
  e.clock-=dt
  const u=clamp(1-e.clock/e.duration,0,1)
  p.lerpVectors(e.fallFrom,e.floor,u*u)
  turn(e,ground,dt);e.shadow.visible=u>.9
  e.crouch=u;e.pace=e.air=0;e.anim+=dt*3.4
  e.pose(e.anim,0,0,0,u)
  e.torso.rotation.x+=u*(.56+.07*Math.cos(e.anim))
  e.torso.position.y-=u*.19
  if(u<1)e.blendFromPose(T.MathUtils.smoothstep(u,0,.97))
  if(e.clock>0)return
  e.down=Math.max(0,e.down-dt)
  if(!e.down){
   e.savePose();e.rising=.44
   e.hp=Math.ceil(e.maxHp*.58);e.cooldown=2.6;e.wait=.6;e.stalled=0;e.watch=0
   change(e,'rush',2.4);sound('growl',e)
  }
 }
 // A single report sends one scout. Sustained fire can pull in more
 // listeners, including guards in adjoining rooms. Footsteps stay local.
 let noise=0
 function hear(point,radius){
  const shot=radius>8,room=sector(point.x,point.z)
  if(shot)noise=Math.min(8,noise+(radius>18?2.4:1.1))
  let nearest=null,best=Infinity
  for(const e of enemies){
   if(e.hp<=0||e.state==='down'||e.sealed)continue
   const p=e.g.position,same=sector(p.x,p.z)===room,d=flat(point,p)
   if(d>radius*(same?1:shot?.44:0))continue
   if(e.active){
    e.observing=false;e.memory.copy(point)
    if(e.state==='search')e.clock=Math.max(e.clock,2.6)
    continue
   }
   e.memory.copy(point);e.heard=shot?1.48:.72;e.settle=0
   if(shot&&noise>=3.1||d<3.2)e.investigate=true
   const score=d+(same?0:4)
   if(score<best){nearest=e;best=score}
  }
  if(nearest&&(shot||best<5.5))nearest.investigate=true
 }
 function update(dt){tactics.update(dt);noise=Math.max(0,noise-1.55*dt)}
 function alertLevel(){
  let level=0
  for(const e of enemies){
   if(e.hp<=0||e.state==='down'||e.sealed)continue
   if(e.active&&e.state!=='search'&&e.state!=='withdraw')return 3
   if(e.state==='search'||e.state==='withdraw')level=2
   else if(e.heard||e.awaken>.18)level=Math.max(1,level)
  }
  return level
 }
 function evade(e,p){
  const len=flat(hero,p)||1
  const x=(hero.z-p.z)/len,z=(p.x-hero.x)/len
  // Check the whole sidestep. A clear endpoint can lie beyond a
  // tomb, a narrow beam or a packmate approaching from the flank.
  direction:for(const s of [e.side,-e.side]){
   for(let i=1;i<=8;i++){
    const X=p.x+x*s*.2*i,Z=p.z+z*s*.2*i
    if(!open(X,Z,.36)||sun.unsafe(X,Z,.4))continue direction
    for(const f of enemies){
     if(f===e||f.hp<=0||f.state==='swarm')continue
     const a=f.g.position
     if(Math.abs(a.y-p.y)<.6&&Math.hypot(X-a.x,Z-a.z)<.68)continue direction
    }
   }
   e.sideStep=.38;e.dodge=3.6;e.sidex=x*s;e.sidez=z*s;e.side=-s;return
  }
  e.dodge=.75
 }
 // Reject the entire path before signalling a landing. Eye-height
 // visibility alone lets a leap cross pews, railings or a sunlit strip.
 function leapClear(e,d){
  const p=e.g.position,reach=pounceTravel(d),steps=Math.ceil(reach/.16)
  for(let i=1;i<=steps;i++){
   const u=i*reach/(d*steps),x=p.x+(hero.x-p.x)*u,z=p.z+(hero.z-p.z)*u
   if(!open(x,z,.39)||sun.unsafe(x,z,.44)||Math.abs(floorY(x,z)-p.y)>.075)return false
   for(const f of enemies){
    if(f===e||f.hp<=0||f.state==='swarm')continue
    const a=f.g.position
    if(Math.abs(a.y-p.y)<.65&&Math.hypot(x-a.x,z-a.z)<.72)return false
   }
  }
  return true
 }
 function pounce(e){
  const c=e.cast,p=e.g.position,u=flightProgress(e.duration-e.clock-c.wind)
  if(!u||c.pulses)return
  const x=c.origin.x+Math.sin(c.yaw)*c.reach*u,z=c.origin.z+Math.cos(c.yaw)*c.reach*u
  // Sweep small steps even when a slow frame spans most of the leap.
  const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.12)
  for(let i=n;i>0;i--){
   const dx=(x-p.x)/i,dz=(z-p.z)/i
   if(!open(p.x+dx,p.z+dz,.36)||sun.unsafe(p.x+dx,p.z+dz,.39)){
    c.interrupted=true;break
   }
   moveBy(p,dx,dz,.34)
  }
  if(c.interrupted||Math.hypot(p.x-x,p.z-z)>.035){
   e.landed=false;e.wait=.85;change(e,'recover',.58);sound('recoil',e)
  }
 }
 // Only the host selects attacks and resolves hits. The guest receives
 // movement via the normal actor snapshots and the locked cast separately.
 function mirrorAttacks(rows){
  for(const e of enemies)if(casting(e)&&!rows.some(r=>r[0]===e.id)){
   e.landed=false;change(e,'recover',.64)
  }
  for(const [id,kind,x,z,wind,yaw,reach,elapsed,drained,hp] of rows){
   const e=enemies.find(f=>f.id===id)
   if(!e||id===7||!attacks[kind]||e.state==='down'||e.hp<=0)continue
   if(!casting(e)||e.state!==kind){
    e.active=true;e.normal=ground;e.flock.cloud.visible=false;e.shadow.visible=true
    e.g.visible=true;e.g.scale.setScalar(1)
    if(kind!=='pounce')e.g.position.set(x,floorY(x,z),z)
    e.g.rotation.set(0,yaw,0);e.anchor=null;e.stun=e.pin=e.wet=0
    e.cast={kind,wind,yaw,reach,elapsed:0,origin:new V(x,e.g.position.y+1.37,z)}
    change(e,kind,wind+attacks[kind].tail)
    if(kind==='ambush')fx.smoke(e.cast.origin,2.08,0x100d1d,.96)
    if(kind!=='ambush'||elapsed<wind)sound(windSound(kind),e)
   }
   if(elapsed>=wind&&e.cast.elapsed<wind)sound(hitSound(kind),e)
   const follow=attacks[kind].follow
   if(follow&&elapsed>=wind+follow&&e.cast.elapsed<wind+follow)sound(hitSound(kind),e)
   if(drained&&!e.cast.drained)sound('drain',e)
   e.hp=hp;e.clock=e.duration-elapsed
   Object.assign(e.cast,{elapsed,drained,interrupted:false})
  }
 }
 // The pair can explore different branches. Keep a strike on the
 // hunter it wound up against, without redirecting shared area damage.
 function step(e,dt,t,reloading,escape,lure){
  const seat=(descent||e.kind==='Shadow')&&ally?.(),p=e.g.position
  if(!seat||seat.down||!seat.hp)return pursue(e,dt,t,reloading,escape,lure)
  const committed=(e.kind==='Shadow'&&(e.state==='swarm'||casting(e)))||e.state==='strike'||e.state==='dive'||e.state==='warn'
  if(!committed){
   const here=sector(p.x,p.z)
   e.followGuest=sector(seat.x,seat.z)===here&&
    (sector(host.x,host.z)!==here||flat(seat,p)<flat(host,p)+(e.followGuest?.75:-.75))
  }
  if(!e.followGuest)return pursue(e,dt,t,reloading,escape,lure)
  hero=partnerEye.copy(seat)
  try{pursue(e,dt,t,false,escape,lure,seat.yaw)}
  finally{hero=host}
 }
 function pursue(e,dt,t,reloading,escape,lure,heading){
  if(e.prowl&&e.state!=='stalk'){e.prowl='';e.hidden=false}
  e.hush=Math.max(0,e.hush-dt);e.rethink=Math.max(0,e.rethink-dt)
  e.ignoreLure=Math.max(0,e.ignoreLure-dt)
  e.specialWait=Math.max(0,e.specialWait-dt)
  if(casting(e)&&(e.pin>0||e.wet>0||e.stun>=.17||e.cast.interrupted)){
   e.landed=false;e.wait=.85;change(e,'recover',.58);sound('recoil',e)
  }
  if(e.state==='down'){recover(e,dt);return}
  if(e.chant>0){
   e.anim+=dt*2.9;e.pace*=Math.exp(-dt*10);e.stun=Math.max(0,e.stun-dt)
   turn(e,ground,dt)
   e.pose(e.anim,e.pace,0,0,0,0,0,0,dt)
   return
  }
  if(e.anchor&&e.pin>0){
   // Hold the contact point and pause the attack clock. Keep breathing
   // and playing hit reactions, even while attached to the ceiling.
   e.stun=Math.max(0,e.stun-dt);e.anim+=dt*2.2
   e.pace*=Math.exp(-dt*12)
   e.pose(e.anim,e.pace,0,.25+.1*Math.sin(e.anim*5),e.crouch,e.air,0,0,dt)
   return
  }
  const bound=e.wet>0||e.pin>0
  e.guard=Math.max(0,e.guard-dt)
  if(bound){
   e.cooldown=Math.max(e.cooldown,1)
   if(surface(e.state)||e.state==='warn'||e.state==='dive'||e.state==='jump')drop(e)
  }
  const p=e.g.position,d=flat(p,hero)
  e.clock-=dt;e.wait-=dt;e.cooldown-=dt
  e.stun=Math.max(0,e.stun-dt)
  if(heading!=null)gaze.set(-Math.sin(heading),0,-Math.cos(heading))
  else cam.getWorldDirection(gaze)
  const center=e.torso.getWorldPosition(tmp)
  const view=gaze.dot(forward.subVectors(center,hero).normalize())
  const sight=visible(hero,center),seen=view>.63&&sight,focused=seen&&view>.975
  e.watch=focused?e.watch+dt:Math.max(0,e.watch-dt*2)
  const room=sector(hero.x,hero.z)
  if(d<9&&!e.stun&&(e.state==='stalk'||surface(e.state)||e.state==='search'||e.state==='idle'&&room===e.home)){
   e.breath-=dt
   if(e.breath<=0){sound('stalk',e);e.breath=4.1+e.id%3}
  }
  const head=e.head.getWorldDirection(side)
  const toward=(head.x*(hero.x-p.x)+head.z*(hero.z-p.z))/Math.max(.01,d)
  const stairs=inAnnex(p)||inAnnex(hero)
  const acrossFlight=stairs&&inAnnex(p)===inAnnex(hero)
  const exposed=room!==3||d<5.5||inTorchlight(hero.x,hero.z)||e.active&&acrossFlight
  const same=room===sector(p.x,p.z)
  const relentless=escape||e.id===7
  const inView=sight&&exposed&&(toward>.43||d<2.65)
  // A guard can chase across a doorway if it saw the crossing. Losing
  // sight across that threshold cuts the pursuit short.
  const following=e.active&&e.state!=='search'
  // A decoy changes the last known position. Use normal search navigation
  // so even distracted guards respect masonry and already-open sunbeams.
  const distracted=lure&&!e.ignoreLure&&e.id!==7&&d>2.25&&flat(lure,p)<12&&
   sector(lure.x,lure.z)===sector(p.x,p.z)&&
   ['idle','search','stalk','rush','withdraw'].includes(e.state)
  if(distracted){
   e.active=true;e.memory.copy(lure);e.lost=0
   if(e.state!=='search')search(e)
   e.clock=Math.max(e.clock,1.45)
  }
  const tracking=!distracted&&(relentless||sight&&exposed&&d<(acrossFlight?17:same?14:6.5)&&
   (following&&(toward>-.32||d<3.5||surface(e.state)||airborne(e.state)||e.state==='warn')||
    inView&&d<(same?9:4)))
  e.heard=Math.max(0,e.heard-dt);e.dodge-=dt;e.settle=Math.max(0,e.settle-dt)
  if(!e.heard)e.investigate=false
  tactics.observe(e,dt,tracking&&sight&&exposed&&e.active)
  if(tracking&&e.active){e.memory.copy(hero);e.lost=0}
  else e.lost+=dt
  if(!e.active){
   const engaged=enemies.some(f=>f!==e&&f.hp>0&&f.active&&f.state!=='down'&&f.state!=='search'&&flat(f.g.position,hero)<11)
   const radius=e.settle>0?3.8:noise>=3.1?12:engaged?4.25:room===3?8.5:7.25
   const spotted=same&&inView&&d<radius
   if(spotted)e.memory.copy(hero)
   const listen=e.heard>0&&e.investigate
   e.awaken=Math.max(0,e.awaken+dt*(spotted||listen?1:-1.8))
   const confirmed=spotted&&(d<2.65||e.awaken>(d<4.6?.57:1.38+(e.id%3)*.25))
   if(confirmed||listen&&e.awaken>.26+(e.id%3)*.21){
    e.active=true;e.lost=0
    if(!confirmed)search(e)
   }
  }
  // Breaking sight deliberately is different from losing the trail.
  // Only the timed detour may continue without visual contact.
  const press=e.guard>0||reloading&&d<8&&tracking&&sight||escape
  const canCircle=tracking&&same&&!stairs&&!bound&&!press&&!relentless&&!e.rethink&&
   !e.stun&&!e.fear&&!e.flinch&&noise<3.1&&d>3.65&&d<11.5
  const missedCut=e.prowl==='cutoff'&&e.lost>.45
  if(e.prowl&&(missedCut||bound||!same||stairs||press||e.flinch||e.fear||d<2.65||sun.unsafe(e.goal.x,e.goal.z,.42))){
   if(tracking)change(e,'rush',2.65)
   else search(e)
  }
  if(e.active&&!tracking&&!relentless&&!e.prowl&&e.lost>(same?.93:.42)&&
    (e.state==='rush'||e.state==='stalk'||e.state==='idle'&&!e.stun))search(e)
  // A change of target or alertness changes the gaze and route.
  // Reserve the low pose for physical actions such as a dive landing.
  let moving=0,low=0,attack=0,warned=0,glance=0
  e.fearDelay=Math.max(0,e.fearDelay-dt);e.fear=Math.max(0,e.fear-dt)
  const grounded=e.state==='rush'||e.state==='stalk'||e.state==='search'||e.state==='withdraw'||e.state==='idle'
  if(grounded&&!e.stun&&sun.scare(e)){
   if(d<9)sound('recoil',e)
   e.wait=Math.max(e.wait,.68)
  }
  if(e.kind==='Shadow'&&grounded&&e.active&&tracking&&sight&&same&&d>1.8&&d<11&&
    !stairs&&!bound&&!e.stun&&!e.fear&&e.wait<=0&&e.cooldown<=0&&!pressure(e)&&!replica()&&
    !sun.unsafe(p.x,p.z,.4)&&Math.abs(p.y-floorY(p.x,p.z))<.38&&slip(e,t))return
  if(e.state==='idle'&&e.active&&!e.stun&&!e.fear){
   if(canCircle&&prowl(e))e.memory.copy(hero)
   else if(!tracking&&!relentless&&e.heard)search(e)
   else if(stairs||bound||d<3.4)change(e,'rush',3)
   else if(e.id===0||e.id===4||e.id===7)vanish(e)
   else if(e.id===1||e.id===5){e.round++;travel(e,perch(e,'wall'),'jump')}
   else flank(e)
  }
  // Taunts never disclose a silent player to an enemy. Only a hunter
  // already in the encounter can speak, and the whole pack shares a gap.
  if(e.active&&same&&!distracted&&!escape&&d>2.3&&!e.stun&&!e.hush&&!e.fear&&(grounded||surface(e.state))){
   if(reloading&&tracking&&sight&&d<8)tactics.speak(e,'reload')
   else if(e.id===7&&tracking&&d<10)tactics.speak(e,'lord')
   else if(e.flinch&&tracking){
    if(tactics.speak(e,'wound'))e.cooldown=Math.max(e.cooldown,1.94)
   }
   else if(surface(e.state)&&!seen&&e.clock>1){
    if(tactics.speak(e,'high')){
     const hold=Math.max(0,2.08-e.clock)
     e.clock+=hold;e.duration+=hold
    }
   }
   else if(e.state==='search'&&!sight&&e.lost>1.35&&e.clock>1.15)tactics.speak(e,'search')
   else if(e.state==='withdraw'&&!seen&&e.duration-e.clock>.5)tactics.speak(e,'retreat')
  }
  if(grounded&&e.fear>0){
   const recoil=e.fear/.56,speed=bound?.31:1.94
   moveBy(p,e.awayX*dt*speed*recoil,e.awayZ*dt*speed*recoil,.29)
   moving=recoil*.67;low=.17
  }else if(e.state==='idle'&&!e.active){
   patrol(e,dt,navigate,sun)
   moving=e.patrolSpeed;glance=e.scanYaw
  }else if(e.state==='findLanding'){
   low=1;findLanding(e)
  }else if(airborne(e.state)){
   flight(e,t)
   if(e.state==='dive'){attack=.64;warning(e)}
  }else{
   const pursuing=e.state==='rush'||e.state==='stalk'||e.state==='withdraw'
   const special=!press&&!e.prowl&&(e.state==='rush'||e.state==='stalk')&&tracking&&sight&&same&&!bound&&!stairs&&!e.stun&&!e.fear&&!replica()&&
     Math.abs(p.y-floorY(hero.x,hero.z))<.42&&chooseAttack(e,d)
   if(special&&!pressure(e)&&!sun.unsafe(p.x,p.z,.49)&&(special!=='pounce'||leapClear(e,d))){
     change(e,special,beginAttack(e,special,hero,obstacles,mobile))
     sound(windSound(special),e)
   }
   if(e.state==='pounce'&&!replica())pounce(e)
   if(casting(e)){
    const c=e.cast
    tmp.copy(p);tmp.x+=Math.sin(c.yaw);tmp.z+=Math.cos(c.yaw)
    turn(e,ground,dt,tmp)
   }else if(e.state!=='search'&&(!pursuing||d<1.58||e.sideStep>0||e.stun||e.hidden))turn(e,e.normal,dt,tracking?hero:e.memory)
   if(e.state==='withdraw'){
    const leave=e.clock<=0||relentless||bound||e.stun||e.guard>0||noise>=3.1||
     d<2.15&&tracking&&e.duration-e.clock>1.1
    if(leave){
     if(tracking)change(e,'rush',2.35)
     else search(e)
    }else if(flat(e.goal,p)>.55){
     const x=p.x,z=p.z
     navigate(p,e.goal,dt*e.speed*2.1,e)
     moving=clamp(Math.hypot(p.x-x,p.z-z)/(dt*3+.0001),0,1)
     if(moving>.03)faceHeading(e,Math.atan2(p.x-x,p.z-z),dt,7)
    }else{
     faceHeading(e,Math.atan2(e.memory.x-p.x,e.memory.z-p.z),dt,3)
     glance=.48*Math.sin(e.anim*.71)
    }
   }else if(e.state==='search'){
    if(tracking&&!e.stun){
     if(!canCircle||!prowl(e)){change(e,'rush',3);sound('growl',e)}
    }
    else if(e.clock<=0)release(e)
    else if(flat(e.memory,p)>.67&&!e.stun){
     const x=p.x,z=p.z
     navigate(p,e.memory,dt*e.speed*1.52,e)
     moving=clamp(Math.hypot(p.x-x,p.z-z)/(dt*2.5+.00001),0,1)
     if(moving>.03)faceHeading(e,Math.atan2(p.x-x,p.z-z),dt,5.1)
     e.sweep=2*Math.atan2(e.g.quaternion.y,e.g.quaternion.w)
    }else{
     // Sweep the blind corner instead of staring at the player's exact bearing.
     glance=.69*Math.sin(e.clock*2.39+e.id)
     faceHeading(e,e.sweep+1.24*Math.sin(e.clock*2.39+e.id+.52),dt,2.45)
    }
   }else if(surface(e.state)){
    low=1
    const travelTime=1-e.clock/e.duration
    const wait=Math.max(0,-e.clock)
    const creep=.5-.5*Math.cos(wait*2.6)
    p.lerpVectors(e.to,e.crawl,clamp(travelTime*1.38,0,1)-creep*.53)
    moving=travelTime<.72?.65:.38*Math.abs(Math.sin(wait*2.6))
    glance=.37*Math.sin(e.anim*.73)
    if(e.clock<=0&&!e.stun){
     if(stairs||!tracking||room!==sector(p.x,p.z)){drop(e)}
     else if(e.state==='wall'&&!e.chain&&!(currentMap()==='graveyard'&&room<3)&&(e.id%2===0||d>8||seen&&Math.random()<.52)){
      e.chain++;travel(e,perch(e,'ceiling'),'jump')
     }else if(e.state==='ceiling'&&d>9&&e.chain<2){
      // A moving player can draw a hunter back off its beam onto a side wall.
      e.side=Math.sign(hero.x)||e.side;e.chain=2
      travel(e,perch(e,'wall'),'jump')
     }else if(pressure(e)<1)warn(e)
    }
   }else if(e.state==='warn'){
    low=1;warned=1;warning(e)
    if(e.clock<=0&&!e.stun){
     if(stairs||!tracking||room!==sector(p.x,p.z)||sun.unsafe(e.goal.x,e.goal.z,.47))drop(e)
     else travel(e,{point:e.goal,normal:ground,type:'ground'},'dive')
    }
   }else if(e.state==='recover'){
    low=(e.landed?.89:.14)*T.MathUtils.smoothstep(e.clock/e.duration,0,.91)
    // Break away on the trailing foot after a swipe. Leave the contact
    // frame and the crouched landing of a dive alone.
    if(!e.landed&&!e.stun&&!bound&&d<1.9&&e.clock>0){
     const shift=Math.sin(Math.PI*e.clock/e.duration)*dt/(d||1)
     const x=hero.x-p.x,z=hero.z-p.z
     const beforeX=p.x,beforeZ=p.z
     moveBy(p,(z*e.side-x*.36)*shift,(-x*e.side-z*.36)*shift,.29)
     moving=clamp(Math.hypot(p.x-beforeX,p.z-beforeZ)/(dt*2+.0001),0,.62)
    }
    if(e.clock<=0){
     if(!tracking&&!relentless)search(e)
     else if(!relentless&&!bound&&noise<3.1&&(!e.landed||!e.connected))breakAway(e)
     else if(!bound&&e.cooldown<=0&&d<4){e.side*=-1;vanish(e)}
     else if(d>4&&e.id%2)flank(e)
     else change(e,'rush',rand(2,4))
    }
   }else if(casting(e)){
    if(!replica())advanceAttack(e,combat)
    else if(e.cast.elapsed<e.cast.wind)warning(e)
    const c=e.cast
    attack=T.MathUtils.smoothstep(c.elapsed,0,c.wind)
    attack*=T.MathUtils.smoothstep(e.clock,0,.36)
    if(e.clock<=0){
     e.landed=false;e.wait=1.1;e.cooldown=Math.max(e.cooldown,1.4)
     change(e,'recover',.64)
    }
   }else if(e.state==='strike'){
    attack=Math.sin(Math.PI*clamp(1-e.clock/e.duration,0,1))
    if(e.clock<=e.duration*(1-contact)&&!e.struck){
     e.struck=true
     if(d<3&&!e.stun)sound('claw',e)
     e.connected=d<1.85&&!e.stun&&visible(hero,center)
     if(e.connected){
      const n=e.kind==='Ravager'?20:17
      if(hero===partnerEye)hurtAlly(n,e)
      else if(!grab(e))damage(e,n)
     }
    }
    if(e.clock<=0){e.landed=false;e.wait=e.kind==='Ravager'?.94:1.16;change(e,'recover',.69)}
   }else if(e.prowl){
    const cutting=e.prowl==='cutoff'
    const remaining=flat(p,e.goal)
    if(e.prowl==='hide'&&remaining<.86){
     if(!sight&&tactics.sheltered(hero,p)){
      e.prowl='listen';e.hidden=true;e.clock=2.42+.18*(e.id%3)
      tactics.speak(e,'cover')
     }else if(remaining<.08)e.clock=0
    }
    // Let the player flush a watcher out early. Otherwise it waits,
    // then skirts the edge of cover toward the last known position.
    // A glimpse of a shoulder during a turn is not a discovery.
    if(e.hidden&&focused&&e.watch>.21)e.clock=Math.min(e.clock,.24)
    if(e.clock<=0||e.stalled>.58||(cutting||e.prowl==='circle')&&remaining<.39){
     const exit=!cutting&&e.prowl!=='circle'&&tactics.circle(e)
     if(exit){
      e.prowl='circle';e.hidden=false;e.goal=exit;e.clock=2.18;e.stalled=0
     }else if(!tracking)search(e)
     else if(cutting)change(e,'rush',2.65)
     else if(e.id===0&&!e.round&&d>3.3)vanish(e)
     else if((e.id===1||e.id===5)&&!e.round&&d>4){
      e.round++;travel(e,perch(e,'wall'),'jump')
     }else{
      change(e,'rush',2.65);e.watch=0;e.stalled=0
     }
    }else if(!e.hidden&&!e.stun){
     const x=p.x,z=p.z
     // Move deliberately between cover points, then brake into the
     // hiding place. An intercept is a committed dash, not a crouch walk.
     e.drive=Math.min(1,e.drive+dt*3.8)
     const brake=e.prowl==='hide'?.49+.51*T.MathUtils.smoothstep(remaining,.27,1.47):1
     const speed=(cutting?e.speed*1.86:Math.min(1.79,e.speed*(seen?1.09:.97)))*brake*(.38+.62*e.drive)
     navigate(p,e.goal,dt*speed,e)
     moving=clamp(Math.hypot(p.x-x,p.z-z)/(dt*2.5),0,1)
     e.stalled=moving<.09?e.stalled+dt:0
     if(moving>.05){
      const yaw=Math.atan2(p.x-x,p.z-z)
      const bearing=Math.atan2(e.memory.x-p.x,e.memory.z-p.z)
      const difference=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw))
      faceHeading(e,yaw+clamp(difference,-.48,.48),dt,4.4)
      const offset=bearing-2*Math.atan2(e.g.quaternion.y,e.g.quaternion.w)
      glance=clamp(Math.atan2(Math.sin(offset),Math.cos(offset)),-.92,.92)
     }
    }else if(e.hidden)glance=.32*Math.sin(2.8*e.clock)
   }else if(e.state==='stalk'||e.state==='rush'){
    const partner=!press&&enemies.find(f=>f!==e&&f.hp>0&&f.active&&
     ['rush','strike','dive'].includes(f.state)&&flat(hero,f.g.position)<Math.min(5,d-.45))
    if(tracking&&sight&&partner&&e.state==='rush'&&e.ambush<t&&!bound&&!stairs&&same&&d>3.6&&d<8&&!e.stun&&!e.sideStep){
     const lane=tactics.cutOff(e,partner)
     e.ambush=t+4.5
     if(lane){
      change(e,'stalk',Math.min(2.35,flat(p,lane)/(e.speed*1.86)+.38))
      e.goal=lane;e.prowl='cutoff';e.stalled=e.watch=0
     }
    }
    if(tracking&&!e.prowl&&!bound&&!press&&!e.stun&&focused&&d>2.5&&d<10&&e.watch>.24&&!e.sideStep&&e.dodge<=0)evade(e,p)
    if(press&&e.state==='stalk'&&!bound)change(e,'rush',2.5)
    const stalk=e.state==='stalk'
    if(e.sideStep>0&&!bound&&!press&&!e.stun){
     // Integrate the eased displacement so the lunge always covers
     // the same ground, including the last fraction of a frame.
     const before=e.sideStep
     e.sideStep=Math.max(0,before-dt)
     const step=1.56*(T.MathUtils.smoothstep(before,0,.38)-T.MathUtils.smoothstep(e.sideStep,0,.38))
     moveBy(p,e.sidex*step,e.sidez*step,.3)
     moving=clamp(step/(dt*3+.0001),0,1)
    }else if(d<2.3&&pressure(e)>=2&&!stalk&&e.ambush<t){
     e.ambush=t+1;e.side*=-1;flank(e)
    }else if(d<1.49&&e.wait<=0&&!e.stun&&pressure(e)<2&&visible(hero,center)&&!sun.unsafe(p.x,p.z,.49)){
     e.struck=false;sound('snarl',e);change(e,'strike',e.kind==='Ravager'?.48:e.id===7?.73:.59)
    }else if(!e.stun){
     if(stalk&&flat(e.goal,p)<.55&&!e.hidden){e.hidden=true;e.clock=rand(.68,1.44)}
     if(!bound&&!press&&!e.escaped&&e.hp<e.maxHp*.46&&seen&&d>2.2){
      e.escaped=true;e.cooldown=3.1;e.flinch=false;e.side*=-1;flank(e)
     }else if(tracking&&!bound&&!press&&e.cooldown<=0&&(e.flinch||e.watch>.73&&d>2||e.stalled>.7||!stalk&&e.clock<0)){
      vanish(e)
     }else if(stalk&&(e.clock<0||e.hidden&&!seen&&e.clock<.53||d<3)){
      if(e.hidden&&e.escaped&&!seen&&!bound&&e.hp<e.maxHp*.46){e.hp+=Math.ceil(e.maxHp*.14);e.escaped=false}
      change(e,'rush',rand(2.45,4.4));sound('growl',e)
     }else if((d>1.2||stalk)&&!(stalk&&e.hidden)){
      const speed=e.speed*(e.pin>0?.16:e.wet>0?.48:press?1.24:1)*(stalk?(seen?.91:1.07):(d<5?2.14:1.73))
      const x=p.x,z=p.z
      e.drive=Math.min(1,e.drive+dt*4.3)
      const accel=.34+.66*e.drive,brake=stalk?1:.71+.29*T.MathUtils.smoothstep(d,1.4,2.33)
      navigate(p,stalk?e.goal:tracking&&sight&&!stairs?tactics.approach(e,d):e.memory,speed*dt*accel*brake*(e.push||1),e)
      for(const f of enemies){
       if(f===e||f.hp<=0||heightAboveFloor(f.g.position)>.5||f.state==='swarm')continue
       const a=f.g.position,b=flat(p,a)
       if(b<.83&&b>.001)moveBy(p,(p.x-a.x)*dt*3,(p.z-a.z)*dt*3,.28)
      }
      moving=clamp(Math.hypot(x-p.x,z-p.z)/(dt*2.5+.00001),0,1)
      // Turn the hips into the route, with the head free to track prey.
      // This matters most along a beam, where the route runs sideways.
      if(moving>.08&&d>=1.58){
       const yaw=Math.atan2(p.x-x,p.z-z)
       faceHeading(e,yaw,dt,stalk?4.7:7.3)
       const offset=Math.atan2(e.memory.x-p.x,e.memory.z-p.z)-yaw
       if(tracking)glance=clamp(Math.atan2(Math.sin(offset),Math.cos(offset)),-.87,.87)
      }
      e.stalled=moving<.14?e.stalled+dt:0
     }
    }
   }
  }
  gestureWeights(e,dt)
  if(!moving)e.drive=Math.max(0,e.drive-dt*7)
  const blend=1-Math.exp(-dt*11)
  e.glance+=(glance-e.glance)*blend
  e.crouch+=(low-e.crouch)*blend;e.pace+=(moving-e.pace)*blend
  e.air+=((e.state==='jump'||e.state==='dive'||e.state==='drop'?1:0)-e.air)*blend
  e.anim+=dt*(2.2+e.pace*8.8+e.air*2)
  const focus=tracking?hero:e.memory
  const look=Math.asin(clamp(forward.subVectors(focus,p).addScaledVector(e.normal,-(1.78-.56*e.crouch)).normalize().dot(e.normal),-.8,.8))
  e.reachLimit=clamp(flat(p,hero)-.48,.34,1.25)
  e.attackPose=attack
  e.pose(e.anim,e.pace,attack,Math.min(1,e.stun*5),e.crouch,e.air,warned,e.state==='idle'?e.scanPitch:e.state==='dive'||e.state==='search'?0:look*.73,dt)
  if(e.footfall&&d<8&&!e.fear){
   if(e.state==='rush'&&sight)sound(e.footfall<0?'strideL':'strideR',e)
   else if((e.state==='idle'||e.state==='search')&&room===sector(p.x,p.z)){
    sound(e.footfall<0?'paceL':'paceR',e)
   }
  }
  if(e.rising>0){
   e.rising=Math.max(0,e.rising-dt)
   e.blendFromPose(1-T.MathUtils.smoothstep(e.rising,0,.44))
  }
 }
 function swarmCenter(e,out){
  const u=clamp(1-e.clock/e.duration,0,1),f=u*u*(3-2*u),w=4*f*(1-f)
  out.lerpVectors(e.source,e.sink,f).addScaledVector(e.bend,w)
  out.y+=e.arc*w
 }
 function reform(e,point){
  e.flock.cloud.visible=false;e.g.visible=true;e.g.scale.setScalar(1)
  e.g.position.copy(point);e.g.position.y=Math.max(floorY(point.x,point.z),point.y-.82)
  drop(e)
 }
 function track(e,where){
  e.active=true;e.memory.copy(where);search(e)
  e.clock=e.duration=12
 }
 // Send animation controls rather than bone matrices. The guest runs
 // the same pose solver without starting a second AI or resolving hits.
 function sample(e){
  if(e.hp<=0||e.sealed)return null
  const row=[...e.g.position.toArray(),...e.g.quaternion.toArray(),e.hp,
   e.state==='down'?e.down:0,e.pace,e.attackPose,e.crouch,e.air,e.stun,+!!e.ward,e.wet]
  if(e.state==='swarm')row.push(...e.source.toArray(),...e.sink.toArray(),...e.bend.toArray(),e.arc,1-e.clock/e.duration)
  return row.map(v=>Math.round(v*100)/100)
 }
 function receive(e,row){
  const arriving=e.state!=='swarm'
  const n=e.network??={p:new V(),q:new T.Quaternion()}
  n.p.fromArray(row);n.q.fromArray(row,3).normalize()
  const [hp,fallen,pace,attack,low,air,stun,ward,wet]=row.slice(7)
  if(e.hp<=0||e.g.position.distanceToSquared(n.p)>6.25)e.g.position.copy(n.p)
  e.death=0;e.ward=!!ward;e.wet=wet;e.g.visible=true
  if(fallen){
   if(e.state!=='down')down(e,fallen)
   e.down=fallen
  }else{
   if(e.state==='down'||e.state==='swarm')change(e,'idle')
   e.pace=pace;e.attackPose=attack;e.crouch=low;e.air=air;e.stun=stun
   if(row.length>16){
    e.source=new V().fromArray(row,16);e.sink=new V().fromArray(row,19)
    e.bend=new V().fromArray(row,22);e.arc=row[25]
    change(e,'swarm',1);e.clock=1-row[26]
    if(arriving&&e.kind==='Shadow')sound('shadowSlip',e)
   }else {e.flock.cloud.visible=false;e.g.scale.setScalar(1)}
  }
  e.hp=hp
 }
 function playback(e,dt,t){
  const n=e.network,k=1-Math.exp(-dt*28)
  if(e.state==='down'){recover(e,dt);return}
  e.g.position.lerp(n.p,k);e.g.quaternion.slerp(n.q,k)
  if(e.state==='swarm'){
   const u=1-e.clock,scale=Math.max(0,1-Math.min(u,1-u)*5)
   e.g.visible=e.kind!=='Shadow'&&scale>.02;e.g.scale.setScalar(e.kind==='Shadow'?1:scale)
   e.flock.fly(t,u,e.source,e.sink,e.arc,e.bend)
   return
  }
  if(casting(e)&&e.cast.elapsed<e.cast.wind)warning(e)
  e.anim+=dt*(2.2+e.pace*8.8+e.air*2)
  e.pose(e.anim,e.pace,e.attackPose,Math.min(1,e.stun*5),e.crouch,e.air,0,0,dt)
  if(e.footfall&&flat(e.g.position,hero)<8)sound(e.footfall<0?'strideL':'strideR',e)
 }
 return {reset,track,step,sample,receive,playback,mirrorAttacks,relocate,visible,down,swarmCenter,reform,hear,update,alertLevel,rebuild,quiet(){noise=0;tactics.reset()},get noise(){return noise}}
}
