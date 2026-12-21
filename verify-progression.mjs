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
