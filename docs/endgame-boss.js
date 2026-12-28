// Host simulation. A damage threshold starts a fresh rite immediately, even
// between pellets of a single shot. No timer can open a ward.
export function scaling(seats){
 return {hp:seats>1?5270:3400,wave:seats>1?1.5:1,cadence:1}
}
export function choirBoss({seats=1,max=scaling(seats).hp}={}){
 const st={max,hp:max,phase:1,ward:true,mask:0,returns:0,dead:false,
  next:3,waveIn:12,chant:0,duration:0,beam:false,cast:0}
 return {
  state:st,
  breakSeal(i,phase){
   if(st.dead||phase!==st.phase||phase>2||!st.ward||st.mask&(1<<i))return false
   st.mask|=1<<i
   if(st.mask===7)st.ward=false
   return true
  },
  reflect(){
   if(!st.beam||st.chant<=0||st.chant>.65)return false
   st.chant=0;st.next=2
   if(++st.returns>=2)st.ward=false
   return true
  },
  update(dt){
   const ev=[]
   if(st.dead)return ev
   if((st.waveIn-=dt)<=0){
    st.waveIn=[22,18,15][st.phase-1]
    ev.push({e:'summon',n:Math.round((st.phase+2)*scaling(seats).wave)})
   }
   if(st.chant>0){
    st.chant=Math.max(0,st.chant-dt)
    if(!st.chant)ev.push({e:'impact'})
   }else if((st.next-=dt)<=0){
    st.cast++
    st.beam=st.phase===3&&(st.ward||st.cast%2===0)
    st.duration=st.chant=st.beam?2.1:[1.65,1.85,1.35][st.phase-1]
    st.next=[3.4,2.45,1.65][st.phase-1]
    ev.push({e:'mark'})
   }
   return ev
  },
  hit(dmg){
   if(st.dead||st.ward||!(dmg>0))return 0
   const floor=Math.round(max*[.7,.35,0][st.phase-1])
   const before=st.hp
   st.hp=Math.max(floor,st.hp-dmg)
   if(!st.hp){st.dead=true;st.chant=0}
   else if(st.hp===floor)Object.assign(st,{phase:st.phase+1,ward:true,mask:0,chant:0,next:3,waveIn:8,beam:false})
   return before-st.hp
  }
 }
}
// The gate at the chapter-house table: the capstone contract refuses a
// under-dressed hunter and names every shortfall — preparation must matter
// here as much as on a coven hunt, visibly.
// The gate is the protection — gear loss stays at the normal rates, per the
// coordinator's ruling — so it has to read the shipped save and say exactly
// what is missing. The bars are the campaign's own economics: the balance
// harness (talent-sim.mjs) calls twelve trained points the moment a build
// has substance, and Blue is what a hunter holding a level 3 clear on every
// ground can afford to have tempering in. Grade words come from the same
// table the armory prints, so a refusal never names a tier the shop lacks.
import {slots,worn,choirLock} from './progression.js'
import {grade} from './item-info.js'
export function prepCheck({groundLock='',spent=0,armor=0,weapon=0,secondary=0,snare=0,cash=0}={}){
 const need=[]
 if(groundLock)need.push(groundLock)
 if(spent<12)need.push('Talents — '+spent+' of 12 points trained')
 if(armor<3)need.push('Armor — '+grade(armor)+' worn, Blue required')
 if(weapon<3)need.push('Primary — '+grade(weapon)+' worn, Blue required')
 if(secondary<2)need.push('Backup — '+grade(secondary)+' worn, Green required')
 if(!snare)need.push('Snare — the stake trap, not the mine')
 if(cash<250)need.push('Contingency — $'+cash+' of $250')
 return {ok:need.length===0,missing:need}
}
export function prepFrom(profile,load){
 const [a,b,vest,tool,trap]=slots(load)
 const spent=profile.ranks.reduce((x,v)=>x+v,0)+
  profile.spec.reduce((x,s,i)=>x+(s>=0?profile.specRanks[i]:0),0)+
  (profile.marks||[]).reduce((x,v)=>x+v,0)
 return {groundLock:choirLock(profile),spent,armor:worn(profile,vest)?.t??0,weapon:worn(profile,a)?.t??0,
  secondary:worn(profile,b)?.t??0,snare:trap===9&&worn(profile,9)?1:0,
  cash:profile.cash}
}
// The refusal in the page's own words; an empty string means the hall opens.
// main.js owns the banner element, this owns the rule, so the wording is
// asserted where the rule lives.
export function refuse(profile,load){
 const pc=prepCheck(prepFrom(profile,load))
 return pc.ok?'':'The Ninth Choir turns you away — '+pc.missing.join(' · ')
}
