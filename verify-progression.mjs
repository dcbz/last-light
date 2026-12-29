import assert from 'node:assert/strict'
import {hunter,buy,buyCase,settle,slots,bonuses,train,choose,trainSpec,trainMark,markOpen,markRecord,marks,risk,odds,price,casePrice,restock,unlocked,sell,temper,fee,band,perks,traits,inventory} from './docs/progression.js'
import {arrange,transfer,item,code} from './docs/storage.js'
import {kit} from './docs/gear.js'
import {hunts,rollContract,rites,lords} from './docs/contracts.js'
import {refuse} from './docs/endgame-boss.js'
const load={primary:0,secondary:2,tool:2,trap:1}
const stats={kills:6,rites:2,heads:3,thralls:14,escaped:false}
const success={...stats,kills:8,rites:3,bossSlain:true,escaped:true}
const copy=h=>hunter(JSON.parse(JSON.stringify(h)))
let seed=137
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const sequence=(...a)=>()=>a.shift()??random()
const h=hunter()
assert.equal(h.cash,300);assert(!train(h,0))
assert.equal(odds.reduce((a,b)=>a+b),100)
assert.deepEqual(slots(load),[0,2,3,6,9])
restock(h,()=>0)
assert.deepEqual(copy(h).stock,h.stock)
assert(!buy(h,9));const vest=buy(h,1)
assert(vest.id===3&&vest.t===2&&!buy(h,1))
assert(!buyCase(h));assert.equal(h.cash,50)
assert.equal(copy(h).stock[1],null)
for(const [roll,t] of [[0,1],[.5199,1],[.52,2],[.8999,2],[.9,3],[.999,3]]){
 const owner=hunter({cash:casePrice}),p=buyCase(owner,()=>roll)
 assert.equal(p.t,t);assert.equal(owner.cash,0)
 assert.equal(copy(owner).gear[p.key].stat,p.stat)
}
{
 const rich=hunter({cash:1000000})
 const a=buyCase(rich,sequence(0,.7,0,0,0)),b=buyCase(rich,sequence(0,.7,.999,.999,.999))
 assert.equal(a.id,b.id);assert.equal(a.t,b.t);assert.notEqual(a.key,b.key)
 assert.deepEqual([a.stat,b.stat],band(0,2));assert.notDeepEqual(a.traits,b.traits)
 const equip=p=>transfer(rich,load,{cell:arrange(rich,load).cells.indexOf(p.key)},{slot:0})
 assert(equip(a));assert.equal(bonuses(rich,load).damage[0],a.stat)
 assert(equip(b));assert.equal(bonuses(copy(rich),load).damage[0],b.stat)
 assert.deepEqual(bonuses(copy(rich),load).weapons[0],b.traits)
 assert(!sell(rich,b.key));assert(!temper(rich,b.key))
 const cost=rich.cash
 assert(temper(rich,a.key,()=>.999));assert.equal(a.stat,b.stat)
 assert.equal(rich.cash,cost-fee[a.t]);assert(!temper(copy(rich),a.key))
 assert.equal(settle(rich,load,stats,()=>risk[2]/100).lost.length,0)
 assert.equal(settle(rich,load,stats,()=>0).lost[0].key,b.key)
 assert.equal(rich.worn[0],0);assert(!rich.gear[b.key]);assert(rich.gear[a.key])
 assert(sell(rich,a.key));assert(!sell(rich,a.key))
 for(let i=0;i<1000;i++){
  restock(rich,random);assert.equal(new Set(rich.stock.map(p=>p.id)).size,4)
  for(const p of rich.stock)assert(p.t<=2&&price[p.t])
  const p=buyCase(rich,random)
  assert(p.t<=3&&!['harvest','revive','recycle','font'].some(k=>p.traits[k]))
 }
}
console.log('Fixed stock, case caps, per-copy rolls, equipment, sales, tempering and loss passed')
{
 const rich=hunter({cash:50000}),seen=new Set()
 assert(!unlocked(rich,2))
 for(const [level,stage] of hunts.entries()){
  assert.equal(stage.odds.reduce((a,b)=>a+b),100)
  rich.streak=0 // the exact cash below is the unchained payout; chains have their own block
  const reward=settle(rich,load,{...success,level,focus:3,[stage.bounty]:stage.goal},random)
  assert(reward.bounty.traits.recycle);assert.equal(reward.bounty.id,6);assert.equal(reward.loot.length,stage.drops+1)
  assert.equal(new Set(reward.loot.map(p=>p.id)).size,reward.loot.length)
  assert.equal(reward.cash,Math.floor(2250*stage.pay/4))
  assert.equal(reward.points,stage.points)
  for(const [focus,trait] of ['harvest','harvest','revive','recycle','font'].entries()){
   const r=settle(rich,load,{...success,level,focus,[stage.bounty]:stage.goal},random)
   assert(r.bounty.traits[trait])
   assert.equal(r.bounty.id,slots(load)[focus])
   assert.equal(perks(r.bounty).length,r.bounty.t>=4?2:1)
   assert(!settle(rich,load,{...success,level,focus,[stage.bounty]:stage.goal-1},random).bounty)
  }
  if(level===1)assert(reward.unlocked&&unlocked(copy(rich),2))
  for(let i=0;i<250;i++){
   const r=settle(rich,load,{...success,level},random)
   assert.equal(r.loot.length,stage.drops)
   for(const p of r.loot){
    const [lo,hi]=band(p.id,p.t)
    assert(p.stat>=lo&&p.stat<=hi&&stage.odds[p.t]>0)
    assert.equal(perks(p).length,p.t>=4?2:1)
    for(const k of Object.keys(p.traits))seen.add(k)
   }
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(traits)))
 for(let i=0;i<3;i++)assert(train(rich,1))
 assert(!train(rich,1));assert.equal(bonuses(copy(rich),load).heal,15)
}
console.log('Difficulty rewards, bounty targeting, unlocks, trait pools and talent limits passed')
// Escaping in a row chains the payout; dying breaks it.
{
 const h=hunter({cash:100000}),pay=hunts[0].pay
 for(const [n,chain] of [0,1,2,3,4,4].entries()){
  assert.equal(h.streak,n)
  const r=settle(h,load,{...success,level:0},()=>0)
  assert.equal(r.chain,chain*.1)
  assert.equal(r.cash,Math.floor(2250*pay/4*(1+chain*.1)))
 }
 assert.equal(h.streak,6)
 const dead=settle(h,load,{...stats,level:0},()=>0.999)
 assert.equal(dead.chain,0);assert.equal(dead.cash,Math.floor(1000/12))
 assert.equal(h.streak,0)
}
console.log('Consecutive escape chain payout passed')
// Branching specializations: gate, permanence, point costs and bonuses.
{
 const p=hunter({points:3})
 assert(!choose(p,0,0))
 for(let i=0;i<3;i++)assert(train(p,0))
 assert(!train(p,0));assert.equal(p.ranks[0],3)
 assert(choose(p,0,0))
 assert(!choose(p,0,1)) // the choice is permanent
 assert.equal(p.spec[0],0);assert.equal(p.specRanks[0],0)
 assert(!trainSpec(p,0)) // needs points
 p.points=15
 for(let i=0;i<3;i++)assert(trainSpec(p,0))
 assert(!trainSpec(p,0))
 assert.equal(p.points,12)
 let b=bonuses(copy(p),load)
 assert.equal(b.steady,15);assert.equal(b.swap,0);assert.equal(b.reload,24)
 for(const i of[1,2])for(let r=0;r<3;r++)assert(train(p,i))
 assert(choose(p,1,1)&&choose(p,2,1))
 for(const i of[1,2])for(let r=0;r<3;r++)assert(trainSpec(p,i))
 assert.equal(p.points,0)
 b=bonuses(copy(p),load)
 assert.equal(b.armor,18);assert.equal(b.heal,15) // Bulwark at 6%/rank: no Vital strike
 assert.equal(b.strike,0)
 assert.equal(b.hurl,0);assert.equal(b.wind,24) // Second wind
 assert.equal(b.struggle,36)
 const q=hunter({points:18})
 for(const i of[0,1,2])for(let r=0;r<3;r++)assert(train(q,i))
 assert(choose(q,0,1)&&choose(q,1,0)&&choose(q,2,0))
 for(const i of[0,1,2])for(let r=0;r<3;r++)assert(trainSpec(q,i))
 b=bonuses(copy(q),load)
 assert.equal(b.swap,45);assert.equal(b.steady,0)
 assert.equal(b.heal,27);assert.equal(b.strike,18) // Vital strike
 assert.equal(b.hurl,.75);assert.equal(b.wind,0) // Breakaway
}
console.log('Talent branches, permanent choice, specialization ranks and bonuses passed')
console.log('Marks of the long hunt: record gates, ladder costs, live channels, legacy zeros and save round-trip passed')
// The fourth line: Marks of the long hunt. It must cost a point AND stand
// on the record it is a sink for; it must change nothing for a profile
// that never trained it; and no mark may outsell a frozen talent.
{
 const L={primary:0,secondary:1,tool:2,trap:1}
 // Gates: no clears, no marks — even with a fat bank.
 const green=hunter();green.points=18
 for(let i=0;i<6;i++)assert(!trainMark(green,i),'a mark opened without its record at '+marks[i].name)
 assert.equal(markRecord(green,0),0);assert.equal(markRecord(green,1),0)
 // The capstone can be cleared at any difficulty. Only ordinary grounds
 // use the Nightmare counter, and a clear must never count in both columns.
 const first=hunter({version:5,points:2,marks:[1]})
 assert.deepEqual(first.marks,[1,0,0,0,0,0])
 assert.equal(bonuses(first,L).reload,0)
 for(const level of [0,1,2])settle(first,L,{...success,building:'choir',level},()=>.5)
 assert.equal(markRecord(first,0),0)
 assert.equal(markRecord(first,1),3)
 assert(trainMark(first,3))
 assert.equal(bonuses(first,L).swap,5)
 const deep=hunter({version:5,wins:{vesper:[1,3,24],abbessberg:[1,3,10],choir:[0,0,7]},points:18})
 assert.equal(markRecord(deep,0),34,'the Nightmare record miscounted')
 assert.equal(markRecord(deep,1),7,'the capstone record miscounted')
 assert(markOpen(deep,0));assert(markOpen(deep,3));assert(!markOpen(deep,5),'Last breath opened at 7 of 12')
 // The ladder doubles the demand each rank: rank one of Loose grip needs
 // 5 choirs, rank two needs 10 — a finished campaign sits between them.
 assert(trainMark(deep,4));assert.equal(deep.marks[4],1);assert.equal(deep.points,17,'a mark trained for free')
 assert(!markOpen(deep,4),'rank two opened under its record')
 for(let i=0;i<40;i++)trainMark(deep,i%6)
 assert(marks.every((_,i)=>deep.marks[i]<=3),'a mark outran rank 3')
 // The channels, read live: each mark adds exactly its printed number.
 const probe=hunter({version:5,wins:{vesper:[1,3,60],abbessberg:[1,3,60],choir:[0,0,60]},points:60})
 for(let i=0;i<6;i++)for(let r=0;r<3;r++)assert(trainMark(probe,i))
 const b=bonuses(probe,L),bare=bonuses(hunter(),L),delta=k=>b[k]-bare[k]
 assert.equal(delta('heal'),6,'Salt routes miscounted heal')
 assert.equal(delta('armor'),6,'Warded steps miscounted armour')
 assert.equal(delta('reload'),6,'Powder discipline miscounted reload')
 assert.equal(delta('swap'),15,'Requiem drills miscounted swaps')
 assert.equal(delta('struggle'),12,'Loose grip miscounted struggle')
 assert.equal(delta('wind'),6,'Last breath miscounted wind')
 // Nothing may outsell a frozen talent: probe the live per-rank deltas of
 // the frozen lines on each shared channel (Fortitude 5 heal, Bulwark 6
 // armour, Quick hands 8 reload, Swift 15 swap, Iron will 12 struggle,
 // Second wind 8) and keep every mark below them.
 const bump=(f,key)=>{const h=hunter();h.points=99;const a=bonuses(h,L)[key];f(h);return bonuses(h,L)[key]-a}
 const F={heal:bump(h=>train(h,1),'heal'),
  armor:bump(h=>{for(let i=0;i<3;i++)train(h,1);choose(h,1,1);trainSpec(h,1)},'armor'),
  reload:bump(h=>train(h,0),'reload'),
  swap:bump(h=>{for(let i=0;i<3;i++)train(h,0);choose(h,0,1);trainSpec(h,0)},'swap'),
  struggle:bump(h=>train(h,2),'struggle'),
  wind:bump(h=>{for(let i=0;i<3;i++)train(h,2);choose(h,2,1);trainSpec(h,2)},'wind')}
 assert.equal(F.heal,5);assert.equal(F.armor,6);assert.equal(F.reload,8)
 assert.equal(F.swap,15);assert.equal(F.struggle,12);assert.equal(F.wind,8)
 const M={heal:2,armor:2,reload:2,swap:5,struggle:4,wind:2}
 for(const k of Object.keys(M))assert(M[k]<F[k],'the mark on '+k+' outsells the frozen line')
 // Legacy: every pre-line save keeps exactly the bonuses it shipped with.
 for(const v2 of [{},{version:2},{version:5,cash:900,ranks:[3,0,0]}]){
  const old=hunter(v2);assert.deepEqual(old.marks,[0,0,0,0,0,0],'a legacy save gained marks')
  assert.equal(bonuses(old,L).reload,8*old.ranks[0],'the mark reload term leaked into a legacy save')
  assert.equal(bonuses(old,L).heal,5*old.ranks[1],'the mark heal term leaked')}
 // A save round-trips, and junk ranks fall back the way spec fields do.
 const kept=hunter(JSON.parse(JSON.stringify({...deep,version:5})))
 assert.deepEqual(kept.marks,deep.marks,'marks did not survive the save')
 assert.deepEqual(hunter({version:5,marks:[9,-2,2.5,'x',3,0]}).marks,[3,0,0,0,3,0],'mark ranks skipped the sanitiser')
}
// Older saves load with no specializations; corrupt fields fall back.
{
 const old=hunter({version:2,gear:{}})
 assert.deepEqual(old.spec,[-1,-1,-1,-1,-1]);assert.deepEqual(old.specRanks,[0,0,0,0,0])
 assert.equal(old.streak,0);assert.equal(bonuses(old,{primary:0,secondary:2,tool:2,trap:1}).steady,0)
 const v2=hunter({version:2,serial:1,gear:{},spec:[1,-1,0],specRanks:[2,0,1]})
 assert.deepEqual(v2.spec,[1,-1,0,-1,-1]);assert.deepEqual(v2.specRanks,[2,0,1,0,0])
 const bad=hunter({version:3,serial:1,gear:{},spec:[5,-1],specRanks:[9,0,0]})
 assert.deepEqual(bad.spec,[-1,-1,-1,-1,-1]);assert.deepEqual(bad.specRanks,[0,0,0,0,0])
 const kept=hunter(JSON.parse(JSON.stringify(v2)))
 assert.deepEqual(kept.spec,v2.spec);assert.deepEqual(kept.specRanks,v2.specRanks)
 assert.equal(kept.version,5)
 assert.equal(hunter().building,'vesper')
 assert.equal(hunter({building:'abbessberg'}).building,'abbessberg')
 assert.equal(hunter({building:''}).building,'vesper')
 assert.equal(hunter({version:3,gear:{},building:'abbessberg'}).building,'abbessberg')
 assert.equal(hunter({version:2,gear:{}}).building,'vesper')
}
console.log('Specialization save compatibility passed')
// Blackthorn has no sunlight kills. Each optional bounty requires hand stakes.
{
 const profile=hunter(),building='graveyard'
 assert(!unlocked(profile,2,building))
 for(const level of [0,1,2]){
  assert(unlocked(profile,level,building))
  const run={...success,building,focus:0,level}
  assert(!settle(profile,load,{...run,stake:level+2},()=>.5).bounty)
  assert(settle(profile,load,{...run,stake:level+3},()=>.5).bounty)
 }
 const saved=copy(profile)
 assert.deepEqual(saved.wins.graveyard,[2,2,2])
 assert(!unlocked(saved,2,'vesper')&&!unlocked(saved,2,'abbessberg'))
 assert.equal(markRecord(saved,0),2)
}
// v5: wins and the Nightmare gate are recorded per ground. The legacy global
// array folds into the vesper key on read and survives every round trip.
{
 const legacy=hunter({version:4,wins:[2,1],serial:1,gear:{}})
 assert.equal(legacy.version,5)
 assert.deepEqual(legacy.wins.vesper,[2,1,0])
 assert(unlocked(legacy,2,'vesper')&&!unlocked(legacy,2,'abbessberg'))
 assert(unlocked(legacy,2)) // the default ground is the profile's own key
 const fresh=hunter()
 assert.deepEqual(fresh.wins,{vesper:[0,0,0]})
 assert(unlocked(fresh,0,'abbessberg')&&unlocked(fresh,1,'abbessberg')&&!unlocked(fresh,2,'abbessberg'))
 const keyed=hunter({version:5,wins:{abbessberg:[0,3,0],vesper:[1,1,1]},gear:{},serial:1})
 assert(unlocked(keyed,2,'abbessberg')&&unlocked(keyed,2,'vesper'))
 assert.deepEqual(copy(keyed).wins,keyed.wins)
 // A clear lands on the ground that was played, and the first Veteran win
 // on that ground alone flips that ground's Nightmare gate.
 const p=hunter({cash:50000})
 assert(settle(p,{...load},{...success,level:1,building:'abbessberg'},random).unlocked)
 assert.equal(p.wins.abbessberg[1],1);assert.equal(p.wins.vesper[1],0)
 assert(unlocked(p,2,'abbessberg')&&!unlocked(p,2,'vesper'))
 assert.equal(p.building,'abbessberg') // the profile follows the last settled ground
 assert(unlocked(p,2))
 assert(!settle(p,{...load},{...success,level:1,building:'abbessberg'},random).unlocked)
 settle(p,{...load},{...success,level:0,building:'vesper'},random)
 assert.equal(p.wins.vesper[0],1);assert.equal(p.wins.abbessberg[1],2)
 assert.equal(copy(p).wins.vesper[0],1);assert.equal(copy(p).wins.abbessberg[1],2)
 assert.equal(copy(p).version,5)
 // Malformed saves fold back to a valid key; junk counts fall back to zero.
 assert.deepEqual(hunter({version:5,wins:{'':[1,1]},gear:{},serial:1}).wins.vesper,[1,1,0])
 assert.deepEqual(hunter({version:5,wins:{vesper:[2,-9,'x']},gear:{},serial:1}).wins.vesper,[2,0,0])
 assert.deepEqual(hunter({version:5,wins:'broken',gear:{},serial:1}).wins,{vesper:[0,0,0]})
 assert.deepEqual(hunter({wins:[4,2,0],gear:{},serial:1}).wins.vesper,[4,2,0],'a bare array always folds to vesper')
}
console.log('Per-ground wins, Nightmare gates and profile v5 folding passed')
{
 // Even a saved Choir plan and a previous clear cannot bypass a missing Nightmare.
 const completed={vesper:[1,1,1],abbessberg:[1,1,1],graveyard:[1,1,1],choir:[1,1,1]}
 for(const id of ['vesper','abbessberg','graveyard']){
  const h=hunter({version:5,building:'choir',level:2,wins:{...completed,[id]:[2,2,0]}})
  for(const level of [0,1,2])assert(!unlocked(h,level))
  assert.match(refuse(h,load),id==='graveyard'?/Blackthorn Cemetery/:/Clear Nightmare/)
  settle(h,load,{...success,building:id,level:2},()=>0)
  assert(!refuse(h,load).includes('Clear Nightmare'))
  assert(unlocked(copy(h),2,'choir'))
 }
 // Worst possible rolls, including a missing focus, must still produce a saved
 // Red item in the right slot with Red stats and two traits on every difficulty.
 const h=hunter({version:5,wins:completed})
 for(const level of [0,1,2])for(const focus of [0,1,2,3,4,undefined]){
  const result=settle(h,load,{...success,building:'choir',level,focus},()=>0)
  const p=result.bounty
  assert.equal(p.id,slots(load)[focus??0])
  assert.equal(p.t,5)
  assert.equal(p.stat,band(p.id,5)[0])
  assert.equal(perks(p).length,2)
  assert.equal(result.loot[0],p)
  assert.equal(result.loot.length,hunts[level].drops+1)
  assert.equal(new Set(result.loot.map(p=>p.id)).size,result.loot.length)
  const saved=copy(h).gear[p.key]
  assert.equal(saved.t,5)
  assert.equal(saved.signature,(focus??0)<2?'choir':undefined)
 }
 for(const flag of ['escaped','bossSlain'])
  assert.equal(settle(h,load,{...success,building:'choir',focus:0,[flag]:false},()=>0).bounty,null)
}
console.log('Ninth Choir campaign gate and guaranteed Red bounties passed')
{
 const stash=inventory.map(()=>Array(6).fill(0)),worn=inventory.map(()=>0)
 for(const [id,t] of [[0,1],[2,2],[3,3],[6,4],[9,5],[1,4]]){
  stash[id][t]=2;worn[id]=t
 }
 const pos=Array(60).fill(null);pos[41]=code(0,1);pos[2]=code(7,0)
 const owner=hunter({stash,worn,positions:pos,points:2,cash:4500,ranks:[2,0,0]})
 const layout=arrange(owner,load),b=bonuses(owner,load)
 assert.equal(Object.keys(owner.gear).length,12)
 assert.deepEqual(item(layout.cells[41]),{id:0,t:1});assert.notEqual(layout.cells[41],owner.worn[0])
 assert.equal(layout.cells[2],code(7,0));assert.equal(b.reload,16)
 assert.deepEqual(b.damage,{0:5,2:10});assert.equal(b.armor,16);assert.equal(b.duration,4);assert.equal(b.stake,16)
 assert.equal(owner.points,2);assert.equal(owner.cash,4500)
 const loss=settle(owner,load,stats,sequence(.149,.2,.249,.30,.349))
 assert.deepEqual(loss.lost.map(p=>p.id),[0,3,9])
 assert.equal(loss.score,1000);assert.equal(loss.cash,83);assert.equal(loss.loot.length,0)
 assert.equal(Object.keys(copy(owner).gear).length,9)
 assert(owner.worn[1]&&owner.worn[2]&&owner.worn[6])
 for(const id of [0,3,9])assert.equal(copy(owner).worn[id],0)
 assert(owner.gear[layout.cells[41]])
}
console.log('Legacy stacks, positions, original bonuses, spares, per-slot loss and save migration passed')
{
 const owner=hunter({cash:100000}),plan=kit(0)
 const layout=()=>arrange(owner,plan)
 const move=(from,to)=>transfer(owner,plan,from,to)
 const position=id=>({cell:layout().cells.indexOf(code(id,0))})
 assert.deepEqual(layout().equipped,[0,6,18,24,48])
 assert(move(position(2),{cell:41}));assert.equal(copy(owner).positions[41],12)
 assert(move({cell:41},position(6)));assert.equal(position(6).cell,41)
 assert(!move(position(6),{slot:0}))
 plan.modified=true
 assert(move(position(2),{slot:1}));assert(plan.modified&&plan.secondary===2)
 assert(move({slot:1},{slot:0}));assert(!plan.modified&&plan.secondary===0&&plan.primary===2)
 for(let i=0;i<120;i++)buyCase(owner,random)
 assert(layout().cells.length>=125)
 for(let i=0;i<400;i++){
  const {cells}=layout(),from=(17*i+7)%cells.length
  if(cells[from]!=null){
   const slot=slots(plan).indexOf(item(cells[from]).id)
   move({cell:from},slot<0?{cell:(i*13)%cells.length}:{slot})
  }
  const {cells:after,equipped}=layout()
  const keys=[...after.filter(k=>k!=null),...equipped]
  assert.equal(keys.length,120+inventory.length);assert.equal(new Set(keys).size,120+inventory.length)
  assert.notEqual(plan.primary,plan.secondary)
 }
 assert.deepEqual(arrange(copy(owner),plan),layout())
}
console.log('Expanding shelves, drag swaps, loadout changes and 400 inventory transfers passed')

