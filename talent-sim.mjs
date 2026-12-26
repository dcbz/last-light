// Milestone-2 talent-balance simulator (item 9).
//
// Plays the campaign economically against the real progression functions —
// every hunt and difficulty across both grounds, scripted death-vs-escape
// mixes and chain streaks — and prints point income, specialization
// coverage and effective multipliers per build archetype. Exit code is the
// number of failed balance assertions; `--json` dumps the tables for the
// report. Tuning (commit two) must move a failing assertion red→green.
//
// Branch values are probed from the live bonuses() so the tables always
// report what the code actually does. Each line is scored in its own
// currency at full spec ranks, best scenario: line 0 as uptime seconds
// returned per cleared hunt, line 1 as percent of incoming damage
// neutralised, line 2 as hit points saved per hunt. Action counts live in
// the scenarios; assumptions are stated inline and kept conservative.
import assert from 'node:assert/strict'
import {hunter,bonuses,train,choose,trainSpec,trainMark,settle,temper,buy,fee,price,slots} from './docs/progression.js'
import {guns,kit} from './docs/gear.js'

const json=process.argv.includes('--json')
let seed=Number(process.env.TALENT_SIM_SEED||4201)
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>0)/4294967296

const ESCAPE_TIME=1150        // seconds of an emptied-clear hunt
const SWAP_BASE=.36           // docs/game.js change(): swapTime=.36*(1-swap/100)
const STAKE_HEAL=15           // docs/game.js kill(): hp+15+bonuses.heal
const GRAB_INTERVAL=.68       // docs/game.js bite(): nextBite=stats.time+.68 — the pressure a reel delay cancels
const BITE_HP=6               // docs/game.js bite(): damage(e,6)
// Scenario: primary gun, action counts per cleared hunt, share of reloads
// done while aimed, and raw damage taken.
const SCENARIOS={
 patience:{gun:0,reloads:14,swaps:5,stakes:3,grabs:2,aim:.55,inbound:170},   // rifle, keep distance
 stealth:{gun:1,reloads:55,swaps:3,stakes:6,grabs:1,aim:.7,inbound:150},     // bolts and finishers
 footwork:{gun:2,reloads:20,swaps:8,stakes:8,grabs:4,aim:.25,inbound:230},   // point-blank, grabbed often
 fence:{gun:0,reloads:30,swaps:25,stakes:5,grabs:3,aim:.45,inbound:200}      // rifle/bow swap rhythm
}
const best=f=>Math.max(...Object.values(SCENARIOS).map(f))
const fail=[]
function check(name,ok,detail){
 fail.push({name,ok:!!ok,detail})
 if(!json)console.log(`${ok?'PASS':'FAIL'}  ${name.padEnd(46)} ${detail}`)
}
const fmt=x=>x>=10?x.toFixed(1):x.toFixed(2)

// Probe profile: rank 3 in every line, one chosen branch at spec rank 3.
function spec(line,branch){
 const p=hunter()
 p.points=30
 for(let i=0;i<9;i++)train(p,i%3)
 assert(choose(p,line,branch))
 for(let i=0;i<3;i++)assert(trainSpec(p,line))
 return bonuses(p,{primary:0,secondary:1,tool:2,trap:1})
}
const steady=spec(0,0),swift=spec(0,1),vital=spec(1,0),bulwark=spec(1,1),breaking=spec(2,0),wind=spec(2,1)

// ---- branch value, per line currency --------------------------------------
// Line 0: reload time saved (steady applies to the aimed share only) and
// swap time saved, both directly from the probed stats.
const B={
 steady:best(S=>S.reloads*guns[S.gun].reload*steady.steady*S.aim/100),
 swift:best(S=>S.swaps*SWAP_BASE*swift.swap/100),
 // Line 1: healing and shield only buy life while damage is still landing
 // past the Fortitude base (15+15 per stake); mitigation scales the whole
 // inbound. Both expressed as % of a hunt's incoming damage.
 vital:best(S=>Math.min((vital.heal-15)*S.stakes+vital.strike,Math.max(0,S.inbound-(STAKE_HEAL+15)*S.stakes))/S.inbound*100),
 bulwark:best(S=>bulwark.armor),
 // Line 2: extra reel seconds times the bite pressure they cancel, versus
 // flat healing on escapes, capped by the same damage room, both in hp.
 breakaway:best(S=>S.grabs*breaking.hurl/GRAB_INTERVAL*BITE_HP),
 wind:best(S=>Math.min(wind.wind*S.grabs,Math.max(0,S.inbound-(STAKE_HEAL+15)*S.stakes)))
}

