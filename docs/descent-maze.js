// Stable room IDs keep the 16-bit discovery, lock and reward masks small.
// Coordinates belong to this run only. Empty cells have no floor.
export const start=12,throne=3,hidden=15
export const directions=[[0,-1],[1,0],[0,1],[-1,0]]
export function maze(random,shuffle){
 const nodes=[],edges=[],at=(x,z)=>nodes.find(r=>r&&r.x===x&&r.z===z)
 const ids=shuffle(Array.from({length:16},(_,i)=>i).filter(i=>![start,8,13,hidden,throne].includes(i)))
 function link(i,j){
  edges.push([i,j])
  nodes[i].links.push(j);nodes[j].links.push(i)
 }
 function place(i,x,z,from){
  nodes[i]={i,x,z,links:[],distance:Infinity}
  if(from!=null)link(from,i)
 }
 const sign=random()<.5?1:-1
 place(start,0,0)
 place(8,0,-1,start)
 place(13,sign,0,start)
 const path=[start,8],length=8+Math.floor(random()*3)
 const near=(x,z)=>directions.map(([u,v])=>at(x+u,z+v)).filter(Boolean)
 function free(r){
  return directions.map(([u,v])=>[r.x+u,r.z+v]).filter(([x,z])=>
   x*sign>=-2&&x*sign<=3&&z>=-5&&z<=0&&!at(x,z))
 }
 // Carve a winding spine. Prefer open space and keep the last room
 // isolated so its only neighbour is the antechamber.
 function extend(){
  const parent=path.at(-1),last=path.length===length
  const options=shuffle(free(nodes[parent])).sort(([x,z],[u,v])=>near(x,z).length-near(u,v).length)
  for(const [x,z] of options){
   if(last&&near(x,z).length!==1)continue
   const i=last?throne:ids.pop()
   place(i,x,z,parent);path.push(i)
   if(last||extend())return true
   path.pop();ids.push(i);nodes[i]=null;edges.pop();nodes[parent].links.pop()
  }
  return false
 }
 if(!extend())throw Error('No route to the Crown')
 // Grow spurs off different junctions. Continue the other starting
 // branch first. Reserve one unmarked leaf for the cracked wall.
 function branch(i,first){
  const candidates=[],needsFork=nodes.filter(n=>n?.links.length===3).length<2
  for(const r of nodes){
   if(!r||[start,throne].includes(r.i)||r.links.length>=3)continue
   for(const [x,z] of free(r)){
    const neighbors=near(x,z)
    if(neighbors.some(n=>n.i===throne))continue
    const fork=r.links.length===2&&needsFork
    const score=(first&&r.i===13?10:0)+(fork?8:r.links.length===1?.4:0)+random()*2-neighbors.length
    candidates.push({r,x,z,score})
   }
  }
  const {r,x,z}=candidates.sort((a,b)=>b.score-a.score)[0]
  place(i,x,z,r.i)
 }
 let first=true
 for(const i of ids){branch(i,first);first=false}
 branch(hidden)
 function distances(){
  const queue=[start]
  for(const n of nodes)n.distance=Infinity
  nodes[start].distance=0
  for(const i of queue)for(const j of nodes[i].links)if(!Number.isFinite(nodes[j].distance)){
   nodes[j].distance=nodes[i].distance+1;queue.push(j)
  }
 }
 distances()
 // One optional shortcut. Never turn the boss, secret or entrance into
 // a through route or skip the long approach to the Crown.
 const normal=r=>![start,hidden,throne].includes(r.i)&&r.links.length<3
 const loops=[]
 for(const a of nodes.filter(normal))for(const b of near(a.x,a.z)){
  if(b.i>a.i&&normal(b)&&!a.links.includes(b.i))loops.push([a.i,b.i])
 }
 for(const [i,j] of shuffle(loops)){
  link(i,j);distances()
  if(nodes[throne].distance>=7&&nodes.filter(r=>r.links.length===1).length>=3)break
  edges.pop();nodes[i].links.pop();nodes[j].links.pop();distances()
 }
 return {nodes,edges}
}
