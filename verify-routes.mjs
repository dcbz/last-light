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
