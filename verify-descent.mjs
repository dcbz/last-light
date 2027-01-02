import assert from 'node:assert/strict'
import * as D from './docs/descent.js'
import {daylight} from './docs/daylight.js'
import {discovery,chart} from './docs/descent-map.js'
import {relics,powers,shot,blade,meleeRelic} from './docs/descent-relics.js'
import {huntStage} from './docs/contracts.js'
import {settle,hunter,buy,restock} from './docs/progression.js'
import {kit} from './docs/gear.js'

const layout=()=>JSON.stringify([D.doors,D.rooms,D.cover,D.stairs,D.curbs,D.spawns,D.rifleSites])
const tasks=new Set(),sides=new Set(),layouts=new Set(),offers=new Set()
const dealt=new Set(),crowns=new Set(),profiles=new Set()
const footprints=new Map()
assert.equal(relics.length,42)
assert.equal(new Set(relics.map(r=>r[2])).size,relics.length)
for(let seed=1;seed<=2048;seed++){
 D.generate(seed)
 const specialists=D.rooms.filter(r=>r.specialist)
 assert.equal(new Set(specialists.map(r=>r.specialist)).size,5)
 assert(specialists.every(r=>r.kind==='pack'&&r.task&&r.task!=='drains'))
 assert(specialists.filter(r=>['double','widow','procession','cathedral','huntsman'].includes(r.specialist)).length<=1)
 for(const r of specialists){
  dealt.add(r.specialist)
  if(['leech','widow','cathedral'].includes(r.specialist))assert(!r.outside)
 }
 const plan=layout()
 const hand=D.rooms.filter(r=>r.choices).sort((a,b)=>a.distance-b.distance)
 const swords=hand.slice(0,8).map(r=>r.choices[3])
 assert.equal(new Set(swords).size,swords.length)
 D.generate(seed+1337);D.generate(seed)
 assert.equal(layout(),plan)
 const {rooms,doors,spawns,hidden,throne,start}=D
 for(const r of rooms){
  if(!footprints.has(r.type))footprints.set(r.type,new Set())
  const shapes=D.cover.filter(c=>c.i===r.i&&c.kind!=='blind').map(c=>
   [c.x-r.x,c.z-r.z,c.w,c.d,c.h].map(n=>Math.round(n*100)))
  footprints.get(r.type).add(JSON.stringify(shapes))
 }
 const {boss,exit}=huntStage('descent',0)
 const last=rooms[throne]
 crowns.add(last.x+','+last.z)
 profiles.add(rooms.map(r=>r.x+','+r.z).sort().join('|'))
 assert(last.distance>=7&&last.y===0)
 assert.equal(D.sector(...exit),throne)
 assert(rooms[start].y>=7)
 assert(new Set(rooms.map(r=>r.y)).size>=6)
 assert(rooms.some(r=>r.links.length>=3))
 assert(rooms.filter(r=>r.links.length===1).length>=3)
 const [x0,z0,x1,z1]=D.extent
 assert((x1-x0-4)*(z1-z0-4)>16*16*16)

 layouts.add(JSON.stringify(rooms.map(r=>r.links.slice().sort())))
 assert.equal(new Set(rooms.map(r=>r.type)).size,16)
 const challenges=rooms.filter(r=>r.task)
 assert.equal(challenges.length,12)
 assert.equal(new Set(challenges.map(r=>r.task)).size,12)
 for(const r of challenges)tasks.add(r.task)
 for(const task of ['spirit','vigil','pumps','witchlight','bells'])assert(rooms.some(r=>r.task===task))
 assert.equal(rooms[hidden].links.length,1)
 assert.equal(rooms[throne].links.length,1)
 assert([15,16].includes(doors.length))
 assert.equal(D.stairs.length,D.steps*doors.filter(d=>d.low!==undefined).length)
 for(const d of doors){
  if(d.low===undefined){assert.equal(rooms[d.i].y,rooms[d.j].y);continue}
  assert(Math.abs(Math.abs(rooms[d.i].y-rooms[d.j].y)-D.lift)<1e-6)
  for(const offset of [-1.3,0,1.3]){
   let previous=d.y
   for(let k=-2;k<=22;k++){
    const s=k*D.run/20,x=d.x+d.dx*s+d.dz*offset,z=d.z+d.dz*s+d.dx*offset
    const y=D.floorY(x,z)
    assert(y<=previous+1e-6&&y>=previous-.08,'Uneven crossing on seed '+seed+' '+JSON.stringify({d,k,x,z,y,previous}))
    previous=y
   }
   assert.equal(previous,d.low)
  }
 }
 assert.deepEqual(spawns[7],boss)
 for(const r of rooms){
  assert(Number.isFinite(r.distance))
  for(const j of r.links){
   assert(rooms[j].links.includes(r.i))
   assert.equal(Math.abs(r.x-rooms[j].x)+Math.abs(r.z-rooms[j].z),16)
  }
  if(r.choices){
   assert.equal(r.choices.length,4)
   assert.equal(new Set(r.choices).size,4)
   assert.deepEqual(r.choices.map(meleeRelic),[false,false,false,true])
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
 const approach=1<<last.links[0]
 assert(chart({visited:approach,count:2},null).m.includes('LOCKED'))
 assert(chart({visited:approach,count:3},null).m.includes('CROWN'))
 const {dx,dy,scale}=chart({visited:65535,secret:true},null)
 for(const r of rooms){
  assert(Math.abs(r.x*6.25*scale+dx-256)+43*scale<216)
  assert(Math.abs(r.z*6.25*scale+dy-215)+40*scale<215)
 }
 assert.deepEqual(rooms.flatMap(r=>r.guards).sort(),[0,1,2,3,4,5,6,7])
 assert.deepEqual(rooms.flatMap(r=>Array.from({length:r.brood},(_,k)=>k+r.slot)).sort(),[0,1,2,3,4])
 assert.equal(rooms.filter(r=>r.sun).length,2)
 const solids=[...D.obstacles(),...D.terrain]
 assert(solids.every(c=>c.h>c.low&&c.w>0&&c.d>0&&[c.x,c.z,c.h,c.low].every(Number.isFinite)))
 for(const r of rooms)if(r.sun){
  const {x,z,dx,dz,wall}=r.sun
  sides.add(wall)
  assert(!D.inside(x-dx,z-dz))
  assert(!r.outside)
  const beam=D.lightPath(r.y+1.94,z,solids,x),sun=daylight([beam])
  sun.add(beam)
  const p=t=>({x:x+t*dx,y:r.y+1.94-t*beam.fall,z:z+t*dz})
  assert(beam.end>2)
  assert.equal(D.sector(p(beam.end).x,p(beam.end).z),r.i)
  for(const t of [-1,1,beam.end+.1,16]){
   const a=p(t),hit=t===1
   assert.equal(D.inLight(beam,a),hit)
   assert.equal(sun.unsafe(a.x,a.z,0),hit)
   assert.equal(sun.overhead(a.x,a.y,a.z),t===1||t===beam.end+.1)
  }
 }
 assert.equal(rooms.filter(r=>r.trial).length,3)
 assert(rooms.find(r=>r.type===11).rifles)
 assert([3,4].includes(D.rifleSites.length))

 const summits=[]
 for(const c of D.terrain){
  const r=rooms[c.i]
  assert(c.low<c.h&&c.w>0&&c.d>0,c.kind+' '+r.label)
  if(c.kind==='lintel'){
   for(let x=-c.w;x<=c.w;x+=.24)for(let z=-c.d;z<=c.d;z+=.24)
    assert(c.low-D.floorY(c.x+x,c.z+z)>2.15,'Headroom at '+r.label+' seed '+seed)
  }
  if(c.top)summits.push(c)
 }
 assert(summits.length>=15)
 for(const r of rooms)if(r.gallery){
  let y=r.y
  for(let j=-105;j<=105;j++){
   const h=D.floorY(r.x+r.gallery,r.z+j*.05)
   assert(Math.abs(h-y)<.031)
   if(j===0)assert(h-r.y>1.6)
   y=h
  }
  assert.equal(y,r.y)
 }
 const w=(x1-x0)*2,h=(z1-z0)*2,n=w*h,mask=new Uint8Array(n),index=(x,z)=>Math.floor((x-x0)*2)+w*Math.floor((z-z0)*2)
 for(let k=0;k<n;k++)if(!D.inside(x0+(k%w)*.5+.25,z0+Math.floor(k/w)*.5+.25))mask[k]=1
 function block(x,z,u,v){
  for(let i=0;i<w;i++)if(Math.abs(i/2+x0+.25-x)<u+.32)
   for(let j=0;j<h;j++)if(Math.abs(j/2+z0+.25-z)<v+.32)mask[i+w*j]=1
 }
 for(const c of [...D.walls,...D.cover,...D.curbs])block(c.x,c.z,c.w,c.d)
 for(const locked of [true,false]){
  const field=mask.slice()
  if(locked)for(const d of doors)if(d.j===hidden||d.j===throne)block(d.x,d.z,d.across?2:.23,d.across?.23:2)
  const q=[index(...D.entries[0])]
  for(const k of q)for(const j of [k-1,k+1,k-w,k+w])if(!mask[j]){q.push(j);mask[j]=2}
  for(const r of rooms){
   const reachable=!locked||r.i!==hidden&&r.i!==throne
   for(const id of r.guards)assert.equal(mask[index(...spawns[id])]===2,reachable,seed+' '+r.label)
   if(r.notes||r.suns){
    const controls=r.notes?D.chimes:D.suns
    for(const [u,v] of controls){
     const x=r.x+u,z=r.z+v
     assert.equal(mask[index(x,z)]===2,reachable,'blocked puzzle on seed '+seed)
     assert.equal(mask[index(x,z-Math.sign(v)*1.41)]===2,reachable,'blocked sword approach on seed '+seed)
    }
   }
   if(r.choices)for(const side of [0,1,2,3])
    assert.equal(mask[index(...D.altarSite(r,side))]===2,reachable,seed+' '+r.label)
   for(const j of r.links)if(reachable&&(!locked||j!==hidden&&j!==throne))
    assert.equal(mask[index((r.x+rooms[j].x)/2,(r.z+rooms[j].z)/2)],2,seed+" "+r.label+" to "+rooms[j].label)
  }
  if(!locked)for(const c of summits){
   let reached=false
   for(let x=c.x-c.w;x<c.x+c.w;x+=.25)for(let z=c.z-c.d;z<c.z+c.d;z+=.25)
    if(mask[index(x,z)]===2&&Math.abs(D.floorY(x,z)-c.h)<.015)reached=true
   assert(reached,seed+' blocked terrace at '+rooms[c.i].label)
  }
  for(const {x,z} of D.rifleSites)assert.equal(mask[index(x,z)],2)
  assert.equal(mask[index(...exit)]===2,!locked)
  mask.set(field)
 }
}
for(const type of [3,4,5,9,10,11,12,14])assert(footprints.get(type).size>=2,'Missing alternate layout '+type)
assert.equal(tasks.size,20)
assert.equal(sides.size,4)
assert.equal(offers.size,relics.length)
assert(layouts.size>500&&profiles.size>1000&&crowns.size>=15)
console.log(profiles.size,"distinct footprints,",crowns.size,"boss positions")
const b=powers([{i:0,choices:[0]},{i:1,choices:[0]},{i:2,choices:[7]}],[0,0,0])
assert.deepEqual(b,{lead:2,ice:1})
assert.equal(shot(b,{wet:1},4,'body',false,100,{coins:0,count:0}).toFixed(2),'1.91')
const state={coins:3,count:2},foe={id:2,hp:100,maxHp:100}
assert.equal(shot({opener:1},foe,9,'body',false,100,state),1.45)
assert.equal(blade({needle:1,first:1,lead:2},foe,false,100,state),1.35)
assert.equal(blade({needle:1,cleaver:1},foe,true,100,state),1.4)
assert.equal(blade({ice:1,close:1},{...foe,wet:2},false,100,state).toFixed(2),'1.90')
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
console.log('Descent passed 2,048 seeds, '+layouts.size+' layouts, stair grades, walkable summits, overhead clearance, exterior beams, 2,048 collision grids, 42 relics, stacking, gear retention and extraction')

assert.equal(dealt.size,15)
