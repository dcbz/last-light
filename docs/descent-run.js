import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,lit,glow,hardware,compact,limestone} from './scene.js'
import {portcullises} from './descent-doors.js'
import {specialists} from './descent-hunters.js'
import {wardens} from './descent-wardens.js'
import {rites} from './descent-tasks.js'
import {encounters} from './descent-events.js'
import {exit as dawn,floorY,altarSite,earned,rooms,doors,hidden,throne,sector,seals,sigils} from './descent.js'
import {relics,powers,shot,blade,handSize,meleeRelic} from './descent-relics.js'
import {bossMagic} from './boss-magic.js'
import {keepers} from './keepers.js'
import {lords} from './contracts.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const cues=['curse','broodCall','stormCall','siphon','unsheathe','broodCall']
const impacts=['burn','wings','thunderclap','drain','guillotine','pulse']
const keeperNames=['Cinder','Salt','Veil']
const location=p=>sector(p.x,p.z)
export function descentRun(options){
 const {scene,hero,enemies,ally,horde,hunters,sound,say,burst,damage,stats,huntlink,reshape,restore,bless,open,squads}=options
 const state={},boss=()=>enemies[7],replica=!!huntlink?.replica
 const stone=limestone(0x82746c),gold=hardware(0xffbf5e),iron=hardware(0x423740)
 const daylight=lit(0xffe8b6),red=lit(0xff3812),violet=lit(0xd782ff)
 const crown=rooms[throne],exit=group(scene,dawn[0],crown.y,dawn[1])
 exit.rotation.y=Math.atan2(crown.dx,crown.dz)
 for(const s of [-1,1])box(exit,daylight,s*1.6,2,0,.09,4,.11)
 mesh(exit,new T.TorusGeometry(1.6,.08,6,40,PI),daylight,0,4,0)
 glow(exit,0,2,0,0xffbc69,7,9,.95)
 const exchange=rooms.find(r=>r.kind==='shop')
 const merchant=keepers(scene,{shop:{x:exchange.x-1.38,z:exchange.z-5.35,yaw:.17}})
 merchant.cast[0].root.position.y=floorY(exchange.x-1.38,exchange.z-5.35)
 const altars=[],gates=[],targets=[],locks=[]
 // Host only. Retreat, a lost escort, or a second hunter crossing the
 // threshold must never restart a counterattack.
 let rallied=0
 for(const room of rooms)if(room.choices){
  for(const [k,index] of room.choices.entries()){
   const [x,z]=altarSite(room,k),g=group(scene,x,floorY(x,z),z)
   const plinth=group(g)
   cyl(plinth,stone,0,.43,0,.21,.38,.86,8)
   for(const y of [.12,.8,.91])cyl(plinth,gold,0,y,0,.4,.4,.066,8)
   compact(plinth)
   const gem=group(g,0,1.42,0),melee=meleeRelic(index),color=melee?0x80ffb1:index<10?0xff693e:index<13?0x5fdaff:index<17?0xbed0ff:0xffcf4b
   if(melee){
    const edge=lit(color)
    for(const side of [-1,1]){
     const sword=group(gem,0,0,.025*side);sword.rotation.z=side*.74
     box(sword,gold,0,-.253,0,.038,.18,.039)
     box(sword,gold,0,-.17,0,.188,.041,.052)
     box(sword,edge,0,.05,0,.046,.41,.026)
     cyl(sword,edge,0,.292,0,0,.032,.084,4)
    }
    compact(gem)
   }else mesh(gem,new T.OctahedronGeometry(.197),lit(color)).scale.y=1.4
   mesh(gem,new T.TorusGeometry(.3,.024,6,20),gold)
   glow(gem,0,0,0,color,1.5,1.5,.65)
   altars.push({room,k,index,g,gem,token:1+room.i*handSize+k})
  }
 }
 for(const d of doors)if(d.j===throne||d.j===hidden){
  const secret=d.j===hidden,g=group(scene,d.x,d.y,d.z)
  if(!d.across)g.rotation.y=PI/2
  if(secret){
   box(g,stone,0,2.4,0,4.1,4.8,.51)
   const p=rooms[d.i],mark=group(scene,d.x+(p.x-d.x)*.06,d.y+1.64,d.z+(p.z-d.z)*.06)
   mark.rotation.y=g.rotation.y
   box(mark,violet,0,0,0,.72,.72,.05).rotation.z=PI/4
   box(mark,iron,0,0,0,.56,.56,.063).rotation.z=PI/4
   for(const s of [-1,1])box(mark,violet,.03*s,.17*s,0,.061,.41,.08).rotation.z=-.32
   glow(mark,0,0,0,0xb057ff,2,2,.48)
   targets.push({g:mark,seal:true})
  }else{
   for(let i=-5;i<=5;i++)box(g,iron,i*.36,2.45,0,.15,4.9,.3)
   for(const y of [.5,2,3.8])box(g,gold,0,y,0,4,.14,.38)
  }
  compact(g)
  if(!secret){
   // A three-point crown, visible from the approach above the grille.
   // Keep each jewel separate so its seal can light on either client.
   const crest=group(scene,d.x,d.y+3.42,d.z)
   crest.rotation.y=Math.atan2(-crown.dx,-crown.dz)
   box(crest,gold,0,-.34,.26,2.45,.14,.18)
   for(const s of [-1,0,1]){
    const h=s?.67:1.14
    const spike=mesh(crest,new T.ConeGeometry(.35,h,4),gold,s*.81,h/2-.32,.26)
    spike.rotation.z=-s*.28
    const gem=mesh(crest,new T.OctahedronGeometry(.22),red,s*.99,h-.24,.26)
    gem.scale.y=1.35;locks.push(gem)
   }
  }
  gates.push({g,secret,door:d})
 }
 const team=()=>{
  const a=ally()
  return !a||a.down?[hero]:[hero,a]
 }
 const events=encounters(options,state,targets,team)
 const pack=specialists(options,state,targets,team)
 const sentries=wardens(options,state,targets,team)
 const tasks=rites(options,state,targets,team),grates=portcullises(options,state)
 const flag=i=>!!(state.dead>>i&1)
 let b,serial,after,next,flier,cult,tally
 const up=new V(0,1,0),magic=bossMagic(scene),axis=new V(),mark=new V(),destination=new V()
 function refresh(){
  b=powers(rooms,state.picks)
  state.count=rooms.filter(r=>r.kind==='seal'&&state.cleared>>r.i&1).length
  for(const a of altars)a.g.visible=state.picks[a.room.i]<0&&earned(a.room,state)&&(!a.room.task||!!(state.cleared>>a.room.i&1))
  for(const {g,secret,door} of gates){
   const open=secret?state.secret:state.count===3
   if(open&&g.visible)reshape(c=>c.gate===door.j)
   g.visible=!open
  }
  for(const [i,gem] of locks.entries())gem.material=i<state.count?daylight:red
  targets[0].g.visible=!state.secret
  exit.visible=state.escape
  grates.sync()
 }
 function reset({level,lord,seats}){
  Object.assign(state,{building:'descent',level,lord,seats,required:seals,visited:0,events:0,vigil:0,cleared:0,coins:0,dead:0,
   stages:Array(16).fill(0),clock:0,orbit:0,secret:false,awakened:false,escape:false,picks:Array(16).fill(-1),phase:1,chant:0,castProgress:0,warning:lords[lord].warning})
  pack.reset();sentries.reset();events.sync();tasks.sync()
  rallied=0
  tally=serial=after=next=0;magic.hide()
  ;({flier,cult}=squads())
  horde.ambient=false
  for(const e of enemies){
   if(e.id<3)e.kind=keeperNames[e.id]+' keeper'
   e.maxHp=Math.round(e.maxHp*(e.id<3?1.62:1)*(seats===2?1.45:1))
   e.hp=0;e.g.visible=false;e.sealed=true;e.ward=e.chant=0
  }
  refresh()
 }
 function enter(r){
  state.visited|=1<<r.i
  sentries.enter(r);pack.enter(r)
  grates.sync()
  if(b.sentinel&&(r.kind==='pack'||r.guards.length))bless(0,15*b.sentinel)
  for(const id of r.guards){
   const e=enemies[id]
   e.hp=e.maxHp;e.sealed=false;e.g.visible=true
   if(b.rain&&id!==7)e.wet=6*b.rain
   if(r.kind==='boss'){
    state.awakened=e.active=true;e.ward=1.35;next=0
    sound('cantor',e)
   }
  }
  if(r.rifles)cult.enter(r.i)
  if(r.brood){
   const players=team()
   const points=[[-4.6,5],[4.6,-5],[-4.6,-5],[4.6,5],[0,-6.4],[0,6.4],[-2,0],[2,0]]
    .map(([x,z])=>({x:r.x+x,z:r.z+z}))
    .filter(p=>open(p.x,p.z,.36)&&players.every(s=>distance(s,p)>3))
   flier.enter(r.slot,points.slice(0,r.brood))
  }
  if(r.thralls){
   const depth=Math.min(4,Math.floor(r.distance/2))
   const count=r.specialist?Math.max(1,r.thralls-3):r.thralls
   horde.brood(r.i,count+depth+state.level*2+(state.seats-1)*3,7)
  }
 }
 // Time pressure to a commitment, not a global wave timer. Leave shops,
 // gifts and timed drain races alone. The chalice and plates have their
 // own ambushes, and the flood can burn the second wave as it arrives.
 function counterattack(r){
  const bit=1<<r.i
  if(rallied&bit)return
  const stage=state.stages[r.i]
  let count=0
  switch(r.task){
   case 'spirit':if(stage>=.48)count=5;break
   case 'pumps':if(stage>=1)count=6;break
   case 'bells':if(stage>=2)count=6;break
   case 'burial':case 'relic':if(stage>=1)count=5;break
   case 'tower':case 'pyres':if(stage>=2)count=5;break
   case 'vigil':if(state.vigil>=3.5)count=6;break
   case 'sigils':if(state.events&sigils)count=4;break
  }
  if(!count)return
  rallied|=bit
  const extra=Math.min(3,Math.floor(r.distance/3))+state.level+2*(state.seats-1)
  horde.brood(r.i,count+extra,8,12+extra)
 }
 function checkEncounters(){
  for(const r of rooms){
   if(!((state.visited&~state.cleared)>>r.i&1))continue
   if(r.task)counterattack(r)
   if(pack.live(r)||sentries.live(r)||r.task&&!tasks.complete(r))continue
   if(r.guards.some(id=>enemies[id].hp>0))continue
   if(r.rifles&&cult.members.some(e=>e.room===r.i&&e.hp))continue
   if(r.brood&&flier.members.slice(r.slot,r.slot+r.brood).some(f=>f.hp))continue
   if(r.task&&horde.crowd.some(e=>e.live&&e.encounter===r.i))continue
   state.cleared|=1<<r.i
   if(r.task&&b.prayer)bless(6*b.prayer,0)
   if(r.kind==='seal'){
    stats().seals++
    say(stats().seals===3?'Three seals  ·  Crown open':'Seal claimed  ·  Choose a relic',2)
    sound('bell')
   }
   if(r.task||r.kind==='boss')refresh()
  }
 }
 function defeated(e){
  if(replica||e.id>=7||flag(e.id))return
  state.dead|=1<<e.id
  if(b.pyre){
   const point=e.g.position.clone()
   point.y+=1
   horde.purge(point,3+b.pyre)
   burst(point,3,24,2.6);sound('burn',point)
  }
  state.coins+=1+(b.purse||0)
  bless((b.heal||0)*14,(b.ward||0)*15)
  if(e.id<3){
   restore(true);bless((b.seal||0)*18,0)
   say('Keeper defeated  ·  Supplies restored',2)
  }
  refresh()
 }
 function offer(seat=hero,token){
  return altars.find(a=>a.g.visible&&(!token||token===a.token)&&location(seat)===a.room.i&&distance(seat,a.g.position)<(token?1.82:1.38))
 }
 function ring(seat=hero,token){
  if(replica||seat.down||seat!==hero&&!Number.isInteger(token))return false
  const a=offer(seat,token)
  if(!a)return false
  if(a.room.kind==='shop'){
   if(state.coins<3)return false
   state.coins-=3
  }
  state.picks[a.room.i]=a.k
  if(relics[a.index][2]==='purse')state.coins++
  refresh();announce(a)
  return true
 }
 function announce(a){
  sound('bless');burst(a.g.position,2,16,1.3)
  say(relics[a.index].slice(0,2).join('  ·  '),2.8)
 }
 function hint(key){
  const a=offer()
  if(a){
   const shop=a.room.kind==='shop'
   return (shop&&state.coins<3?'Need 3 coins':key+(shop?' · Buy for 3':' · Take'))+'  /  '+relics[a.index].slice(0,2).join(' · ')
  }
  const r=rooms[location(hero)]
  if(targets[0].g.visible&&distance(hero,targets[0].g.position)<5)return 'Strike or shoot the cracked violet rune'
  if(altars.some(a=>a.room===r&&a.g.visible))return r.kind==='shop'?'Dr. Reed  ·  Choose one relic for 3 coins':'Approach a relic  ·  Pick one for the team'
  if(state.escape)return 'Leave through the dawn arch'
  const foe=pack.live(r)
  if(foe?.id==='bearer'&&foe.casting&&!foe.locks)return 'Back away from the slam'
  if(foe&&(foe.alert||foe.casting||foe.cloud||foe.id==='saint'||foe.locks))return foe.hint
  if(sentries.live(r)?.casting)return r.suns?'Sidestep the eye beam or take cover':'Move outside the Weaver’s red circle'
  if(tasks.hint(r)&&!tasks.complete(r))return tasks.hint(r)
  if(state.locks>>r.i&1)return r.sun&&options.shutters.some(t=>t.room===r.i&&t.part.visible)?'Sun grille  ·  '+r.sun.wall+' wall':''
  return events.hint(r)
 }
 function shatter(t){
  if(replica)return
  if(t.unlock){t.unlock();return}
  if(t.kind&&t.r){tasks.hit(t);return}
  if(t.bit){events.activate(t);refresh();return}
  if(state.secret||t!==targets[0])return
  state.secret=true;refresh();sound('glass');burst(t.g.position,2,28,2.2)
  say('The blind sacristy opens',2)
 }
 // Lock a ground target for every cast. Only the host chooses a hunter,
 // handles damage and calls reinforcements. Both render the same telegraph.
 function reach(){
  return state.lord===5?3.1:state.lord===4?4.8+.8*state.phase:13
 }
 const origin=new V()
 function exposed(seat){
  const dx=seat.x-mark.x,dz=seat.z-mark.z,d=distance(seat,mark)
  if(state.lord===5)return d<reach()
  if(state.lord===4)return d<reach()&&!(seat===hero?seat.y-floorY(seat.x,seat.z)<1.3:seat.low)
  if(!hunters.visible(origin.copy(mark).setY(mark.y+1.42),seat))return false
  if(state.lord===3)return d<reach()
  return state.lord===2?Math.abs(dx*axis.z-dz*axis.x)<1.05&&Math.abs(dx*axis.x+dz*axis.z)<8:d<(state.lord?3.1:2.1)
 }
 function cast(dt,time){
  const e=boss(),p=e.g.position
  if(!replica){
   e.ward=Math.max(0,e.ward-dt)
   after=Math.max(0,after-dt)
   if(e.state==='down'){state.chant=e.chant=0;after=0}
   else if(state.chant){
    state.chant=e.chant=Math.max(0,state.chant-dt)
    state.castProgress=1-state.chant/state.span
    if(!state.chant){
     after=.8;next=4.2-.6*state.phase
     if(state.lord===1)horde.brood(location(p),2*state.phase+2,6)
     for(const seat of team()){
      if(location(seat)===location(mark)&&exposed(seat)){
       if(state.lord===3)e.hp=Math.min(Math.ceil(e.maxHp*(4-state.phase)/3),e.hp+10+state.phase*5)
       const power=18+state.phase*5
       if(seat===hero)damage(e,power)
       else huntlink.hit(power)
      }
     }
     sound(impacts[state.lord],mark);burst(mark,3,28,2)
    }
   }else if((next-=dt)<=0&&!e.wet&&!e.pin&&!e.stun&&['idle','rush','stalk','search','recover','withdraw'].includes(e.state)){
    const seats=team().filter(a=>location(a)===location(p))
    if(seats.length){
     const aim=seats[serial++%seats.length]
     mark.copy([1,3,4].includes(state.lord)?p:aim)
     mark.y=floorY(mark.x,mark.z)
     axis.subVectors(aim,p).setY(0).normalize()
     if(!axis.lengthSq())axis.z=1
     state.span=e.chant=state.chant=(2.4-.23*state.phase)/(1+.1*state.level)
     state.castProgress=0;sound(cues[state.lord],e)
    }
   }
  }
  if(state.chant||after)magic.draw(state.lord,time,e,mark,axis,state.castProgress,after,hero,state.lord===3&&exposed(hero),reach())
  else magic.hide()
 }
 function cancel(e){
  state.chant=e.chant=state.castProgress=after=0;next=1.75;magic.hide()
 }
 const fight={
  soak(e){if(e.ward||e.wet)return false;cancel(e);e.wet=1.3;return true},
  breakPhase(e){
   if(state.phase>=3||e.hp>e.maxHp*(3-state.phase)/3)return false
   e.hp=Math.ceil(e.maxHp*(3-state.phase)/3)
   state.phase++;cancel(e);e.ward=1.3;e.pin=e.stun=e.wet=0;e.anchor=null
   hunters.relocate(e,state.phase);sound('shriek',e)
   horde.brood(location(e.g.position),state.phase*2+state.level,6)
   return true
  }
 }
 function escaped(){
  state.escape=true;cancel(boss());exit.visible=true;sound('escape')
 }
 function tick(dt,time){
  if(!replica)for(const seat of team()){
   const r=rooms[location(seat)]
   if(!(state.visited>>r.i&1)&&(r.i!==throne||state.count===3)&&(r.i!==hidden||state.secret))enter(r)
  }
  if(!replica){
   events.tick(dt)
   tasks.tick(dt,time)
   checkEncounters()
  }else tasks.sync(time)
  sentries.tick(dt);pack.tick(dt)
  grates.tick(dt)
  if(state.awakened&&!state.escape)cast(dt,time)
  merchant.cast[0].root.visible=distance(hero,exchange)<20
  if(merchant.cast[0].root.visible)merchant.animate(time,hero)
  for(const a of altars)if(a.g.visible){
   a.gem.rotation.y=meleeRelic(a.index)?Math.atan2(hero.x-a.g.position.x,hero.z-a.g.position.z):time*1.7+a.k
   a.gem.position.y=1.4+.089*Math.sin(time*2.2+a.k)
  }
 }
 function goal(){
  const here=rooms[location(hero)]
  if(here.task&&state.locks>>here.i&1){
   const sentry=sentries.live(here)||pack.live(here)
   if(sentry?.disguised)return ['Search the supplies',destination.set(here.x,here.y+1,here.z)]
   if(sentry)return ['Slay the '+sentry.kind,destination.copy(sentry.g.position).addScaledVector(up,sentry.id==='hound'?.92:1.34)]
   const task=tasks.goal(here)
   if(task)return task
   const guard=here.guards.map(id=>enemies[id]).find(e=>e.hp>0)
   const foe=guard||cult.members.find(e=>e.room===here.i&&e.hp)||
    flier.members.slice(here.slot,here.slot+here.brood).find(f=>f.hp)||
    horde.crowd.find(e=>e.live&&location(e.g.position)===here.i)
   return [guard?'Slay the '+guard.kind:'Clear the room',foe?destination.copy(foe.g.position).add(up):hero]
  }
  if(state.escape)return ['Extract through the dawn arch',exit.position]
  if(state.awakened)return ['Slay '+boss().kind,boss().g.position]
  const label=state.count+'/3 seals  ·  '+state.coins+(state.coins===1?' coin':' coins')
  if(here.kind==='entry'&&state.picks[here.i]<0)return ['Choose a starting relic',destination.set(here.x,floorY(here.x,here.z)+1.45,here.z)]
  if(state.count===3&&rooms[throne].links.some(i=>state.visited>>i&1))return ['Gate open  ·  '+state.coins+' coins',destination.set(crown.x,crown.y+1,crown.z)]
  let target,best=Infinity
  for(const r of rooms)if(r.kind==='seal'&&state.visited>>r.i&1&&!flag(r.guard)){
   const p=enemies[r.guard].g.position,d=distance(hero,p)
   if(d<best){best=d;target=p}
  }
  if(target)return [label,destination.copy(target).setY(target.y+1.4)]
  // VR needs an actual bearing. Point only to a frontier door the team
  // has already walked past, never through the fog to a hidden objective.
  for(const d of doors){
   if(d.j===hidden&&!state.secret||d.j===throne&&state.count<3)continue
   if((state.visited>>d.i&1)===(state.visited>>d.j&1))continue
   const gap=distance(hero,d)
   if(gap<best){best=gap;target=d}
  }
  return [label,target?destination.set(target.x,floorY(target.x,target.z)+1.45,target.z):hero]
 }
 // Full snapshot, including already spent altars. A lost update cannot
 // lose a choice or replay a purchase on the guest.
 function snapshot(){
  return [state.visited,state.dead,state.coins,+state.secret,+state.awakened,+state.escape,state.phase,
   state.chant,state.castProgress,after,mark.x,mark.z,axis.x,axis.z,state.cleared,state.events,state.vigil,...state.picks,...state.stages,state.clock,state.orbit,...sentries.snapshot(),pack.snapshot()]
 }
 function mirror(row){
  if(!row)return
  const [visited,dead,coins,secret,awake,escape,phase,chant,castProgress,tail,x,z,u,v,cleared,bits,vigil]=row
  const picks=row.slice(17,33),stages=row.slice(33,49),clock=row[49],orbit=row[50]
  const previous=state.events
  for(const r of rooms)if(visited>>r.i&1)for(const id of r.guards)enemies[id].sealed=false
  for(const a of altars)if(picks[a.room.i]===a.k&&state.picks[a.room.i]<0)announce(a)
  if(escape&&!state.escape)escaped()
  if(chant&&!state.chant)sound(cues[state.lord],boss())
  Object.assign(state,{visited,stages,clock,orbit,events:bits,vigil,cleared,dead,coins,secret:!!secret,awakened:!!awake,escape:!!escape,phase,chant,castProgress,picks})
  pack.mirror(row.at(-1));sentries.mirror(row.slice(0,-1));events.sync(previous);tasks.sync()
  after=tail;mark.set(x,floorY(x,z),z);axis.set(u,0,v)
  refresh()
 }
 function summary(){
  const list=relics.filter(r=>b[r[2]]).map(([name,,key])=>name+(b[key]>1?' ×'+b[key]:''))
  return state.coins+' coins  /  '+(list.join(' · ')||'No relics')
 }
 return {state,reset,tick,goal,claimed:id=>state.cleared>>rooms.find(r=>r.guard===id).i&1,escaped,defeated,fight,targets,shatter,ring,hint,summary,
  hear:pack.hear,bound:pack.bound,shielded:pack.shielded,
  runSnapshot:snapshot,mirrorRun:mirror,offer,nearCord:()=>!!offer(),nearTomb:()=>false,nearFont:()=>false,splash(p){pack.splash(p);sentries.splash(p);events.splash(p)},flooded:events.flooded,
  atExit:()=>state.escape&&team().some(s=>distance(s,exit.position)<1.8),
  get perks(){return b},power:(...args)=>shot(b,...args,state),bladePower:(...args)=>blade(b,...args,state),
  parry(seat){pack.shove(origin.set(seat.x,seat.y??floorY(seat.x,seat.z)+1.4,seat.z),2.35+.75*(b.ram||0))},
  slay(p,thrall){
   if(replica)return
   if(!thrall?.charred)pack.fell(p)
   if(b.feast)bless(b.feast*2,0)
   if(b.toll&&++tally>=Math.max(2,6-b.toll)){
    tally=0;horde.toll(location(p));sound('bell',p);burst(p,2,16,1.4)
   }
  }}
}
