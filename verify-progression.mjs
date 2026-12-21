import assert from 'node:assert/strict'
import {hunter,buy,buyCase,settle,slots,bonuses,train,risk,odds,price,casePrice} from './docs/progression.js'

const load={primary:0,secondary:2,tool:2,trap:1}
const stats={kills:6,rites:2,heads:3,thralls:14,escaped:false}
const copy=h=>hunter(JSON.parse(JSON.stringify(h)))
const h=hunter()
assert.equal(h.cash,300)
assert(!buy(h,3,5))
assert(buy(h,3,2));assert(!buyCase(h));assert.equal(h.cash,50)
assert(!train(h,0))
assert.equal(odds.reduce((a,b)=>a+b),100)
for(const [roll,t] of [[0,1],[.43,2],[.73,3],[.9,4],[.98,5],[.999,5]]){
 const owner=hunter({cash:casePrice})
 const loot=buyCase(owner,()=>roll)
 assert.equal(loot.t,t);assert.equal(owner.cash,0)
 assert.equal(copy(owner).stash[loot.id][t],1)
}
const rich=hunter({cash:50000})
for(const [id,t] of [[0,1],[2,2],[3,3],[6,4],[9,5],[1,4]]){
 assert(buy(rich,id,t));assert(buy(rich,id,t))
 rich.worn[id]=t
}
assert.deepEqual(slots(load),[0,2,3,6,9])
assert.deepEqual(bonuses(rich,load),{damage:{0:5,2:10},armor:16,duration:4,mine:6,stake:16,reload:0,heal:0,struggle:0})
const rolls=[.149,.20,.249,.30,.349]
const result=settle(rich,load,stats,()=>rolls.shift())
assert.equal(rolls.length,0)
assert.deepEqual(result.lost.map(p=>p.id),[0,3,9])
assert.equal(result.score,1000);assert.equal(result.cash,83)
assert.equal(result.loot,null);assert.equal(rich.points,0)
for(const id of [0,3,9])assert.equal(copy(rich).worn[id],0)
assert.equal(rich.stash[9][5],1)
assert.equal(rich.stash[1][4],2);assert.equal(rich.worn[1],4)
assert.equal(rich.worn[2],2);assert.equal(rich.worn[6],4)
const success={...stats,kills:8,rites:3,bossSlain:true,escaped:true}
for(let i=0;i<3;i++){
 const reward=settle(rich,load,success,()=>.999)
 assert.deepEqual(reward.loot,{id:9,t:5})
 assert.equal(reward.lost.length,0);assert.equal(reward.cash,562)
 assert(train(rich,1));assert(!train(rich,2))
}
assert.equal(copy(rich).stash[9][5],4)
assert.equal(bonuses(copy(rich),load).heal,15)
rich.points=1;assert(!train(rich,1));assert.equal(rich.points,1)
assert.deepEqual(hunter({worn:[5],cash:-2}).worn,hunter().worn)
for(let t=1;t<=5;t++){
 const safe=hunter({cash:price[t]})
 assert(buy(safe,0,t));safe.worn[0]=t
 assert(!settle(safe,load,stats,()=>risk[t]/100).lost.length)
 assert.equal(settle(safe,load,stats,()=>0).lost.length,1)
 assert(!settle(safe,load,stats,()=>0).lost.length)
}
console.log('Purchases, all loot tiers, per-piece risk, reserves, payouts, talents and save reload passed')

// Old saves have no position array. Every issued item exists once and
// upgraded copies are counted only once across the rack and all shelves.
{
 const {arrange,transfer,capacity,code}=await import('./docs/storage.js')
 const {kit}=await import('./docs/gear.js')
 const owner=hunter(),plan=kit(0)
 const layout=()=>arrange(owner,plan)
 const move=(from,to)=>transfer(owner,plan,from,to)
 const position=(id,t=0)=>({cell:layout().cells.indexOf(code(id,t))})
 assert.deepEqual(layout().equipped,[0,6,18,24,48])
 assert.equal(layout().cells.filter(x=>x!==null).length,5)
 assert(move(position(2),{cell:41}))
 assert.equal(copy(owner).positions[41],code(2,0))
 assert(move({cell:41},position(6)))
 assert.equal(position(6).cell,41)
 assert(!move(position(6),{slot:0}))
 plan.modified=true
 assert(move(position(2),{slot:1}))
 assert(plan.modified&&plan.secondary===2)
 assert(move({slot:1},{slot:0}))
 assert(!plan.modified&&plan.secondary===0&&plan.primary===2)
 assert(buy(owner,0,1));assert(buy(owner,0,1))
 assert(move(position(0,1),{slot:0}))
 assert.equal(plan.primary,0);assert.equal(plan.secondary,2)
 assert.equal(layout().counts[1],1)
 assert(move({slot:0},{cell:42}))
 assert.equal(layout().counts[1],2)
 assert.equal(position(0,1).cell,42)
 assert.equal(owner.worn[0],0)
 assert(!move({slot:0},{cell:40}))
 owner.cash=10000
 assert(buy(owner,3,3));assert(move(position(3,3),{slot:2}))
 assert.equal(bonuses(owner,plan).armor,16)
 settle(owner,plan,stats,()=>0)
 assert.equal(position(3,3).cell,-1)
 assert.equal(layout().equipped[2],18)
 assert.equal(position(0,1).cell,42)
 owner.positions=[1,1,99,-1,'2',null,0]
 assert.equal(layout().cells.filter(k=>k===1).length,1)
 for(let id=0;id<10;id++)owner.stash[id].fill(2,1)
 for(let i=0;i<300;i++){
  const {cells}=layout(),from=(17*i+7)%capacity
  if(cells[from]!=null){
   const slot=slots(plan).indexOf(Math.floor(cells[from]/6))
   move({cell:from},slot<0?{cell:(i*13)%capacity}:{slot})
  }
  const {counts,equipped}=layout()
  assert.equal(counts.reduce((a,n)=>a+n)+equipped.length,110)
  assert.equal(new Set(layout().cells.filter(k=>k!=null)).size,counts.filter(n=>n>0).length)
  assert.notEqual(plan.primary,plan.secondary)
 }
 console.log('Grid placement, save migration, slot swaps, gear stacks, death and capacity checks passed')
}
