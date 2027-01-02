import {validHunters} from './descent-bestiary.js'
import {handSize} from './descent-relics.js'
import {seals} from './descent.js'
import {combatKit} from './coop-kit.js'
import {hunts,lords,rites} from './contracts.js'

// PeerJS Cloud only introduces peers. One code admits one data connection.
// The version in the ID keeps incompatible world layouts and wire formats out of the lobby.
const prefix='lastlight-v17-',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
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
const stance=a=>a==null||numbers(a,5)&&(gun(a[0])||a[0]===5)&&Math.abs(a[1])<=1.6&&unit(a[2])&&unit(a[3])&&bit(a[4])
const trap=r=>numbers(r,4)&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<6&&bit(r[3])
function actions(list,host){
 if(list==null)return true
 return Array.isArray(list)&&list.length<=24&&list.every(e=>{
  if(!Array.isArray(e))return false
  const [kind,...args]=e
  switch(kind){
   case 'guard':case 'bladeHit':return !host&&!args.length
   case 'poke':case 'sweep':return direction(args)
   case 'dodge':return !args.length
   case 'shake':return host&&args.length===1&&bit(args[0])
   case 'trap':return numbers(args,3)&&bit(args[0])
   case 'tool':return [0,1,2,3].includes(args[0])&&direction(args.slice(1))
   case 'water':return direction(args)||args.length===4&&direction(args.slice(0,3))&&Number.isFinite(args[3])&&args[3]>=.55&&args[3]<=1.85
   case 'splash':return !host&&args.length===4&&bit(args[0])&&numbers(args[1],3)&&args.slice(2).every(n=>Number.isInteger(n)&&n>=0&&n<=160)
   case 'flasks':return !host&&args.length===1&&[1,2].includes(args[0])
   case 'supplies':return !host&&args.length===1&&bit(args[0])
   case 'rounds':return !host&&args.length===2&&gun(args[0])&&[1,2,3,4].includes(args[1])
   case 'stakeLoot':return !host&&args.length===3&&gun(args[0])&&bit(args[1])&&bit(args[2])
   case 'revive':return !host&&!args.length
   case 'stake':return !args.length
   case 'reload':return args.length===1&&gun(args[0])
   case 'refund':case 'push':return !host&&!args.length
   case 'trauma':return !host&&numbers(args,4)&&Number.isInteger(args[0])&&args[0]>=0&&args[0]<160&&
    Number.isSafeInteger(args[1])&&args[1]>=-1&&[-2,-1,0,1,4,7,8,11,12].includes(args[2])&&Math.abs(args[3])<=3.15
   case 'trigger':return !host&&numbers(args,4)&&bit(args[0])
   case 'shot':return !host&&gun(args[0])&&typeof args[1]==='boolean'&&Array.isArray(args[2])&&
    args[2].length<=5&&args[2].every(p=>numbers(p,4)&&[0,1,3,4,5].includes(p[3]))
   default:return false
  }
 })
}
function validLaunch(launch){
 const {contract:c,sealed:s,launchId}=launch||{}
 return Number.isFinite(launchId)&&Number.isInteger(c?.seed)&&Number.isInteger(c.level)&&!!hunts[c.level]&&
  ['vesper','abbessberg','graveyard','choir','descent'].includes(c.building)&&Number.isInteger(c.entry)&&
  Array.isArray(c.sites)&&c.sites.length<=3&&c.sites.every(Number.isInteger)&&
  Number.isInteger(s?.lord)&&!!lords[s.lord]&&Array.isArray(s.required)&&s.required.length<=4&&
  (c.building==='descent'?c.entry===0&&!c.sites.length&&s.lord>=0&&s.lord<6&&s.required.length===seals.length&&seals.every((r,i)=>s.required[i]===r)&&!s.journey:
   s.required.every(r=>!seals.includes(r)))&&
  s.required.every(r=>typeof r==='string'&&Object.hasOwn(rites,r))
}
function validMotion(w){
 return numbers(w?.h,4)&&numbers(w.s2,4)&&stance(w.pose)&&
  (w.shield==null||Number.isInteger(w.shield)&&w.shield>=0&&w.shield<=49)&&
  (w.ack==null||Number.isSafeInteger(w.ack))&&(!w.travel||numbers(w.travel,2))
}
const flight=row=>(row==null||Array.isArray(row)&&numbers(row.slice(1),8)&&
   (row[0]==='fall'?row[8]>=0&&row[8]<=3:
    ['fly','wind','dive','latch','reel'].includes(row[0])&&[1,2].includes(row[5])&&
    unit(row[6])&&unit(row[7])&&row[8]>0&&row[8]<=100))
