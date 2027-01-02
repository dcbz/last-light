import assert from 'node:assert/strict'
import * as T from './docs/three.js'
import {entries,inside,spawns,spots,extent} from './docs/layout.js'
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
const width=(extent[2]-extent[0])*2,total=width*(extent[3]-extent[1])*2,cx=i=>i%width*.5-10.75,cz=i=>Math.floor(i/width)*.5-38.75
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
 assert.equal(H.floors.length,H.names.length+1,'Cistern bypass shares the bell sector')
 assert.equal(H.heights.length,H.floors.length)
 assert.equal(H.sector(44.5,-3),5)
 assert.equal(H.graves.length,H.names.length)
 assert.equal(H.patrols.length,8)
 const [x0,z0,x1,z1]=H.extent,s=.5,cols=Math.round((x1-x0)*2),rows=Math.round((z1-z0)*2),cells=cols*rows
 const solids=H.walls.filter(c=>!c.base).concat(H.cover)
 const px=i=>i%cols*s+x0+.25,pz=i=>Math.floor(i/cols)*s+z0+.25
 const hit=(c,x,z,r=.32)=>{const u=Math.abs(x-c.x),v=Math.abs(z-c.z)
  return c.radius?u*u+v*v<(c.radius+r)**2:u<c.w+r&&v<c.d+r}
 const walk=i=>px(i)>=H.navclip+s&&H.inside(px(i),pz(i))&&!solids.some(c=>hit(c,px(i),pz(i)))
 const index=(x,z)=>Math.floor((x-x0)/s)+cols*Math.floor((z-z0)/s)
 assert(walk(index(...H.entries[0])),'the south door is not walkable')
 const q=[index(...H.entries[0])],seen=new Uint8Array(cells);seen[q[0]]=1
 for(let h=0;h<q.length;h++){const x=px(q[h]),z=pz(q[h])
  for(const[dx,dz] of [[s,0],[-s,0],[0,s],[0,-s]]){const j=index(x+dx,z+dz)
   if(j>=0&&j<cells&&!seen[j]&&walk(j)){seen[j]=1;q.push(j)}}}
 for(const [x,z] of [[20,-18.3],[38,-11]])for(const dx of [-1,-.5,0,.5,1])
  assert(seen[index(x+dx,z)],'blocked shortcut at '+[x,z])
 // Exercise both approaches without allowing the search to backtrack
 // through Tide Hall, and keep both sides of the high walk traversable.
 for(const flank of [false,true]){
  const start=index(42,-9.5),path=[start],visited=new Set(path)
  for(const i of path)for(const j of [i+1,i-1,i+cols,i-cols]){
   const x=px(j),z=pz(j)
   if(x<38||z< -10||z>4||visited.has(j)||!walk(j))continue
   if(flank?H.floorY(x,z)>H.floodLevel:x>49||x<40)continue
   if(Math.abs(H.floorY(x,z)-H.floorY(px(i),pz(i)))>.33)continue
   visited.add(j);path.push(j)
  }
  assert(visited.has(index(48,3.5)),'Blocked bell stair '+(flank?'flank':'crossing'))
  if(!flank)assert(visited.has(index(44.5,-3)),'No supply overlook')
 }
 for(const p of H.spawns)assert(seen[index(...p)],'spawn cut off at '+p)
 for(const p of H.spots)assert(walk(index(...p))&&seen[index(...p)],'trap site unusable at '+p)
 for(const room of H.graves)for(const m of room)assert(walk(index(m.x,m.z))&&seen[index(m.x,m.z)],'grave cut off at '+[m.x,m.z])
 for(const route of H.patrols)for(const p of route)assert(seen[index(p.x,p.z)],'patrol stop unreachable at '+[p.x,p.z])
 assert.equal(new Set(q.map(i=>H.sector(px(i),pz(i)))).size,H.names.length,'a room is cut off')
 assert(q.length>2500,'the vault is far too small: '+q.length)
 assert.equal(H.entries.length,H.entryNames.length)
 for(const [i,p] of H.entries.entries()){
  assert(seen[index(...p)],H.entryNames[i]+' is not walkable')
  const yaw=H.entryYaw[i]
  assert(walk(index(p[0]-Math.sin(yaw)*2,p[1]-Math.cos(yaw)*2)),H.entryNames[i]+' faces a wall')
 }
 assert.equal(H.sector(...H.entries[H.greatAisle]),1)
 const L=await import('./docs/layout.js')
 assert(L.useBuilding('abbessberg'))
 const gallery=new T.Scene()
 const built=cathedral(gallery)
 // Cross the entire wood without stepping back indoors, including the
 // dry supplies and both firing angles around each stone.
 const woodPath=[index(-2.2,-2.75)],bank=new Set(woodPath)
 for(const i of woodPath)for(const j of [i-1,i+1,i-cols,i+cols]){
  if(bank.has(j)||!H.inWood(px(j),pz(j))||!walk(j))continue
  if(Math.abs(H.floorY(px(i),pz(i))-H.floorY(px(j),pz(j)))>.33)continue
  bank.add(j);woodPath.push(j)
 }
 for(const [x,z] of [[1.25,-8.4],[-21.6,-12.7],[-11.5,-12.7],...H.blinds.flatMap(([x,z])=>[-1.83,0,1.83].map(d=>[x-1.05,z+d]))])
  assert(bank.has(index(x,z)),'Thornwood path blocked at '+[x,z])
 const {cultists}=await import('./docs/cultists.js')
 const hero=new T.Vector3(5,1.65,-8.4),sight=new T.Ray(),at=new T.Vector3(),boxes=built.colliders.map(solidBox)
 const visible=(a,b)=>{
  sight.origin.copy(a);sight.direction.subVectors(b,a).normalize()
  return !boxes.some(c=>hitSolid(sight,c,at)&&at.distanceTo(a)<a.distanceTo(b)-.025)
 }
 let hits=0,guestHits=0,trails=0,partner
 const squad=replica=>cultists({scene:new T.Scene(),hero,ally:()=>partner,visible,colliders:built.colliders,
  open:(x,z,r)=>!solids.some(c=>hit(c,x,z,r)),sound(){},burst(){},fx:{trail(){trails++},smoke(){}},
  damage(){hits++},hurtAlly(){guestHits++},replica})
 const guards=squad(false),copy=squad(true),lead=guards.members[0]
 const run=t=>{for(let k=0;k<Math.round(60*t);k++)guards.tick(1/60)}
 guards.reset(1);copy.reset(1);run(6)
 assert.equal(trails,0,'Cultists fired indoors')
 // The close mesh and the distance mesh share the same sight and arm
 // pivots. Switching detail must never move the muzzle or the hit zones.
 const countDetail=()=>{
  let n=0
  lead.g.traverseVisible(o=>{
   if(!o.isMesh)return
   const {index,drawRange}=o.geometry
   n+=Math.min(index.count,drawRange.count)/3
  })
  return n
 }
 const fabrics=[],surfaces=new Set()
 lead.g.traverse(o=>{
  if(o.isSkinnedMesh)fabrics.push(o)
  const path=o.material?.map?.userData?.path
  if(path)surfaces.add(path.split('/').pop())
 })
 for(const name of ['votive','vestry'])assert(surfaces.has('hunter-'+name+'.webp'))
 assert(fabrics.length>0)
 for(const o of fabrics){
  const {skinWeight,skinIndex}=o.geometry.attributes
  assert.equal(o.skeleton.bones.length,4)
  for(let i=0;i<skinWeight.count;i++){
   const weight=new T.Vector4().fromBufferAttribute(skinWeight,i)
   assert(Math.abs(weight.x+weight.y+weight.z+weight.w-1)<1e-5)
   assert(skinIndex.getW(i)<o.skeleton.bones.length)
  }
 }
 const distant=countDetail(),bore=lead.muzzle.getWorldPosition(new T.Vector3())
 hero.set(-5,2.33,-10.5)
 guards.tick(0)
 const close=countDetail()
 assert(close>2*distant&&distant>0&&close<90000,'Unexpected rifleman detail budget')
 assert(lead.muzzle.getWorldPosition(at).distanceTo(bore)<.0001,'Detail switch moved the barrel')
 console.log('Thornwood rifleman triangles',{close,distant})
 const eye=()=>new T.Vector3(lead.x,2.12,lead.g.position.z)
 assert(!visible(eye(),hero),'Lead guard starts exposed')
 run(.63)
 assert(Math.abs(fabrics[0].skeleton.bones[3].rotation.z)>.01,'Robe train stayed rigid on the strafe')
 run(.87)
 assert(visible(eye(),hero)&&!hits&&lead.muzzle.material.opacity>.5,'No clear warning')
 run(.7)
 assert.equal(hits,1,'Stationary hunter was not hit')
 const packet=guards.snapshot()
 const first=trails
 copy.mirror(packet);copy.mirror(packet);copy.tick(.02)
 assert.equal(trails,first*2,'Lost or doubled a mirrored shot')
 assert.equal(hits,1,'Replica applied damage twice')
 run(.7)
 assert(!visible(eye(),hero),'Lead guard failed to duck behind cover')
 guards.reset(1);hits=0;run(1.8)
 hero.z+=1.5;run(.4)
 assert(lead.shots===1&&!hits,'Dodging a locked shot failed')
 guards.reset(1);hero.z=-10.5;run(1.8)
 hero.set(5,1.65,-8.4);run(1)
 assert.equal(hits,0,'Hit a retreating hunter indoors')
 partner={x:-5,z:-10.5,hp:100}
 guards.reset(1);run(2.2)
 assert(guestHits===1&&!hits,'Guest is not independently targetable')
 partner=null
 assert(lead.hit(60)&&!lead.hp)
 copy.mirror(guards.snapshot())
 assert.equal(copy.members[0].hp,0)
 console.log('Thornwood loop, cover, firing, dodge, retreat and co-op replication passed')
 // Run a sustained exchange. A runner cannot shoot en route, cross a
 // tree, or leave the bank. A new shot must come from a changed angle.
 hero.set(-5,2.33,-10.5)
 guards.reset(1);copy.reset(1)
 let moved=false,crossfire=false,lastShot=null
 for(let frame=0;frame<540;frame++){
  const before=guards.members.map(e=>e.shots)
  guards.tick(1/30);copy.mirror(guards.snapshot());copy.tick(1/30)
  assert(guards.members.filter(e=>e.mode===4).length<=1)
  for(const [i,e] of guards.members.entries()){
   const p=e.g.position
   assert(H.inWood(p.x,p.z)&&!solids.some(c=>hit(c,p.x,p.z)),'Blocked flank at '+[p.x,p.z])
   assert(copy.members[i].g.position.distanceTo(p)<.14)
   if(e.mode===4){
    assert.equal(e.shots,before[i])
    if(Math.abs(p.x-e.x)>1)moved=true
   }
   if(e===lead&&e.shots!==before[i]){
    const angle=Math.atan2(p.x-hero.x,p.z-hero.z)
    if(lastShot!=null&&Math.cos(angle-lastShot)<.66)crossfire=true
    lastShot=angle
   }
  }
 }
 assert(moved&&crossfire,'Thornwood rifles held the original firing lane')
 guards.reset(1)
 assert(guards.members.every(e=>e.g.position.x===e.x&&e.g.position.z===e.z&&!e.path))
 console.log('Thornwood cover changes, crossfire, replicated movement and reset passed')
 // A navigable grid can still conceal a window across an opening.
 // Trace the rendered stonework and fixtures from ankle to head height.
 const meshes=[],ray=new T.Raycaster()
 gallery.updateMatrixWorld(true)
 gallery.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o)})
 for(const {x,z,across,width} of H.portals){
  const axis=new T.Vector3(+!across,0,+across)
  ray.far=1.8
  for(let u=-width/2+.28;u<width/2-.24;u+=.24)for(const h of [.35,1,1.7,2.15]){
   const center=new T.Vector3(x+(across?u:0),h,z+(across?0:u))
   ray.set(center.addScaledVector(axis,-.9),axis)
   const hit=ray.intersectObjects(meshes,false)[0]
   assert(!hit,'Blocked vault passage at '+[x,z]+': '+hit?.point.toArray())
  }
 }
 for(const {x,z,w,d,n,run,rise} of H.terraces){
  assert(H.floorY(x,z)>.85&&H.heightAboveFloor({x,y:n*rise,z})===0)
  assert(seen[index(x,z)],'High walk is unreachable at '+[x,z])
  for(let k=0;k<n;k++){
   const h=(k+1)*rise
   for(const [a,b] of [[x-w+run*(k+.5),z],[x,z-d+run*(k+.5)]]){
    assert(Math.abs(H.floorY(a,b)-h)<.001,'Wrong tread height at '+[a,b])
   }
  }
 }

 assert(built.colliders.length===H.walls.length+H.cover.length,'props missing from the collider list')
 assert.equal(built.configureRoutes(),false)
 assert.equal(built.weather(),0,'rain indoors')
 let drawn=0
 gallery.traverse(o=>{if(o.isMesh)drawn++})
 assert(drawn>60,'nothing was drawn: '+drawn)
 const [x,z]=H.spawns[2],lit=new T.Vector3(x,1.6,z)
 const dark=built.animate(1.5,false,.016,lit,[])
 assert(dark>0&&dark<1&&Number.isFinite(built.firelight.warm)&&built.firelight.warm>0,'torchlight never reached the shaders')
 const atlas=new Set()
 gallery.traverse(o=>{if(o.material&&o.material.map)atlas.add(o.material.map)})
 assert(atlas.size>=3,'the vault renders with fewer than three atlas textures: '+atlas.size)
 assert(gallery.userData.lightField,'the vault shipped without a baked light field: the aerial sampler would run unbound')
 const {data,width}=gallery.userData.lightField.image
 for(const [i,[l,t,r,b]] of H.floors.entries()){
  const u=Math.floor(((l+r)/2+38)*4),v=Math.floor(((t+b)/2+40)*4)
  assert(data[4*(v*width+u)]>0,(H.names[i]||"Bell stair")+' lost its ambient light')
 }
 assert(built.lamps.some(l=>l.intensity>0&&l.color.r>l.color.b),'no warm lamp reached the tide hall')
 assert(built.lamps.some(l=>l.intensity>0&&l.color.b>l.color.r),'no window light reached the tide hall')
 assert(L.useBuilding('vesper'))
 console.log('Abbessberg vault geometry passed: nine connected areas, '+H.spots.length+' trap sites, '+H.graves.flat().length+' graves and seven patrol beats all reachable.')
}

