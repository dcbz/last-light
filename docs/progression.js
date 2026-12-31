import {guns,snares,tools,isGun,weaponIds} from './gear.js'
import {hunts,huntStage} from './contracts.js'

export const grades=['Issue','White','Green','Blue','Purple','Red']
export const price=[0,100,250],risk=[0,15,20,25,30,35]
export const resale=[0,30,75,150,300,600],casePrice=200,odds=[0,52,38,10,0,0]
export const inventory=[...guns.slice(0,3),{name:'Hunter armor'},...tools,...snares,...guns.slice(3)].map(item=>item.name)
export const talents=[
 ['Quick hands','Reload 8% faster per rank',
  [['Steady hands','While aimed, reload 5% faster per rank'],['Swift swaps','Weapon swaps settle 15% faster per rank']]],
 ['Fortitude','Recover 5 more health per hand stake per rank',
  [['Vital strike','Hand stakes heal 4 more and shield 6 more per rank'],['Bulwark','Take 6% less damage per rank']]],
 ['Iron will','Break holds 12% faster per rank',
  [['Breakaway','A freed attacker reels 0.25 s longer per rank'],['Second wind','Escaping a hold restores 8 health per rank']]],
 ['Deadeye','Headshots deal 5% more damage per rank',
  [['Sharpshooter','Reduce aimed spread by 12% per rank'],['Point blank','Deal 6% more damage within 5 m per rank']]],
 ['Scavenger','Start with 10% more reserve ammo per rank',
  [['Field dressing','Each recovered seal heals 6 HP per rank'],['Safeguard','Start the hunt with 8 shield per rank']]]
]
// The record line holds six talents of three ranks each (18 PT). Every
// rank also demands the record the surplus actually comes from. Nightmarks
// stand on Nightmare clears anywhere; Choirmarks on capstone repeats, the
// hall a finished campaign walks back into hunt after hunt. Rank k of a
// rung needs k copies of its number, which is what makes the line a tail
// rather than a wall. Effect values sit deliberately below the cheapest
// frozen talent on the same channel — this line tops up a maxed build, it
// never outsells one (talent-sim check nine audits that).
export const marks=[
 {name:'Salt routes',line:0,need:1, desc:'Hand stakes heal 2 more per rank'},
 {name:'Warded steps',line:0,need:6, desc:'Take 2% less damage per rank'},
 {name:'Powder discipline',line:0,need:16,desc:'Reload 2% faster per rank'},
 {name:'Requiem drills',line:1,need:1, desc:'Weapon swaps settle 5% faster per rank'},
 {name:'Loose grip',line:1,need:5, desc:'Break holds 4% faster per rank'},
 {name:'Last breath',line:1,need:12,desc:'Escaping a hold restores 2 health per rank'}
]
// Ground Nightmare clears, capstone deliberately excluded: the two columns
// answer to different records, or one hunt would sell you two marks.
const nights=h=>Object.entries(h.wins).reduce((a,[b,w])=>a+(b==='choir'||b==='descent'?0:(w[2]||0)),0)
const choirs=h=>(h.wins.choir||[]).reduce((a,n)=>a+n,0)
// The record each column stands on: Nightmare hunts, or choir silences.
export const markRecord=(h,line)=>line?choirs(h):nights(h)
// Per-rank strength of a mark: heal, armour, reload, swap, struggle, wind.
// The record buys the rung, not the value: rank and record stay separate
// in the save, so loaded bonuses never drift from the ones that were paid.
const markPower=[2,2,2,5,4,2]
export const markAt=(h,i)=>markPower[i]*h.marks[i]
export function markOpen(h,i){
 const m=marks[i]
 return !!m&&h.marks[i]<3&&markRecord(h,m.line)>=m.need*(h.marks[i]+1)
}

