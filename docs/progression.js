import {guns,snares,tools} from './gear.js'

export const grades=['Issue','White','Green','Blue','Purple','Red']
export const price=[0,100,250,550,1100,2400],risk=[0,15,20,25,30,35]
export const casePrice=200,odds=[0,43,30,17,8,2]
export const damage=[0,5,10,16,23,32],armor=[0,6,11,16,22,30]
export const duration=[0,1,2,3,4,6],threshold=[0,3,6,9,12,16]
export const inventory=[...guns,{name:'Hunter armor'},...tools,...snares].map(item=>item.name)
export const talents=[
 ['Quick hands','Reload 8% faster per rank'],
 ['Fortitude','Recover 5 more health per hand stake per rank'],
 ['Iron will','Break holds 12% faster per rank']
]
export function effect(id,t){
 if(id<3)return '+'+damage[t]+'% damage'
 if(id===3)return '−'+armor[t]+'% damage taken'
 if(id===9)return 'Kills at ≤'+(50+threshold[t])+'% health'
 return '+'+duration[t]+'s '+(id===8?'knockdown':'duration')
}
export const slots=load=>[load.primary,load.secondary,3,4+load.tool,8+load.trap]
export const saveKey='lastLightHunter1'
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
export function hunter(data={}){
 const stash=inventory.map((_,id)=>grades.map((_,t)=>count(data?.stash?.[id]?.[t])))
 const worn=stash.map((row,id)=>{
  const t=count(data?.worn?.[id])
  return row[t]?t:0
 })
 return {stash,worn,positions:Array.isArray(data?.positions)?data.positions.slice(0,inventory.length*grades.length):[],
  cash:data?.cash===undefined?300:count(data.cash),points:count(data?.points),
  ranks:talents.map((_,i)=>Math.min(3,count(data?.ranks?.[i])))}
}
export function bonuses(h,load){
 const [a,b,vest,tool,trap]=slots(load),tier=id=>h.worn[id]
 return {damage:{[a]:damage[tier(a)],[b]:damage[tier(b)]},armor:armor[tier(vest)],duration:duration[tier(tool)],
  mine:duration[tier(trap)],stake:threshold[tier(trap)],reload:8*h.ranks[0],heal:5*h.ranks[1],struggle:12*h.ranks[2]}
}
export function buy(h,id,t){
 if(!h.stash[id]||!price[t]||price[t]>h.cash)return false
 h.cash-=price[t];h.stash[id][t]++
 return true
}
export function train(h,id){
 if(!h.points||!talents[id]||h.ranks[id]>=3)return false
 h.points--;h.ranks[id]++
 return true
}
function award(h,random){
 const id=Math.floor(random()*inventory.length)
 let draw=random()*100,t=1
 while(t<5&&draw>=odds[t])draw-=odds[t++]
 h.stash[id][t]++
 return {id,t}
}
export function buyCase(h,random=Math.random){
 if(h.cash<casePrice)return null
 h.cash-=casePrice
 return award(h,random)
}
// Settle the run once, before the debrief UI opens. Only the five
// deployed slots can lose a copy. A spare must be equipped explicitly.
export function settle(h,load,stats,random=Math.random){
 const score=stats.kills*100+stats.thralls*5+stats.heads*10+(stats.rites||0)*150+
  (stats.bossSlain?400:0)+(stats.escaped?500:0)
 const cash=Math.floor(score/(stats.escaped?4:12))
 const lost=[]
 let loot=null
 if(stats.escaped){
  loot=award(h,random);h.points++
 }else{
  for(const id of slots(load)){
   const t=h.worn[id]
   if(t&&random()*100<risk[t]){
    h.stash[id][t]--;h.worn[id]=0
    lost.push({id,t})
   }
  }
 }
 h.cash+=cash
 return {score,cash,loot,lost}
}
