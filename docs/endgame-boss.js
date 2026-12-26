// Prototype (branch endgame — nothing ships from this file until the
// coordinator rules). The Ninth Choir capstone machine: a pure, seeded,
// deterministic state machine for ONE exceptionally large boss across three
// phases, plus the hideout preparation gate. Kept free of three.js and of
// any shipped module so the harness can run thousands of fight-seconds in a
// millisecond, and so graduation means adapting game.js's enemy hooks to
// these events — not untangling them from rendering.
//
// Identity (answers the plan's open question, spelled out in
// ENDGAME_DESIGN.md): it is distinct because the ARENA is the weapon — the
// phases rewrite the room (piers fall, the choir screen gates, the dais is
// only exposed while it grieves) — and because preparation is checked at
// the gate, not assumed. Difficulty scales with seats on health and wave
// size, never on telegraph time: reflexes stay fair, numbers absorb the
// second rifle.
const HP=3400 // base; tuned so a prepared solo hunter lands the fight in ~8-12 minutes
export function scaling(seats){
 return {
  hp:seats>1?Math.round(HP*1.55):HP, // ×1.55 for two, not ×2: co-op fires two aimed streams
  wave:seats>1?1.5:1, // summon counts
  cadence:1, // timers untouched — no stretched telegraphs
 }
}
// One home for the two-head rule, so the hall's entity and the machine
// can never disagree about what a second hunter is worth.
export const hpRatio=seats=>scaling(seats).hp/scaling(1).hp
export function choirBoss({seats=1,seed=7,frac=null}={}){
 let s=seed
 const rnd=()=>(s=s*16807%2147483647)/2147483647
 const sc=scaling(seats)
 const st={hp:sc.hp,max:sc.hp,phase:1,t:0,clock:0,wave:0,waveIn:20,telegraph:0,lunge:0,
  ward:true,grieve:0,grieveIn:20,collapsed:0,dead:false}
 return {
  state:st,
  // The machine. ctx:{inChancel,shotsFired?} each tick; returns events.
  update(dt,ctx={}){
   const ev=[]
   if(st.dead)return ev
   st.t+=dt;st.clock+=dt
   // Bound to a host entity (graduation): phases read the boss's
   // real hp ratio. Unbound, the machine tracks its own hp (prototype).
   if(frac)st.hp=Math.max(0,Math.min(1,frac()))*st.max
   const fracR=st.hp/st.max
   const want=fracR>.7?1:fracR>.35?2:3
   // A delayed snapshot may span both thresholds. Replay each collapse once.
   while(st.phase<want){
    ev.push({e:'phase',to:++st.phase})
    ev.push({e:'collapse',pier:st.collapsed++})
    if(st.phase===3)ev.push({e:'screen',down:true})
   }
   if(st.hp<=0){st.dead=true;return ev}
   // Waves: heavier but slower-breathed in phase 3; scaled by seats.
   if((st.waveIn-=dt)<=0){
    st.waveIn=[24,18,14][st.phase-1]
    st.wave=Math.round([3,4,5][st.phase-1]*sc.wave)
    ev.push({e:'summon',n:st.wave,phase:st.phase})
   }
   // Lunge cycle: the telegraph is always 1.1 s — fairness does not scale.
   if((st.lunge-=dt)<=0){
    st.lunge=[6.4,5.2,4.0][st.phase-1]*(.85+rnd()*.3)
    st.telegraph=1.1
    ev.push({e:'telegraph',t:st.t})
   }else if(st.telegraph>0){
    st.telegraph-=dt
    if(st.telegraph<=0)ev.push({e:'lunge'})
   }
   // Grieve: every 20 s the ward drops and the dais exposes the throat —
   // the stake window. Phase 3 grieves stay the same length (reflexes).
   if((st.grieveIn-=dt)<=0){st.grieveIn=20;st.grieve=4.5;st.ward=false;ev.push({e:'grieve'})}
   if(st.grieve>0){st.grieve-=dt;if(st.grieve<=0)st.ward=true}
   return ev
  },
  // Damage model: ward soaks everything but stakes in a grieve window;
  // headshots count double. This is what makes prep (grade, traits) matter.
  hit({dmg=10,stake=false,head=false}={}){
   if(st.dead)return 0
   // The ward soaks everything; only a stake thrown into a grieve
   // window lands, and lands triple.
   const n=stake&&!st.ward?dmg*3:st.ward?0:dmg*(head?2:1)
   st.hp=Math.max(0,st.hp-n)
   if(st.hp<=0){st.dead=true}
   return n
  },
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
import {slots,worn} from './progression.js'
import {grade} from './item-info.js'
export function prepCheck({spent=0,armor=0,weapon=0,secondary=0,snare=0,cash=0}={}){
 const need=[]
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
 return {spent,armor:worn(profile,vest)?.t??0,weapon:worn(profile,a)?.t??0,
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