// ---- archetype composites ------------------------------------------------
// All eight branch combinations, marginal over the shared base (rank 3 on
// every line, no specialisation): uptime seconds returned per hunt plus
// damage neutralised, so the table exposes branch choices, not base stats.
function composites(h){
 let up=0,life=0
 for(const S of Object.values(SCENARIOS)){
  up=Math.max(up,S.reloads*guns[S.gun].reload*(h.steady*S.aim)/100+S.swaps*SWAP_BASE*h.swap/100)
  const room=Math.max(0,S.inbound-(STAKE_HEAL+15)*S.stakes)
  life=Math.max(life,Math.min((h.healDelta||0)*S.stakes+h.strike+h.wind*S.grabs,room)+S.inbound*h.armor/100+S.grabs*h.hurl/GRAB_INTERVAL*BITE_HP)
 }
 return {up,life}
}
const archetypes=[]
for(const x of [0,1])for(const y of [0,1])for(const z of [0,1]){
 const h=hunter()
 h.points=30
 for(let i=0;i<9;i++)train(h,i%3)
 choose(h,0,x);choose(h,1,y);choose(h,2,z)
 for(let i=0;i<3;i++)for(let r=0;r<3;r++)trainSpec(h,i)
 const b=bonuses(h,{primary:0,secondary:1,tool:2,trap:1})
 const c=composites({steady:b.steady,swap:b.swap,healDelta:b.heal-15,strike:b.strike,armor:b.armor,wind:b.wind,hurl:b.hurl})
 archetypes.push({name:`${x?'swift':'steady'}+${y?'vital':'bulwark'}+${z?'wind':'breakaway'}`,up:c.up,life:c.life})
}

// ---- campaign simulation -------------------------------------------------
// Ladder both grounds per the v5 per-ground gates, alternate grounds,
// planned wipes on runs 6/13/27/41 break the chain and cost gear, points
// go line-first into one build.
const GROUNDS=['vesper','abbessberg']
const campaign=[]
const p=hunter()
const load={...kit(0),tool:1,trap:1}
const deaths=new Set([6,13,27,41])
let spentTotal=0, markSpent=0
for(let n=0;n<48;n++){
 let ground=GROUNDS[n%2]
 // The choir gate is the shipped one — a level 3 clear on every ground —
 // and once the campaign is walked, every fourth hunt is a capstone repeat:
 // the long tail's real shape. Income rules do not move: a level 2 escape
 // pays its row's 3 PT whoever the opponent is; only the rite score leaves,
 // because the hall has none.
 if(n%4===3&&p.wins.vesper[2]>0&&p.wins.abbessberg[2]>0)ground='choir'
 const own=p.wins[ground]||[0,0,0]
 // Nightmare is only worth dying for once the build has substance: ladder
 // veteran until twelve points are trained, then engage per ground gate.
 const level=ground==='choir'?2:own[1]>0&&spentTotal>=12?2:own[0]>0?1:0
 const escaped=!deaths.has(n)&&n%7!==5
 const stats={kills:8,thralls:12,heads:5,rites:ground==='choir'?0:3,bossSlain:escaped,escaped,level,focus:0,building:ground,stake:5,sun:2}
 if(!escaped){stats.kills=5;stats.rites=2;stats.bossSlain=false}
 const r=settle(p,load,stats,random)
 let spent=0
 const spend=()=>{
  for(let i=0;i<3;i++)if(p.ranks[i]<3&&train(p,i)){spent++;spentTotal++;return true}
  for(let i=0;i<3;i++)if(p.ranks[i]===3&&p.spec[i]<0)return choose(p,i,0)
  for(let i=0;i<3;i++)if(p.spec[i]===0&&p.specRanks[i]<3&&trainSpec(p,i)){spent++;spentTotal++;return true}
  // The frozen lines being full, the marks are the last positive-value
  // purchase on the table, and the record gates decide who may take them.
  for(let i=0;i<6;i++)if(trainMark(p,i)){spent++;markSpent++;spentTotal++;return true}
  return false
 }
 while(p.points&&spend()){}
 campaign.push({n,ground,lvl:level,outcome:escaped?'escape':'death',cash:r.cash,chain:+(r.chain||0).toFixed(2),ptSpent:spent,bank:p.points})
 for(const [i,item] of (p.stock||[]).entries())if(item&&price[item.t]<=p.cash*.4)buy(p,i)
 for(const id of slots(load)){const w=p.worn[id];if(w&&p.gear[w]&&p.cash>fee[p.gear[w].t]*2)temper(p,w,random)}
}
const income=campaign.reduce((a,c)=>a+c.ptSpent,0)+p.points
const coverage=(p.ranks.reduce((a,b)=>a+b,0)+p.specRanks.reduce((a,b)=>a+b,0))/18
const markRanks=p.marks.reduce((a,b)=>a+b,0)
const coverage36=(p.ranks.reduce((a,b)=>a+b,0)+p.specRanks.reduce((a,b)=>a+b,0)+markRanks)/36
const chainAvg=campaign.reduce((a,c)=>a+c.chain,0)/campaign.length
const maxBank=Math.max(...campaign.map(c=>c.bank))

