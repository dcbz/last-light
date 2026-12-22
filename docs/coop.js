// Co-op spike: the smallest honest version of the host-authoritative session layer
// from COOP_DESIGN.md. It knows nothing about vampires — it proves the shape: guests
// send inputs, the host alone steps the world, snapshots flow back, silent or
// uninvited seats are never executed, and writes from anyone but the host are
// ignored. The channel is injected so the browser (BroadcastChannel) and the
// headless harness (an in-memory pair) run the same code path.
export function session({seat,host=false,channel,onInput,onSnapshot,timeout=2}){
 let seq=0
 const known=new Set([seat]) // seats the host will execute inputs for
 const down=new Set()
 const seen=new Map() // seat → last message time
 const up=s=>known.has(s)&&!down.has(s)
 function post(m){channel.postMessage({...m,from:seat})}
 channel.onmessage=e=>{
  const m=e.data
  if(!m||m.from===seat)return
  seen.set(m.from,m.t??0)
  if(m.type==='hello'){
   if(host)known.add(m.from)
  }else if(m.type==='bye'){
   if(host)down.add(m.from)
  }else if(m.type==='input'){
   // Inputs run only on the host, only for seats that joined and stayed alive.
   if(host&&up(m.from))onInput?.(m.from,m.i,m.seq)
  }else if(m.type==='write'){
   // Guest world-authority claims are received and deliberately dropped.
  }else if(m.type==='snapshot'&&!host){
   onSnapshot?.(m.world,m.t)
  }
 }
 return {
  seat,host,known,up,
  join(){post({type:'hello'})},
  leave(){post({type:'bye'})},
  input(i,t=0){
   if(host){onInput?.(seat,i,t);return}
   post({type:'input',i,seq:++seq,t})
  },
  broadcast(world,t){if(host)post({type:'snapshot',world,t})},
  tick(t){if(host)for(const s of known)if(s!==seat&&t-(seen.get(s)??0)>timeout)down.add(s)}
 }
}
