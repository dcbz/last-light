import {V,group,PI} from './scene.js'
import {sector,rooms,floorY} from './descent.js'
import {order} from './descent-bestiary.js'
import {intruder} from './descent-intruders.js'
import {sculpt} from './descent-hunter-art.js'

const hunt=0,cast=1,strike=2,recover=3,stone=4,smoke=5
const types={
 hound:{kind:'Bloodhound',hp:44,height:.64,speed:4.9,radius:1.32,wind:.81,cue:'broodCall',hint:'Dodge the pounce  ·  Step out of the circle'},
 saint:{kind:'Weeping Saint',hp:68,height:1.01,speed:4.2,radius:1.91,wind:.79,cue:'shriek',hint:'Look at the Saint to stop it'},
 witch:{kind:'Bell Witch',hp:52,height:1.49,speed:1.9,radius:1.13,wind:1.84,cue:'bell',hint:'Burn the fallen  ·  Holy water silences her'},
 bearer:{kind:'Coffin Bearer',hp:87,height:1.12,speed:1.57,radius:2.26,wind:1.37,cue:'unsheathe',hint:'Break both glowing locks to stop reinforcements'},
 confessor:{kind:'Iron Confessor',hp:81,height:1.12,speed:2.07,radius:3.22,wind:1.47,cue:'unsheathe',hint:'Escape the swing and stay out of the incense'}
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const ground=p=>floorY(p.x,p.z)
const q=n=>Math.round(n*1000)/1000
const turn=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z)

