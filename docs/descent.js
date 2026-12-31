import {relics} from './descent-relics.js'
// Pure floor plan. Only this generator consumes the layout stream, so a
// different framerate, loadout or quality setting cannot change a doorway.
export const name='The Descent',id='descent',playable=true
export const entries=[[0,30]],entryNames=['Pilgrim’s threshold'],spots=[]
export const courtX=[],courtBays=[],cryptX=[],cryptZ=[],ossuaryX=[],ossuaryZ=[]
export const extensions=[],vaultPiers=[],boundaries=[],sconces=[],portals=[],relic=[0,24]
export const extent=[-10,-34,58,34],navclip=-1e9
export const annex=()=>null,inLight=()=>false,lightPath=()=>1,floorY=()=>0,heightAboveFloor=p=>p.y
export const inside=(x,z)=>x>=-8&&x<=56&&z>=-32&&z<=32
export const sector=(x,z)=>Math.max(0,Math.min(3,Math.floor((x+8)/16)))+4*Math.max(0,Math.min(3,Math.floor((z+32)/16)))
export const inTorchlight=(x,z)=>Math.hypot(x-rooms[sector(x,z)].x,z-rooms[sector(x,z)].z)<5
export const start=12,throne=3
export const rooms=[],walls=[],cover=[],floors=[],names=[],spawns=[],graves=[],patrols=[],doors=[]
export let seed,hidden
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
 ['Tithe Exchange','shop',[[-5,0,.75,3,1.25],[5,0,.75,3,1.25],[0,-4.25,2.3,.51,1.04]]],
 ['Chapel of Wax','gift',[[0,-4,2.6,.64,1.18],col(-5,4),col(5,4)]],
 ['Star Well','gift',quartet(5.7)],
 ['Red Choir','guard',[[-3,-2,2,.45,1],[3,-2,2,.45,1],[-3,2,2,.45,1],[3,2,2,.45,1]]],
 ['The Archive','guard',[[-4,-2,.58,3,3.8],[4,2,.58,3,3.8],[-2,4,1.25,.65,1.12]]],
 ['Silent Cloister','guard',[...quartet(3.6),col(0,0)]],
 ['The Ossuary','guard',[tomb(-4,0),tomb(4,0),tomb(0,-4),tomb(0,4.8)]],
 ['Broken Nave','pack',[col(-4,-3),col(4,4),[0,0,2.5,.66,1.1]]],
 ['Black Forge','pack',[[0,0,1.65,1.65,3.6],[-5,-4,.8,1.4,1],[5,4,.8,1.4,1]]],
 ['Hall of Chains','pack',[col(-4,3),col(4,-3),col(-4,-3),col(4,3),[-2,0,.46,2,1],[2,0,.46,2,1]]]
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
 for(const a of [rooms,walls,cover,floors,names,spawns,graves,patrols,doors])a.length=0
 hidden=random()<.5?0:15
 for(let i=0;i<16;i++){
  const x=i%4*16,z=Math.floor(i/4)*16-24
  rooms.push({i,x,z,links:[],distance:Infinity})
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
 for(const [type,[label,kind,props]] of plans.entries()){
  const i=order[type],r=rooms[i],{x,z}=r
  const guard=kind==='seal'?type-3:kind==='guard'?type-6:kind==='boss'?7:-1
  Object.assign(r,{type,label,kind,guard})
  names[i]=label
  if(guard>=0){
   spawns[guard]=[x,z+2.6]
   patrols[guard]=guard===7?[]:[{x:x+1,z:z+2.6},{x:x-1,z:z+2.6,action:'listen',fx:x,fz:z}]
  }
  graves[i]=[[-6,-6],[6,6],[-6,6],[6,-6],[0,6],[0,-6],[-6,0],[6,0]].map(([u,v])=>({x:x+u,z:z+v}))
  for(const [u,v,w,d,h] of props)cover.push({kind:h===8?'pier':'tomb',i,x:x+u,z:z+v,w,d,h})
  if(kind==='shop')cover.push({kind:'merchant',i,x:x-1.38,z:z-5.35,w:.5,d:.41,h:1.8})
  if(['entry','gift','secret','shop','seal'].includes(kind)){
   const draw=shuffle(Array.from({length:relics.length},(_,j)=>j))
   r.choices=draw.slice(0,3)
  }
 }
 for(const {i,x,z,links} of rooms){
  for(const [dx,dz] of [[1,0],[0,1],...(x===0?[[-1,0]]:[]),...(z===-24?[[0,-1]]:[])]){
   const gap=links.some(j=>rooms[j].x===x+16*dx&&rooms[j].z===z+16*dz)
   for(const s of gap?[-1,1]:[0]){
    const span=gap?3:8
    walls.push({kind:'wall',x:x+dx*8+dz*s*5,z:z+dz*8+dx*s*5,w:dx?.32:span,d:dz?.32:span,h:8})
   }
  }
 }
}
generate(1)
