import {maze,directions,start,throne,hidden} from './descent-maze.js'
export {start,throne,hidden}
import {grade,landscape,terrainSolids} from './descent-terrain.js'
import {depth} from './descent-depth.js'
import {lightPath as beam,inLight as exposed} from './vesper.js'
import {dealHunters} from './descent-bestiary.js'
import {dealRelics} from './descent-relics.js'
// Pure floor plan. Only this generator consumes the layout stream, so a
// different framerate, loadout or quality setting cannot change a doorway.
export const name='The Descent',id='descent',playable=true
export const entries=[[0,30]],entryNames=['Pilgrim’s threshold'],spots=[]
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[],sconces=[],portals=[],relic=[0,24]
export const extent=[-10,-34,58,34],navclip=-1e9
export const annex=()=>null,heightAboveFloor=p=>p.y-floorY(p.x,p.z)
// Each level change is a full flight on the downhill side. The landing
// belongs to both rooms and the camera follows a continuous tread grade.
export const steps=8,rise=.18,tread=.29,lift=steps*rise,run=(steps+.5)*tread
export const landings=[],stairs=[],curbs=[],exit=[]
// Rendering uses room-local dimensions. Projectile and sight tests need
// the absolute bottom and top of each obstacle.
export const terrain=[]
export const obstacles=()=>cover.flatMap(c=>{
 const r=rooms[c.i],low=r.y
 if(c.kind!=='rail')return [{...c,low,h:low+c.h+(c.offset||0)}]
 // Stepped parapets stop a low shot but remain below the eye of a
 // hunter on the gallery. The movement mask uses the same footprint.
 const run=c.d*2/13
 return Array.from({length:13},(_,j)=>{
  const z=c.z+(j-6)*run
  return {...c,z,d:run/2,low,h:low+.72+grade(r,r.gallery,z-r.z)}
 })
})
// Project cover into the inward-facing window frame. Stop short of the
// opposite doorway even if there is an unobstructed shot across the hall.
export function lightPath(y,z,colliders,x){
 const r=rooms[sector(x,z)],{dx,dz}=r.sun
 const local=[]
 for(const c of colliders){
  if(c.i!==r.i||c.kind==='lintel')continue
  const a=c.x-x,b=c.z-z
  local.push({x:a*dx+b*dz,z:b*dx-a*dz,w:dx?c.w:c.d,d:dx?c.d:c.w,h:c.h-r.y})
 }
 return {...beam(y-r.y,0,local,0,12),x0:x,z0:z,dx,dz,ground:r.y}
}
export function inLight(a,p){
 const x=p.x-a.x0,z=p.z-a.z0
 return exposed(a,{x:x*a.dx+z*a.dz,y:p.y-a.ground,z:z*a.dx-x*a.dz})
}
export function floorY(x,z){
 const r=rooms[sector(x,z)]
 const u=x-r.x,v=z-r.z
 if(r.flights.length&&Math.max(Math.abs(u),Math.abs(v))>=8-run){
  for(const d of r.flights){
   const along=(x-d.x)*d.dx+(z-d.z)*d.dz
   if(along>=0&&along<=run&&Math.abs(d.across?u:v)<=2)return Math.min(d.y,r.y+(run-along)*rise/tread)
  }
 }
 return r.y+(r.type===15?-depth(u,v):grade(r,u,v))
}
export function altarSite(r,k){
 // Face the original three plinths across the aisle. The henge and
 // smelter have a solid centre, so use the opposite side of the cover.
 if(r.type===0&&k===1)return [r.x-1.17,r.z-1.46]
 if(r.type===0&&k===3)return [r.x+.6,r.z+2.55]
 if(r.type===13)return [r.x+(k===3?0:(k-1)*1.64),r.z+(k===3?-1.86:1.86)]
 if(r.type===2&&k===3)return [r.x,r.z+1.32]
 if(r.gallery&&k!==3)return [r.x+(k-1)*1.43,r.z+(k===1?-1.72:.85)]
 if(k===3)return [r.x,r.z+(r.type===14?3.15:2.55)]
 return [r.x+(k-1)*2.85,r.z+(r.type===14?-3.15:k===1?-.8:.55)]
}
// Index only occupied plots. Sector is also queried for off-map effects
// and exact wall seams, so fall back to the closest plot at a boundary.
const plots=new Map(),key=(x,z)=>x+z*16
function plot(x,z){
 if(x< -56||x>=56||z< -64||z>=32)return
 return plots.get(key(Math.floor((x+8)/16),Math.floor((z-16)/16)))
}
export const inside=(x,z)=>plot(x,z)!==undefined
export function sector(x,z){
 const i=plot(x,z)
 if(i!==undefined)return i
 let best=Infinity,room=start
 for(const r of rooms){
  const d=(x-r.x)**2+(z-r.z)**2
  if(d<best){room=r.i;best=d}
 }
 return room
}
export const inTorchlight=(x,z)=>Math.hypot(x-rooms[sector(x,z)].x,z-rooms[sector(x,z)].z)<5
export const rooms=[],walls=[],cover=[],floors=[],names=[],spawns=[],graves=[],patrols=[],doors=[]
export let seed
export const rifleSites=[]
export const bell=1,sluice=2,lantern=4,chalice=8,font=16,sigils=32|64|128
export const earned=(r,s)=>r.trial==='vigil'?s.vigil>=7:r.trial==='sigils'?(s.events&sigils)===sigils:
 r.trial==='tithe'?!!(s.events&chalice&&s.cleared>>r.i&1):true
