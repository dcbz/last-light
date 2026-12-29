import {hunts,lords,rites} from './contracts.js'

// PeerJS Cloud only introduces peers. One code admits one data connection.
// The version in the ID keeps incompatible wire formats out of the lobby.
const prefix='lastlight-v3-',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function roomCode(value){
 const code=value.toUpperCase().replace(/[\s-]/g,'')
 return code.length===8&&[...code].every(c=>alphabet.includes(c))?code:''
}
function generate(){
 return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')
}
const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
const rows=(a,test)=>Array.isArray(a)&&a.length<=512&&a.every(test)
const gun=id=>Number.isInteger(id)&&id>=0&&id<=4
const bit=n=>n===0||n===1
const unit=n=>n>=0&&n<=1
const direction=r=>numbers(r,3)&&Math.abs(Math.hypot(...r)-1)<.02
const stance=a=>a==null||numbers(a,5)&&gun(a[0])&&Math.abs(a[1])<=1.6&&unit(a[2])&&unit(a[3])&&bit(a[4])
const trap=r=>numbers(r,4)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<6&&bit(r[3])
function actions(list,host){
 if(list==null)return true
 return Array.isArray(list)&&list.length<=24&&list.every(e=>{
  if(!Array.isArray(e))return false
  const [kind,...args]=e
  switch(kind){
   case 'trap':return numbers(args,3)&&bit(args[0])
   case 'tool':return [0,1,2,3].includes(args[0])&&direction(args.slice(1))
   case 'water':return direction(args)
   case 'stake':return !args.length
   case 'reload':return args.length===1&&gun(args[0])
   case 'refund':case 'push':return !host&&!args.length
   case 'trigger':return !host&&numbers(args,4)&&bit(args[0])
   case 'shot':return !host&&gun(args[0])&&typeof args[1]==='boolean'&&Array.isArray(args[2])&&
    args[2].length<=5&&args[2].every(p=>numbers(p,4)&&[0,1,4,5].includes(p[3]))
   default:return false
  }
 })
}
function validLaunch(launch){
 const {contract:c,sealed:s,launchId}=launch||{}
 return Number.isFinite(launchId)&&Number.isInteger(c?.seed)&&Number.isInteger(c.level)&&!!hunts[c.level]&&
  ['vesper','abbessberg','graveyard','choir'].includes(c.building)&&Number.isInteger(c.entry)&&
  Array.isArray(c.sites)&&c.sites.length<=3&&c.sites.every(Number.isInteger)&&
  Number.isInteger(s?.lord)&&!!lords[s.lord]&&Array.isArray(s.required)&&s.required.length<=4&&
  s.required.every(r=>typeof r==='string'&&Object.hasOwn(rites,r))
}
function validWorld(w){
 return w?.aborted===true||numbers(w?.h,4)&&numbers(w.s2,4)&&stance(w.pose)&&actions(w.events,false)&&
  (!w.journey||numbers(w.journey,5)&&Number.isInteger(w.journey[0])&&w.journey[0]>=0&&w.journey[0]<=4&&
   Number.isInteger(w.journey[1])&&w.journey[1]>=0&&w.journey[2]>=0&&bit(w.journey[3])&&bit(w.journey[4]))&&
  (!w.guards||rows(w.guards,r=>r===null||numbers(r,16)||numbers(r,27))&&w.guards.length===8)&&
  (!w.holes||rows(w.holes,Number.isInteger))&&
  (!w.traps||rows(w.traps,trap)&&w.traps.length<=6)&&rows(w.rows,r=>numbers(r,7))&&
  rows(w.scouts,r=>r===null||numbers(r,4))&&rows(w.drops,r=>numbers(r,3))&&
  rows(w.casts,r=>Array.isArray(r)&&r.length===10&&['sweep','funnel','rupture'].includes(r[1]))&&
  (!w.den||Array.isArray(w.den)&&rows(w.den[8],r=>numbers(r,2)))&&numbers(w.boss,2)&&
  (!w.ms||Array.isArray(w.ms))&&w.stats&&Object.values(w.stats).every(Number.isFinite)&&
  w.cred&&Object.values(w.cred).every(Number.isFinite)&&
  (!w.result||typeof w.result.boss==='string'&&Number.isInteger(w.result.rites??0))
}
export function decodePacket(data,host){
 if(typeof data!=='string'||data.length>64000)return
 let m
 try{m=JSON.parse(data)}catch{return}
 if(m?.from!==(host?2:1)||typeof m.id!=='string'||m.id.length>32)return
 switch(m.type){
  case 'ping':case 'bye':return m
  case 'roster':
   if(typeof m.r?.ready==='boolean'||typeof m.r?.loading==='boolean'||Number.isFinite(m.r?.loaded))return m
   break
  case 'hello':if(host)return m;break
  case 'admit':if(!host)return m;break
  case 'input':
   if(host&&numbers(m.i?.mv,2)&&Number.isFinite(m.i.aim)&&stance(m.i.pose)&&actions(m.i.events,true)&&
    (m.i.id==null||Number.isSafeInteger(m.i.id))&&
    (m.i.stake==null||Number.isInteger(m.i.stake)&&m.i.stake>=0&&m.i.stake<=10)&&
    (m.i.pace==null||Number.isFinite(m.i.pace)&&m.i.pace>=0)&&
    (!m.i.weapons||rows(m.i.weapons,r=>Array.isArray(r)&&gun(r[0])&&[true,false,2].includes(r[1]))&&m.i.weapons.length<=16)&&
    (!m.i.shots||rows(m.i.shots,r=>rows(r,direction)&&r.length<=10)&&m.i.shots.length<=16))return m
   break
  case 'start':
   if(!host&&validLaunch(m.contract)&&Array.isArray(m.roster)&&m.roster.length===2&&
    m.roster.every(r=>Array.isArray(r)&&[1,2].includes(r[0])&&r[1]?.ready===true)){
    // Only the sealed order fields can select rites and a boss. Ignore
    // extra fields before the route is combined with those orders.
    const {contract:{seed,level,building,entry,sites},sealed:{lord,required,journey},launchId}=m.contract
    m.contract={contract:{seed,level,building,entry,sites},sealed:{lord,required,...(journey===true?{journey}:{})},launchId}
    return m
   }
   break
  case 'effects':
   if(!host&&Array.isArray(m.events)&&actions(m.events,false))return {...m,type:'snapshot',world:{effectsOnly:true,events:m.events}}
   break
  case 'snapshot':
   if(!host&&validWorld(m.world)){delete m.roster;return m}
 }
}