function roomState(row){
 if(!Array.isArray(row)||!validHunters(row.at(-1)))return false
 row=row.slice(0,-1)
 if(![51,55,59].includes(row.length)||!row.every(Number.isFinite))return false
 if(!row.slice(33,49).every(n=>n>=0&&n<=15)||!row.slice(49,51).every(n=>n>=0&&n<=12))return false
 for(let i=51;i<row.length;i+=4){
  const [hp,age,x,z]=row.slice(i,i+4)
  if(hp<0||hp>500||age<0||age>=4.8||Math.abs(x)>56||z< -64||z>32)return false
 }
 return true
}
function validWorld(w){
 return w?.aborted===true||validMotion(w)&&actions(w.events,false)&&
  (w.descent==null||roomState(w.descent)&&w.descent.slice(0,3).every(n=>Number.isInteger(n)&&n>=0)&&
   w.descent.slice(3,6).every(bit)&&[1,2,3].includes(w.descent[6])&&unit(w.descent[8])&&
   w.descent[9]>=0&&w.descent[9]<=.8&&Number.isInteger(w.descent[14])&&w.descent[14]>=0&&w.descent[14]<=65535&&
   Number.isInteger(w.descent[15])&&w.descent[15]>=0&&w.descent[15]<=255&&w.descent[16]>=0&&w.descent[16]<=7&&
   w.descent.slice(17,33).every(n=>Number.isInteger(n)&&n>=-1&&n<handSize))&&
  (!w.journey||numbers(w.journey,5)&&Number.isInteger(w.journey[0])&&w.journey[0]>=0&&w.journey[0]<=4&&
   Number.isInteger(w.journey[1])&&w.journey[1]>=0&&w.journey[2]>=0&&bit(w.journey[3])&&bit(w.journey[4]))&&
  (w.echo==null||numbers(w.echo,4)&&Number.isInteger(w.echo[0])&&w.echo[0]>=0&&w.echo[0]<=7&&
   unit(w.echo[1])&&bit(w.echo[2])&&bit(w.echo[3]))&&
  (w.trial==null||numbers(w.trial,4)&&Number.isInteger(w.trial[0])&&w.trial[0]>=1&&w.trial[0]<=5&&
   w.trial[1]>=0&&w.trial[1]<=36&&w.trial[2]>=0&&w.trial[2]<=1.6&&[0,1,2].includes(w.trial[3]))&&
  (w.cult==null||Array.isArray(w.cult)&&(w.descent?[3,4].includes(w.cult.length):w.cult.length===3)&&w.cult.every(r=>numbers(r,11)&&
   r[0]>=0&&r[0]<=500&&(w.descent?r[1]>=-64&&r[1]<=32&&Math.abs(r[10])<=56:
    r[1]>=-24&&r[1]< -2&&r[10]>=-26&&r[10]<2)&&[0,1,2,3,4].includes(r[3])&&Number.isSafeInteger(r[6])))&&
  (w.flier==null||Array.isArray(w.flier)&&w.flier.length===(w.descent?5:3)&&w.flier.every(flight))&&
  (w.wake==null||rows(w.wake,r=>numbers(r,4)&&Number.isSafeInteger(r[0])&&r[3]>=-3&&r[3]<=.5)&&w.wake.length<=12)&&
  (!w.guards||rows(w.guards,r=>r===null||numbers(r,16)||numbers(r,27))&&w.guards.length===8)&&
  (!w.holes||rows(w.holes,Number.isInteger))&&
  (!w.traps||rows(w.traps,trap)&&w.traps.length<=6)&&rows(w.rows,r=>numbers(r,7))&&
  (w.climbs==null||rows(w.climbs,r=>numbers(r,6)&&Number.isInteger(r[0])&&unit(r[1])&&r[2]>=0&&r[2]<=r[4]&&Math.abs(r[3])<3&&r[4]<=1.75&&Math.abs(r[5])<=3.15))&&
  (w.rests==null||rows(w.rests,r=>numbers(r,5)&&Number.isInteger(r[0])&&[1,2,3,4].includes(r[1])&&unit(r[2])&&r[4]>=0&&r[4]<=1.65))&&
  (w.trips==null||rows(w.trips,r=>numbers(r,4)&&Number.isInteger(r[0])&&Math.abs(r[1])<=.88&&bit(r[2])))&&
  rows(w.scouts,r=>r===null||numbers(r,4))&&rows(w.drops,r=>numbers(r,3))&&
  rows(w.casts,r=>Array.isArray(r)&&r.length===10&&['sweep','funnel','rupture','maul','pounce','ambush'].includes(r[1])&&r.every((v,i)=>i===1||Number.isFinite(v)))&&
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
  case 'refuge':
   if(m.pose===null||numbers(m.pose,4)&&Math.abs(m.pose[0])<5.65&&Math.abs(m.pose[1])<6.35&&
      Math.abs(m.pose[2])<=Math.PI&&Math.abs(m.pose[3])<=1.5)return m
   break
  case 'roster':
   if(m.r?.combat!==undefined&&(!host||!m.r.combat||!Number.isFinite(m.r.loaded)||!combatKit(m.r.combat)))return
   if(typeof m.r?.ready==='boolean'||typeof m.r?.loading==='boolean'||Number.isFinite(m.r?.loaded))return m
   break
  case 'hello':if(host)return m;break
  case 'admit':if(!host)return m;break
  case 'input':
   if(host&&numbers(m.i?.mv,2)&&Number.isFinite(m.i.aim)&&stance(m.i.pose)&&actions(m.i.events,true)&&
    (m.i.id==null||Number.isSafeInteger(m.i.id))&&
    (m.i.use==null||typeof m.i.use==='boolean'||Number.isInteger(m.i.use)&&m.i.use>=0&&m.i.use<=16*handSize)&&
    (m.i.stake==null||Number.isInteger(m.i.stake)&&m.i.stake>=0&&m.i.stake<=10)&&
    (m.i.pace==null||Number.isFinite(m.i.pace)&&m.i.pace>=0)&&
    (!m.i.weapons||rows(m.i.weapons,r=>Array.isArray(r)&&(r.length===2||r.length===3&&typeof r[2]==='boolean')&&
     gun(r[0])&&[true,false,2].includes(r[1]))&&m.i.weapons.length<=16)&&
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
  case 'motion':
   if(!host&&validMotion(m.world)&&Number.isFinite(m.world.t)){
    const {h,s2,shield,pose,ack,travel,t}=m.world
    return {...m,type:'snapshot',world:{motionOnly:true,h,s2,shield,pose,ack,travel,t}}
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
  // The default channel remains reliable for actions, outcomes and room
  // lifecycle. Superseded transforms and complete world samples may expire.
  // Negotiate a second SCTP stream on the existing connection. Wait for the
  // other end to opt in so single-stream peers still work.
  let fast,ready=false,epoch=0,serial=0,latest=0,lastFull=-4
  const hello='motion-ready-1'
  function receive(data,motion=false){
   if(closed||conn!==c)return
   if(!motion&&data===hello){ready=true;return}
   const packet=decodePacket(data,host)
   if(!packet)return
   if(motion&&packet.type!==(host?'input':'snapshot'))return
   if((motion||packet.type==='input'&&packet.epoch!=null)&&packet.epoch!==epoch)return
   if(packet.type==='snapshot'&&!packet.world.effectsOnly){
    if(motion&&(!Number.isSafeInteger(packet.serial)||packet.serial<=latest))return
    if(Number.isSafeInteger(packet.serial))latest=packet.serial
   }
   if(packet.type==='start')epoch++
   if(packet.type===(host?'hello':'admit'))clearTimeout(timer)
   channel.onmessage?.({data:packet})
  }
  function setupMotion(){
   try{
    fast=c.peerConnection?.createDataChannel('motion',{negotiated:true,id:4,ordered:false,maxRetransmits:0})
    if(!fast)return
    fast.onmessage=e=>receive(e.data,true)
    fast.onopen=()=>{if(!closed&&conn===c&&c.open)c.send(hello)}
    fast.onclose=()=>{ready=false}
   }catch{fast=null}
  }
  function motion(m){
   if(!ready||fast?.readyState!=='open')return false
   // A newer sample follows in a few frames. Don't build a queue of
   // obsolete positions behind a congested socket.
   if(fast.bufferedAmount>4096)return true
   // When a horde update is still queued, leave space for reliable
   // gameplay actions and keep just the two hunters moving.
   if(m.type==='snapshot'){
    // Still send a full update at least every fourth available slot.
    if(serial-lastFull<4&&(fast.bufferedAmount||c.dataChannel.bufferedAmount)){
     const {h,s2,shield,pose,ack,travel,t}=m.world
     m={...m,type:'motion',world:{h,s2,shield,pose,ack,travel,t}}
    }else lastFull=serial
   }
   try{fast.send(JSON.stringify({...m,epoch}));return true}
   catch{ready=false;return false}
  }
  const channel={
   onmessage:null,close:()=>close(),
   postMessage(m){
    if(!c.open||closed)return
    if(m.type==='start'){epoch++;lastFull=-4}
    if(m.type==='input'){
     m.epoch=epoch
     const {mv,aim,id,pose,pace,fire,shots,events,push,stake,use}=m.i
     const sent=motion({...m,i:{mv,aim,id,pose,pace}})
     if(sent&&!fire&&!shots?.length&&!events?.length&&!push&&!stake&&!use)return
    }
    if(m.type==='snapshot'){
     delete m.roster
     m.serial=++serial
     if(!m.world.result&&!m.world.aborted){
      const {events,...world}=m.world
      if(motion({...m,world})||c.dataChannel.bufferedAmount>8192){
       if(events?.length)c.send(JSON.stringify({type:'effects',from:m.from,id:m.id,to:m.to,events}))
       return
      }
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
   setupMotion()
   onConnect(channel,host)
   // Retire the room code immediately. The RTC data channel stays open.
   peer.disconnect()
  })
  c.on('data',data=>receive(data))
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
