import assert from 'node:assert/strict'
import {session} from './docs/coop.js'

// The co-op proof of concept: two contexts, one authoritative world. Everything the
// real game will need from the transport — authority, snapshot convergence, refusal
// of guest writes, admission and dead-seat handling — runs here without a browser,
// through the same module the page would import.
const queue=[]
// A channel's postMessage puts on the wire for the peer's inbox.
const wire=box=>({postMessage:m=>queue.push([box,m]),onmessage:null})
const inboxes={h:{},g:{}}
const chH=wire('g'),chG=wire('h')
inboxes.h.ch=chH
inboxes.g.ch=chG
function flush(){
 while(queue.length){const[box,m]=queue.shift();inboxes[box].ch.onmessage?.({data:m})}
}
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