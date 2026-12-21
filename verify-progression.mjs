import assert from 'node:assert/strict'
import {hunter,buy,buyCase,settle,slots,bonuses,train,risk,odds,price,casePrice,restock,unlocked,sell,temper,fee,band,perks,traits,inventory} from './docs/progression.js'
import {arrange,transfer,item,code} from './docs/storage.js'
import {kit} from './docs/gear.js'
import {hunts,rollContract,rites,lords} from './docs/contracts.js'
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
  assert.equal(keys.length,130);assert.equal(new Set(keys).size,130)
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
 // C(11,3)-C(7,3) sets, each paired with one of five lords.
 assert.equal(Object.keys(rites).length,11)
 assert.equal(seen.size,130*lords.length)
}
console.log('All 650 assignments reached with no consecutive repeat of trio or lord')
