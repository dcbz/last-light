import * as T from './three.js'
import {V,PI,group,mesh,cyl,box,lit,glow,hardware,compact,limestone} from './scene.js'
import {rooms,doors,hidden,throne,sector,seals} from './descent.js'
import {relics,powers,shot} from './descent-relics.js'
import {bossMagic} from './boss-magic.js'
import {keepers} from './keepers.js'
import {lords} from './contracts.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const keeperNames=['Cinder','Salt','Veil']
const location=p=>sector(p.x,p.z)
export function descentRun({scene,hero,enemies,ally,horde,hunters,sound,say,burst,damage,stats,huntlink,reshape,restore,bless}){
 const state={},boss=()=>enemies[7],replica=!!huntlink?.replica
 const stone=limestone(0x82746c),gold=hardware(0xffbf5e),iron=hardware(0x423740)
 const daylight=lit(0xffe8b6),red=lit(0xff3812),violet=lit(0xd782ff)
 const exit=group(scene,48,0,-30)
 for(const s of [-1,1])box(exit,daylight,s*1.6,2,0,.09,4,.11)
 mesh(exit,new T.TorusGeometry(1.6,.08,6,40,PI),daylight,0,4,0)
 glow(exit,0,2,0,0xffbc69,7,9,.95)
 const exchange=rooms.find(r=>r.kind==='shop')
 const merchant=keepers(scene,{shop:{x:exchange.x-1.38,z:exchange.z-5.35,yaw:.17}})
 const altars=[],gates=[],targets=[]
 for(const room of rooms)if(room.choices){
  for(const [k,index] of room.choices.entries()){
   const g=group(scene,room.x+(k-1)*2.85,0,room.z+(k===1?-.8:.55))
   const plinth=group(g)
   cyl(plinth,stone,0,.43,0,.21,.38,.86,8)
   for(const y of [.12,.8,.91])cyl(plinth,gold,0,y,0,.4,.4,.066,8)
   compact(plinth)
   const gem=group(g,0,1.42,0),color=index<10?0xff693e:index<13?0x5fdaff:index<17?0xbed0ff:0xffcf4b
   mesh(gem,new T.OctahedronGeometry(.197),lit(color)).scale.y=1.4
   mesh(gem,new T.TorusGeometry(.3,.024,6,20),gold)
   glow(gem,0,0,0,color,1.5,1.5,.65)
   altars.push({room,k,index,g,gem,token:1+room.i*3+k})
  }
 }
 for(const d of doors)if(d.j===throne||d.j===hidden){
  const secret=d.j===hidden,g=group(scene,d.x,0,d.z)
  if(!d.across)g.rotation.y=PI/2
  if(secret){
   box(g,stone,0,2.4,0,4.1,4.8,.51)
   const p=rooms[d.i],mark=group(scene,d.x+(p.x-d.x)*.06,1.64,d.z+(p.z-d.z)*.06)
   mark.rotation.y=g.rotation.y
   box(mark,violet,0,0,0,.72,.72,.05).rotation.z=PI/4
   box(mark,iron,0,0,0,.56,.56,.063).rotation.z=PI/4
   for(const s of [-1,1])box(mark,violet,.03*s,.17*s,0,.061,.41,.08).rotation.z=-.32
   glow(mark,0,0,0,0xb057ff,2,2,.48)
   targets.push({g:mark,seal:true})
  }else{
   for(let i=-5;i<=5;i++)box(g,iron,i*.36,2.45,0,.15,4.9,.3)
   for(const y of [.5,2,3.8])box(g,gold,0,y,0,4,.14,.38)
   for(const x of [-1,0,1])box(g,red,x,2,0,.44,.44,.4).rotation.z=PI/4
  }
  compact(g)
  gates.push({g,secret,door:d})
 }
 const team=()=>{
  const a=ally()
  return !a||a.down?[hero]:[hero,a]
 }
 const flag=i=>!!(state.dead>>i&1)
 let b,serial,after,next
 const magic=bossMagic(scene),axis=new V(),mark=new V(),destination=new V()
 function refresh(){
  b=powers(rooms,state.picks)
  state.count=+flag(0)+flag(1)+flag(2)
  for(const a of altars)a.g.visible=state.picks[a.room.i]<0&&(a.room.kind!=='seal'||flag(a.room.guard))
  for(const {g,secret,door} of gates){
   const open=secret?state.secret:state.count===3
   if(open&&g.visible)reshape(c=>c.gate===door.j)
   g.visible=!open
  }
  targets[0].g.visible=!state.secret
  exit.visible=state.escape
 }
 function reset({level,lord,seats}){
  Object.assign(state,{building:'descent',level,lord,seats,required:seals,visited:0,coins:0,dead:0,
   secret:false,awakened:false,escape:false,picks:Array(16).fill(-1),phase:1,chant:0,castProgress:0,warning:lords[lord].warning})
  serial=after=next=0;magic.hide()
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
  if(r.guard>=0){
   const e=enemies[r.guard]
   e.hp=e.maxHp;e.sealed=false;e.g.visible=true
   if(r.kind==='boss'){
    state.awakened=e.active=true;e.ward=1.35;next=0
    sound('cantor',e)
   }
  }
  const count={seal:4,guard:2,pack:9}[r.kind]
  if(count)horde.brood(r.i,count+state.level*2+(state.seats-1)*3,6)
 }
 function defeated(e){
  if(replica||e.id>=7||flag(e.id))return
  state.dead|=1<<e.id
  state.coins+=1+(b.purse||0)
  bless((b.heal||0)*14,(b.ward||0)*15)
  if(e.id<3){
   restore(true);bless((b.seal||0)*18,0)
   stats().seals++;say(stats().seals===3?'Three seals  ·  Gate open':'Keeper defeated  ·  Supplies restored',2)
   sound('bell')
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
  if(targets[0].g.visible&&distance(hero,targets[0].g.position)<5)return 'Shoot the cracked violet rune'
  if(altars.some(a=>a.room===r&&a.g.visible))return r.kind==='shop'?'Dr. Reed  ·  Choose one relic for 3 coins':'Approach a relic  ·  Pick one for the team'
  if(state.escape)return 'Leave through the dawn arch'
 }
 function shatter(t){
  if(replica||state.secret||t!==targets[0])return
  state.secret=true;refresh();sound('glass');burst(t.g.position,2,28,2.2)
  say('The blind sacristy opens',2)
 }
 // Lock a ground target for every cast. Only the host chooses a hunter,
 // handles damage and calls reinforcements. Both render the same telegraph.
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
      const dx=seat.x-mark.x,dz=seat.z-mark.z
      const hit=state.lord===2?Math.abs(dx*axis.z-dz*axis.x)<1.05&&Math.abs(dx*axis.x+dz*axis.z)<8:distance(seat,mark)<(state.lord?3.1:2.1)
      if(hit&&hunters.visible(new V(mark.x,1,mark.z),seat)){
       const power=18+state.phase*5
       if(seat===hero)damage(e,power)
       else huntlink.hit(power)
      }
     }
     sound(['burn','wings','thunderclap'][state.lord],mark);burst(mark,3,28,2)
    }
   }else if((next-=dt)<=0&&!e.wet&&!e.pin&&!e.stun&&['idle','rush','stalk','search','recover','withdraw'].includes(e.state)){
    const seats=team().filter(a=>location(a)===location(p))
    if(seats.length){
     const aim=seats[serial++%seats.length]
     mark.copy(state.lord===1?p:aim).setY(0)
     axis.subVectors(aim,p).setY(0).normalize()
     if(!axis.lengthSq())axis.z=1
     state.span=e.chant=state.chant=(2.4-.23*state.phase)/(1+.1*state.level)
     state.castProgress=0;sound(['curse','broodCall','stormCall'][state.lord],e)
    }
   }
  }
  if(state.chant||after)magic.draw(state.lord,time,e,mark,axis,state.castProgress,after,hero,false,13)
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
  if(state.awakened&&!state.escape)cast(dt,time)
  merchant.cast[0].root.visible=distance(hero,exchange)<20
  if(merchant.cast[0].root.visible)merchant.animate(time,hero)
  for(const a of altars)if(a.g.visible){
   a.gem.rotation.y=time*1.7+a.k
   a.gem.position.y=1.4+.089*Math.sin(time*2.2+a.k)
  }
 }
 function goal(){
  if(state.escape)return ['Extract through the dawn arch',exit.position]
  if(state.awakened)return ['Slay '+boss().kind,boss().g.position]
  const label=state.count+'/3 seals  ·  '+state.coins+(state.coins===1?' coin':' coins')
  const here=rooms[location(hero)]
  if(here.kind==='entry'&&state.picks[here.i]<0)return ['Choose a starting relic',destination.set(0,1.45,24)]
  if(state.count===3)return ['Gate open  ·  '+state.coins+' coins',destination.set(48,1,-24)]
  let target,best=Infinity
  for(const r of rooms)if(r.kind==='seal'&&!flag(r.guard)){
   const p=enemies[r.guard].g.position,d=distance(hero,p)
   if(d<best){best=d;target=p}
  }
  return [label,destination.copy(target).setY(1.4)]
 }
 // Full snapshot, including already spent altars. A lost update cannot
 // lose a choice or replay a purchase on the guest.
 function snapshot(){
  return [state.visited,state.dead,state.coins,+state.secret,+state.awakened,+state.escape,state.phase,
   state.chant,state.castProgress,after,mark.x,mark.z,axis.x,axis.z,...state.picks]
 }
 function mirror(row){
  if(!row)return
  const [visited,dead,coins,secret,awake,escape,phase,chant,castProgress,tail,x,z,u,v,...picks]=row
  for(const r of rooms)if(r.guard>=0&&visited>>r.i&1)enemies[r.guard].sealed=false
  for(const a of altars)if(picks[a.room.i]===a.k&&state.picks[a.room.i]<0)announce(a)
  if(escape&&!state.escape)escaped()
  if(chant&&!state.chant)sound(['curse','broodCall','stormCall'][state.lord],boss())
  Object.assign(state,{visited,dead,coins,secret:!!secret,awakened:!!awake,escape:!!escape,phase,chant,castProgress,picks})
  after=tail;mark.set(x,0,z);axis.set(u,0,v)
  refresh()
 }
 function summary(){
  const list=relics.filter(r=>b[r[2]]).map(([name,,key])=>name+(b[key]>1?' ×'+b[key]:''))
  return state.coins+' coins  /  '+(list.join(' · ')||'No relics')
 }
 return {state,reset,tick,goal,escaped,defeated,fight,targets,shatter,ring,hint,summary,
  runSnapshot:snapshot,mirrorRun:mirror,offer,nearCord:()=>!!offer(),nearTomb:()=>false,nearFont:()=>false,splash(){},
  atExit:()=>state.escape&&team().some(s=>distance(s,exit.position)<1.8),
  get perks(){return b},power:(...args)=>shot(b,...args,state),
  slay(){if(!replica&&b.feast)bless(b.feast*2,0)}}
}