// ---- co-op two-head scaling (main 43f3450+) --------------------------------
// Payouts stay per-player: each tab settles its own profile on escape and
// the PT granted is the fixed hunt.points — two-head scaling never touches
// it (a guest tab replicates only the host's kill count, so its own PT come
// from the escaped flag, which the retreat path sets on every seat). What
// DOES scale is cash: the rite pack gains one rite per extra hunter
// (contracts.js extra) and the horde cap +25% (thralls.js pressure).
// Both heads modeled at full attribution — the host-side ceiling; a thin
// guest settling fewer local rites/thralls can only bank less. Bite
// routing across two targets is outside a solo campaign model.
const coop=[]
for(const level of[0,1,2]){
 const solo={kills:8,thralls:12,heads:5,rites:3,bossSlain:true,escaped:true,level,building:'vesper',focus:0}
 const pair={...solo,thralls:15,rites:4}   // horde cap +25%, rite pack +1
 const a=hunter(),b=hunter()
 const ra=settle(a,load,solo,random),rb=settle(b,load,pair,random)
 coop.push({level,pt:ra.points,ptPair:rb.points,cashSolo:ra.cash,cashPair:rb.cash,
  gain:+((rb.cash/ra.cash-1)*100).toFixed(1)})
}

// ---- tables ---------------------------------------------------------------
if(json){
 console.log(JSON.stringify({branchValues:B,
  archetypes:archetypes.map(a=>({name:a.name,up:+a.up.toFixed(1),life:+a.life.toFixed(1)})),
  coop,
  campaign:{rows:campaign,income,coverage:+coverage.toFixed(2),chainAvg:+chainAvg.toFixed(3),maxBank,cash:p.cash},
   marks:{ranks:p.marks,absorbed:markSpent,coverage36:+coverage36.toFixed(2)}}))
}else{
 console.log('=== branch value at full spec (best case, per line currency) ===')
 console.log(`steady ${fmt(B.steady)} s/hunt    swift ${fmt(B.swift)} s/hunt`)
 console.log(`vital  ${fmt(B.vital)} % inbound  bulwark ${fmt(B.bulwark)} % inbound`)
 console.log(`break  ${fmt(B.breakaway)} hp/hunt   wind  ${fmt(B.wind)} hp/hunt`)
 console.log('\n=== archetypes: uptime s/hunt + damage neutralised hp/hunt ===')
 for(const a of archetypes)console.log(a.name.padEnd(30)+fmt(a.up)+'s  '+fmt(a.life)+'hp')
 console.log('\n=== campaign: 48 hunts across both grounds ===')
 console.table(campaign)
 console.log(`points income ${income}, banked ${p.points}, max bank ${maxBank}, frozen coverage ${(coverage*100).toFixed(0)}% of 18, chain avg ${(chainAvg*100).toFixed(1)}%, cash ${p.cash}`)
 console.log('\n=== co-op two-head scaling: per-hunter escape income (host-side ceiling) ===')
 for(const c of coop)console.log(`level ${c.level}  PT ${c.pt} both seats  cash $${c.cashSolo} solo -> $${c.cashPair} two heads (+${c.gain}%)`)
}