export function specialists(options,state,targets,team){
 const {scene,horde,hero,health,huntlink,view,hunters,navigate,open,burst,sound,damage}=options
 const replica=!!huntlink?.replica
 const list=order.flatMap((id,index)=>{
  const r=rooms.find(r=>r.specialist===id)
  if(!r)return []
  if(!types[id])return intruder(options,state,targets,team,r,index)
  const g=group(scene),p=g.position
  const dog=id==='hound',witch=id==='witch',saint=id==='saint',bearer=id==='bearer',iron=id==='confessor'
  const e={...types[id],id,sentry:true,specialist:true,g,r,mark:new V(),locks:0,bank:0}
  const {speed,radius,wind,mark,height}=e
  e.bounds=dog?[.415,.41,.436]:[bearer?.424:.358,witch?.847:.982,.358]
  if(dog)e.muzzle=new V()
  const animate=sculpt(scene,e,targets,hero)
  targets.push(e)
  const dead=[],goal=new V(),origin=new V(),previous=new V(),remote=new V()
  let mode,time,delay,flinch,death,wave,gas,age,wall,step
  function pose(dt){
   const progress=mode===strike?Math.min(1,time/.42):0
   const leap=dog?(Math.sin(progress*PI)*.89+Math.abs(e.bank))*(e.hp?1:Math.max(0,death*2-1)):0
   const floor=ground(p)
   p.y=floor+height+leap
   e.casting=mode===cast||mode===strike
   e.frozen=mode===stone
   e.cloud=mode===smoke
   animate(dt,floor,step,mode===cast?Math.min(1,time/wind):0,mode===strike?1-progress:0,flinch,e.frozen,e.cloud,death)
  }
  function reset(){
   Object.assign(e,{hp:0,maxHp:Math.round(types[id].hp*(1+state.level*.24)*(state.seats===2?1.39:1)),
    locks:bearer?3:0,bank:0,wet:0,stun:0,routeCell:-1})
   mode=hunt;time=age=step=wave=gas=flinch=death=0;delay=witch?2.4:bearer?1.7:1
   dead.length=0;wall=null
   p.set(r.x,r.y+height,r.z);mark.set(r.x,r.y,r.z);pose(0)
  }
  function enter(){
   const party=team()
   // Favour a clear approach, with enough distance for an initial dodge.
   let best=-Infinity
   for(let j=0;j<40;j++){
    const a=j*2.4,d=2.1+j*.093
    const x=r.x+Math.sin(a)*d,z=r.z+Math.cos(a)*d
    if(!open(x,z,.5))continue
    goal.set(x,floorY(x,z)+height,z)
    const dist=Math.min(...party.map(h=>gap(h,goal)))
    const value=Math.min(6,dist)-.21*d+(party.some(h=>hunters.visible(goal,h))?1:0)
    if(value>best){p.copy(goal);best=value}
   }
   e.hp=e.maxHp
   g.rotation.y=turn(p,party.find(h=>sector(h.x,h.z)===r.i)||hero)
   if(dog){
    // Pick a run along a solid wall. Never cross an opening or a door.
    const near=p.x<r.x?-1:1
    for(const s of [near,-near]){
     const x=r.x+7.19*s,z=r.z+(p.z>r.z?1:-1)*4.82
     if(!open(x,z,.36)||open(x+s*.75,z,.28))continue
     wall=new V(x,0,z);break
    }
   }
   pose(0)
  }
  function set(next){
   mode=next;time=0
   if(mode===cast)sound(e.cue,p)
   if(mode===strike){sound(witch?'bell':dog?'wings':'guillotine',p);burst(mark,witch?4:3,14,1.4)}
  }
  function change(n){
   if(n<e.hp){
    flinch=1
    if(!n)death=1
    burst(p,n?1:3,n?8:32,n?1.5:3.7);sound(n?'flesh':'shriek',p)
   }
   e.hp=n
  }
  e.hit=amount=>{
   if(replica||!e.hp)return false
   change(Math.max(0,e.hp-amount));pose(0)
   return !e.hp
  }
  function chains(bits){
   if(e.locks&~bits){sound('glass',p);burst(p,2,16,2)}
   e.locks=bits
  }
  e.breakLock=bit=>{
   if(replica||!e.hp||!(e.locks&bit))return
   chains(e.locks&~bit)
   if(!e.locks){set(recover);delay=1.75}
   e.hit(12)
  }
  function seen(a){
   const {yaw,pitch=0}=a===hero?view():a
   const d=gap(a,p)
   return -(p.x-a.x)*Math.sin(yaw)-(p.z-a.z)*Math.cos(yaw)>.56*d&&
    Math.abs(Math.atan2(p.y+.28-a.y,d)-pitch)<1.04&&hunters.visible(p,a)
  }
  function move(to,v,dt){
   const before=previous.copy(p)
   navigate(p,to,dt*v,e)
   if(sector(p.x,p.z)!==r.i)p.copy(before)
   const d=gap(p,before)
   step=Math.min(1,d/Math.max(.001,dt*v))
   if(d>.001)g.rotation.y=turn(before,p)
  }
  function attack(seats,n,from){
   for(const a of seats){
    if(gap(a,from)>radius||!hunters.visible(from,a))continue
    const hit=n+state.level*(n>5?3:1)
    if(a===hero)damage(e,hit)
    else huntlink.hit(hit,e)
   }
  }
  function raise(at){
   if(!open(at.x,at.z,.32)||horde.crowd.some(f=>f.live&&gap(f.g.position,at)<.72))return
   const f=horde.spawn(at.x,at.z)
   if(f){f.encounter=r.i;f.surge=7;f.wait=1.1;burst(at,4,18,2)}
  }
  function impact(seats){
   if(witch){
    const corpse=dead.findIndex(a=>gap(a,mark)<.01)
    if(corpse>=0){dead.splice(corpse,1);raise(mark)}
    else if(!e.purged)horde.brood(r.i,1,7,8)
    delay=4.5
   }else if(bearer){
    attack(seats,13,p)
    if(e.locks&&wave<3){
     wave++
     for(const s of [-1,1])if(e.locks&(s<0?1:2)){
      const a=g.rotation.y+s*2.28
      goal.set(p.x+1.41*Math.sin(a),p.y,p.z+1.41*Math.cos(a))
      if(sector(goal.x,goal.z)===r.i&&seats.every(h=>gap(h,goal)>1.35))raise(goal)
     }
    }
    delay=e.locks?3.65:1.65
   }else{
    attack(seats,dog?14:saint?22:19,p)
    delay=dog?1.91:1.38
   }
   if(iron){set(smoke);gas=.68}
   else set(recover)
  }
  function think(dt,seats){
   const priority=a=>gap(a,p)+(dog?(a===hero?health():a.hp)*.069:0)
   const a=seats.sort((a,b)=>priority(a)-priority(b))[0],d=gap(a,p)
   delay-=dt;age+=dt
   if(saint&&seats.some(seen)){
    if(mode!==stone){sound('impact',p);set(stone)}
    delay=.21;return
   }
   if(mode===stone)set(hunt)
   if(mode===smoke){
    gas-=dt
    if(gas<=0){attack(seats,4,origin.copy(mark).setY(mark.y+.69));gas=.72}
    if(time>3.15)set(recover)
    return
   }
   if(mode===cast){
    if(time>=wind)set(strike)
    return
   }
   if(mode===strike){
    if(dog)move(mark,14,dt)
    if(time>=.42)impact(seats)
    return
   }
   if(mode===recover){
    if(time>.68)set(hunt)
    return
   }
   if(witch){
    g.rotation.y=turn(p,a)
    if(delay<=0){
     e.purged=false
     mark.copy(dead.at(-1)||p);mark.y=ground(mark);set(cast)
    }else if(d>6.6||!hunters.visible(p,a))move(a,speed,dt)
    return
   }
   const range=dog?5.54:radius-.21
   if(delay<=0&&(bearer&&e.locks&&wave<3||d<=range&&hunters.visible(p,a))){
    mark.copy(dog?a:p);mark.y=ground(mark)
    g.rotation.y=turn(p,a);wall=null;set(cast)
    return
   }
   if(dog&&wall&&age<2.16&&d>2.7){
    if(gap(wall,p)<.59){
     if(Math.abs(wall.z-r.z)<3){wall=null;return}
     wall.z=r.z+Math.sign(wall.z-r.z)*2.65
    }
    move(wall,speed*1.31,dt)
    if(Math.abs(p.x-r.x)>6.82&&!open(p.x+Math.sign(p.x-r.x)*.88,p.z,.3))
     e.bank=Math.sign(p.x-r.x)*Math.sign(Math.cos(g.rotation.y))*1.12
    return
   }
   if(d>1.19)move(a,speed,dt)
   else g.rotation.y=turn(p,a)
  }
  function tick(dt){
   if(!e.hp&&!death)return
   flinch=Math.max(0,flinch-dt*5)
   death=Math.max(0,death-dt*1.08)
   e.wet=Math.max(0,e.wet-dt)
   step=0
   if(replica&&e.hp){
    const diff=gap(p,remote)
    p.lerp(remote,1-Math.exp(-dt*28))
    step=mode===hunt||mode===strike?Math.min(1,diff*6):0
    time+=dt
   }else if(e.hp){
    const seats=team().filter(a=>!a.down&&sector(a.x,a.z)===r.i)
    if(seats.length){
     time=Math.min(6,time+dt)
     e.bank*=Math.exp(-dt*8)
     think(dt,seats)
    }
   }
   pose(dt)
  }
  function splash(at){
   if(!e.hp||replica)return
   if(witch){
    for(let i=dead.length-1;i>=0;i--)if(gap(dead[i],at)<3.2){
     if(gap(dead[i],mark)<.01)e.purged=true
     dead.splice(i,1)
    }
   }
   if(at.distanceTo(p)>3.2||!hunters.visible(at,p))return
   e.wet=2
   if(mode!==smoke){set(recover);delay=witch?4:1.5}
   e.hit(55)
  }
  function shove(at,reach){
   if(!e.hp||replica||iron||bearer||mode===stone||gap(at,p)>reach||!hunters.visible(p,at))return
   flinch=1;delay=1.4;set(recover)
  }
  function fell(at){
   if(witch&&e.hp&&sector(at.x,at.z)===r.i){
    dead.push(at.clone())
    if(dead.length>12)dead.shift()
   }
  }
  function snapshot(){
   return [index,Math.max(.001,q(e.hp)),q(p.x),q(p.z),q(g.rotation.y),mode,q(time),q(mark.x),q(mark.z),e.locks,q(e.bank)]
  }
  function mirror(row){
   if(!row){if(e.hp){change(0);pose(0)}return}
   const [,hp,x,z,yaw,next,t,u,v,locks,bank]=row
   remote.set(x,floorY(x,z)+height,z)
   if(!e.hp||gap(p,remote)>2)p.copy(remote)
   g.rotation.y=yaw;mark.set(u,floorY(u,v),v)
   if(mode!==next)set(next)
   time=t;chains(locks);change(hp);e.bank=bank;pose(0)
  }
  return {e,reset,enter,tick,snapshot,mirror,splash,fell,shove}
 })
 const find=r=>list.find(w=>w.e.r===r)
 return {
  reset(){for(const w of list)w.reset()},
  enter:r=>find(r)?.enter(),
  live(r){const e=find(r)?.e;return e?.hp?e:null},
  tick(dt){for(const w of list)w.tick(dt)},
  splash(at){for(const w of list)w.splash(at)},
  shove(at,reach){for(const w of list)w.shove(at,reach)},
  fell(at){for(const w of list)w.fell(at)},
  hear(p,reach){for(const w of list)w.hear?.(p,reach)},
  bound:guest=>list.some(w=>w.e.snared&(guest?2:1)),
  shielded:e=>list.some(w=>w.protect?.(e)),
  snapshot:()=>list.filter(w=>w.e.hp).map(w=>w.snapshot()),
  mirror(rows){list.forEach(w=>w.mirror(rows.find(row=>row[0]===order.indexOf(w.e.id))))}
 }
}
