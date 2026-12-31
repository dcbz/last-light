import * as T from './three.js'
import {group,mesh,lit,box,oval,line,glow,compact,pool,V,PI} from './scene.js'
import {pbr} from './hunter-surfaces.js'
import {blinds,floorY,inWood} from './abbessberg.js'
import {solidBox,hitSolid} from './solids.js'

// Continuous pleated panels. Ring coordinates are height, half width,
// half depth and the sweep of the cloth toward the back of the head.
function habit(parent,mat,rings){
 const p=[],uv=[],ix=[],n=36
 for(const [j,[y,w,d,z]] of rings.entries())for(let k=0;k<=n;k++){
  const a=k*2*PI/n,fold=1+.065*Math.cos(9*a+j*.22)+.024*Math.sin(5*a)
  p.push(w*Math.sin(a)*fold,y,z+d*Math.cos(a)*fold)
  uv.push(k/n,j/(rings.length-1))
  if(j&&k){
   const i=j*(n+1)+k
   ix.push(i-n-2,i-n-1,i,i-n-2,i,i-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 mesh(parent,geo,mat)
}

function rifleman(scene,index){
 const g=group(scene),torso=group(g,0,1.35,0),cloak=group(g),legs=[]
 const cloth=pbr('wool',[0xb52424,0x93233c,0xbb3b22][index],.76)
 const leather=pbr('hide',0x372528,.84),iron=pbr('metal',0x4e5055,.68)
 const gold=pbr('metal',0xf2b25e,.62),mask=pbr('metal',0xe1cdb1,.45),ember=lit(0xff4a14)
 ember.color.multiplyScalar(3.4)
 pool(g,0,0,1.45,1.2,0,.92,.026)
 habit(cloak,cloth,[[.19,.35,.3,-.09],[.52,.28,.23,-.04],[.96,.196,.14,0],[1.1,.19,.14,0]])
 habit(cloak,leather,[[.88,.22,.174,0],[.99,.21,.161,0]])
 box(cloak,gold,0,.94,.17,.092,.076,.022)
 for(const s of [-1,1]){
  const leg=group(g,s*.14,.52,s*.05)
  line(leg,leather,[0,0,0],[0,-.46,0],.102,.072)
  oval(leg,leather,0,-.44,.043,.09,.078,.154)
  compact(leg);legs.push(leg)
 }
 habit(torso,leather,[[-.43,.18,.137,0],[-.2,.225,.152,0],[.06,.25,.165,0],[.17,.115,.11,0]])
 habit(torso,cloth,[[-.08,.352,.235,-.03],[.056,.322,.207,0],[.148,.21,.181,0],[.21,.138,.128,0]])
 habit(torso,cloth,[[.098,.202,.15,-.044],[.234,.173,.156,-.018],[.397,.16,.167,.023],[.51,.122,.12,.014],[.591,.033,.032,-.06],[.6,0,0,-.08]])
 oval(torso,leather,0,.316,.135,.145,.18,.1)
 oval(torso,mask,0,.312,.191,.108,.145,.065)
 const arms=group(torso,-.124,.04,.13)
 // The support hand, firing hand and stock share the same shoulder pivot.
 for(const s of [-1,1]){
  const shoulder=[.23*s+.124,-.015,-.105],elbow=[.265*s+.124,-.179,.012]
  const hand=[s<0?.032:0,-.058,s<0?.22:.5]
  line(arms,leather,shoulder,elbow,.093,.078)
  line(arms,iron,elbow,hand,.079,.057)
  oval(arms,leather,...hand,.076,.072,.082)
  line(torso,gold,[s*.145,.09,.15],[s*.194,-.072,.167],.009)
  line(cloak,gold,[s*.087,.94,.161],[s*.176,.2,.176],.008)
  line(cloak,leather,[s*.114,.94,.133],[s*.206,.2,.133],.038,.049,6)
  line(torso,gold,[s*.23,-.067,.154],[0,-.072,.209],.009)
  oval(torso,leather,s*.053,.34,.252,.044,.028,.014)
  oval(torso,ember,s*.053,.34,.264,.022,.009,.007)
  line(torso,gold,[s*.095,.39,.232],[0,.35,.265],.009)
 }
 line(torso,gold,[0,.348,.255],[0,.188,.24],.016,.003)
 box(torso,gold,0,-.108,.222,.026,.17,.014)
 box(torso,gold,0,-.078,.222,.1,.022,.014)
 compact(cloak)
 torso.remove(arms);compact(torso);torso.add(arms)
 const gun=arms
 box(gun,leather,0,0,.24,.094,.102,.62)
 box(gun,iron,0,.047,.32,.102,.08,.24)
 line(gun,iron,[0,.067,.38],[0,.067,.99],.038,.026)
 for(const z of [.25,.47,.54,.9,.977])line(gun,gold,[0,.067,z],[0,.067,z+.022],.041)
 box(gun,iron,0,.114,.904,.014,.04,.021)
 compact(gun)
 const tell=glow(gun,0,.067,1.025,0xff6a21,.7,.7,0)
 const flash=glow(gun,0,.067,1.03,0xffe39a,1.6,1.6,0)
 function pose(e,t){
  const dead=!e.hp,fall=dead?Math.min(1,e.fall*2):0
  g.visible=!dead||e.fall<1.8
  g.rotation.y=e.yaw
  const step=Math.sin(t*13)*e.walk,duck=e.duck
  legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*step*.58)
  torso.position.y=1.35-duck+.012*Math.sin(3*t+index)+.023*Math.abs(step)
  torso.rotation.z=-.045+step*.052
  torso.rotation.x=-e.recoil*.83-fall*.25+duck*.31
  cloak.scale.y=1-duck*.78
  gun.rotation.x=e.mode===AIM?-e.pitch:e.mode===HIDE?1.18:.6
  gun.position.z=.13-e.recoil*.45
  tell.material.opacity=e.mode===AIM?Math.min(1,1.42-e.timer):0
  flash.material.opacity=Math.max(0,1-(t-e.lastShot)/.094)
  g.rotation.x=-fall*fall*1.45
  g.position.y=.68+fall*.15
  if(dead)g.position.y-=Math.max(0,e.fall-1)*1.2
 }
 return {g,torso,pose,muzzle:tell}
}

const HIDE=0,STEP=1,AIM=2,RETURN=3
const q=n=>Math.round(n*100)/100
export function cultists({scene,hero,ally,open,visible,damage,hurtAlly,sound,fx,burst,replica,colliders}){
 const members=blinds.map(([x,z],i)=>{
  const e={...rifleman(scene,i),cultist:true,x:x-1.05,z,i,aim:new V(),end:new V()}
  e.hit=amount=>{
   if(replica||!e.hp)return false
   e.hp=Math.max(0,e.hp-amount)
   e.recoil=.24
   burst(e.torso.getWorldPosition(point),0,14)
   sound('hit',e.g.position)
   // A hard hit spoils the shot. Chip damage still lets them return fire.
   if(amount>=20||!e.hp)retreat(e)
   return e.hp===0
  }
  return e
 })
 const point=new V(),guest=new V(),start=new V(),impact=new V(),ray=new T.Ray()
 const boxes=colliders.map(solidBox)
 let time=0
 function reset(scale){
  time=0
  for(const e of members){
   Object.assign(e,{hp:Math.round(34*scale),mode:HIDE,timer:.25+e.i*.47,side:e.i===1?1:-1,
    recoil:0,pitch:0,yaw:PI/2,walk:0,duck:.31,fall:0,shots:0,lastShot:-1})
   e.g.position.set(e.x,.68,e.z);e.end.set(0,0,0);e.pose(e,0)
  }
 }
 function retreat(e){
  e.mode=RETURN;e.side*=-1;e.timer=1.32+e.i*.24
 }
 function report(e){
  e.muzzle.getWorldPosition(start)
  fx.trail(start,e.end,false);fx.smoke(start,.34,0xc6c0b2,.32)
  burst(start,1,9);burst(e.end,1,5)
  sound('shot',start);e.recoil=.27;e.lastShot=time
 }
 // The aim locks before discharge. Trace that exact line against the
 // scenery again, so stepping aside or breaking sight really works.
 function fire(e,target){
  e.muzzle.getWorldPosition(start)
  const chest=e.torso.getWorldPosition(point)
  if(!visible(chest,start)){retreat(e);return}
  if(chest.distanceTo(e.aim)<1.3)start.copy(chest)
  ray.origin.copy(start);ray.direction.subVectors(e.aim,start).normalize()
  let range=29
  for(const box of boxes)if(hitSolid(ray,box,point))range=Math.min(range,start.distanceTo(point))
  if(target&&visible(start,target)){
   ray.closestPointToPoint(target,impact)
   const d=start.distanceTo(impact)
   if(d<range&&impact.distanceTo(target)<.43){
    range=d
    if(target===hero)damage(e,11)
    else hurtAlly(11)
   }
  }
  ray.at(range,e.end)
  e.shots++;report(e);retreat(e)
 }
 function move(e,z,dt){
  const p=e.g.position,d=z-p.z
  p.z+=Math.sign(d)*Math.min(Math.abs(d),dt*2.76)
  e.walk=Math.min(1,Math.abs(d)*6)
  return Math.abs(d)<.03
 }
 function think(e,dt,a,b){
  const p=e.g.position
  if(!a&&!b&&e.mode!==HIDE&&e.mode!==RETURN)retreat(e)
  if(e.mode===RETURN){
   if(move(e,e.z,dt)){e.mode=HIDE;sound('rack',p)}
   return
  }
  if(!a&&!b)return
  if(e.mode===HIDE){
   if((e.timer-=dt)>0)return
   // Try the opposite edge first on successive sorties. A hunter who
   // has circled behind the stone can catch them in their hiding spot.
   for(const side of [e.side,-e.side,0]){
    const z=e.z+side*1.83
    point.set(e.x,2.13,z)
    if(!open(e.x,z,.3))continue
    const left=a&&visible(point,a),right=b&&visible(point,b)
    if(!left&&!right)continue
    e.guest=right&&(!left||b.distanceToSquared(point)<a.distanceToSquared(point))
    e.destination=z;e.mode=STEP
    if(side)e.side=side
    break
   }
   e.timer=.27
   if(e.mode!==STEP)return
  }
  const target=e.guest?b:a
  if(!target){retreat(e);return}
  if(e.mode===STEP){
   e.yaw=Math.atan2(target.x-p.x,target.z-p.z)
   if(!move(e,e.destination,dt))return
   e.mode=AIM;e.timer=1.18;e.walk=0;sound('click',p)
  }
  if(e.timer>.42){
   if(!visible(point.set(p.x,2.13,p.z),target)){retreat(e);return}
   e.aim.copy(target)
   const dx=target.x-p.x,dz=target.z-p.z
   e.yaw=Math.atan2(dx,dz);e.pitch=Math.atan2(target.y-2.14,Math.hypot(dx,dz))
  }
  if((e.timer-=dt)<=0)fire(e,target)
 }
 function tick(dt){
  time+=dt
  const a=inWood(hero.x,hero.z)?hero:null,s=replica?null:ally()
  const b=s&&!s.down&&s.hp>0&&inWood(s.x,s.z)?guest.set(s.x,floorY(s.x,s.z)+1.65,s.z):null
  for(const e of members){
   if(!e.hp)e.fall+=dt
   else if(!replica)think(e,dt,a,b)
   e.recoil=Math.max(0,e.recoil-dt*2)
   e.duck=T.MathUtils.damp(e.duck,e.mode===HIDE?.31:0,10,dt)
   e.pose(e,time)
  }
 }
 function trace(ray,best){
  let result
  for(const e of members)if(e.hp){
   const {x,y,z}=e.g.position
   for(const [zone,low,high,w] of [['head',1.48,1.95,.18],['body',.61,1.48,.282],['limb',0,.61,.24]]){
    hit.min.set(x-w,y+Math.max(0,low-e.duck),z-w)
    hit.max.set(x+w,y+high-e.duck,z+w)
    if(ray.intersectBox(hit,point)){
     const d=point.distanceTo(ray.origin)
     if(d<best){best=d;result={target:e,zone,best}}
    }
   }
  }
  return result
 }
 const hit=new T.Box3()
 function splash(p){
  let n=0
  for(const e of members)if(e.hp&&e.torso.getWorldPosition(point).distanceTo(p)<3.2&&visible(p,point)){
   e.hit(36);n++
  }
  return n
 }
 function snapshot(){
  return members.map(e=>[q(e.hp),q(e.g.position.z),q(e.yaw),e.mode,q(e.timer),q(e.pitch),e.shots,...e.end.toArray().map(q)])
 }
 function mirror(rows){
  if(!replica||!rows)return
  rows.forEach(([hp,z,yaw,mode,timer,pitch,shots,x,y,v],i)=>{
   const e=members[i]
   if(e.hp>hp){burst(e.torso.getWorldPosition(point),0,12);e.recoil=.21}
   Object.assign(e,{hp,yaw,mode,timer,pitch,walk:+(mode===STEP||mode===RETURN)})
   e.g.position.z=z
   if(shots>e.shots){e.end.set(x,y,v);e.pose(e,time);report(e);e.shots=shots}
  })
 }
 return {members,reset,tick,trace,splash,snapshot,mirror}
}
