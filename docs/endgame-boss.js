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
   if(want>st.phase){st.phase=want;ev.push({e:'phase',to:want})
    if(want===2){st.collapsed=1;ev.push({e:'collapse',pier:0})}
    if(want===3){st.collapsed=2;ev.push({e:'collapse',pier:1});ev.push({e:'screen',down:true})}
   }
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
export function prepCheck({spent=0,armor=0,weapon=0,secondary=0,stakes=0,cash=0}={}){
 const grades=['Issue','White','Green','Blue','Purple','Red']
 const need=[]
 if(spent<12)need.push('Talents trained — '+spent+' of 12 points')
 if(armor<3)need.push('Armor — '+grades[armor]+', Blessed required')
 if(weapon<3)need.push('Primary — '+grades[weapon]+', Blessed required')
 if(secondary<2)need.push('Secondary — '+grades[secondary]+', Warded required')
 if(stakes<3)need.push('Stakes — '+stakes+' of 3')
 if(cash<250)need.push('Contingency — $'+cash+' of $250')
 return {ok:need.length===0,missing:need}
}
// The shipped save is the source of truth: what the hunter owns, trains and
// carries into the hall. (progression's slots(): [primary,secondary,armor,
// tool,trap]; grade t is 0..5; the stake count lives in the snare stat.)
import {slots,worn} from './progression.js'
export function prepFrom(profile,load){
 const [a,b,vest,tool,trap]=slots(load)
 const spent=profile.ranks.reduce((x,v)=>x+v,0)+
  profile.spec.reduce((x,s,i)=>x+(s>=0?profile.specRanks[i]:0),0)
 return {spent,armor:worn(profile,vest)?.t??0,weapon:worn(profile,a)?.t??0,
  secondary:worn(profile,b)?.t??0,stakes:trap===9?(worn(profile,trap)?.stat|0):0,
  cash:profile.cash}
}