// ---- balance assertions ---------------------------------------------------
const ratio=(a,b)=>Math.min(a,b)/Math.max(a,b)
check('line0 branches within 2x (steady vs swift)',ratio(B.steady,B.swift)>=.5,`steady ${fmt(B.steady)}s vs swift ${fmt(B.swift)}s`)
check('line1 branches within 2x (vital vs bulwark)',ratio(B.vital,B.bulwark)>=.5,`vital ${fmt(B.vital)} vs bulwark ${fmt(B.bulwark)} %in`)
check('line2 branches within 2x (breakaway vs wind)',ratio(B.breakaway,B.wind)>=.5,`break ${fmt(B.breakaway)} vs wind ${fmt(B.wind)} hp`)
check('campaign covers the 18-point build',coverage>=1,`${(coverage*100).toFixed(0)}% of demand 18`)
check('chain bonus averages under 30%',chainAvg<.3,`average ${(chainAvg*100).toFixed(1)}%`)
check('cash never starves the fees',campaign.every(c=>c.cash>0),`lowest run payout ${Math.min(...campaign.map(c=>c.cash))}`)
check('two-heads scales cash, never PT',coop.every(c=>c.pt===c.ptPair&&c.gain>0&&c.gain<=10),coop.map(c=>`L${c.level} PT ${c.pt}/${c.ptPair}, cash +${c.gain}%`).join(' '))
// The fourth line must be a live sink, not a mural: the min-max build
// above spent real campaign points into marks, and both columns bought.
check('the long hunt absorbs the tail',markSpent>=8&&p.marks.slice(0,3).reduce((a,b)=>a+b,0)>=3&&p.marks.slice(3).reduce((a,b)=>a+b,0)>=3,
 `${markSpent} PT absorbed into marks ${JSON.stringify(p.marks)}, demand now 36 vs income ${income}`)
// And nothing in it may outsell a frozen talent: probe every channel's
// live per-point delta from bonuses() — a mark must sit below the cheapest
// frozen source of the same channel, or the frozen lines are dominated.
{
 const deep=()=>{const h=hunter();h.points=99;h.wins={vesper:[9,9,60],abbessberg:[9,9,60],choir:[0,0,60]};return h}
 const bump=(key,frozen,mark)=>{const a=bonuses(deep(),load)[key];const h=deep();frozen(h);const f=bonuses(h,load)[key]-a;const k=deep();mark(k);return{f,m:bonuses(k,load)[key]-a}}
 const C={heal:[h=>train(h,1),h=>trainMark(h,0)],armor:[h=>{for(let i=0;i<3;i++)train(h,1);choose(h,1,1);trainSpec(h,1)},h=>trainMark(h,1)],
  reload:[h=>train(h,0),h=>trainMark(h,2)],swap:[h=>{for(let i=0;i<3;i++)train(h,0);choose(h,0,1);trainSpec(h,0)},h=>trainMark(h,3)],
  struggle:[h=>train(h,2),h=>trainMark(h,4)],wind:[h=>{for(let i=0;i<3;i++)train(h,2);choose(h,2,1);trainSpec(h,2)},h=>trainMark(h,5)]}
 const v=Object.entries(C).map(([k,[f,m]])=>bump(k,f,m))
 check('no mark outsells a frozen talent',v.every(x=>x.m<x.f),v.map((x,i)=>`${Object.keys(C)[i]} ${x.m}<${x.f}`).join(' '))
}

// The surplus, after the sink: demand is 36 PT, and the marks only open
// as the record does, so the tail still banks — this is the honest number.
const overflow=campaign.reduce((a,c)=>a+(c.ptSpent===0&&c.bank>=36?1:0),0)
if(!json)console.log(`\nlong-hunt sink: ${markSpent} PT absorbed into marks ${JSON.stringify(p.marks)} (of 18 offered), coverage ${(coverage36*100).toFixed(0)}% of 36, ${p.points} banked, ${overflow} hunts since last useful purchase`)

const failed=fail.filter(f=>!f.ok).length
if(!json)console.log(`\n${fail.length-failed}/${fail.length} balance checks pass`)
process.exit(failed)
