// Co-op spike, increment 1: the host-authoritative session layer from
// COOP_DESIGN.md with the two-hunter roster the owner ruled. It knows nothing
// about vampires — it proves the shape: guests send inputs and roster updates,
// the host alone steps the world and owns the table, deploy is host-only and
// requires both seats present and ready, loot rolls are keyed by the contract
// seed times one thousand plus the seat so every hunter's drops are their own
// and reproducible, silent seats are dropped, and writes from anyone but the
// host are ignored. The channel is injected so the browser (BroadcastChannel)
// and the headless harness (wired boxes) run the same code path.
export const MAX_SEATS=2
export const seatRoll=(seed,seat)=>seed*1000+seat
export function session({seat,host=false,channel,onInput,onSnapshot,onStart,onReject,timeout=2}){
 let seq=0
 const known=new Set([seat]) // seats the host will execute inputs for
 const roster=new Map([[seat,{name:'Hunter '+seat,ready:false}]])
 const down=new Set()
 const seen=new Map() // seat → last message time
 const up=s=>known.has(s)&&!down.has(s)
 function post(m){channel.postMessage({...m,from:seat})}
 channel.onmessage=e=>{
  const m=e.data
  if(!m||m.from===seat)return
  const was=down.has(m.from)
  seen.set(m.from,m.t??0)
  // A silent seat stays out for inputs; a fresh timestamped heartbeat (a
  // tab that woke up) or a rejoin hello seats it again.
  if(was&&((m.type==='ping'||m.type==='roster')&&m.t>0||m.type==='hello'))down.delete(m.from)
  if(m.type==='hello'){
   if(host){
    if(m.from>MAX_SEATS||(known.has(m.from)&&m.from!==seat)){post({type:'full',to:m.from});return}
    known.add(m.from);down.delete(m.from);roster.set(m.from,{name:'Hunter '+m.from,ready:false})
    post({type:'admit',to:m.from})
   }
  }else if(m.type==='full'){
   if(m.to===seat)onReject?.()
  }else if(m.type==='admit'){if(m.to===seat)known.add(1)}
  else if(m.type==='bye'){
   if(host){down.add(m.from);const r=roster.get(m.from);if(r)roster.set(m.from,{...r,down:true})}
  }else if(m.type==='roster'){
   if(known.has(m.from))roster.set(m.from,{...roster.get(m.from),...m.r})
  }else if(m.type==='input'){
   // Inputs run only on the host, only for seats that joined and stayed alive.
   if(host&&up(m.from))onInput?.(m.from,m.i,m.seq)
  }else if(m.type==='write'){
   // Guest world-authority claims are received and deliberately dropped.
  }else if(m.type==='snapshot'&&!host){
   onSnapshot?.(m.world,m.t,new Map(m.roster||[]))
  }else if(m.type==='start'&&!host){
   for(const[s,r]of m.roster)roster.set(s,r)
   onStart?.(m.contract,new Map(m.roster))
  }
 }
 return {
  seat,host,known,roster,up,
  join(){post({type:'hello'})},
  leave(){post({type:'bye'})},
  beat(t){post({type:'ping',t})}, // presence heartbeat; rides the snapshot clock
  publish(r,t=0){roster.set(seat,{...roster.get(seat),...r});post({type:'roster',r:{...r},t})},
  input(i,t=0){
   if(host){onInput?.(seat,i,t);return}
   post({type:'input',i,seq:++seq,t})
  },
  broadcast(world,t){if(host)post({type:'snapshot',world,t,roster:[...roster]})},
  deploy(contract,t=0){ // host-only, and only with a full, ready table
   if(!host)return false
   const seats=[...known].filter(up)
   if(seats.length<MAX_SEATS)return false
   if(!seats.every(s=>roster.get(s)?.ready))return false
   post({type:'start',contract,roster:[...roster],t})
   onStart?.(contract,new Map(roster))
   return true
  },
  tick(t){for(const s of known)if(s!==seat&&t-(seen.get(s)??0)>timeout){
   down.add(s)
   const r=roster.get(s)
   if(r)roster.set(s,{...r,down:true})
  }}
 }
}