export function openRoom({join,onCode,onConnect,onClose}){
 const host=!join,code=join||generate()
 let peer,conn,closed=false,timer,connected=false,retry,attempt=0
 function close(message){
  if(closed)return
  closed=true
  clearTimeout(timer)
  clearTimeout(retry)
  peer?.destroy()
  if(message)onClose(message)
 }
 const timeout=ms=>{
  clearTimeout(timer)
  timer=setTimeout(()=>close('Connection timed out. Try again or switch networks.'),ms)
 }
 const unavailable='Cannot reach the room service. Check your connection and try again.'
 // Some ICE candidate pairs never complete. Retry with fresh candidates
 // from the same guest before asking the players to exchange another code.
 function dial(){
  if(connected||closed)return
  bind(peer.connect(prefix+code,{label:prefix,reliable:true,serialization:'raw'}))
  if(++attempt<3)retry=setTimeout(dial,15000)
 }
 function bind(c){
  if(!c||closed)return
  if(connected||conn&&conn.peer!==c.peer||c.label!==prefix||c.serialization!=='raw'){c.close();return}
  const previous=conn
  conn=c
  if(previous)previous.close()
  else timeout(48000)
  const channel={
   onmessage:null,close:()=>close(),
   postMessage(m){
    if(!c.open||closed)return
    // Keep at most a few world frames in flight. During congestion,
    // preserve discrete actions without appending another full horde.
    if(m.type==='snapshot'){
     delete m.roster
     if(!m.world.result&&!m.world.aborted&&c.dataChannel.bufferedAmount>8192){
      if(m.world.events?.length)c.send(JSON.stringify({type:'effects',from:m.from,id:m.id,to:m.to,events:m.world.events}))
      return
     }
    }
    c.send(JSON.stringify(m))
   }
  }
  c.on('open',()=>{
   if(closed||conn!==c)return
   clearTimeout(retry)
   connected=true
   timeout(12000)
   onConnect(channel,host)
   // Retire the room code immediately. The RTC data channel stays open.
   peer.disconnect()
  })
  c.on('data',data=>{
   if(closed||conn!==c)return
   const packet=decodePacket(data,host)
   if(packet){
    if(packet.type===(host?'hello':'admit'))clearTimeout(timer)
    channel.onmessage?.({data:packet})
   }
  })
  const failed=()=>{if(conn===c&&connected)close('Your partner disconnected.')}
  c.on('close',failed)
  c.on('error',failed)
 }
 async function start(){
  if(!globalThis.RTCPeerConnection)return close('This browser does not support WebRTC.')
  timeout(20000)
  await import('./vendor/peerjs-1.5.5.min.js')
  if(closed)return
  peer=new globalThis.Peer(host?prefix+code:undefined,{secure:true,
   config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]}})
  peer.on('error',e=>{
   if(connected)return
   close(e.type==='peer-unavailable'?'Room not found or already full. Check the code.':unavailable)
  })
  peer.on('disconnected',()=>{if(!connected)close(unavailable)})
  peer.on('connection',c=>host?bind(c):c.close())
  peer.on('call',c=>c.close())
  peer.on('open',()=>{
   if(closed)return
   clearTimeout(timer)
   if(host)onCode(code.slice(0,4)+'-'+code.slice(4))
   else dial()
  })
 }
 start().catch(()=>close(unavailable))
 return ()=>close()
}