// A rifle post can sit several storeys above the same coordinates in
// Abbessberg. Check actual boots and hit boxes on both sides of the wire.
{
 const D=await import('./docs/descent.js'),L=await import('./docs/layout.js')
 const {cultists}=await import('./docs/cultists.js')
 for(const seed of [1,2,3,5]){
  L.useBuilding('descent',seed)
  const hero=new T.Vector3(),colliders=[...D.obstacles(),...D.curbs,...D.terrain]
  const open=(x,z,r)=>!colliders.some(c=>!c.base&&Math.abs(c.x-x)<c.w+r&&Math.abs(c.z-z)<c.d+r)
  const boxes=colliders.map(solidBox),line=new T.Ray(),at=new T.Vector3()
  const visible=(a,b)=>{
   line.origin.copy(a);line.direction.subVectors(b,a).normalize()
   return !boxes.some(c=>hitSolid(line,c,at)&&at.distanceTo(a)<a.distanceTo(b)-.025)
  }
  const squad=replica=>cultists({scene:new T.Scene(),sites:D.rifleSites,colliders,hero,replica,
   open,visible,ally:()=>null,sound(){},burst(){},damage(){},fx:{trail(){},smoke(){}}})
  const host=squad(false),guest=squad(true)
  host.reset(1);guest.reset(1)
  for(const room of D.rooms.filter(r=>r.rifles)){
   hero.set(room.x,room.y+1.65,room.z+4.8)
   let flank=false
   host.enter(room.i);guest.mirror(host.snapshot())
   for(let frame=0;frame<510;frame++){
    for(const team of [host,guest])for(const e of team.members)if(e.room===room.i){
     const {x,y,z}=e.g.position,ground=D.floorY(x,z)
     assert.equal(D.sector(x,z),room.i)
     if(team===guest&&Math.abs(x-e.x)>1&&e.mode===4)flank=true
     assert.equal(y,ground,'Buried rifleman at '+[seed,x,z])
     assert(e.g.visible&&open(x,z,.29),'Rifleman crossed the stair rail')
     const boot=s=>e.g.getObjectByName('Boot '+s).getWorldPosition(new T.Vector3()).y
     assert(Math.abs(Math.min(boot(-1),boot(1))-ground)<.001)
     if(!frame){
      const ray=new T.Ray(new T.Vector3(x,ground+1,z-1),new T.Vector3(0,0,1))
      assert.equal(team.trace(ray,2)?.target,e)
     }
    }
    host.tick(1/30);guest.mirror(host.snapshot());guest.tick(1/30)
   }
   assert(flank,'No replicated flank in '+[seed,room.label])
   for(const e of host.members)if(e.room===room.i)assert(e.shots>0,'No rifle fire in '+[seed,room.label])
  }
 }
 L.useBuilding('vesper')
 console.log('Descent rifle posts, boots, strafing lanes, hit boxes and guest replication passed')
}

