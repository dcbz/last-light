import {depth} from './descent-depth.js'
import {lightPath as beam,inLight as exposed} from './vesper.js'
import {relics} from './descent-relics.js'
// Pure floor plan. Only this generator consumes the layout stream, so a
// different framerate, loadout or quality setting cannot change a doorway.
export const name='The Descent',id='descent',playable=true
export const entries=[[0,30]],entryNames=['Pilgrim’s threshold'],spots=[]
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[],sconces=[],portals=[],relic=[0,24]
export const extent=[-10,-34,58,34],navclip=-1e9
export const annex=()=>null,heightAboveFloor=p=>p.y-floorY(p.x,p.z)
// A single flight per edge. The high side has a level landing under the
// arch. The low side uses a continuous grade for camera and foot motion.
export const steps=5,rise=.18,tread=.34,lift=steps*rise,run=(steps+.5)*tread
export const landings=[0,-.14,-.28,lift,lift-.14,lift-.28]
export const stairs=[],curbs=[]
// Rendering uses room-local dimensions. Projectile and sight tests need
// the absolute bottom and top of each obstacle.
export const obstacles=()=>cover.map(c=>({...c,low:rooms[c.i].y,h:c.h+rooms[c.i].y}))
// Project cover into the inward-facing window frame. Stop short of the
// opposite doorway even if there is an unobstructed shot across the hall.
export function lightPath(y,z,colliders,x){
 const r=rooms[sector(x,z)],{dx,dz}=r.sun
 const local=[]
 for(const c of colliders){
  if(c.i!==r.i)continue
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
 if(!r.y&&Math.max(Math.abs(u),Math.abs(v))>=8-run){
  for(const d of r.flights){
   const along=(x-d.x)*d.dx+(z-d.z)*d.dz
   if(along>=0&&along<=run&&Math.abs(d.across?u:v)<=2)return Math.min(lift,(run-along)*rise/tread)
  }
 }
 return r.y-(r.type===15?depth(u,v):0)
}
export function altarSite(r,k){
 return [r.x+(k-1)*2.85,r.z+(r.type===14?-3.15:r.type===13?1.8:k===1?-.8:.55)]
}
export const inside=(x,z)=>x>=-8&&x<=56&&z>=-32&&z<=32
export const sector=(x,z)=>Math.max(0,Math.min(3,Math.floor((x+8)/16)))+4*Math.max(0,Math.min(3,Math.floor((z+32)/16)))
export const inTorchlight=(x,z)=>Math.hypot(x-rooms[sector(x,z)].x,z-rooms[sector(x,z)].z)<5
export const start=12,throne=3
export const rooms=[],walls=[],cover=[],floors=[],names=[],spawns=[],graves=[],patrols=[],doors=[]
export let seed,hidden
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
 ['Salt Sepulchre','seal',[tomb(-3.6,-3.6),tomb(3.6,3.6),tomb(-3.6,3.6),tomb(3.6,-3.6)]],
 ['Veil of Bells','seal',[col(-4,0),col(4,0),[-3,4,2,.5,1],[3,-4,2,.5,1]]],
 ['Tithe Exchange','shop',[[-4.28,0,.75,3,1.25],[4.28,0,.75,3,1.25],[0,-4.25,2.3,.51,1.04]]],
 ['Chapel of Wax','gift',[[0,-4,2.6,.64,1.18],col(-5,4),col(5,4)]],
 ['Star Well','gift',quartet(5.7)],
 ['Red Choir','pack',[[-3,-2,2,.45,1],[3,-2,2,.45,1],[-3,2,2,.45,1],[3,2,2,.45,1]]],
 ['The Archive','pack',[[-4,-2,.58,3,3.8],[4,2,.58,3,3.8],[-2,4,1.25,.65,1.12]]],
 ['Thornwood Pines','pack',[...quartet(3.6),col(0,0)]],
 ['Blackthorn Graves','pack',[tomb(-3.7,-2.9),tomb(3.7,2.9),tomb(2.4,-4.36),tomb(-2.4,4.36)]],
 ['The Henge','pack',[[-3.6,-3,.7,.55,4],[3.6,3,.75,.53,3.6],[3.6,-3,.63,.5,3],[-3.6,3,.68,.55,3.9],[0,0,1.16,1.16,1.1]]],
 ['Black Forge','pack',[[0,0,1.65,1.65,3.6],[-5,-4,.8,1.4,1],[5,4,.8,1.4,1]]],
 ['Drowned Cloister','pack',[col(-4,3),col(4,-3),col(-4,-3),col(4,3),[-2,0,.46,2,1],[2,0,.46,2,1]]]
]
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
 hidden=random()<.5?0:15
 for(let i=0;i<16;i++){
  const x=i%4*16,z=Math.floor(i/4)*16-24
  // The grid is bipartite, including the two loop connections.
  const y=(i%4+Math.floor(i/4))%2?0:lift
  rooms.push({i,x,y,z,links:[],flights:[],distance:Infinity})
  floors.push([x-8,z-8,x+8,z+8])
 }
 const connect=(i,j)=>{
  const a=rooms[i],b=rooms[j]
  a.links.push(j);b.links.push(i)
  doors.push({i,j,x:(a.x+b.x)/2,z:(a.z+b.z)/2,across:a.x===b.x})
 }
 // Grow the spanning tree from both exits. Neither locked leaf can
 // separate any ordinary room from the start. Add two return routes.
 const reached=new Set([start,8,13]),edges=[]
 connect(start,8);connect(start,13)
 for(const {i} of rooms)for(const j of [i+1,i+4]){
  if(j>=16||j===i+1&&i%4===3||[i,j].some(k=>[start,throne,hidden].includes(k)))continue
  edges.push([i,j])
 }
 shuffle(edges)
 while(reached.size<14){
  const at=edges.findIndex(([i,j])=>reached.has(i)!==reached.has(j))
  const [i,j]=edges.splice(at,1)[0]
  connect(i,j);reached.add(i);reached.add(j)
 }
 for(const [i,j] of edges.slice(0,2))connect(i,j)
 connect(random()<.5?2:7,throne)
 connect(hidden?(random()<.5?11:14):(random()<.5?1:4),hidden)
 const queue=[start]
 rooms[start].distance=0
 for(const i of queue)for(const j of rooms[i].links)if(!Number.isFinite(rooms[j].distance)){
  rooms[j].distance=rooms[i].distance+1;queue.push(j)
 }
 const pool=shuffle(queue.filter(i=>![start,throne,hidden].includes(i))).sort((a,b)=>rooms[a].distance-rooms[b].distance)
 const take=i=>pool.splice(i,1)[0]
 const order=[start,throne,hidden,...shuffle([take(2),take(5),take(9)]),take(4),take(0),take(6),...shuffle(pool)]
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
 let slot=0
 for(const [type,[label,kind,props]] of plans.entries()){
  const i=order[type],r=rooms[i],{x,z}=r
  const outside=type>=11&&type<=13
  const encounter=kind==='pack'?(type===11?patrol:packs.pop()):kind==='seal'?{guards:[type-3],thralls:3+Math.floor(random()*4)}:kind==='boss'?{guards:[7]}:{}
  const {guards=[],thralls=0,brood=0,rifles=0}=encounter
  Object.assign(r,{type,label,kind,outside,guards,guard:guards[0]??-1,thralls,brood,rifles,slot})
  r.trial=type===12?'vigil':type===13?'sigils':type===trial?'tithe':null
  r.task=r.trial||tasks[type]
  slot+=brood
  names[i]=label
  for(const [k,guard] of guards.entries()){
   const sign=k?-1:1
   spawns[guard]=[x,z+sign*2.6]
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
  for(const [u,v,w,d,h] of props)cover.push({kind:type===11?'tree':h===8?'pier':'tomb',i,x:x+u,z:z+v,w,d,h})
  if(outside)for(const u of [-6.91,6.91])for(const v of [-6.9,6.9])
   cover.push({kind:'tree',i,x:x+u,z:z+v,w:.44,d:.44,h:9})
  if(kind==='shop')cover.push({kind:'merchant',i,x:x-1.38,z:z-5.35,w:.5,d:.41,h:1.8})
  if(r.trial||['entry','gift','secret','shop','seal'].includes(kind)){
   // Give the first altar three distinct play styles. Later draws can
   // reinforce any of them, including duplicates from earlier altars.
   if(kind==='entry'){
    const draw=(first,n)=>first+Math.floor(random()*n)
    r.choices=[draw(0,10),draw(10,15),draw(25,relics.length-25)]
   }else r.choices=shuffle(Array.from({length:relics.length},(_,j)=>j)).slice(0,3)
  }
 }
 for(const d of doors){
  const low=rooms[rooms[d.i].y?d.j:d.i]
  const dx=(low.x-d.x)/8,dz=(low.z-d.z)/8
  Object.assign(d,{dx,dz})
  low.flights.push(d)
  for(let k=0;k<steps;k++){
   const offset=(k+.5)*tread
   stairs.push({dx,dz,x:d.x+dx*offset,z:d.z+dz*offset,w:dx?tread/2:2,d:dz?tread/2:2,h:(steps-k)*rise})
  }
  for(const s of [-1,1]){
   const x=d.x+dx*run/2+dz*s*1.96,z=d.z+dz*run/2+dx*s*1.96
   curbs.push({kind:'stringer',x,z,w:dx?run/2:.12,d:dz?run/2:.12,h:lift+.16})
  }
 }
 // Only exterior masonry can be breached. At most ten of the twelve
 // perimeter bays can be non-combat, open-air or flooded rooms.
 const solids=obstacles()
 const sites=shuffle(rooms.filter(r=>!r.outside&&r.type!==15&&['pack','seal'].includes(r.kind)&&
  (r.x===0||r.x===48||Math.abs(r.z)===24)))
 for(const r of sites.slice(0,2)){
  const dx=r.x===0?1:r.x===48?-1:0,dz=dx?0:r.z<0?1:-1
  r.sun={dx,dz,wall:dx?(dx>0?'west':'east'):(dz>0?'north':'south')}
  // Pick the clearest firing lane, favouring the centre on ties.
  let best=-1
  for(const s of [0,-1.5,1.5,-2.9,2.9]){
   const x=r.x-7.35*dx-s*dz,z=r.z-7.35*dz+s*dx
   const path=lightPath(r.y+1.94,z,solids,x)
   if(path.end>best){best=path.end;Object.assign(r.sun,{x,z})}
  }
 }
 for(const {i,x,z,links} of rooms){
  for(const [dx,dz] of [[1,0],[0,1],...(x===0?[[-1,0]]:[]),...(z===-24?[[0,-1]]:[])]){
   const gap=links.some(j=>rooms[j].x===x+16*dx&&rooms[j].z===z+16*dz)
   for(const s of gap?[-1,1]:[0]){
    const span=gap?3:8
    walls.push({kind:'wall',x:x+dx*8+dz*s*5,z:z+dz*8+dx*s*5,w:dx?.32:span,d:dz?.32:span,h:8+lift})
   }
  }
 }
}
generate(1)
