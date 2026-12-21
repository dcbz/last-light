// World-space partition candidates. Geometry, visibility, navigation and
// both maps use these same footprints. Never mutate the templates.
export const rows=[-10,-4,-.25,3.25,7],columns=[39,43,47,51,55]
export const lectern={x:49,z:1.63,w:.52,d:.52,h:1.25,kind:'lectern'}

const cells=[],links=[],aisles=[]
function wall(list,a,b,x,z,width,across,h,maze=false){
 const r=width*.5,t=maze?.19:.15
 list.push({a,b,x,z,w:across?r:t,d:across?t:r,h,kind:'wall',maze})
}
// A 4 by 4 grid under the eastern chapter vault. Every arch can either
// connect its neighbours or hold an infill of sealed tombs.
for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 const id=i+4*j,x=columns[i],z=rows[j],w=columns[i+1]-x,d=rows[j+1]-z
 if(i)wall(cells,id-1,id,x,z+d/2,d,false,4.55,true)
 if(j)wall(cells,id-4,id,x+w/2,z,w,true,4.55,true)
}
// Nave, cloister, upper crypt, ossuary, foundry and labyrinth.
// A short two-door corridor only gets one possible closure, leaving its
// middle accessible from one end even when it becomes a dead end.
for(const z of [-5,5])wall(links,0,1,10,z,3.4,false,3.45)
for(const x of [-4.5,4.5])wall(links,0,2,x,-15,2.8,true,3.65)
wall(links,1,2,16,-12,4,true,3.6)
wall(links,2,3,19,-20,4,false,3.55)
wall(links,1,3,23,4.5,3,false,3.48)
wall(links,1,3,23,-5.58,2.24,false,3.48)
wall(links,3,4,43,-17.4,3.2,false,4)
wall(links,4,5,49,-10,2.8,true,3.5)
wall(links,3,5,39,-8.94,2.16,false,3.48)
wall(links,3,5,39,4.93,2.56,false,3.48)
// Only seal the side arches in these two halls. The unmarked openings
// alongside them each contain a selectable trap site.
wall(aisles,3,3,25.35,-4,2.5,true,3.55)
wall(aisles,3,3,36.65,-15,2.6,true,3.55)
export const partitions=[...cells,...links,...aisles]

function shuffled(list,random){
 const choices=list.slice()
 for(let i=choices.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[choices[i],choices[j]]=[choices[j],choices[i]]
 }
 return choices
}
// Kruskal's algorithm selects a connected backbone in each graph.
// Reopen a few arches for loops and flanks. Two or three of the maze's
// outer doors always lead somewhere, even on a mostly linear roll.
function carve(list,size,random,loops){
 const roots=Array.from({length:size},(_,i)=>i)
 const root=i=>roots[i]===i?i:roots[i]=root(roots[i])
 const spare=[]
 for(const edge of shuffled(list,random)){
  const a=root(edge.a),b=root(edge.b)
  if(a===b)spare.push(edge)
  else roots[a]=b
 }
 return shuffled(spare,random).slice(loops)
}
export function routeWalls(seed){
 let n=(seed??74101)>>>0
 const random=()=>{
  n=(n+0x6d2b79f5)>>>0
  let x=Math.imul(n^n>>>15,n|1)
  x^=x+Math.imul(x^x>>>7,x|61)
  return ((x^x>>>14)>>>0)/4294967296
 }
 const maze=carve(cells,16,random,Math.floor(random()*3))
 if(seed==null)return [...maze,links[7]]
 const closed=carve(links,6,random,1+Math.floor(random()*2))
 const exits=closed.filter(edge=>edge.b===5)
 if(exits.length>1)closed.splice(closed.indexOf(exits[0]),1)
 for(const arch of aisles)if(random()<.63)closed.push(arch)
 return maze.concat(closed)
}