export const slots=load=>[weaponIds[load.primary],weaponIds[load.secondary],3,4+load.tool,8+load.trap]
export const saveKey='lastLightHunter1'
// A key's last two digits identify the model and grade. Small keys are
// reserved for free issue gear and for shop previews, never owned rolls.
export const code=(id,t)=>id*grades.length+t
export const item=key=>({id:Math.floor((key%100)/grades.length),t:(key%100)%grades.length})
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const pick=(n,rng)=>Math.min(n-1,Math.floor(rng()*n))
const bands=[
 [[0,0],[3,7],[8,13],[14,20],[21,28],[29,38]],
 [[0,0],[4,8],[9,13],[14,19],[20,25],[26,33]],
 [[0,0],[7,14],[15,24],[25,36],[37,49],[50,68]],
 [[0,0],[2,4],[5,7],[8,11],[12,15],[16,20]]
]
const family=id=>isGun(id)?0:id===3?1:id===9?3:2
export const band=(id,t)=>bands[family(id)][t]
export const unit=id=>family(id)===2?'s':'%'
export const value=(id,n)=>family(id)===2?n/10:n
export function effect(id,n){
 if(isGun(id))return '+'+n+'% damage'
 if(id===3)return '−'+n+'% damage taken'
 if(id===9)return 'Kills at ≤'+(50+n)+'% health'
 return '+'+value(id,n)+'s '+(id===8?'knockdown':'duration')
}
// Primary rolls and trait strength are independent. The third trait in
// each pool only appears in a coven cache or on a legacy trophy.
export const traits={
 draught:['Blood draw',n=>'Vampire headshots restore '+n+' HP. Once per shot, every 3s.'],
 douse:['Consecrated',n=>'Deal '+n+'% extra damage to soaked vampires.'],
 harvest:['Requiem',n=>'Down a vampire to load '+n+' rounds from reserve into this weapon.'],
 shell:['Iron collar',n=>'Reduce bite damage by '+n+'%.'],
 reprisal:['Reprisal',n=>'After a hand stake, block the next '+n+' damage. Shields do not stack.'],
 revive:['Last rites',n=>'Survive one fatal hit per hunt at '+n+' HP.'],
 respite:['Field medic',n=>'Gadget activation restores '+n+' HP.'],
 surge:['Overdrive',n=>'While this gadget is active, reload '+n+'% faster.'],
 recycle:['Reliquary',n=>(n===1?'Each hand stake restores':'Every two hand stakes restore')+' one spent gadget charge.'],
 tithe:['Tithe',n=>'A triggered trap heals you for '+n+' HP.'],
 vigil:['Vigil',n=>'A triggered trap shields you for up to '+n+' damage. Shields do not stack.'],
 font:['Holy spring',n=>'A triggered trap returns '+n+' spent holy water flask'+(n===1?'':'s')+'.']
}
const pools=[['draught','douse','harvest'],['shell','reprisal','revive'],['respite','surge','recycle'],['tithe','vigil','font']]
const pool=id=>pools[isGun(id)?0:id===3?1:id<8?2:3]
export const bountyTrait=id=>traits[pool(id)[2]][0]
function power(type,t,r){
 const n=t*2+pick(4,r)
 return ({draught:2+Math.floor(n/2),douse:9+n*3,harvest:1+Math.floor(n/4),shell:20+n*4,
  reprisal:5+n*2,revive:9+n*2,respite:4+n*2,surge:6+n*2,recycle:t>=4?1:2,tithe:4+n*2,vigil:6+n*2,font:t>=4?2:1})[type]
}
// Named weapons come from recovered caches and the Den Mother's bounty.
// The signature is independent of the rolled traits and weapon attachment.
export const signatures={
 vesper:['First Light','The first shot of a full magazine deals 35% more damage.'],
 abbessberg:['Undertow','Headshots soak the target for 3 seconds after the hit.'],
 graveyard:['Nightfall','Down a vampire to restore 12 health.'],
 choir:['Last Word','Hand stakes refill this weapon from reserve while held.']
}
export const signatureName=p=>signatures[p?.signature]?.[0]
export const perks=p=>Object.entries(p?.traits||{}).map(([k,n])=>[traits[k][0],traits[k][1](n)])
function roll(id,t,random,source){
 const [lo,hi]=band(id,t),stat=lo+pick(hi-lo+1,random)
 const bounty=source==='bounty',options=pool(id).slice(0,bounty||source==='hunt'?3:2),effects={}
 const n=t>=4?2:t>1?1:0
 for(let i=0;i<n;i++){
  const [type]=options.splice(bounty&&i===0?2:pick(options.length,random),1)
  effects[type]=power(type,t,random)
 }
 return {id,t,stat,traits:effects,source}
}
function add(h,p){
 const key=100*(h.serial++)+code(p.id,p.t)
 return h.gear[key]={...p,key}
}
function valid(p){
 return p&&Number.isInteger(p.id)&&inventory[p.id]&&Number.isInteger(p.t)&&p.t>0&&p.t<grades.length
}
// From profile v5, wins (and the Nightmare unlock they gate) are recorded per
// ground. Legacy saves held one global array, earned entirely under
// St. Vesper; fold those values into the vesper key on read so existing
// saves keep every win they earned.
const foldWins=d=>Array.isArray(d)?{vesper:hunts.map((_,i)=>count(d[i]))}
 :d&&typeof d==='object'?Object.fromEntries(Object.entries(d).map(([b,w])=>[typeof b==='string'&&b?b:'vesper',hunts.map((_,i)=>count(w?.[i]))]))
 :{vesper:hunts.map(()=>0)}
