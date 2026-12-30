// Co-op spike, increment 1: the host-authoritative session layer from
// COOP_DESIGN.md with the two-hunter roster the owner ruled. It knows nothing
// about vampires — it proves the shape: guests send inputs and roster updates,
// the host alone steps the world and owns the table, deploy is host-only and
// requires both seats present and ready, loot rolls are keyed by the contract
// seed times one thousand plus the seat so every hunter's drops are their own
// and reproducible, silent seats are dropped, and writes from anyone but the
// host are ignored. The channel is injected so the browser (WebRTC or BroadcastChannel)
// and the headless harness (wired boxes) run the same code path.
export const MAX_SEATS=2
export const seatRoll=(seed,seat)=>seed*1000+seat
export function session({seat,host=false,channel,onInput,onSnapshot,onRefuge,onStart,onReject,onAdmit,timeout=2}){
 let seq=0,time=0
 // Every guest tab asks for seat 2. Address admission to the requesting
 // tab so a third tab can neither steer nor refresh the admitted seat.
 const id=Math.random().toString(36).slice(2)
 let peer=null
 const known=new Set([seat]) // seats the host will execute inputs for
 const roster=new Map([[seat,{name:'Hunter '+seat,ready:false}]])
 const down=new Set()
 const seen=new Map() // seat → last message time
 const up=s=>known.has(s)&&!down.has(s)
 function post(m){channel.postMessage({to:peer,...m,from:seat,id})}
 channel.onmessage=e=>{
  const m=e.data
  if(!m||m.from===seat||m.to&&m.to!==id)return
  if(m.type==='hello'&&host){
   if(m.from!==2||up(2)&&m.id!==peer){post({type:'full',to:m.id});return}
   peer=m.id;known.add(2);down.delete(2)
   roster.set(2,{name:'Hunter 2',ready:false})
   post({type:'admit',to:peer})
  }else if(m.type==='full'&&!host){onReject?.();return}
  else if(m.type==='admit'&&!host&&m.from===1){peer=m.id;known.add(1);onAdmit?.()}
  if(m.id!==peer||!known.has(m.from))return
  // Snapshot clocks reset every hunt and performance.now() is tab-local.
  // Age messages against the receiver's own presence clock only.
  seen.set(m.from,time)
  if(down.has(m.from)&&(m.type==='ping'||m.type==='roster')){
   down.delete(m.from)
   roster.set(m.from,{...roster.get(m.from),down:false})
  }
  if(m.type==='bye'){
   down.add(m.from)
   roster.set(m.from,{...roster.get(m.from),down:true})
  }else if(m.type==='roster'){
   if(known.has(m.from))roster.set(m.from,{...roster.get(m.from),...m.r})
  }else if(m.type==='refuge'){
   if(up(m.from))onRefuge?.(m.pose)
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
  disconnect(s){down.add(s)},
  join(){post({type:'hello'})},
  leave(){post({type:'bye'})},
  beat(t){post({type:'ping',t})}, // presence heartbeat; rides the snapshot clock
  publish(r,t=0){roster.set(seat,{...roster.get(seat),...r});post({type:'roster',r:{...r},t})},
  refuge(pose){if(peer)post({type:'refuge',pose})},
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
  // First shader uploads can block the peer's JS thread for many seconds.
  tick(t){time=t;for(const s of known)if(s!==seat&&t-(seen.get(s)??0)>(roster.get(s)?.loading?90:timeout)){
   down.add(s)
   const r=roster.get(s)
   if(r)roster.set(s,{...r,down:true})
  }}
 }
}
