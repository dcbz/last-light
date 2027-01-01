import {floorY} from './layout.js'
import {inWood} from './abbessberg.js'
import {rooms} from './descent.js'
import {Vector3} from './three.js'

const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const coverKinds=new Set(['menhir','blind','ruin','tree','pier','tomb'])
const point=(x,z,height)=>new Vector3(x,floorY(x,z)+height,z)


// A short local search keeps a pack in its encounter, including when a
// doorway opens. Share the static walk mask between riflemen in the room.
export function coverRoutes(room,colliders,open,visible){
 const r=room==null?null:rooms[room]
 const inside=r?(x,z)=>Math.abs(x-r.x)<7.45&&Math.abs(z-r.z)<7.45:inWood
 // Leave 7 cm beyond the body on each sample. Even a diagonal that
 // barely clips the corner of a plinth must be rejected between samples.
 const clear=(x,z)=>inside(x,z)&&open(x,z,.39)
 const posts=[]
 for(const c of colliders){
  if(!coverKinds.has(c.kind)||!inside(c.x,c.z))continue
  // A firing position needs a sheltered centre and a reachable shoulder.
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=c.x+dx*(c.w+.56),z=c.z+dz*(c.d+.56)
   if(!clear(x,z))continue
   const s=(dx?c.d:c.w)+.73
   const edges=[1,-1].map(side=>({x:x+side*dz*s,z:z+side*dx*s})).filter(p=>lane({x,z},p))
   if(edges.length)posts.push({x,z,edges,cover:c})
  }
 }
 function lane(a,b,safe){
  const n=Math.max(1,Math.ceil(range(a,b)/.14))
  for(let i=1;i<=n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
   if(!clear(x,z)||safe&&!safe(x,z))return false
  }
  return true
 }

 // Only build a detour when the direct run is obstructed. Exclude the
 // hunters' immediate space so a flank can't run straight through them.
 const width=r?33:59,height=r?33:47
 const left=r?r.x-8:-27,top=r?r.z-8:-25
 const mask=new Uint8Array(width*height),from=new Int16Array(mask.length),queue=new Int16Array(mask.length)
 const cell=p=>Math.round((p.x-left)*2)+width*Math.round((p.z-top)*2)
 const pos=i=>({x:left+i%width*.5,z:top+Math.floor(i/width)*.5})
 function route(start,end,hunters){
  const avoid=hunters.map(h=>({x:h.x,z:h.z,r:Math.max(0,Math.min(2,range(start,h)-.05))}))
  const safe=(x,z)=>avoid.every(h=>(h.x-x)**2+(h.z-z)**2>=h.r*h.r)
  const free=(a,b)=>lane(a,b,safe)
  if(free(start,end))return [end]
  const root=cell(start)
  from.fill(-1);from[root]=root;queue[0]=root
  for(let head=0,tail=1;head<tail;head++){
   const i=queue[head],p=i===root?start:pos(i)
   if(range(p,end)<.85&&free(p,end)){
    const path=[end]
    for(let k=i;k!==root;k=from[k])path.unshift(pos(k))
    const turns=[]
    for(let j=0;j<path.length;){
     let k=path.length-1
     while(k>=j&&!free(turns.at(-1)||start,path[k]))k--
     if(k<j)return
     turns.push(path[k]);j=k+1
    }
    return turns
   }
   for(const j of [i+1,i-1,i+width,i-width]){
    if(from[j]!==-1)continue
    const next=pos(j)
    if(!mask[j])mask[j]=clear(next.x,next.z)?1:2
    if(mask[j]!==1||!safe(next.x,next.z)||i===root&&!free(start,next))continue
    from[j]=i;queue[tail++]=j
   }
  }
 }
 function choose(e,target,hunters,team){
  const start=e.g.position,choices=[]
  const friends=team.filter(f=>f!==e&&f.hp&&f.room===e.room)
  const bearing=p=>Math.atan2(p.x-target.x,p.z-target.z)
  const old=bearing(start)
  for(const post of posts){
   const d=range(start,post),dist=range(target,post)
   if(d<2.8||d>13||dist<3||dist>19||post.cover===e.post.cover)continue
   if(friends.some(f=>range(f.post,post)<2.3||f.post.cover===post.cover||range(f.g.position,post)<1.8))continue
   // Check real occlusion at crouch height, then look for a standing shot.
   const height=post.cover.h-floorY(post.x,post.z)
   if(visible(point(post.x,post.z,Math.min(1.2,height-.22)),target))continue
   const edge=post.edges.find(p=>range(p,target)>2.4&&visible(point(p.x,p.z,1.45),target))
   if(!edge)continue
   const angle=bearing(edge)
   const turn=Math.acos(Math.cos(angle-old))
   const separation=friends.reduce((v,f)=>Math.min(v,1-Math.cos(angle-bearing(f.post))),1)
   const score=4*Math.min(turn,1.65)+2.7*separation-.23*d-.22*Math.abs(dist-7)+(height>1.4?1:0)
    -(post.cover===e.previous?3:0)
   choices.push({post,edge,score})
  }
  choices.sort((a,b)=>b.score-a.score)
  for(const choice of choices.slice(0,5)){
   const path=route(start,choice.post,hunters)
   if(!path)continue
   const length=path.reduce((n,p,i)=>n+range(p,path[i-1]||start),0)
   if(length<=16)return {...choice,path}
  }
 }
 return {choose,lane}
}