export function groundWins(h,building){
 return h.wins[typeof building==='string'&&building?building:h.building]??=hunts.map(()=>0)
}
export function hunter(data={}){
 const h={gear:{},serial:1,worn:inventory.map(()=>0),positions:[],cash:data?.cash===undefined?300:count(data.cash),
  ranks:talents.map((_,i)=>Math.min(3,count(data?.ranks?.[i]))),points:count(data?.points),
  spec:talents.map(()=>-1),specRanks:talents.map(()=>0),marks:marks.map(()=>0),streak:count(data?.streak),
  building:typeof data?.building==='string'&&data.building?data.building:'vesper',
  wins:Object.assign({vesper:hunts.map(()=>0)},foldWins(data?.wins)),level:0,stock:[],version:5}
 if(data?.version>=2){
  h.spec=talents.map((_,i)=>data.spec?.[i]===0||data.spec?.[i]===1?data.spec[i]:-1)
  h.specRanks=talents.map((_,i)=>Math.min(3,count(data.specRanks?.[i])))
  for(const i of talents.keys())if(h.spec[i]<0)h.specRanks[i]=0
  // Always fill every slot, even if an older save has a shorter array.
  if(Array.isArray(data.marks))h.marks=marks.map((_,i)=>Math.min(3,count(data.marks[i])))
  h.serial=Math.max(1,count(data.serial))
  for(const p of Object.values(data.gear||{})){
   if(!valid(p)||!count(p.key)||p.key<100||p.key%100!==code(p.id,p.t))continue
   const [lo,hi]=band(p.id,p.t),effects={}
   for(const k of pool(p.id))if(count(p.traits?.[k]))effects[k]=Math.min(100,p.traits[k])
   h.gear[p.key]={id:p.id,t:p.t,key:p.key,stat:Math.max(lo,Math.min(hi,count(p.stat))),traits:effects,source:p.source,tempered:!!p.tempered}
   if(isGun(p.id)&&Object.hasOwn(signatures,p.signature))h.gear[p.key].signature=p.signature
   h.serial=Math.max(h.serial,Math.floor(p.key/100)+1)
   if(data.worn?.[p.id]===p.key)h.worn[p.id]=p.key
  }
  if(Array.isArray(data.positions))h.positions=data.positions.slice()
  if(Array.isArray(data.stock)&&data.stock.length===4)h.stock=data.stock.map(p=>valid(p)&&p.t<=2?rollOffer(p):null)
  if(hunts[data.level]&&unlocked(h,data.level))h.level=data.level
 }else if(data?.stash){
  // Keep old bonuses exactly. Identical spares become separate pieces,
  // with repeatable bonus traits so reloading an old save never rerolls it.
  const old=[[0,5,10,16,23,32],[0,6,11,16,22,30],[0,10,20,30,40,60],[0,3,6,9,12,16]]
  const mapped={}
  let seed=493
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let id=0;id<inventory.length;id++)for(let t=1;t<grades.length;t++){
   const n=count(data.stash[id]?.[t])
   if(n>100000)continue
   for(let i=0;i<n;i++){
    const p=add(h,{...roll(id,t,rng,'hunt'),stat:old[family(id)][t],source:'legacy'})
    if(!h.worn[id]&&data.worn?.[id]===t)h.worn[id]=p.key
    else mapped[code(id,t)]??=p.key
   }
  }
  h.positions=(Array.isArray(data.positions)?data.positions:[]).map(k=>mapped[k]??k)
 }
 return h
}
export function worn(h,id){return h.gear[h.worn[id]]}
// Branch ranks read as [left,right]; only the chosen path contributes.
const branch=(h,i)=>h.spec?.[i]===0||h.spec?.[i]===1?[h.spec[i]?0:h.specRanks[i],h.spec[i]?h.specRanks[i]:0]:[0,0]
export function bonuses(h,load){
 const [a,b,vest,tool,trap]=slots(load),stat=id=>value(id,worn(h,id)?.stat||0)
 const [steady,swap]=branch(h,0),[vital,wall]=branch(h,1),[hurl,wind]=branch(h,2)
 // Every mark term below starts at zero for a profile that never trained
 // the line: solo play and every legacy save come out byte-identical.
 const [sights,close]=branch(h,3),[dress,ward]=branch(h,4)
 const mk=i=>markAt(h,i)
 return {headshot:5*h.ranks[3],accuracy:12*sights,close:6*close,extraAmmo:10*h.ranks[4],dressing:6*dress,startShield:8*ward,
  damage:{[load.primary]:stat(a),[load.secondary]:stat(b)},armor:stat(vest)+6*wall+mk(1),duration:stat(tool),
  mine:trap===8?stat(trap):0,stake:trap===9?stat(trap):0,reload:8*h.ranks[0]+mk(2),
  heal:5*h.ranks[1]+4*vital+mk(0),strike:6*vital,steady:5*steady,swap:15*swap+mk(3),
  hurl:.25*hurl,wind:8*wind+mk(5),struggle:12*h.ranks[2]+mk(4),
  weapons:{[load.primary]:worn(h,a)?.traits,[load.secondary]:worn(h,b)?.traits},
  signatures:{[load.primary]:worn(h,a)?.signature,[load.secondary]:worn(h,b)?.signature},...worn(h,vest)?.traits,...worn(h,tool)?.traits,...worn(h,trap)?.traits}
}
export const fee=[0,60,140,300,650,1200]
export function temper(h,key,random=Math.random){
 const p=h.gear[key]
 if(!p||p.tempered||h.cash<fee[p.t])return false
 const [lo,hi]=band(p.id,p.t)
 if(p.stat===hi)return false
 h.cash-=fee[p.t];p.tempered=true
 p.stat=Math.max(p.stat,lo+pick(hi-lo+1,random))
 return true
}
function rollOffer(p){
 const [lo,hi]=band(p.id,p.t),effects={}
 for(const k of pool(p.id).slice(0,2))if(count(p.traits?.[k]))effects[k]=Math.min(100,p.traits[k])
 return {id:p.id,t:p.t,stat:Math.min(hi,Math.max(lo,count(p.stat))),traits:effects,source:'shop'}
}
export function restock(h,random=Math.random){
 const offset=pick(2,random)
 h.stock=[weaponIds[pick(weaponIds.length,random)],3,4+pick(4,random),8+pick(2,random)].map((id,i)=>roll(id,1+(i+offset)%2,random,'shop'))
}
export function buy(h,index){
 const p=h.stock[index]
 if(!p||price[p.t]>h.cash)return null
 h.cash-=price[p.t];h.stock[index]=null
 return add(h,p)
}
export function sell(h,key,load){
 const p=h.gear[key]
 if(!p)return false
 if(h.worn[p.id]===key){
  if(!load||slots(load).includes(p.id))return false
  h.worn[p.id]=0
 }
 h.cash+=resale[p.t];delete h.gear[key];return true
}
export function train(h,id){
 if(!h.points||!talents[id]||h.ranks[id]>=3)return false
 h.points--;h.ranks[id]++
 return true
}
// A talent line at full rank may commit to one of its two branches. The
// choice is free and permanent; specialization ranks then cost points.
export function choose(h,line,branch){
 if(!talents[line]||h.ranks[line]<3||h.spec[line]>=0||branch!==0&&branch!==1)return false
 h.spec[line]=branch
 return true
}
export function trainSpec(h,line){
 if(!talents[line]||h.spec[line]<0||!h.points||h.specRanks[line]>=3)return false
 h.points--;h.specRanks[line]++
 return true
}
export function trainMark(h,i){
 if(!h.points||!markOpen(h,i))return false
 h.points--;h.marks[i]++
 return true
}
function award(h,random,weights,source,id=pick(inventory.length,random)){
 let draw=random()*100,t=1
 while(t<5&&draw>=weights[t])draw-=weights[t++]
 return add(h,roll(id,t,random,source))
}
export function buyCase(h,random=Math.random){
 if(h.cash<casePrice)return null
 h.cash-=casePrice
 return award(h,random,odds,'case')
}
// The table, saved plans and both hunters' deployment checks use the same record.
const choirGrounds={vesper:'St. Vesper',abbessberg:'Abbessberg Vault',graveyard:'Blackthorn Cemetery'}
export function choirLock(h){
 const missing=Object.keys(choirGrounds).filter(id=>!h.wins[id]?.[2])
 return missing.length?'Clear Nightmare at '+missing.map(id=>choirGrounds[id]).join(', '):''
}
export function unlocked(h,i,building=h.building){
 if(building==='choir'&&choirLock(h))return false
 return i===0||i===1||i===2&&groundWins(h,building)[1]>0
}
export function settle(h,load,stats,random=Math.random){
 const score=stats.kills*100+stats.thralls*5+stats.heads*10+(stats.rites||0)*150+
  (stats.bossSlain?400:0)+(stats.escaped?500:0)
 // The stage is the ground's own: payouts stay shared, but a bonus rule that
 // counts rite work must not be read against a hunt that has no rites.
 const level=hunts[stats.level]?stats.level:0,hunt=huntStage(stats.building,level)
 // Escaping without dying builds a chain worth 10% per escape, to four.
 const chain=stats.escaped?Math.min(4,h.streak)*.1:0
 // Seven guards, the hidden seal and the optional Witchlight trial.
 const seals=stats.escaped?Math.min(9,count(stats.seals)):0
 const cash=seals*20+Math.floor(score*(stats.escaped?hunt.pay/4*(1+chain):1/12))
 const lost=[],loot=[]
 let bounty=null,cache=null
 // Wins land on the ground that was played; the profile remembers it so
 // later reads without an explicit ground default to the same key.
 if(typeof stats.building==='string'&&stats.building)h.building=stats.building
 const wins=groundWins(h,stats.building)
 if(stats.escaped){
  wins[level]++;h.points+=hunt.points;h.streak++
  const types=inventory.map((_,id)=>id)
  const choir=stats.building==='choir',targets=slots(load)
  // A missing focus defaults to the primary so a clear always pays the trophy.
  const id=(Number.isInteger(stats.focus)?targets[stats.focus]:null)??(choir?targets[0]:null)
  if(stats[hunt.bounty]>=hunt.goal&&id!=null){
   types.splice(types.indexOf(id),1)
   bounty=choir?add(h,roll(id,grades.length-1,random,'bounty')):award(h,random,hunt.odds,'bounty',id)
   // The den has no guards to drop gold seals. Earn Last Word directly.
   if(choir&&isGun(id))bounty.signature='choir'
   loot.push(bounty)
  }
  if(seals>=3){
   // Always roll a weapon, and keep it distinct from a targeted bounty.
   const candidates=weaponIds.filter(id=>types.includes(id))
   const id=candidates[pick(candidates.length,random)]
   types.splice(types.indexOf(id),1)
   cache=award(h,random,hunt.odds,'cache',id)
   cache.signature=Object.hasOwn(signatures,stats.building)?stats.building:'vesper'
   loot.push(cache)
  }
  for(let i=0;i<hunt.drops;i++){
   const [id]=types.splice(pick(types.length,random),1)
   loot.push(award(h,random,hunt.odds,'hunt',id))
  }
 }else{
  h.streak=0
  if(stats.building!=='descent')for(const id of slots(load)){
   const p=worn(h,id)
   if(p&&random()*100<risk[p.t]){
    lost.push(p);delete h.gear[p.key];h.worn[id]=0
   }
  }
 }
 h.cash+=cash;restock(h,random)
 return {score,cash,chain,loot,lost,bounty,cache,seals,points:stats.escaped?hunt.points:0,unlocked:stats.escaped&&level===1&&wins[level]===1}
}