{
 let last
 const seen=new Set()
 for(let i=0;i<10000;i++){
  const c=rollContract(last,random)
  assert.equal(new Set(c.required).size,3)
  assert(c.required.some(id=>['vault','tower','forge','relic'].includes(id)))
  if(last){
   assert.notEqual(c.lord,last.lord)
   assert.notDeepEqual(c.required,last.required)
  }
  seen.add(c.required.join(',')+c.lord)
  last=c
 }
 // Vesper's eleven untagged rites, C(11,3)-C(7,3) sets, each with five lords.
 assert.equal(Object.keys(rites).filter(k=>!rites[k].building||rites[k].building==='vesper').length,11)
 assert.equal(seen.size,130*5)
 last=null
 const vault=new Set()
 for(let i=0;i<4000;i++){
  const c=rollContract(last,random,'abbessberg')
  assert.equal(c.lord,5)
  assert.equal(new Set(c.required).size,3)
  assert(c.required.some(id=>['wheel','casket','shaft'].includes(id)))
  if(last)assert.notDeepEqual(c.required,last.required)
  vault.add(c.required.join(','))
  last=c
 }
 assert.equal(vault.size,10)
}
console.log('All 650 assignments reached with no consecutive repeat of trio or lord')

// Both compact weapons have stable inventory slots beyond the old tools.
{
 const p=hunter(),plan=kit(0)
 for(const [slot,id] of [[0,10],[1,11]]){
  const cell=arrange(p,plan).cells.indexOf(code(id,0))
  assert(transfer(p,plan,{cell},{slot}))
 }
 assert.deepEqual(slots(plan),[10,11,3,4,8])
 assert.equal(plan.primary,3);assert.equal(plan.secondary,4)
 assert.equal(kit({...plan,modified:2}).modified,2)
 assert.equal(kit({...plan,modified:true}).modified,true)
 plan.modified=2
 assert(transfer(p,plan,{slot:0},{slot:1}))
 assert.equal(plan.modified,false)
 assert.deepEqual(slots(plan),[11,10,3,4,8])
 const escape={...success,level:0,focus:0,building:'vesper',stake:7,sun:7}
 const base=settle(hunter(),plan,escape,random)
 const eight=settle(hunter(),plan,{...escape,seals:8},()=>.5)
 const nine=settle(hunter(),plan,{...escape,seals:9},()=>.5)
 assert.equal(nine.cash,eight.cash+20)
 assert.equal(nine.seals,9)
 const two=settle(hunter(),plan,{...escape,seals:2},random)
 assert.equal(two.cache,null);assert.equal(two.cash,base.cash+40)
 const death=settle(hunter(),plan,{...escape,seals:7,escaped:false},random)
 assert.equal(death.cache,null);assert.equal(death.seals,0)
 for(const building of ['vesper','abbessberg','graveyard','choir']){
  const h=hunter()
  const result=settle(h,plan,{...escape,building,seals:3},()=>.999)
  const {cache,bounty,loot}=result
  assert.equal(cache.signature,building)
  assert.equal(new Set(loot.map(p=>p.id)).size,loot.length)
  if(building==='vesper'){
   assert.equal(result.cash,base.cash+60)
   assert.equal(loot.length,base.loot.length+1)
   assert.equal(bounty.id,11);assert.equal(cache.id,10)
  }
  const cell=arrange(h,plan).cells.indexOf(cache.key)
  const slot=cache.id===10?1:0
  assert(transfer(h,plan,{cell},{slot}))
  const saved=copy(h),b=bonuses(saved,plan),index=slot?plan.secondary:plan.primary
  assert.equal(b.signatures[index],building)
  assert(b.damage[index]>0)
  assert.deepEqual(saved.gear[cache.key].traits,cache.traits)
 }
}
for(const branch of [0,1]){
 const p=hunter({points:12})
 for(const i of [3,4]){
  for(let n=0;n<3;n++)assert(train(p,i))
  assert(choose(p,i,branch))
  for(let n=0;n<3;n++)assert(trainSpec(p,i))
  assert(!choose(p,i,1-branch))
 }
 const b=bonuses(copy(p),load)
 assert.equal(p.points,0)
 assert.deepEqual([b.headshot,b.extraAmmo,b.accuracy,b.close,b.dressing,b.startShield],
  branch?[15,30,0,18,0,24]:[15,30,36,0,18,0])
}
console.log('Compact weapons, sealed caches, bounty stacking, extraction and new talent paths passed')