// Blackthorn has three routes beneath the hill. Leave one stair open at a time
// and make sure a hunter on the other side can still finish and extract.
{
 const H=await import('./docs/graveyard.js'),L=await import('./docs/layout.js')
 const {rites}=await import('./docs/contracts.js')
 assert(L.useBuilding(H.id))
 const world=new T.Scene(),built=cathedral(world)
 const [x0,z0,x1,z1]=H.extent,w=2*(x1-x0),n=w*2*(z1-z0)
 const index=(x,z)=>Math.floor((x-x0)*2)+w*Math.floor((z-z0)*2)
 const px=i=>x0+.25+i%w*.5,pz=i=>z0+.25+Math.floor(i/w)*.5
 const open=(x,z)=>H.inside(x,z)&&!built.colliders.some(c=>!c.base&&Math.abs(x-c.x)<c.w+.34&&Math.abs(z-c.z)<c.d+.34)
 const walk=Uint8Array.from({length:n},(_,i)=>+open(px(i),pz(i)))
 const points=[...H.entries,...H.spots,...H.spawns,
  ...[...H.graves.flat(),...H.patrols.flat(),...Object.values(rites).filter(r=>r.building===H.id)].map(p=>[p.x,p.z]),
  ...hunts.flatMap(({buildings:b})=>[b.graveyard.boss,b.graveyard.exit])]
 for(const x of H.stairs){
  for(let z=-7;z>=-17;z-=.25)assert(open(x,z)&&H.floorY(x,z)===(z+7)/2)
  const queue=[index(...H.entries[1])],seen=new Set(queue)
  for(const i of queue)for(const j of [i-1,i+1,i-w,i+w]){
   if(!walk[j]||seen.has(j)||pz(j)< -11&&pz(j)> -13&&H.stairs.some(a=>a!==x&&Math.abs(px(j)-a)<3))continue
   seen.add(j);queue.push(j)
  }
  for(const p of points)if(p[1]<=-17||p[1]>=-7)assert(open(...p)&&seen.has(index(...p)),'unreachable site '+p+' via stair '+x)
 }
 for(const [i,[l,t,r,b]] of H.floors.slice(0,H.names.length).entries()){
  const x=(l+r)/2,z=(t+b)/2
  assert.equal(H.sector(x,z),i)
  const eye=new T.Vector3(x,H.floorY(x,z)+1.65,z)
  assert(Number.isFinite(built.animate(2,false,.016,eye)))
  assert(built.lamps.some(l=>l.intensity>0))
 }
 L.useBuilding('vesper')
 console.log('Blackthorn paths passed via each of the three stairs alone, including all objectives and escapes.')
}