export const seals=['cinder','salt','veil']
// Interior footprints in metres, leaving four continuous approaches.
// x,z,half-width,half-depth,height. A tall support carries the vault.
const col=(x,z)=>[x,z,.61,.61,8],tomb=(x,z)=>[x,z,.78,1.48,1.12]
const quartet=d=>[col(-d,d),col(d,-d),col(-d,-d),col(d,d)]
const plans=[
 ['Threshold','entry',quartet(5)],
 ['Crown of Ash','boss',quartet(4.8)],
 ['Blind Sacristy','secret',[tomb(-5,1),tomb(5,1)]],
 ['Cinder Kiln','seal',[col(-4,-4),col(4,4),[-4,3,.82,1.62,1],[4,-3,.82,1.62,1]]],
 ['Salt Sepulchre','seal',[[-3.6,-3.27,.78,1.11,1.12],[3.6,3.27,.78,1.11,1.12],tomb(-3.6,3.6),tomb(3.6,-3.6)]],
 ['Veil of Bells','seal',[col(-4,0),col(4,0),[-3,4,2,.5,1],[3,-4,2,.5,1]]],
 ['Tithe Exchange','shop',[[-4.28,3.32,.71,1.9,1.25],[4.28,-3.32,.71,1.9,1.25],[-2.92,-4.25,1.5,.51,1.04]]],
 ['Chapel of Wax','gift',[[0,-4,2.6,.64,1.18],col(-5,4),col(5,4)]],
 ['Star Well','gift',quartet(5.7)],
 ['Red Choir','pack',[[-3,-2,2,.45,1],[3,-2,2,.45,1],[-3,2,2,.45,1],[3,2,2,.45,1]]],
 ['The Archive','pack',[[-4,-3.7,.56,2.64,3.8],[4,3.7,.56,2.64,3.8],[-2,4,1.25,.65,1.12]]],
 ['Thornwood Pines','pack',[...quartet(3.6),col(0,0)]],
 ['Blackthorn Graves','pack',[tomb(-3.7,-2.9),tomb(3.7,2.9),tomb(2.4,-4.36),tomb(-2.4,4.36)]],
 ['The Henge','pack',[[-3.6,-3,.7,.55,4],[3.6,3,.75,.53,3.6],[3.6,-3,.63,.5,3],[-3.6,3,.68,.55,3.9],[0,0,1.16,1.16,1.1]]],
 ['Black Forge','pack',[[0,0,1.65,1.65,3.6],[-5,-4,.8,1.4,1],[5,4,.8,1.4,1]]],
 ['Drowned Cloister','pack',[col(-4,3),col(4,-3),col(-4,-3),col(4,3),[-2,0,.46,1.22,1],[2,0,.46,1.22,1]]]
]
// Alternate footprints keep the ritual sites and door landings fixed.
// Tall obstructions change firing lanes, low ones still permit a shot.
const variants={
 3:[col(-4,-4),col(4,4),[-3,3.55,1.92,.67,1.15],[3,-3.55,1.92,.67,1.15],col(-5.6,5.7)],
 4:[[-3.45,-3.25,.78,1.08,2.47],[3.45,3.25,.78,1.08,2.47],[-4,3.84,1.86,.69,1.08],[4,-3.84,1.86,.69,1.08]],
 5:[col(-4.7,-1.5),col(4.7,1.5),col(4.7,-4),col(-4.7,4),[-2.95,2.03,1.11,.45,1],[2.95,-2.03,1.11,.45,1]],
 9:[[-3.28,-2.45,1.58,.48,1.18],[3.55,-3.15,.48,1.9,1.18],[-3.55,3.15,.48,1.9,1.18],[3.28,2.45,1.58,.48,1.18]],
 10:[[-4.18,3.54,.57,2.43,4.35],[4.18,-3.54,.57,2.43,4.35],[-3.2,-2.14,1.5,.6,1.12],[3.2,2.14,1.5,.6,1.12]],
 11:[col(-3.5,-3.7),col(-3,4.4),col(3.7,-4.4),col(3.45,3.1),col(-.37,-.25),col(-1.45,-3.05)],
 12:[tomb(2.4,-4.36),tomb(-2.4,4.36),[-4.15,-2.75,1.48,.78,1.12],[4.15,2.75,1.48,.78,1.12]],
 14:[[0,0,1.65,1.65,3.6],[-3.52,3.94,1.65,.78,1.08],[3.52,-5.03,1.65,.78,1.08],col(-4.4,-4.7),col(4.4,4.7)]
}
export function generate(value){
 if(seed===value)return
 seed=value
 let n=value|0
 const random=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1)),v=a[i];a[i]=a[j];a[j]=v
  }
  return a
 }
 for(const a of [rooms,walls,cover,floors,names,spawns,graves,patrols,doors,rifleSites,stairs,curbs])a.length=0
 plots.clear()
 const {nodes,edges}=maze(random,shuffle)
 const end=nodes[throne].distance
 // Every third door opens onto a level gallery. The first and last
 // descent always change elevation, even on a shortcut route.
 const tiers=[0]
 for(let i=1;i<=end;i++)tiers.push(tiers[i-1]+Number(i%3!==0||i===end))
 landings.length=0
 for(const r of nodes){
  const {i,distance}=r
  plots.set(key(r.x,r.z),i)
  const x=r.x*16,z=24+r.z*16,tier=tiers[end]-tiers[Math.min(distance,end)],y=tier*lift
  rooms.push({...r,x,y,z,tier,flights:[]})
  floors.push([x-8,z-8,x+8,z+8])
  if(!landings.includes(y))landings.push(y,y-.14,y-.28)
 }
 extent.splice(0,4,Math.min(...rooms.map(r=>r.x))-10,Math.min(...rooms.map(r=>r.z))-10,
  Math.max(...rooms.map(r=>r.x))+10,Math.max(...rooms.map(r=>r.z))+10)
 for(const [i,j] of edges){
  const a=rooms[i],b=rooms[j]
  doors.push({i,j,x:(a.x+b.x)/2,y:Math.max(a.y,b.y),z:(a.z+b.z)/2,across:a.x===b.x})
 }
 const crown=rooms[throne],approach=rooms[crown.links[0]]
 crown.dx=(crown.x-approach.x)/16;crown.dz=(crown.z-approach.z)/16
 exit.splice(0,2,crown.x+6*crown.dx,crown.z+6*crown.dz)
 // Distribute the seals across distances, with one at the end of a
 // side branch. Put the shop and rewards off the entry landings.
 const pool=shuffle(rooms.filter(r=>![start,throne,hidden].includes(r.i))).sort((a,b)=>a.distance-b.distance)
 const take=i=>pool.splice(i,1)[0].i
 const branch=pool.findLastIndex(r=>r.links.length===1&&r.distance>2)
 const keys=shuffle([take(branch<0?11:branch),take(2),take(5)])
 const order=[start,throne,hidden,...keys,take(4),take(0),take(5),...shuffle(pool.map(r=>r.i))]
 // Shuffle encounters independently of architecture. Deal the whole deck
 // so a run always has a mix, even when both exterior routes are skipped.
 const vampires=shuffle([3,4,5,6])
 const packs=shuffle([
  {guards:vampires.slice(0,2),thralls:0},
  {guards:[vampires[2]],thralls:3+Math.floor(random()*4)},
  {guards:[vampires[3]],brood:2,thralls:0},
  {brood:3,thralls:Math.floor(random()*4)},
  {rifles:2,thralls:0},
  {rifles:1+Math.floor(random()*2),thralls:4+Math.floor(random()*3)},
  {thralls:10+Math.floor(random()*7)}
 ])
 // Reserve rifle cover in the forest, shuffle its escort and the other
 // ambush independently.
 const patrol=packs.splice(packs.findIndex(p=>p.rifles),1)[0]
 const [trial,drains,cage]=shuffle([9,10,14])
 const tasks={3:'pyres',4:'burial',5:'bells',7:'witchlight',8:'orrery',11:'spirit',15:'pumps',[drains]:'drains',[cage]:'rescue'}

 // Draw alternate contracts without perturbing the floor plan or loot.
 // Always keep the escort, pumps, bells and graveyard defense.
 if(seed%3===1)tasks[3]='tower'
 if(seed%5===1)tasks[4]='relic'
 if(seed%7===2)tasks[8]='font'
 if(seed%4===1)tasks[drains]=({9:'heart',10:'cache',14:'forge'})[drains]
 // Deal the alternate wings without consuming the combat or loot stream.
 // Keep the original rooms in rotation, including runs with both originals.
 if(seed%4===0||seed%4===1)tasks[4]='echo'
 if(seed%4===0||seed%4===3)tasks[8]='eclipse'
 let slot=0
 for(const [type,[label,kind,plan]] of plans.entries()){
  // Separate from the loot and encounter stream, including on a guest.
  const echo=tasks[type]==='echo',eclipse=tasks[type]==='eclipse'
  const props=echo?[[-4.1,-2.8,1.12,.54,3.85],[4.1,-2.8,1.12,.54,3.85],col(-5.95,1),col(5.95,1)]:
   eclipse?[col(-5.8,-3.3),col(5.8,3.3),col(3.3,-5.8),col(-3.3,5.8)]:
   variants[type]&&Math.imul(value^type*7919,0x9e3779b1)<0?variants[type]:plan
  const i=order[type],r=rooms[i],{x,z}=r
  const outside=type>=11&&type<=13
  const encounter=kind==='pack'?(type===11?patrol:packs.pop()):kind==='seal'?{guards:[type-3],thralls:3+Math.floor(random()*4)}:kind==='boss'?{guards:[7]}:{}
  const {guards=[],thralls=0,brood=0,rifles=0}=encounter
  Object.assign(r,{type,label,kind,outside,guards,guard:guards[0]??-1,thralls,brood,rifles,slot})
  r.trial=type===12?'vigil':type===13?'sigils':type===trial?'tithe':null
  r.task=r.trial||tasks[type]
  slot+=brood
  if(echo){
   r.label='Choir of Bones'
   const a=(seed>>>3)%3,b=(a+1+((seed>>>7)&1))%3,c=3-a-b
   r.notes=[a,b,c,(seed>>>11)&1?a:b]
  }
  if(eclipse){
   r.label='Eclipse Engine'
   r.suns=[1,2,4,8,3,6,9,12,5,10][(seed>>>3)%10]
  }
  names[i]=r.label
  for(const [k,guard] of guards.entries()){
   const sign=k?-1:1
   spawns[guard]=[x,guard===7?z:r.trial==='tithe'&&sign>0?z+4.64:z+sign*2.6]
   patrols[guard]=guard===7?[]:[{x:x+1,z:z+sign*3.25},{x:x-1,z:z+sign*3.25,action:'listen',fx:x,fz:z}]
  }
  if(rifles){
   const side=random()<.5?-1:1
   for(const sign of shuffle([-1,1]).slice(0,rifles)){
    const cz=z+side*sign*2.9
    rifleSites.push({x:x+sign*6.6,z:cz,yaw:-sign*Math.PI/2,room:i})
    cover.push({kind:'blind',i,x:x+sign*5.57,z:cz,w:.39,d:1.07,h:1.72})
   }
  }
  graves[i]=[[-6,-6],[6,6],[-6,6],[6,-6],[0,6],[0,-6],[-6,0],[6,0]].map(([u,v])=>({x:x+u,z:z+v}))
  landscape(r,cover,value)
  for(const [u,v,w,d,h] of props){
   if(r.gallery&&Math.abs(u-r.gallery)<w+1.38)continue
   cover.push({kind:type===11?'tree':h===8?'pier':'tomb',i,x:x+u,z:z+v,w,d,h})
  }
  if(outside)for(const u of [-6.91,6.91])for(const v of [-6.9,6.9])
   cover.push({kind:'tree',i,x:x+u,z:z+v,w:.44,d:.44,h:9})
  if(kind==='shop')cover.push({kind:'merchant',i,x:x-1.38,z:z-5.35,w:.5,d:.41,h:1.8})
 }
 for(const d of doors){
  if(rooms[d.i].tier===rooms[d.j].tier)continue
  const low=rooms[rooms[d.i].tier<rooms[d.j].tier?d.i:d.j]
  const dx=(low.x-d.x)/8,dz=(low.z-d.z)/8
  Object.assign(d,{dx,dz,low:low.y})
  low.flights.push(d)
  for(let k=0;k<steps;k++){
   const offset=(k+.5)*tread
   stairs.push({dx,dz,x:d.x+dx*offset,z:d.z+dz*offset,w:dx?tread/2:2,d:dz?tread/2:2,low:low.y,h:d.y-k*rise})
  }
  for(const s of [-1,1]){
   const x=d.x+dx*run/2+dz*s*1.96,z=d.z+dz*run/2+dx*s*1.96
   curbs.push({kind:'stringer',x,z,w:dx?run/2:.12,d:dz?run/2:.12,low:low.y,h:d.y+.16})
  }
 }
 // Bury the foot of each prop in its terrace. Use the highest corner
 // for low cover so the upper landing never swallows a grave or a pew.
 for(const c of cover){
  if(c.h>=8||c.kind==='rail'||c.kind==='tree')continue
  const r=rooms[c.i],u=c.x-r.x,v=c.z-r.z
  let y=grade(r,u,v)
  for(const a of [-c.w,0,c.w])for(const b of [-c.d,0,c.d])y=Math.max(y,grade(r,u+a,v+b))
  c.offset=y
 }
 terrain.length=0;terrain.push(...terrainSolids(rooms))
 const solids=[...obstacles(),...terrain]
 for(const r of rooms)r.exterior=directions.filter(([u,v])=>!inside(r.x+16*u,r.z+16*v))
 const sites=shuffle(rooms.filter(r=>!r.outside&&r.type!==15&&['pack','seal'].includes(r.kind)&&r.exterior.length))
 for(const r of sites.slice(0,2)){
  const [u,v]=shuffle(r.exterior)[0],dx=-u,dz=-v
  r.sun={dx,dz,wall:dx?(dx>0?'west':'east'):(dz>0?'north':'south')}
  // Pick the clearest firing lane, favouring the centre on ties.
  let best=-1
  for(const s of [0,-1.5,1.5,-2.9,2.9]){
   const x=r.x-7.35*dx-s*dz,z=r.z-7.35*dz+s*dx
   const path=lightPath(r.y+1.94,z,solids,x)
   if(path.end>best){best=path.end;Object.assign(r.sun,{x,z})}
  }
 }
 for(const {i,x,y,z,links} of rooms){
  for(const [dx,dz] of directions){
   const j=plot(x+16*dx,z+16*dz),neighbor=rooms[j]
   if(neighbor&&j<i)continue
   const gap=links.includes(j),exterior=!neighbor
   const low=Math.min(y,neighbor?.y??y),h=Math.max(y,neighbor?.y??y)+8
   for(const s of gap?[-1,1]:[0]){
    const span=gap?3:8
    walls.push({kind:'wall',i,exterior,x:x+dx*8+dz*s*5,z:z+dz*8+dx*s*5,w:dx?.32:span,d:dz?.32:span,low,h})
   }
  }
 }
 // Loot consumes the seeded stream only after every layout decision.
 dealHunters(rooms,seed)
 dealRelics(rooms,shuffle)
}
generate(1)

// Four switches around the engine. Every strike changes the selected
// sun and its two neighbours, leaving the one across the room untouched.
export const eclipseMasks=[11,7,14,13]
export const suns=[[-3.84,-3.84],[3.84,-3.84],[3.84,3.84],[-3.84,3.84]]
export const chimes=[[-4.35,3.94],[0,-3.83],[4.35,3.94]]
