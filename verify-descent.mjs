import assert from 'node:assert/strict'
import * as D from './docs/descent.js'
import {discovery,chart} from './docs/descent-map.js'
import {relics,powers,shot} from './docs/descent-relics.js'
import {huntStage} from './docs/contracts.js'
import {settle,hunter,buy,restock} from './docs/progression.js'
import {kit} from './docs/gear.js'

const layout=()=>JSON.stringify([D.doors,D.rooms,D.cover,D.spawns,D.rifleSites])
const layouts=new Set(),offers=new Set()
const {boss,exit}=huntStage('descent',0)
assert.equal(relics.length,30)
assert.equal(new Set(relics.map(r=>r[2])).size,30)
for(let seed=1;seed<=2048;seed++){
 D.generate(seed)
 const plan=layout()
 D.generate(seed+1337);D.generate(seed)
 assert.equal(layout(),plan)
 const {rooms,doors,spawns,hidden,throne,start}=D
 layouts.add(JSON.stringify(rooms.map(r=>r.links.slice().sort())))
 assert.equal(new Set(rooms.map(r=>r.type)).size,16)
 assert.equal(rooms[hidden].links.length,1)
 assert.equal(rooms[throne].links.length,1)
 assert.equal(doors.length,17)
 assert.deepEqual(spawns[7],boss)
 for(const r of rooms){
  assert(Number.isFinite(r.distance))
  for(const j of r.links){
   assert(rooms[j].links.includes(r.i))
   assert.equal(Math.abs(r.x-rooms[j].x)+Math.abs(r.z-rooms[j].z),16)
  }
  if(r.choices){
   assert.equal(new Set(r.choices).size,3)
   for(const id of r.choices)offers.add(id)
  }
 }
 // Test the navigation raster itself, without diagonals or jumping. Stamp
 // walls and cover at the same half-metre samples as the live nav grid.
 const fresh=discovery({visited:0})
 assert.equal(fresh.known,1<<start)
 assert.equal(fresh.paths.length,2)
 assert.equal(fresh.fringe,1<<8|1<<13)
 const seen=65535^(1<<hidden)
 assert.equal(discovery({visited:seen}).fringe,0)
 assert.equal(discovery({visited:seen,secret:true}).fringe,1<<hidden)
 assert.equal(discovery({visited:65535,secret:true}).paths.length,doors.length)
 assert(!chart({},null).m.includes('CROWN'))
 assert.deepEqual(rooms.flatMap(r=>r.guards).sort(),[0,1,2,3,4,5,6,7])
 assert.deepEqual(rooms.flatMap(r=>Array.from({length:r.brood},(_,k)=>k+r.slot)).sort(),[0,1,2,3,4])
 assert.equal(rooms.filter(r=>r.sun).length,2)
 assert.equal(rooms.filter(r=>r.trial).length,3)
 assert(rooms.find(r=>r.type===11).rifles)
 assert([3,4].includes(D.rifleSites.length))
 if(seed>128)continue
 const w=136,n=w*w,mask=new Uint8Array(n),index=(x,z)=>Math.floor((x+10)*2)+w*Math.floor((z+34)*2)
 function block(x,z,u,v){
  for(let i=0;i<w;i++)if(Math.abs(i/2-9.75-x)<u+.32)
   for(let j=0;j<w;j++)if(Math.abs(j/2-33.75-z)<v+.32)mask[i+w*j]=1
 }
 for(const c of [...D.walls,...D.cover])block(c.x,c.z,c.w,c.d)
 for(const locked of [true,false]){
  const field=mask.slice()
  if(locked)for(const d of doors)if(d.j===hidden||d.j===throne)block(d.x,d.z,d.across?2:.23,d.across?.23:2)
  const q=[index(...D.entries[0])]
  for(const k of q)for(const j of [k-1,k+1,k-w,k+w])if(!mask[j]){q.push(j);mask[j]=2}
  for(const r of rooms){
   const reachable=!locked||r.i!==hidden&&r.i!==throne
   for(const id of r.guards)assert.equal(mask[index(...spawns[id])]===2,reachable,seed+' '+r.label)
   if(r.choices)for(const side of [0,1,2])
    assert.equal(mask[index(...D.altarSite(r,side))]===2,reachable,seed+' '+r.label)
   for(const j of r.links)if(reachable&&(!locked||j!==hidden&&j!==throne))
    assert.equal(mask[index((r.x+rooms[j].x)/2,(r.z+rooms[j].z)/2)],2)
  }
  for(const {x,z} of D.rifleSites)assert.equal(mask[index(x,z)],2)
  assert.equal(mask[index(...exit)]===2,!locked)
  mask.set(field)
 }
}
assert.equal(offers.size,30)
assert(layouts.size>500)
const b=powers([{i:0,choices:[0]},{i:1,choices:[0]},{i:2,choices:[7]}],[0,0,0])
assert.deepEqual(b,{lead:2,ice:1})
assert.equal(shot(b,{wet:1},4,'body',false,100,{coins:0,count:0}).toFixed(2),'1.91')
assert.deepEqual(powers(D.rooms,Array(16).fill(-1)),{})
const h=hunter(),load=kit(0)
restock(h,()=>0)
h.worn[0]=buy(h,0).key
const worn=structuredClone(h.worn)
assert(worn[0])
const stats={kills:4,heads:1,thralls:10,rites:3,stake:4,seals:3,bossSlain:true,building:'descent',level:1,focus:0}
assert.deepEqual(settle(h,load,stats,()=>0).lost,[])
assert.deepEqual(h.worn,worn)
assert.equal(settle(h,load,{...stats,escaped:true},()=>.42).loot.length,5)
assert.equal(h.wins.descent[1],1)
assert.equal(h.wins.vesper[1],0)
console.log('Descent passed 2,048 seeds, '+layouts.size+' layouts, 128 collision grids, 30 relics, stacking, gear retention and extraction')