// Walk the new routes in both directions using real stride and collision
// footprints, then check their portals against the visible mesh.
const L=await import('./docs/layout.js')
const {movement}=await import('./docs/movement.js')
const {patrol,resetPatrol}=await import('./docs/patrol.js')
for(const name of ['vesper','graveyard','abbessberg']){
 L.useBuilding(name)
 const scene=new T.Scene()
 scene.fog=new T.FogExp2(0x000000,.03)
 const {colliders,configureRoutes,animate}=cathedral(scene)
 configureRoutes(22)
 const open=(x,z,r)=>L.inside(x,z)&&!colliders.some(c=>!c.base&&Math.abs(x-c.x)<c.w+r&&Math.abs(z-c.z)<c.d+r)
 const moveBy=(p,x,z,r)=>{if(open(p.x+x,p.z,r))p.x+=x;if(open(p.x,p.z+z,r))p.z+=z}
 const hero=new T.Vector3()
 const stride=movement({hero,moveBy,gear:{},horde:{hear(){},stride(){return 1}},hunters:{hear(){}},sound(){}})
 const routes=name==='vesper'?
 [[[31.7,-24],[31.7,-31.3],[38,-31.3],[40.87,-31.46],[41,-32.7],[46.45,-32.7],[46.45,-27.69],[58,-27.69]],
 [[31.7,-31.3],[36,-31.3],[41.02,-29.18],[41.02,-26.35],[46,-26.35],[49.7,-26.35],[49.7,-18]]]:
 name==='abbessberg'?
 [[[42,-10],[42,-5],[44.8,-4.65],[45.25,-3],[48,.5],[48,5]],
  [[42,-10],[42,-7.17],[50.14,-7.17],[50.14,.9],[48,.9],[48,5]]]:
 [[[1,2],[1,-18.6],[3.1,-19.8],[3.1,-25],[1,-26]]]
 for(const points of routes){
  for(const path of [points,points.slice().reverse()]){
   const [x,z]=path[0]
   hero.set(x,1.65+L.floorY(x,z),z)
   stride.reset()
   for(const [a,b] of path.slice(1)){
    const target=new T.Vector3(a,L.floorY(a,b)+1.65,b)
    for(let i=0;i<480&&Math.hypot(hero.x-a,hero.z-b)>.075;i++){
     const yaw=Math.atan2(hero.x-a,hero.z-b)
     stride.tick(1/60,0,-1,yaw,false,false,false)
     assert(Math.abs(hero.y-1.65-L.floorY(hero.x,hero.z))<.15)
    }
    assert(hero.distanceTo(target)<.15,name+' blocked on approach to '+[a,b]+' at '+hero.toArray())
   }
  }
 }
 if(name==='abbessberg')continue // Both doorways were ray tested above.
 const id=3,e={g:new T.Group(),id,side:1,anim:0}
 const [x,z]=L.spawns[id]
 e.g.position.set(x,L.floorY(x,z),z)
 resetPatrol(e)
 let turns=0
 let last=0
 for(let i=0;i<11000&&!e.lap;i++){
  e.anim+=1/60
  patrol(e,1/60,(p,goal,step)=>{
   const dx=goal.x-p.x,dz=goal.z-p.z,k=step/Math.hypot(dx,dz)
   moveBy(p,dx*k,dz*k,.28)
  },{unsafe(){return false}})
  if(e.patrol!==last){
   let at=e.g.position,u=L.patrols[id][last]
   if(Math.hypot(at.x-u.x,at.z-u.z)>.56)turns++
   last=e.patrol
  }
 }
 assert.equal(turns,0,name+' patrol skipped a turn')
 assert(e.lap)
 const openings=name==='vesper'?[[34,-31.36,1,0],[49.68,-24,0,1],[55,-27.72,1,0]]:[[1,-7,0,1],[1,-17,0,1]]
 for(const [x,z,u,v] of openings){
  animate(1,false,.016,hero.set(x,L.floorY(x,z)+1.65,z))
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(m=>{if(m.isMesh&&!m.material.transparent)meshes.push(m)})
  for(const side of [-.69,0,.69])for(const y of [.89,1.65,2.04]){
   const ray=new T.Raycaster(new T.Vector3(x-u*.7+v*side,L.floorY(x,z)+y,z-v*.7+u*side),new T.Vector3(u,0,v),0,1.4)
   assert(!ray.intersectObjects(meshes,false).length,'obstruction '+[x,z,side,y])
  }
 }
 console.log(name,'rendered clearance OK')
}
L.useBuilding('vesper')
