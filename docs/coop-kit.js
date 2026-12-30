// Only the equipped combat effects cross the loading barrier. Spread,
// reloads, ammo and movement already run on the shooter's own client.
// Limits follow progression.js (red rolls, three ranks and nightmarks).
import {guns,tools,snares} from './gear.js'
const limits={armor:57,startShield:24,revive:35,heal:33,strike:18,reprisal:31,
 dressing:18,respite:30,duration:6.8,recycle:2,stake:20,mine:6.8,
 tithe:30,vigil:32,font:2,close:18,headshot:15}
const weaponLimits={douse:48,draught:8,harvest:4}
const valid=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max
const slot=(list,i)=>Number.isInteger(i)&&!!list[i]
function pick(src,keys){
 const out={}
 for(const [key,max] of Object.entries(keys)){
  const n=src?.[key]
  if(n==null||n===0)continue
  if(!valid(n,max)||(!['mine','duration'].includes(key)&&!Number.isInteger(n)))return null
  out[key]=n
 }
 return out
}
export function combatKit({primary,secondary,tool,trap,modified,bonuses}={}){
 if(!slot(guns,primary)||!slot(guns,secondary)||primary===secondary||
    !slot(tools,tool)||!slot(snares,trap)||![true,false,2].includes(modified))return null
 const b=pick(bonuses,limits)
 if(!b)return null
 b.weapons={};b.signatures={};b.damage={}
 for(const id of [primary,secondary]){
  const damage=bonuses?.damage?.[id]??0,traits=pick(bonuses?.weapons?.[id],weaponLimits)
  if(!traits||!Number.isInteger(damage)||!valid(damage,38))return null
  b.damage[id]=damage;b.weapons[id]=traits
  const name=bonuses?.signatures?.[id]
  if(name!=null){
   if(!['vesper','graveyard','abbessberg','choir'].includes(name))return null
   b.signatures[id]=name
  }
 }
 return {primary,secondary,tool,trap,modified,bonuses:b}
}

export function incoming(amount,scale,b,collar=0){
 return Math.max(1,Math.round(amount*scale*(1-(b.armor||0)/100)*(1-collar/100)))
}
export function shotPower(b,id,zone,range,e,full){
 const bonus=(b.damage?.[id]||0)+(zone==='head'?b.headshot||0:0)+(range<=5?b.close||0:0)
 const soak=e.wet>0?(e.id===7?1.25:1.6)*(1+(b.weapons?.[id]?.douse||0)/100):1
 return (1+bonus/100)*soak*(full&&b.signatures?.[id]==='vesper'?1.35:1)
}
