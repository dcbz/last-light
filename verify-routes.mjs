import assert from 'node:assert/strict'
import * as T from './docs/three.js'
import {entries,inside,spawns,spots} from './docs/layout.js'
import {hunts} from './docs/contracts.js'
import {partitions,routeWalls} from './docs/routes.js'
import {solidBox,hitSolid} from './docs/solids.js'

// Build the real scene, including static props, standing arch jambs,
// the lectern and the railings. No renderer is needed for these checks.
globalThis.matchMedia=()=>({matches:false})
globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
T.TextureLoader.prototype.load=()=>new T.Texture()
const {cathedral}=await import('./docs/scene.js')
const scene=new T.Scene()
scene.fog=new T.FogExp2(0,0)
const {configureRoutes,colliders}=cathedral(scene)
const fixed=colliders.filter(c=>!c.base&&!c.routeBox)
const moving=colliders.filter(c=>c.routeBox),bounds=moving.map(solidBox)
assert.equal(moving.length,partitions.length)
const width=136,total=width*112,cx=i=>i%width*.5-10.75,cz=i=>Math.floor(i/width)*.5-38.75
const index=(x,z)=>Math.floor((x+11)*2)+width*Math.floor((z+39)*2)
function blocked(c,x,z){
 const u=Math.abs(x-c.x),v=Math.abs(z-c.z)
 return c.radius?u*u+v*v<(c.radius+.32)**2:u<c.w+.32&&v<c.d+.32
}
const template=Uint8Array.from({length:total},(_,i)=>{
 const x=cx(i),z=cz(i)
 return +(x>=-9.17&&inside(x,z)&&!fixed.some(c=>blocked(c,x,z)))
})
const masks=new Map()
for(const c of partitions){
 const mask=[]
 for(let i=0;i<total;i++)if(template[i]&&blocked(c,cx(i),cz(i)))mask.push(i)
 masks.set(c,mask)
}
const goals=[...entries,...spots,...spawns,...hunts.map(h=>h.boss),[0,13.65],[36.3,11.6],[9.2,-32],
 // The follower needs both of these rows to turn past the screen
 // without oscillating against the pier on a foundry-to-tower route.
 [35.75,.75],[35.75,1.25],[49,.625],[0,-10.57],[13.45,-32],[33.5,11.5],[31.8,-7.75],[16.7,.16],[.64,-3.36]]
