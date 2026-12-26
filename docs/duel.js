import {Vector3 as V} from './three.js'
import {annex,floorY,sector} from './layout.js'
import {lords,hunts} from './contracts.js'
import {bossMagic} from './boss-magic.js'

const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const grounded=['idle','stalk','rush','search','recover','withdraw']
export function duel({scene,hero,horde,hunters,sound,say,damage,burst,fx},state,boss){
 const magic=bossMagic(scene),mark=new V(),axis=new V(),offset=new V(),center=new V()
 let span,repeat,after,opener,rinse,castPhase,exposed,reach
 // The last two powers are anchored at the start of a cast. A phase
 // change can move the body, but never moves an attack already in flight.
 function exposure(){
  if(state.lord===5)return flat(hero,mark)<reach
  if(flat(hero,mark)>reach)return false
  if(state.lord===4)return hero.y-floorY(hero.x,hero.z)>1.3
  center.copy(mark);center.y+=1.42
  return hunters.visible(center,hero)
 }
 function clear(){
  const e=boss()
  state.chant=e.chant=e.ward=repeat=after=rinse=0
  state.phase=1;state.castProgress=0;opener=false;magic.hide()
 }
 function begin(e){
  const lord=state.lord,phase=state.phase
  span=repeat?1.14:opener?2.36-.12*phase:2.15-.18*phase
  span/=hunts[state.level||0].tempo
  castPhase=phase
  after=0
  state.chant=e.chant=span
  reach=lord===5?3.1:lord===4?4.8+.8*phase:13
  mark.copy(lord===1||lord>=3&&lord!==5?e.g.position:hero)
  mark.y=floorY(mark.x,mark.z)
  axis.subVectors(hero,e.g.position).setY(0).normalize()
  if(!axis.lengthSq())axis.z=1
  if(lord===2&&repeat)axis.set(axis.z,0,-axis.x)
  state.warning=lords[lord].warning
  sound(['curse','broodCall','stormCall','siphon','unsheathe','broodCall'][lord],e);say(state.warning,1.35)
  opener=false
 }
 function wake(){
  const e=boss()
  e.stun=0;e.ward=1.43;opener=true
  begin(e)
 }
 // Clamp the triggering round at a health boundary, including every
 // subsequent pellet in the same frame. Carry no pending damage across it.
 function breakPhase(e){
  if(state.phase===3||e.hp>e.maxHp*(3-state.phase)/3)return false
  e.hp=Math.ceil(e.maxHp*(3-state.phase)/3)
  state.phase++
  // A marked patch of ground still erupts if bullets force the caster
  // to scatter. Only a fresh, well-timed flask dispels it.
  e.stun=e.pin=e.wet=e.chant=repeat=rinse=0
  e.flinch=false;e.anchor=e.stagger=null
  e.ward=1.18;opener=true;state.next=0
  magic.hide()
  e.torso.getWorldPosition(center)
  burst(center,3,26,2.2);sound('shriek',e)
  if(state.level===2)horde.brood(sector(hero.x,hero.z),state.phase*3)
  hunters.relocate(e,state.phase)
  say(e.kind+'  ·  Phase '+state.phase+'  ·  Track the bats',1.45)
  return true
 }
 function soak(e){
  if(e.ward||rinse>0)return false
  rinse=3.25
  e.wet=1.3
  if(state.chant){
   state.chant=e.chant=repeat=0;state.next=2.25
   sound('glass');magic.hide()
  }
  return true
 }
 function impact(e,room){
  const {lord}=state,phase=castPhase
  after=.8
  burst(mark,lord===2?2:3,30,2.15)
  fx.smoke(mark,3.5,[0x891c12,0x52225d,0x22557a,0x376c20,0x794113,0x1d4a47][lord],.72)
  sound(['burn','wings','thunderclap','drain','guillotine','pulse'][lord],mark);sound('thud',mark)
  if(lord===1){
   horde.brood(room,2+phase*2)
   if(flat(hero,mark)<3.1)damage(e,18+phase*2)
  }else if(lord===2){
   offset.subVectors(hero,mark).setY(0)
   if(Math.abs(offset.dot(axis))<8&&Math.abs(offset.x*axis.z-offset.z*axis.x)<1.05)damage(e,34)
  }else if(lord===3){
   if(exposed){
    damage(e,18+4*phase)
    // Restoring a broken segment could otherwise re-trigger a ward.
    const cap=Math.ceil(e.maxHp*(4-phase)/3)
    if(phase===state.phase)e.hp=Math.min(cap,e.hp+10+phase*5)
    say('Siphon  ·  The Leech feeds',1.1)
   }else say('Siphon broken',1)
  }else if(lord===4){
   if(exposed)damage(e,32+phase*3)
   else say('Blades evaded',1)
  }else if(lord===5){
   // The Abbess drowns the ground you stand on; low water still finds you.
   if(exposed)damage(e,20+phase*4)
   if(phase>1)horde.brood(sector(hero.x,hero.z),phase)
  }else if(flat(hero,mark)<2.1)damage(e,26)
  // A fresh tell locks each follow-up to a new position. The Warden
  // turns the returning fault across the hunter's path.
  if(phase!==state.phase)return
  repeat=(lord===0||lord===2)&&repeat<phase-1?repeat+1:0
  state.next=repeat?.81:4.5-phase*.55
  e.wait=.64;e.cooldown=Math.max(e.cooldown,repeat?2:1)
 }
 function tick(dt,time,room){
  const e=boss(),p=e.g.position
  rinse=Math.max(0,rinse-dt);after=Math.max(0,after-dt)
  if(e.ward&&e.state!=='swarm'&&!(state.chant&&castPhase!==state.phase)){
   e.ward=Math.max(0,e.ward-dt)
   if(!e.ward)sound('wardBreak',e)
  }
  if(e.state==='down'||annex(hero.x,hero.z)||room!==sector(p.x,p.z)){
   e.chant=state.chant=state.castProgress=repeat=after=0;state.next=.8
   magic.hide();return
  }
  if(state.chant){
   state.chant=Math.max(0,state.chant-dt)
   if(!state.chant){
    if(state.lord>=3)exposed=exposure()
    impact(e,room)
   }
  }else if((state.next-=dt)<=0&&!e.wet&&!e.pin&&!e.stun&&grounded.includes(e.state)){
   begin(e)
  }
  if(state.chant&&state.lord>=3){
   exposed=exposure()
   state.warning=exposed?lords[state.lord].warning:state.lord===5?'Clear of the flood':state.lord===3?'Hidden from siphon':'Clear of blades'
  }
  e.chant=castPhase===state.phase?state.chant:0
  state.castProgress=state.chant?1-state.chant/span:0
  if(!state.chant&&!after){magic.hide();return}
  magic.draw(state.lord,time,e,mark,axis,state.chant?state.castProgress:1,after,hero,exposed,reach)
 }
 return {clear,wake,tick,breakPhase,soak}
}
