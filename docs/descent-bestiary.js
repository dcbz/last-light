// Give each specialist one encounter. Keep the timed race free of
// interruptions and leave a recovery room. Never advance the loot RNG.
const original=['witch','hound','saint','bearer','confessor']
const common=[...original,'penitent','seamstress','leech','mimic','hollow']
const rare=['double','widow','procession','cathedral','huntsman']
// Wire code 0 means absent. Each pair selects an axis and a shorter
// length. Both seats derive the same physical endpoints from one integer.
export const halfWire=code=>.26*(8-((code-1)>>1))
export const order=[...common,...rare]
const indoor=id=>['cathedral','widow','leech'].includes(id)
function draw(seed){
 // Occasional original lineup. Draw names independently of room scoring.
 if(seed%16===0)return original
 let x=Math.imul(seed,0x9e3779b1)>>>0
 const roll=n=>{
  x^=x<<13;x^=x>>>17;x^=x<<5
  return Math.floor((x>>>0)/4294967296*n)
 }
 const pool=common.slice(),hand=roll(5)?[rare[roll(rare.length)]]:[]
 while(hand.length<5)hand.push(...pool.splice(roll(pool.length),1))
 // Seat the architecture first, then ceiling hunters, then the escort.
 const priority=id=>id==='cathedral'?3:indoor(id)?2:id==='procession'?1:0
 return hand.sort((a,b)=>priority(b)-priority(a))
}
export function dealHunters(rooms,seed){
 const pool=rooms.filter(r=>r.kind==='pack'&&r.task!=='drains')
 let n=seed
 for(const id of draw(seed)){
  const score=r=>{
   n=(Math.imul(n,1664525)+1013904223)>>>0
   if(indoor(id)&&r.outside)return -Infinity
   const bias=id==='cathedral'?(r.type===9?5:r.type===10?4:r.type===15?2:0):
    id==='procession'?Math.min(6,r.thralls):id==='huntsman'?+r.outside:
    id==='mimic'?+(r.task==='cache'||r.task==='rescue'):id==='witch'?Math.min(4,r.thralls):id==='hound'?+r.outside:
    id==='saint'?+(r.type===12||r.type===10):id==='bearer'?+(r.thralls<4):r.distance*.14
   return n/4294967296+bias*.68
  }
  const [{room}]=pool.map(room=>({room,weight:score(room)})).sort((a,b)=>b.weight-a.weight)
  room.specialist=id
  pool.splice(pool.indexOf(room),1)
 }
}
// One extra list at the end of a run packet. Omit inactive slots.
// id, health, position, heading, state, time, mark, locks and wall bank
export function validHunters(rows){
 if(!Array.isArray(rows)||rows.length>5)return false
 const place=(x,z)=>Math.abs(x)<=56&&z>=-64&&z<=32
 const seen=new Set()
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==(row[0]>=original.length?18:11)||!row.every(Number.isFinite))return false
  const [id,hp,x,z,yaw,mode,time,u,v,locks,bank]=row
  if(row.length===18){
   const [gun,growth,tx,tz,line,snared,guard]=row.slice(11)
   if(!Number.isInteger(gun)||gun<0||gun>5||growth<0||growth>1||!place(tx,tz)||
    !Number.isInteger(line)||line<0||line>10||![0,1,2,3].includes(snared)||![0,1].includes(guard)||bank<0||bank>10)return false
  }
  if(!Number.isInteger(id)||!order[id]||seen.has(id)||hp<=0||hp>500||!place(x,z)||!place(u,v)||
   Math.abs(yaw)>3.15||!Number.isInteger(mode)||mode<0||mode>5||time<0||time>6||
   !Number.isInteger(locks)||locks<0||locks>6||row.length===11&&(locks>3||Math.abs(bank)>1.5))return false
  seen.add(id)
 }
 return true
}