const queue=new Int16Array(total),dirs=[1,-1,width,-width],shape=new Set(),doors=new Set()
const baseline=scene.children.length
const skulls=scene.children.filter(o=>o.name==='Burial shelf').reduce((n,o)=>n+o.count,0)
assert(skulls>300)
const recast=new T.Ray(),p=new T.Vector3()
for(let seed=0;seed<=1024;seed++){
 const n=seed||undefined
 const walls=routeWalls(n)
 assert.deepEqual(routeWalls(n),walls)
 if(seed<16){
  assert.equal(configureRoutes(n),!!seed)
  assert.equal(configureRoutes(n),false)
  assert.equal(scene.children.length,baseline)
  for(const [i,c] of moving.entries()){
   const a=partitions[i]
   assert.equal(c.x===a.x,walls.includes(a))
   assert.equal(bounds[i],solidBox(c))
   recast.origin.set(a.x-2,1.58,a.z);recast.direction.set(1,0,0)
   assert.equal(hitSolid(recast,bounds[i],p),walls.includes(a))
  }
 }
 const signature=maze=>walls.filter(p=>p.maze===maze).map(p=>partitions.indexOf(p)).sort((a,b)=>a-b).join()
 shape.add(signature(true));doors.add(signature(false))
 const cells=template.slice()
 for(const c of walls)for(const k of masks.get(c))cells[k]=0
 let head=0,tail=0
 const start=index(0,13)
 queue[tail++]=start;cells[start]=2
 while(head<tail){
  const current=queue[head++]
  for(const d of dirs)if(cells[current+d]===1){
   cells[current+d]=2;queue[tail++]=current+d
  }
 }
 for(const [x,z] of goals){
  assert(!walls.some(c=>blocked(c,x,z))&&!fixed.some(c=>blocked(c,x,z)),seed+' blocked '+[x,z])
  assert.equal(cells[index(x,z)],2,seed+' unreachable '+[x,z])
 }
 const island=cells.indexOf(1)
 assert.equal(island,-1,seed+' island at '+[cx(island),cz(island)])
}
assert(shape.size>980&&doors.size>100)
assert(configureRoutes())
assert.equal(moving.filter(c=>c.x>0).length,routeWalls().length)
console.log('1,024 connected plans plus fallback:',shape.size,'maze patterns and',doors.size,'door patterns. All anchors, live bounds and restarts passed.')
// The second ground's geometry must stand on its own: rooms, doors, marks
// and patrol beats all connect on one walkable grid.
{
 const H=await import('./docs/abbessberg.js')
 assert.equal(H.floors.length,H.names.length)
 assert.equal(H.graves.length,H.names.length)
 assert.equal(H.patrols.length,8)
 const [x0,z0,x1,z1]=H.extent,s=.5,cols=Math.round((x1-x0)*2),rows=Math.round((z1-z0)*2),cells=cols*rows
 const solids=H.walls.filter(c=>!c.base).concat(H.cover)
 const px=i=>i%cols*s+x0+.25,pz=i=>Math.floor(i/cols)*s+z0+.25
 const hit=(c,x,z)=>{const u=Math.abs(x-c.x),v=Math.abs(z-c.z)
  return c.radius?u*u+v*v<(c.radius+.32)**2:u<c.w+.32&&v<c.d+.32}
 const walk=i=>px(i)>=H.navclip+s&&H.inside(px(i),pz(i))&&!solids.some(c=>hit(c,px(i),pz(i)))
 const index=(x,z)=>Math.floor((x-x0)/s)+cols*Math.floor((z-z0)/s)
 assert(walk(index(...H.entries[0])),'the south door is not walkable')
 const q=[index(...H.entries[0])],seen=new Uint8Array(cells);seen[q[0]]=1
 for(let h=0;h<q.length;h++){const x=px(q[h]),z=pz(q[h])
  for(const[dx,dz] of [[s,0],[-s,0],[0,s],[0,-s]]){const j=index(x+dx,z+dz)
   if(j>=0&&j<cells&&!seen[j]&&walk(j)){seen[j]=1;q.push(j)}}}
 for(const p of H.spawns)assert(seen[index(...p)],'spawn cut off at '+p)
 for(const p of H.spots)assert(walk(index(...p))&&seen[index(...p)],'trap site unusable at '+p)
 for(const room of H.graves)for(const m of room)assert(walk(index(m.x,m.z))&&seen[index(m.x,m.z)],'grave cut off at '+[m.x,m.z])
 for(const route of H.patrols)for(const p of route)assert(seen[index(p.x,p.z)],'patrol stop unreachable at '+[p.x,p.z])
 assert.equal(new Set(q.map(i=>H.sector(px(i),pz(i)))).size,H.names.length,'a room is cut off')
 assert(q.length>2500,'the vault is far too small: '+q.length)
 for(const [id,name] of [[H.entries[0],'South grate'],[H.entries[1],'Flood stair'],[H.entries[2],'Bell-cote stair']])
  assert(walk(index(...id)),name+' is not walkable')
 const L=await import('./docs/layout.js')
 assert(L.useBuilding('abbessberg'))
 const {vault}=await import('./docs/vault.js')
 const gallery=new T.Scene()
 const built=vault(gallery)
 assert(built.colliders.length===H.walls.length+H.cover.length,'props missing from the collider list')
 assert.equal(built.configureRoutes(),false)
 assert.equal(built.weather(),0,'rain indoors')
 let drawn=0
 gallery.traverse(o=>{if(o.isMesh)drawn++})
 assert(drawn>60,'nothing was drawn: '+drawn)
 const lit=new T.Vector3(...H.spawns[2],0).setY(1.6)
 const dark=built.animate(1.5,false,.016,lit,[])
 assert(dark>0&&dark<1&&Number.isFinite(built.firelight.warm)&&built.firelight.warm>0,'torchlight never reached the shaders')
 const atlas=new Set();const litMats=new Set()
 gallery.traverse(o=>{if(o.material&&o.material.map)atlas.add(o.material.map)})
 assert(atlas.size>=3,'the vault renders with fewer than three atlas textures: '+atlas.size)
 assert(gallery.userData.lightField,'the vault shipped without a baked light field: the aerial sampler would run unbound')
 assert(built.lamps.some(l=>l.intensity>0),'no torch ever reached the fixed light budget')
 assert(L.useBuilding('vesper'))
 console.log('Abbessberg vault geometry passed: six connected rooms, '+H.spots.length+' trap sites, '+H.graves.flat().length+' graves and seven patrol beats all reachable.')
}
