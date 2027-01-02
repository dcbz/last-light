import {restingPlaces} from './thrall-rest.js'
import {crossings,climbStep} from './thrall-climb.js'
import {fallRig,bodyPile} from './thrall-fall.js'
import * as T from './three.js'
import {currentMap,annex,floorY,sector,inLight,inTorchlight,graves} from './layout.js'
import {thrallModel} from './thrall-model.js'

const {sin,cos,atan2,hypot,min,max,abs}=Math
const V=T.Vector3
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)

// Vampires keep their individual tactics. The much larger
// ground packs use one distance field and steer apart at close range.
export function thralls({scene,shielded,mobile,replica=false,hero,groundCover,open,walkable,idx,cx,cz,dirs,flood,moveBy,navigate,visible,damage,ally,hurtAlly,pressure,
 sound,burst,blood,feedback,say,breaches,water,traps,trigger,onKill}){
 // Co-op pressure (owner ruling): with a second seat the table passes a
 // horde multiplier; solo passes nothing and the cap is exact.
 const capacity=Math.round((mobile?56:80)*(pressure||1)),pile=bodyPile(mobile),{draw,drop:collapse,settle,clear}=thrallModel(scene,capacity,pile.limit)
 const crowd=Array.from({length:capacity},(_,id)=>({
  id,thrall:true,live:false,rag:fallRig(pile),fall:0,kind:'Thrall',side:id%2?1:-1,lean:.074*sin(id*13),
  down:0,rise:1,land:0,pushes:0,roaming:false,fade:0,
  g:{position:new V()},head:new V(),chest:new V(),trail:new V(),
  limbs:[0,1].map(()=>({shoulder:new V(),elbow:new V(),hand:new V(),knee:new V(),foot:new V()})),
  size:.95+.11*((id*7%13)/12)
 }))
 const rest=restingPlaces(groundCover,crowd,open,moveBy)
 const routes=crossings(groundCover,idx,open,walkable,crowd)
 const field=new Int16Array(walkable.length)
 // Two heads, two distance fields: a thrall hunting the second seat has to
 // be able to walk UP, away from the hero, which the hero's own field
 // forbids. Solo never floods the second array, so the solo crowd reads
 // exactly the one it always did.
 const allyField=new Int16Array(walkable.length)
 let allyCell=-1
 const push=new V(),origin=new V(),hit=new V(),sphere=new T.Sphere(),box=new T.Box3()
 let landDelay,cell,alive,serial,damageDelay,allyDelay,callDelay,escapeDelay,tide,events,near
 let audioDelay,footDelay,searDelay
 let drifters=0,roamDelay=1.8,ambient=true
 let quietCap,bodyHits,speedScale,packScale
 const pending=[]
 function rebuild(){cell=allyCell=-1;routes.rebuild()}
 function reset(level=0,curse){
  bodyHits=level===2?3:2
  quietCap=Math.round((level===2?11:7)*(pressure||1))
  speedScale=curse?.speed||1
  packScale=curse?.brood||(level===2?1.25:1)
  clear();pile.clear()
  audioDelay=footDelay=searDelay=0
  cell=allyCell=-1;landDelay=alive=serial=damageDelay=allyDelay=callDelay=escapeDelay=tide=events=0
  near=false;pending.length=0
  drifters=0;roamDelay=1.8
  for(const e of crowd){e.live=false;e.fall=0}
  draw(crowd)
 }
 function drop(e,how,point=e.chest,dir=null,force=2.85,guestPool=false){
  if(!e.live)return
  if(!dir){
   push.subVectors(e.chest,hero).setY(0).normalize()
   if(how==='sun'||how==='holy')push.set(-sin(e.angle),.12,-cos(e.angle))
   dir=push
  }
  const burn=how==='holy'||how==='sun'
  if(burn){
   ignite(e,point)
   feedback?.(e,how==='sun'?-2:-1,dir)
  }
  collapse(e,dir,point,how,force,groundCover)
  e.climb=e.rest=null
  e.predicted=replica;e.hp=0;e.live=false;e.fall=.001;alive--;onKill(e,guestPool)
  if(e.roaming){e.roaming=false;drifters--}
  burst(point,burn?3:1,burn?14:7,1.38)
  if(how==='hit'||how==='stake'){
   blood.hit(point,dir,force>4?1.65:1.28)
   sound('thrallHit',e)
  }
 }
 function ignite(e,point){
  e.charred=true
  // A mine may catch an entire wave. Share the hiss, but let every
  // body char and shed embers independently.
  if(searDelay<=0&&distance(point,hero)<19){
   sound('scald',point);sound('sear',e);searDelay=.17
  }
 }
 function flinch(e,point,dir,force,leg){
  const x=cos(e.angle),z=-sin(e.angle)
  e.hitSide=Math.sign((point.x-e.chest.x)*x+(point.z-e.chest.z)*z)||e.side
  e.across=dir.x*x+dir.z*z
  e.back=dir.z*x-dir.x*z
  e.shock=min(1.26,force/3.4)
  e.hitLeg=leg;e.hurt=.28
 }
 // Resolve a visible limb against the animated hit rig. The endpoint
 // identifies the matching constraint in fallRig, not a random body part.
 function limbAt(e,point){
  let closest=Infinity,part=0
  for(let i=0;i<2;i++){
   const l=e.limbs[i]
   const arm=min(point.distanceToSquared(l.elbow),point.distanceToSquared(l.hand),point.distanceToSquared(l.shoulder))
   const leg=min(point.distanceToSquared(l.knee),point.distanceToSquared(l.foot))
   if(arm<closest){closest=arm;part=7+i}
   if(leg<closest){closest=leg;part=11+i}
  }
  return part
 }
 // Both cane strikes count as two body hits. Only a lethal projectile may
 // sever a limb. Shoves and stakes use the intact collapse path.
 function shoot(e,zone,point=e.chest,dir=null,force=2.85,hits=1){
  if(!e.live||shielded?.(e))return false
  dir??=push.subVectors(e.chest,hero).normalize()
  const limb=zone==='limb'||zone==='body'&&point.y<e.g.position.y+.57
  const cut=zone==='head'?4:limb?limbAt(e,point):0
  if(zone==='head'||e.hp<=hits){
   e.cut=cut
   feedback?.(e,cut||1,dir)
   sound(cut?'rend':'flesh',point)
   drop(e,'hit',point,dir,force)
   if(cut)burst(point,1,15,2)
   return true
  }
  feedback?.(e,0,dir)
  flinch(e,point,dir,force,cut>8)
  e.hp-=hits;e.swing=0;e.wait=max(e.wait,.32)
  e.stun=max(e.stun,.15)
  if(e.rest&&!e.track)remember(e,e.tg||hero,3.1)
  blood.hit(point,dir,.8)
  sound('flesh',point);sound('thrallHit',e)
  return false
 }
 // A reliable effect can arrive before or just after a world snapshot.
 // Never apply host damage twice, or attach it to a recycled slot.
 function reaction(id,generation,code,yaw){
  const e=crowd[id]
  if(!e||generation!==e.spawnId||!e.live&&(!e.fall||e.fall>.24))return
  push.set(sin(yaw),0,cos(yaw))
  if(code===0){
   if(e.live&&e.hurt<.1){flinch(e,e.chest,push,3.45,false);sound('flesh',e.chest)}
   return
  }
  if(!e.live&&(e.cut||e.charred||e.predicted))return
  e.cut=code>1?code:0
  e.impulse=yaw
  if(code<0)ignite(e,e.chest)
  else sound(e.cut?'rend':'flesh',e.chest)
  if(!e.live)fallRemote(e)
 }
 function fallRemote(e){
  const point=e.cut===4?e.head:e.chest
  if(e.impulse!=null)push.set(sin(e.impulse),0,cos(e.impulse))
  else push.subVectors(e.chest,hero).setY(0).normalize()
  collapse(e,push,point,e.charred?'holy':'hit',e.cut?3.45:2.3,groundCover)
  burst(point,e.charred?3:1,10,1.4)
  e.fall=.001
 }
 function purge(point,radius,how='holy'){
  let count=0
  for(const e of crowd)if(e.live&&point.distanceTo(e.chest)<radius&&visible(point,e.chest)){
   push.subVectors(e.chest,point).setY(.29).normalize()
   drop(e,how,e.chest,push,2.25);count++
  }
  return count
 }
 function toll(room=0){
  for(const e of crowd)if(e.live&&sector(e.g.position.x,e.g.position.z)===room){
   e.stun=3.3;e.swing=0;e.wait=.38
  }
 }
 // A last sighting beyond a landing needs a route around the corner.
 // Budget the trip once per sighting so a lost trail still expires.
 function remember(e,point,seconds){
  const p=e.g.position
  // Grave markers carry no height; the hero's trail does.
  e.trail.set(point.x,point.y??0,point.z)
  const crossing=annex(p.x,p.z)||annex(point.x,point.z)
  e.track=crossing?max(seconds,min(9,(distance(p,point)+4)/(e.speed*.81))):seconds
 }
 function spawn(x,z,e=crowd.find(f=>!f.live&&!f.fall),generation=serial){
  // The generation travels with the slot in co-op. Give each arrival
  // its own gait, including when a vacated slot is reused.
  let seed=Math.imul(generation+1,0x9e3779b1)
  function sample(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296
  }
  if(!e)return
  const p=e.g.position
  p.set(x,floorY(x,z),z)
  Object.assign(e,{live:true,fall:0,surge:0,hp:bodyHits,hurt:0,cut:0,charred:false,predicted:false,impulse:null,spawnId:generation,stagger:null,age:0,pace:0,stun:0,swing:0,wait:0,
   down:0,rise:1,land:0,pushes:0,roaming:false,fade:0,
   angle:atan2(hero.x-x,hero.z-z),
   phase:sample()*6.28,speed:(2.92+sample()*1.37)*speedScale,bias:sample()*2-1,
   side:sample()<.5?-1:1,lean:(sample()-.5)*.19,stride:.88+.25*sample(),
   drive:.66+.69*sample(),reach:sample()-.5,tilt:(sample()-.5)*.22,
   rhythm:1.4+sample()*1.85,offset:sample()*6.28,veer:.12+sample()*.42,
   hitch:sample()*.31,drag:sample(),flail:sample(),space:.9+.31*sample(),
   rest:null,nextRest:.82+.4*sample(),climb:null,nextClimb:.74,trip:0,nextTrip:1,spill:false,vx:0,vz:0,burst:0,bank:0})
  remember(e,hero,3.1)
  e.head.set(x,p.y+1.53,z);e.chest.set(x,p.y+1.18,z)
  alive++;serial++
  burst(p,4,4,.79)
  return e
 }
 function pack(room,count,minRange=6,rush=0){
  const partner=rush&&ally?.()
  const sites=graves[room],first=serial+tide,descent=currentMap()==='descent'
  let leader=null,groups=0
  for(let j=0;j<sites.length&&count>0&&alive<capacity;j++){
   const at=sites[(first+j)%sites.length]
   if(distance(at,hero)<minRange-1)continue
   // Reserve runners for other approaches, even when a hunter blocks
   // the first grave. Use the last available site to fill any shortfall.
   const before=count
   let remaining=j===0&&count>=8?Math.floor(count*.45):0
   if(descent&&groups<2&&j<sites.length-1)remaining=Math.floor(count/(groups?3:2))
   for(let n=0;n<38&&count>remaining&&alive<capacity;n++){
    const angle=n*2.4+first,r=.47*Math.sqrt(n)
    const x=at.x+r*sin(angle),z=at.z+r*cos(angle),k=idx(x,z)
    if(descent&&(sector(x,z)!==room||!open(cx(k),cz(k),.36)))continue
    if(!walkable[k]||!descent&&field[k]===9999||hypot(x-hero.x,z-hero.z)<minRange)continue
    // Cell centres already have wall clearance. Never stack a fresh
    // runner on a living body or put it inside solid scenery.
    const X=cx(k),Z=cz(k)
    if(descent&&hypot(X-hero.x,Z-hero.z)<minRange)continue
    if(partner&&hypot(X-partner.x,Z-partner.z)<minRange)continue
    if(crowd.some(e=>e.live&&hypot(X-e.g.position.x,Z-e.g.position.z)<.67))continue
    const e=spawn(X,Z)
    if(!e)return
    e.encounter=room;e.surge=rush
    // Before extraction, late arrivals know the ritual site, not the
    // player's location several seconds after leaving it.
    if(!tide&&!rush&&room<2)remember(e,origin.set(room===0?0:16.7,0,room===0?-3.6:.16),3.1)
    leader??=e;count--
   }
   if(count<before)groups++
  }
  if(leader)sound('horde',leader)
 }
 // Repeatable quest encounters top up a local group, so lingering at
 // an objective cannot accidentally summon a full ambient flood.
 function packSize(n){return Math.round(n*packScale)}
 function brood(room,n,rush=0,limit=Infinity){
  n=packSize(n)
  if(limit!==Infinity){
   for(const e of crowd)if(e.live&&sector(e.g.position.x,e.g.position.z)===room)limit--
   n=min(n,limit)
   if(n<=0)return
  }
  flood(idx(hero.x,hero.z),walkable,field)
  cell=idx(hero.x,hero.z)
  pack(room,n,3.5,rush)
 }
 // Drifters patrol the far halls between alarms. Unseen for six seconds
 // they melt back into the crypt: no corpse, no credit, slot released.
 function despawn(e){
  if(!e.live)return
  if(e.roaming)drifters--
  e.live=false;e.roaming=false;e.fade=0;alive--
  roar(e);burst(e.chest,4,6,.7)
 }
 function wander(count){
  flood(idx(hero.x,hero.z),walkable,field)
  cell=idx(hero.x,hero.z)
  const here=sector(hero.x,hero.z),rooms=graves.length,partner=ally?.()
  for(let i=0;i<count;i++){
   // Let one member of each pair be glimpsed at a distance. Keep a
   // hidden alternative when masonry blocks every long sightline.
   let site,seen=false
   for(let k=1;k<=rooms&&!seen;k++){
    const room=(here+k+serial*2%(rooms-1))%rooms,sites=graves[room]
    for(let n=0;n<sites.length;n++){
     const at=sites[(serial*3+k+n)%sites.length],j=idx(at.x,at.z)
     const x=cx(j),z=cz(j),range=hypot(x-hero.x,z-hero.z)
     if(!walkable[j]||field[j]===9999||range<11.5||range>23||
      partner&&hypot(x-partner.x,z-partner.z)<11.5||
      crowd.some(f=>f.live&&hypot(x-f.g.position.x,z-f.g.position.z)<1.65))continue
     seen=i%2===1||visible(origin.set(x,floorY(x,z)+1.15,z),hero)
     if(!site||seen)site={x,z,trail:sites[(serial+k+5)%sites.length]}
     if(seen)break
    }
   }
   if(!site){serial++;continue}
   const e=spawn(site.x,site.z)
   if(!e)return
   drifters++
   e.roaming=true;e.fade=6
   if(i%2&&e.spawnId%3===2)remember(e,site.trail,2.4)
   else e.track=0
  }
 }
 // The alarm recruits existing drifters before the director fills the
 // remaining slots. Leave the halls quiet until that rush has passed.
 function rally(pause=14){
  roamDelay=max(roamDelay,pause)
  for(const e of crowd)if(e.live&&e.roaming){
   e.roaming=false;drifters--;e.surge=max(e.surge,14)
  }
 }
 function roar(e){
  if(sector(e.g.position.x,e.g.position.z)===sector(hero.x,hero.z))sound('growl',e)
 }
 function director(dt,ms){
  if(ms.escape){
   escapeDelay-=dt
   if(escapeDelay>0)return
   if(!tide){
    pending.length=0
    if(ms.level===1){pack(4,8);pack(3,12);pack(1,9);pack(2,4)}
    else {pack(2,12);pack(0,14);pack(1,4);pack(3,3)}
   }else{
    // Keep feeding the nave ahead of a sprinting player as well as
    // pursuing through the crypt doors. Cleared lanes stay clear briefly.
    pack(tide%2?0:sector(hero.x,hero.z),10,6.8)
    pack(tide%2?sector(hero.x,hero.z):1,6,7)
   }
   if(ms.level)pack(ms.level===1?1:3,tide?4:8,5)
   tide++;escapeDelay=(tide<4?1.24:2.1)/(1+.13*(ms.level||0))
   return
  }
  for(const [flag,bit,room] of [['bell',1,0],['font',2,1]]){
   if(!ms[flag]||events&bit)continue
   pending.push({room,wait:events?2.6:2.1,count:events?7:4,second:false})
   pending.push({room,wait:events?4.9:5.6,count:events?4:3,second:true})
   events|=bit
  }
  const next=pending[0]
  if(next&&(next.wait-=dt)<=0){
   pending.shift()
   pack(next.room,packSize(next.count))
   if(!next.second)say(next.count===4?'Thralls rising  ·  '+(bodyHits===3?'Three':'Two')+' hits or one headshot':'Thralls rising  ·  Use holy water',2)
  }
  // Patrols and hunting parties share the same quiet population budget.
  if(ambient&&!tide&&!ms.awakened&&(roamDelay-=dt)<=0){
   roamDelay=10
   if(drifters<=2&&alive<=quietCap-2)wander(2)
  }
 }
 function hear(point,radius){
  if(tide)return
  const room=sector(point.x,point.z),next=pending[0]
  if(radius>8&&next?.second&&next.room===room&&next.wait>.55){
   next.wait=max(.55,next.wait-(radius>18?1.65:.92))
  }
  for(const e of crowd)if(e.live){
   const p=e.g.position
   if(distance(p,point)<radius*(room===sector(p.x,p.z)?1:.35)){
    remember(e,point,2.8)
    if(e.roaming)e.fade=6
   }
  }
 }
 // A scattered pack searches where it last heard or saw the player.
 // Don't give it the live player flow field until contact is restored.
 function sniff(e,dt){
  const p=e.g.position,dx=e.trail.x-p.x,dz=e.trail.z-p.z
  const close=hypot(dx,dz)<.82
  let facing=atan2(dx,dz)+(close||e.track<=0?1.72*sin(e.age*1.83+e.id):.16*e.side)
  const speed=e.track>0&&!close?e.speed*.81:.21+.24*(1+sin(e.age*2+e.id))
  const x=p.x,z=p.z
  if(e.track>0&&!close&&routes.start(e,e.trail))return
  const routing=e.track>0&&!close&&(annex(p.x,p.z)||annex(e.trail.x,e.trail.z))
  if(routing){
   navigate(p,e.trail,dt*speed,e)
   facing=atan2(p.x-x,p.z-z)
  }
  e.angle+=atan2(sin(facing-e.angle),cos(facing-e.angle))*min(1,dt*5)
  if(!routing)moveBy(p,dt*speed*sin(e.angle),dt*speed*cos(e.angle),.245)
  const moved=hypot(p.x-x,p.z-z)
  e.pace+=(min(1,moved/max(.0001,dt*e.speed))-e.pace)*min(1,dt*10)
  e.phase+=moved*3.13/e.stride+dt*.51
 }
 // Use relative closing speed, not just density. Two shoulder-to-shoulder
 // runners at the same speed can stay together without tripping.
 function stumble(e,dx,dz,impact,low){
  e.spill=low||impact>4.15+e.drag*1.35
  e.trip=e.spill?.88:.43
  e.nextTrip=e.age+4.1+e.flail*3.3
  e.brace=dx*cos(e.angle)-dz*sin(e.angle)>0?1:-1
  e.wait=max(e.wait,.24);e.pace*=.7
 }
 function recover(e,dt){
  const before=e.trip,duration=e.spill?.88:.43
  e.trip=max(0,before-dt)
  const t=1-e.trip/duration
  const advance=max(0,1-3*t),side=e.brace*sin(Math.PI*t)
  const length=dt*e.speed*(e.spill?.68:.92)
  const x=sin(e.angle),z=cos(e.angle)
  moveBy(e.g.position,length*(advance*x+.29*side*z),length*(advance*z-.29*side*x),.245)
  e.phase+=dt*(advance*10+2);e.pace*=max(0,1-dt*7)
  if(e.spill&&before>.59&&e.trip<=.59&&landDelay<=0&&distance(e.g.position,hero)<10){
   sound('thud',e);landDelay=.21
  }
 }
 function pursue(e,dt,d){
  const p=e.g.position,at=idx(p.x,p.z)
  let x=e.tg.x-p.x,z=e.tg.z-p.z
  const grid=e.allyRun?allyField:field
  if(d>1.75&&routes.start(e,e.tg,grid))return
  if(d>1.42||!visible(e.chest,e.tg)){
   let best=Infinity,to=at
   for(let j=0;j<dirs.length;j++){
    const off=dirs[j],k=at+off
    if(!walkable[k]||grid[k]===9999||grid[k]>=grid[at])continue
    // A diagonal must fit past both corners of a screen or tomb.
    if(j>=4){
     const side=off===dirs[4]||off===dirs[7]?1:-1
     if(!walkable[at+side]||!walkable[k-side])continue
    }
    const dx=cx(k)-e.tg.x,dz=cz(k)-e.tg.z
    const cost=grid[k]+(j>=4?.44:0)+hypot(dx,dz)*.24+e.bias*(dx*z-dz*x)*.005
    if(cost<best){best=cost;to=k}
   }
   if(to!==at){x=cx(to)-p.x;z=cz(to)-p.z}
  }
  const length=hypot(x,z)||1,force=d<.82?-.5:d<1.06?0:1
  let vx=force*x/length,vz=force*z/length
  // Let the crowd fan out on open ground. Blend out the pull towards
  // cell centres only where a straight step actually descends the field.
  const forwardX=(e.tg.x-p.x)/max(.01,d),forwardZ=(e.tg.z-p.z)/max(.01,d)
  const ahead=idx(p.x+forwardX,p.z+forwardZ)
  const room=Number(d>2&&walkable[ahead]&&grid[ahead]<grid[at]&&walkable[idx(p.x+.5*forwardX,p.z+.5*forwardZ)])
  if(room){
   vx=.34*vx+.66*forwardX;vz=.34*vz+.66*forwardZ
  }
  let blocked=0
  const space=.73+room*(e.space-.73)*min(1,(d-2)*.65)
  const range2=max(.83**2,space*space)
  const charging=d>2.15&&e.age>=e.nextTrip&&!e.stagger&&e.pace>.52
  for(const f of crowd)if(f!==e&&(f.live||charging&&f.fall>.12&&f.fall<.94)){
   const q=f.live?f.g.position:f.chest
   const dx=p.x-q.x,dz=p.z-q.z,r2=dx*dx+dz*dz
   if(!r2||f.climb||r2>=range2)continue
   const r=Math.sqrt(r2)
   if(charging&&r2<.83**2&&abs(p.y-q.y)<.78){
    const low=!f.live||f.down>.22||f.spill&&f.trip>.18&&f.trip<.72
    const closing=-(dx*e.vx+dz*e.vz),impact=(closing+(f.live?dx*f.vx+dz*f.vz:0))/r
    if(closing>1.25*r&&impact>(low?1.5:2.65+1.25*e.drag)&&(low||r2<.68**2)){
     stumble(e,dx,dz,impact,low)
     return
    }
   }
   if(!f.live||r2>=space*space)continue
   if(dx*x+dz*z<0)blocked=max(blocked,min(1,(.49-r2)*4))
   const repel=2.3*max(0,1/r-1/.73)+.86*(1/max(.73,r)-1/space)
   vx+=dx*repel;vz+=dz*repel
  }
  vx-=blocked*force*x/length;vz-=blocked*force*z/length
  // Runners in the second rank slip towards a shoulder instead of
  // running in place. Near the hunter, keep circling between swipes.
  if(blocked||d<3.6&&e.wait>0){
   const slip=(blocked*(.59+.22*room)+(e.wait>0?.46:0))*e.side/max(.01,d)
   vx+=(e.tg.z-p.z)*slip;vz-=(e.tg.x-p.x)*slip
  }
  // Vary the line and speed continuously. Ease out of the weave near
  // contact and in a crush so the field can pull runners through doors.
  const beat=e.age*e.rhythm+e.offset
  const sway=sin(beat)+.48*sin(beat*1.71+e.bias)
  const weave=e.veer*(sway+room*.8*e.bias)*min(1,max(0,(d-1.45)*.55))*(1-blocked)
  vx+=weave*z/length;vz-=weave*x/length
  e.bank+=(weave-e.bank)*min(1,dt*6)
  e.burst=.16*sin(beat*.71)+.09*sin(beat*1.68+e.offset)
  const speed=e.speed*(1+e.burst)*(tide?1.18:1),step=dt*speed/max(1,hypot(vx,vz)),px=p.x,pz=p.z
  moveBy(p,vx*step,vz*step,.245)
  const moved=hypot(p.x-px,p.z-pz)
  const facing=d<2.4?atan2(e.tg.x-p.x,e.tg.z-p.z):atan2(x,z)+e.bank*.58
  e.angle+=atan2(sin(facing-e.angle),cos(facing-e.angle))*min(1,dt*12)
  e.pace+=(min(1,moved/max(.0001,dt*speed))-e.pace)*min(1,dt*10)
  const last=e.phase
  e.phase+=moved*3.13/e.stride+dt*.71
  if(footDelay<=0&&e.pace>.51&&distance(p,hero)<8&&Math.floor(last/Math.PI)!==Math.floor(e.phase/Math.PI)){
   sound('runnerStep',p);footDelay=.079
  }
 }
 function step(e,dt,lure){
  const p=e.g.position
  // Two heads: with a second hunter standing within twelve metres and
  // nearer than the hero, this thrall hunts that one instead. Solo has no
  // ally accessor and the target is exactly the hero, as always.
  const a=ally&&ally()
  const ad=a&&hypot(a.x-p.x,a.z-p.z),hd=distance(hero,p)
  const tg=a&&a.hp>0&&ad<12&&ad<hd?a:hero
  e.tg=tg;e.allyRun=tg===a
  const d=distance(tg,p)
  e.age+=dt;e.hurt=max(0,e.hurt-dt)
  if(e.age<.54)return
  if(breaches.some(a=>inLight(a,e.chest)))return drop(e,'sun')
  for(const pool of water.pools)if(pool.life>0&&distance(p,pool.g.position)<2.3&&
   visible(origin.copy(pool.g.position).setY(pool.g.position.y+.34),e.chest)){
   push.subVectors(e.chest,origin).setY(0).normalize()
   return drop(e,'holy',e.chest,push,2.85,pool.guest)
  }
  for(const t of traps)if(t.active&&distance(p,t.g.position)<1.32&&
   visible(origin.copy(t.g.position).setY(t.g.position.y+.28),e.chest)){
   trigger(t,e)
   if(!e.live)return
  }
  if(e.climb){
   if(climbStep(e,dt)&&footDelay<=0&&hd<9){sound('runnerStep',p);footDelay=.079}
   return
  }
  if(e.trip){
   if(e.down||e.stagger||e.stun)e.trip=0
   else return recover(e,dt)
  }
  if(e.down||e.stagger)e.rest=null
  if(e.down>0){
   // Flattened by a solid shove. The stagger engine slides them while
   // they are on their back; the last half-second is the struggle up.
   const before=e.down
   e.down=max(0,before-dt)
   // Another push during the get-up can outlast the original topple.
   e.stun=max(e.down,e.stun-dt);e.land+=dt
   if(before>.95&&e.down<=.95){sound('thud',e);burst(e.chest,4,4,.5)}
   e.rise=1-min(1,e.down/.45)
   e.pace=0
   return
  }
  e.rise=1
  if(e.stun>0){if(e.rest)rest(e,dt,false);e.stun=max(0,e.stun-dt);e.pace=0;return}
  if(lure&&!e.swing&&d>1.7&&distance(lure,p)<12&&sector(lure.x,lure.z)===sector(p.x,p.z)&&
    visible(e.chest,origin.copy(lure).setY(lure.y+.45))){
   e.trail.copy(lure);e.track=.45
   if(!e.rest||!rest(e,dt,false))sniff(e,dt)
   return
  }
  // A fresh wave follows the flow field through doorways until it
  // reaches the hunters. Losing sight works normally after the rush.
  if(e.surge>0){
   e.surge=max(0,e.surge-dt)
   if(!e.surge)e.fade=8
  }
  if(!tide&&!e.surge){
   e.track=max(0,e.track-dt)
   const room=sector(tg.x,tg.z)
   const reach=room!==sector(p.x,p.z)?4:room===3&&!inTorchlight(tg.x,tg.z)?5.5:11
   // A survivor can be shaken off after the rush. Keep it while either
   // player can see it, reusing the attack check for the primary target.
   const seen=(d<reach||e.fade>0)&&visible(e.chest,tg)
   if(e.fade>0){
    if(seen||a&&visible(e.chest,tg===a?hero:a))e.fade=e.roaming?6:8
    else if((e.fade-=dt)<=0)return despawn(e)
   }
   if(d<reach&&seen){
    if(e.roaming){e.roaming=false;if(drifters)drifters--;roar(e)}
    remember(e,tg,2.6)
   }
   else if(!e.swing){
    if(!rest(e,dt,d>7&&!e.track&&!e.stagger))sniff(e,dt)
    return
   }
  }
  if(e.rest&&rest(e,dt,false))return
  if(d<7){
   near=true
   if(callDelay<=0){sound('thrall',e);callDelay=tide?.62:1.29}
  }
  e.wait-=dt
  if(e.swing>0){
   const before=e.swing
   e.swing=max(0,before-dt);e.pace*=max(0,1-10*dt)
   if(before>.26&&e.swing<=.26&&d<1.58&&(tg===a?allyDelay:damageDelay)<=0&&visible(e.chest,tg)){
    if(tg===a){allyDelay=.46;hurtAlly?.(e,tide?6:4)}
    else{damageDelay=.46;damage(e,tide?6:4)}
   }
  }else if(d<1.34&&e.wait<=0&&visible(e.chest,tg)){
   e.angle=atan2(tg.x-p.x,tg.z-p.z);e.swing=.62;e.wait=1.26+.21*sin(e.offset+e.age*1.76)
   sound('thrallClaw',e)
  }else pursue(e,dt,d)
 }
 // Resolve contact even during a swing. Charging through the front
 // rank pushes runners aside without trapping the camera in a body.
 function separate(e){
  const p=e.g.position
  let x=0,z=0
  for(const f of crowd)if(f!==e&&f.live){
   const dx=p.x-f.g.position.x,dz=p.z-f.g.position.z,r2=dx*dx+dz*dz
   if(r2>=.61*.61||!r2||f.climb)continue
   const push=.42*(.61/Math.sqrt(r2)-1)
   x+=dx*push;z+=dz*push
  }
  const dx=p.x+x-hero.x,dz=p.z+z-hero.z,d=hypot(dx,dz)
  if(d<.86){
   x+=.86*(d?dx/d:sin(e.angle))-dx
   z+=.86*(d?dz/d:cos(e.angle))-dz
  }
  if(x||z)moveBy(p,x,z,.245)
 }
 // Only the authority navigates and attacks. Keep the last authoritative
 // coordinates for gameplay and advance a separate visual pose between packets.
 function follow(e,dt){
  const target=e.g.position,p=e.shown
  if(!p)return
  const x=p.x,z=p.z
  p.lerp(target,p.distanceToSquared(target)>4?1:1-Math.exp(-dt*26))
  if(!e.climb)p.y=floorY(p.x,p.z)
  const moved=hypot(p.x-x,p.z-z)
  if(e.trip)e.trip=max(0,e.trip-dt)
  if(e.rest)e.angle=e.rest.angle
  else if(e.climb)e.angle=e.climb.angle
  else if(e.trip)e.angle=e.tripAngle
  else if(!e.down&&moved>.002){
   const turn=atan2(p.x-x,p.z-z)-e.angle
   e.angle+=atan2(sin(turn),cos(turn))*min(1,dt*15)
  }
  if(e.climb||e.trip||e.rest?.weight){
   e.age=max(e.age,.75)
   e.pace*=max(0,1-dt*9)
  }else{
   e.pace+=(min(1,moved/max(.001,dt*e.speed))-e.pace)*min(1,dt*12)
   e.phase+=moved*3.13/e.stride+dt*.71
  }
  e.age+=dt;e.hurt=max(0,e.hurt-dt)
  e.swing=max(0,e.swing-dt);e.down=max(0,e.down-dt)
  e.rise=1-min(1,e.down/.45)
 }
 function tick(dt,ms,lure,camera){
  const start=idx(hero.x,hero.z)
  if(!replica&&(alive||ms.bell||ms.font||ms.escape)&&cell!==start){
   flood(start,walkable,field);cell=start
   const a0=ally&&ally()
   if(a0){allyCell=idx(a0.x,a0.z);flood(allyCell,walkable,allyField)}
  }else if(ally){
   // The second seat walks the hall; the field that serves it follows.
   const a1=ally(),ac=a1?idx(a1.x,a1.z):-1
   if(ac>=0&&ac!==allyCell){allyCell=ac;flood(ac,walkable,allyField)}
  }
  if(!replica&&ms.building!=='choir'&&ms.building!=='descent')director(dt,ms)
  footDelay-=dt;audioDelay-=dt;searDelay-=dt
  damageDelay-=dt;allyDelay-=dt;callDelay-=dt;landDelay-=dt;near=false
  for(const e of crowd){
   if(e.live){
    if(replica)follow(e,dt)
    else{
     const p=e.g.position
     e.lastX=p.x;e.lastZ=p.z
     step(e,dt,lure)
    }
   }
   else if(e.fall>0){
    const before=e.fall
    e.fall+=dt
    if(e.charred&&e.fall<.69&&distance(e.chest,hero)<12&&Math.floor(e.fall*11)!==Math.floor(before*11))
     burst(e.rag.joints[e.fall<.28?4:2],3,2,.62)
    if(e.rag.advance(dt)&&landDelay<=0&&distance(e.chest,hero)<9){
     sound('thud',e);landDelay=.16
     burst(e.rag.joints[0],4,4,.45)
    }
    if(e.fall>=1.36){settle(e,e.rag.rest());e.fall=0}
   }
  }
  // Publish velocities together after steering so the contact test sees
  // the same frame of movement for the front and rear ranks.
  if(!replica)for(const e of crowd)if(e.live){
   const p=e.g.position
   e.vx=dt?(p.x-e.lastX)/dt:0;e.vz=dt?(p.z-e.lastZ)/dt:0
   if(!e.climb){separate(e);p.y=floorY(p.x,p.z)}
  }
  if(audioDelay<=0){
   audioDelay=.12
   // Build pressure from actual moving feet. A shove clears a pocket of
   // quiet, and a crowd behind cover sounds smaller until it breaks through.
   let lead,closest=25,mass=0
   for(const e of crowd)if(e.live&&!e.stun&&e.pace>.18){
    const d=distance(e.g.position,hero)
    if(d<closest){lead=e;closest=d}
    mass+=e.pace*max(0,1-d/25)**2
   }
   sound('stampede',{lead,weight:min(1,mass/13)})
  }
  draw(crowd,camera)
 }
 function trace(ray,best){
  let target,zone
  function limb(e,a,b,radius){
   const d2=ray.distanceSqToSegment(a,b,hit)
   if(d2>radius*radius)return
   const d=max(0,hit.distanceTo(ray.origin)-Math.sqrt(radius*radius-d2))
   if(d<best){target=e;best=d;zone='limb'}
  }
  for(const e of crowd)if(e.live){
   if(ray.distanceSqToPoint(e.chest)>2.56)continue
   const p=e.g.position
   const width=.29*e.size
   box.min.set(p.x-width,p.y+.024,p.z-width)
   box.max.set(p.x+width,e.chest.y+.22,p.z+width)
   if(box.max.y>p.y&&ray.intersectBox(box,hit)){
    const d=hit.distanceTo(ray.origin)
    if(d<best){target=e;best=d;zone='body'}
   }
   // Reclining can put the rib cage outside the standing hip column.
   if(e.rest?.weight){
    sphere.center.copy(e.chest);sphere.radius=.205*e.size
    if(ray.intersectSphere(sphere,hit)){
     const d=hit.distanceTo(ray.origin)
     if(d<best){target=e;best=d;zone='body'}
    }
   }
   sphere.center.copy(e.head);sphere.radius=.175*e.size
   if(ray.intersectSphere(sphere,hit)){
    const d=hit.distanceTo(ray.origin)
    if(d<best){target=e;best=d;zone='head'}
   }
   for(const l of e.limbs){
    limb(e,l.shoulder,l.elbow,.092)
    limb(e,l.elbow,l.hand,.065)
    limb(e,l.knee,l.foot,.092)
   }
  }
  if(target)return {target,zone,best}
 }
 // A dense front rank impedes a sprint. Backing away and moving
 // through a gap always work, even when surrounded.
 function stride(dx,dz){
  if(!near)return 1
  let pressure=0
  const length=hypot(dx,dz)
  for(const e of crowd)if(e.live&&e.age>.53&&e.stun<=0){
   const x=e.g.position.x-hero.x,z=e.g.position.z-hero.z
   if(x*x+z*z<1.62**2&&dx*x+dz*z>.39*length)pressure++
  }
  return max(.53,1-pressure*.17)
 }
 function jab(dir){
  let count=0
  for(const e of crowd)if(e.live&&distance(e.g.position,hero)<1.83&&
    hit.subVectors(e.g.position,hero).setY(0).normalize().dot(dir)>.39&&visible(hero,e.chest)){
   drop(e,'stake');if(++count===3)break
  }
  return count
 }
 // A recycled host slot may carry a different costume and pose. Initialize
 // every new arrival even when the replica never spawned that slot locally.
 function mirror(rows,climbs,trips,rests){
  const live=new Set(rows.map(r=>r[0]))
  for(const e of crowd)if(e.live&&!live.has(e.id)){
   // A nearby enemy removed by the host should fall on both screens.
   if(e.age>.5&&distance(e.g.position,hero)<14){
    fallRemote(e)
   }
   e.climb=null;e.live=e.roaming=false
  }
  for(const [id,x,z,generation,hp=2,rush,action=0] of rows){
   const e=crowd[id]
   if(!e)continue
   if(!e.live||generation!=null&&e.spawnId!==generation){
    spawn(x,z,e,generation??id)
    e.shown=e.g.position.clone()
   }
   if(e.hp>hp&&e.hurt<=0)e.hurt=.24
   e.hp=hp;e.surge=rush||0
   e.swing=max(0,action/100);e.down=max(0,-action/100)
   e.climb=e.rest=null;e.trip=0
   e.g.position.set(x,floorY(x,z),z)
  }
  if(rests)for(const [id,kind,weight,angle,height] of rests){
   const e=crowd[id]
   if(e?.live)e.rest={kind,weight,angle,height}
  }
  if(trips)for(const [id,time,spill,angle] of trips){
   const e=crowd[id]
   if(!e?.live)continue
   e.trip=abs(time);e.brace=Math.sign(time);e.spill=!!spill;e.tripAngle=angle
  }
  if(climbs)for(const [id,t,y,lip,height,angle] of climbs){
   const e=crowd[id]
   if(!e?.live)continue
   e.climb={t,lip,height,angle,base:e.g.position.y}
   e.g.position.y+=y
  }
  alive=drifters=0
  for(const e of crowd)if(e.live){alive++;if(e.roaming)drifters++}
 }
 reset()
 return {crowd,reset,rebuild,mirror,reaction,tick,brood,rally,hear,drop,shoot,purge,toll,trace,jab,stride,spawn,
  get bodies(){return pile.count},get bodyLimit(){return pile.limit},
  packSize,get quietCap(){return quietCap},get near(){return near},get alive(){return alive},
  get ambient(){return ambient},set ambient(v){ambient=!!v},
  // Probes for the harness: the second field exists only in a two-head hunt.
  get allyCell(){return allyCell}}
}
