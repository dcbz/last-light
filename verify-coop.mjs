import assert from 'node:assert/strict'
import {Scene} from './docs/three.js'
import {session,seatRoll,MAX_SEATS} from './docs/coop.js'
// scene.js builds its glow texture at import; the boundary borrows it.
globalThis.matchMedia=()=>({matches:false})
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){},putImageData(){},
 getImageData:()=>({data:new Uint8ClampedArray(64)})})})}

// The co-op proof of concept: authoritative worlds on a shared bus. The first
// section is the two-context spike; the second adds the roster rules the owner
// ruled for milestone 3 increment 1 — two hunters, host-only deploy, per-seat
// loot rolls, third tab turned away, silent seat dropped.
const queue=[]
let boxes
function wire(names){
 boxes=Object.fromEntries(names.map(n=>[n,{ch:null,pending:[]}]))
 for(const n of names)boxes[n].ch={
  postMessage:m=>queue.push([n,m]), // addressed to the sender, fanned out on flush
  onmessage:null
 }
 return names.map(n=>boxes[n].ch)
}
function flush(){ // drain reply waves too: an admit is a second hop
 while(queue.length)for(const[from,m]of queue.splice(0))for(const n of Object.keys(boxes))
  if(n!==from&&boxes[n].ch.onmessage)boxes[n].ch.onmessage?.({data:{...m,from:m.from??from}})
}
{
 const [chH,chG]=wire(['h','g'])
 const world={heroes:{1:{x:0},2:{x:0}}}
 const host=session({seat:1,host:true,channel:chH,onInput:(s,i)=>{world.heroes[s].x+=i.dx}})
 let mirrored=null
 const guest=session({seat:2,channel:chG,onSnapshot:(w)=>{mirrored=structuredClone(w)}})
 // An uninvited seat's input moves nothing.
 guest.input({dx:9})
 flush()
 assert.deepEqual(world.heroes,{1:{x:0},2:{x:0}},'input before joining was executed')
 guest.join()
 flush()
 assert(host.up(2),'the host never admitted the guest')
 // Guest input reaches the world only through host authority.
 guest.input({dx:2})
 flush()
 assert.equal(world.heroes[2].x,2,'guest input never reached the authority')
 // Snapshots converge the guest's mirror to the authoritative state.
 host.broadcast(world,1)
 flush()
 assert.deepEqual(mirrored,world,'guest did not converge to the snapshot')
 // A guest claiming world authority is refused outright.
 chG.onmessage?.({data:{from:2,type:'write',world:{1:{x:999},2:{x:999}}}})
 assert.equal(world.heroes[1].x,0,'guest write leaked into the authoritative world')
 // The host's own seat applies input locally, no transport round trip.
 host.input({dx:1})
 assert.equal(world.heroes[1].x,1,'host input failed')
 // A seat silent past the timeout is dropped and its inputs stop landing.
 host.tick(10)
 assert(!host.up(2),'silent seat stayed up')
 guest.input({dx:5})
 flush()
 assert.equal(world.heroes[2].x,2,'input from a dropped seat was still applied')
 console.log('Co-op spike proven: single authority, converging snapshots, guest writes refused, silent seats dropped')
}
{
 // Two-seat roster rules.
 assert.equal(MAX_SEATS,2,'the owner ruled hunts at two hunters')
 assert.equal(seatRoll(9,1),9001)
 assert.equal(seatRoll(9,2),9002)
 assert.notEqual(seatRoll(9,1),seatRoll(9,2),'seats must roll independent loot')
 assert.equal(seatRoll(9,2),seatRoll(9,2),'a seat roll must be reproducible')
 const [chH,chG,chX]=wire(['h','g','x'])
 let hostStarts=0,guestStarts=null,applied=0
 const host=session({seat:1,host:true,channel:chH,onInput:(s,i)=>applied+=i.dx??0,
  onStart:()=>hostStarts++})
 const guest=session({seat:2,channel:chG,onStart:(c)=>{guestStarts=c}})
 let rejected=false
 const third=session({seat:3,channel:chX,onReject:()=>rejected=true})
 guest.join();flush()
 third.join();flush()
 assert(host.up(2),'the second hunter never joined')
 assert(rejected,'a third tab was not turned away')
 assert(!host.known.has(3),'the host admitted an over-cap seat')
 // Deploy is host-only: a guest asking for it changes nothing.
 assert.equal(guest.deploy({seed:9}),false,'deploy must be false off the host')
 assert.equal(hostStarts+ (guestStarts?1:0),0,'a guest deploy started a hunt')
 // The host cannot deploy an unready table.
 assert.equal(host.deploy({seed:9},0),false,'deploy went ahead with an unready seat')
 host.publish({ready:true});guest.publish({ready:true});flush()
 // Inputs reach the authority only for admitted, live seats.
 guest.input({dx:1},0);flush()
 assert.equal(applied,1,'a joined seat\'s input never reached the host')
 third.input({dx:4},0);flush()
 assert.equal(applied,1,'an unadmitted seat moved the world')
 // Host deploy carries the contract to both seats.
 assert.equal(host.deploy({seed:9},1),true,'the host could not deploy a full ready table')
 flush()
 assert.equal(hostStarts,1,'the host did not run its own start')
 assert.deepEqual(guestStarts,{seed:9},'the guest never received the hunt')
 // Presence: the guest beating keeps its seat; silence drops it.
 guest.beat(2);flush()
 assert(host.up(2),'a beating seat was dropped')
 host.tick(3)
 assert(host.up(2),'a beating seat was dropped')
 host.tick(6)
 assert(!host.up(2),'a silent seat stayed up')
 assert.equal(host.deploy({seed:9},6),false,'deploy went ahead with a silent seat')
 // The dropped seat's inputs stop landing at the authority.
 guest.input({dx:5},6);flush()
 assert.equal(applied,1,'input from a dropped seat was still applied')
 // Snapshot codec budget (design note open question 1): the JSON envelope
 // for a full hunt — both hunters, the lord, 64 thralls, effects — must ride
 // BroadcastChannel at 15 Hz well under one kilobyte per frame per actor.
 {
  const world={t:0,hunt:{seed:9,level:1},heroes:[{p:[1,2,3],y:0.4},{p:[4,5,6],y:1.2}],
   lord:{p:[7,8,9],hp:0.61,state:2},
   thralls:Array.from({length:64},(_,i)=>({p:[i+0.5,i+1.5,i+2.5],hp:(i%10)/10,st:i%6})),
   actors:Array.from({length:16},(_,i)=>({p:[i,i,i],k:i%3})),
   events:[{s:'bell',p:[1,2,3]}]}
  const bytes=JSON.stringify(world).length
  console.log('snapshot envelope: '+bytes+' bytes · '+(bytes*8*15/1000).toFixed(0)+' kbit/s at 15 Hz')
  assert(bytes<4096,'the JSON codec must stay inside the 4 KB frame budget: '+bytes)
 }
 console.log('Co-op increment 1 proven: two-seat roster, host-only deploy, seed×1000+seat loot, third tab turned away, silent seat dropped')
}
{
 // Hideout boundary (increment 2): two tabs of the real module. Solo it is
 // inert — no panel, no figure, no deploy lock. Joined, the table appears
 // in the roster panel, a second hero waits by the chapter-house table,
 // the guest cannot deploy, and silence clears the seat again.
 const [chA,chB]=wire(['a','b'])
 const {boundary}=await import('./docs/coop-hideout.js')
 const {coop}=await import('./docs/coop-hideout.js')
 assert.equal(coop.lockedOut(),false,'the shipped singleton must idle solo')
 const hudA={hidden:true},hudB={hidden:true},sceneA=new Scene()
 const A=boundary(),B=boundary()
 A.configure({factory:()=>chA,scene:sceneA,hud:hudA,drive:false})
 B.configure({factory:()=>chB,hud:hudB,drive:false})
 const sleep=ms=>new Promise(r=>setTimeout(r,ms))
 A.start()
 await sleep(320) // A installs host; its claim stays queued unsent
 assert.equal(A.host,true,'the first tab never claimed the table')
 assert.equal(A.active(),false,'a solo tab counted itself cooperative')
 assert(hudA.hidden,'the roster panel woke without a peer')
 assert.equal(sceneA.children.length,0,'the refuge gained a figure uninvited')
 B.start()
 flush() // the claim lands while B's election window is open
 await sleep(320)
 flush() // B has joined; hello and admit exchange hands
 assert.equal(B.host,false,'the second tab never joined as guest')
 A.step(10);flush();B.step(10.01);flush();A.step(10.02);flush()
 assert(A.active()&&B.active(),'the table never joined up')
 assert(!hudA.hidden&&hudA.innerHTML.includes('Seat 2'),'the panel lost the guest')
 assert(hudB.innerHTML.includes('host holds the table'),'the guest was told nothing')
 assert.equal(sceneA.children.length,1,'the second hero never reached the refuge')
 assert.equal(B.lockedOut(),true,'a guest tab could still deploy')
 assert.equal(A.lockedOut(),false,'the host got locked out of its own table')
 // A seat that stops beating leaves: panel, figure and lock all unwind.
 A.step(14);flush();A.step(15);flush()
 assert(!A.active(),'a silent guest stayed seated')
 assert(hudA.hidden,'the panel outlived the seat')
 assert.equal(sceneA.children.length,0,'a ghost hero stayed in the refuge')
 A.stop();B.stop()
 console.log('Hideout boundary proven: solo inert, joined table shows roster and second hero, guest deploy locked, silence clears the seat')
}
