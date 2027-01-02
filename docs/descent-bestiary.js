// Give each specialist one encounter. Keep the timed race free of
// interruptions and leave a recovery room. Never advance the loot RNG.
export const order=['witch','hound','saint','bearer','confessor']
export function dealHunters(rooms,seed){
 const pool=rooms.filter(r=>r.kind==='pack'&&r.task!=='drains')
 let n=seed
 for(const id of order){
  const score=r=>{
   n=(Math.imul(n,1664525)+1013904223)>>>0
   const bias=id==='witch'?Math.min(4,r.thralls):id==='hound'?+r.outside:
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
 if(!Array.isArray(rows)||rows.length>order.length)return false
 const place=(x,z)=>Math.abs(x)<=56&&z>=-64&&z<=32
 const seen=new Set()
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==11||!row.every(Number.isFinite))return false
  const [id,hp,x,z,yaw,mode,time,u,v,locks,bank]=row
  if(!Number.isInteger(id)||!order[id]||seen.has(id)||hp<=0||hp>500||!place(x,z)||!place(u,v)||
   Math.abs(yaw)>3.15||!Number.isInteger(mode)||mode<0||mode>5||time<0||time>6||
   !Number.isInteger(locks)||locks<0||locks>3||Math.abs(bank)>1.5)return false
  seen.add(id)
 }
 return true
}
