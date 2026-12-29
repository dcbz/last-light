// Coordinates in metres, looking north from the south end of the chapter house.
// The builder, movement solver and interaction prompts share these footprints.
export const stations=[
 {id:'plan',title:'Plan assault',x:0,z:0,w:1.62,d:.93,y:1.08},
 {id:'storage',title:'Armory',x:-5.34,z:-2.28,w:.66,d:1.71,y:1.58},
 {id:'shop',title:'Supply counter',x:-5.34,z:2.28,w:.66,d:1.71,y:1.38},
 {id:'training',title:'Talents',x:5.34,z:-2.28,w:.66,d:1.71,y:1.43},
 {id:'gate',title:'Deploy',x:0,z:-6.63,w:1.49,d:.27,y:1.83}
]
export const piers=[-4.56,0,4.56].flatMap(z=>[-5.66,5.66].map(x=>({x,z,w:.42,d:.42})))
export const shelves=[{x:5.62,z:2.28,w:.38,d:1.64},...[-3.65,3.65].map(x=>({x,z:6.51,w:1.66,d:.39}))]
// Keep the aisle to the right of the table clear for a second hunter.
export const posts={
 plan:{x:-.42,z:-1.42,yaw:.12},
 storage:{x:-4.21,z:-2.81,yaw:1.37},
 shop:{x:-4.21,z:2.74,yaw:1.76},
 training:{x:4.21,z:-2.78,yaw:-1.39},
 gate:{x:-1.18,z:-5.78,yaw:.46}
}
const staff=Object.values(posts)
const solids=[...stations,...piers,...shelves]
export function clear(x,z){
 return Math.abs(x)<5.65&&Math.abs(z)<6.35&&!staff.some(b=>(x-b.x)**2+(z-b.z)**2<.56**2)&&!solids.some(b=>{
  const dx=Math.max(0,Math.abs(x-b.x)-b.w),dz=Math.max(0,Math.abs(z-b.z)-b.d)
  return dx*dx+dz*dz<.32*.32
 })
}
export function walk(p,dx,dz){
 const steps=Math.ceil(Math.hypot(dx,dz)/.09)
 for(let i=0;i<steps;i++){
  if(clear(p.x+dx/steps,p.z))p.x+=dx/steps
  if(clear(p.x,p.z+dz/steps))p.z+=dz/steps
 }
}
export function nearby(p,yaw){
 const x=-Math.sin(yaw),z=-Math.cos(yaw)
 let best,score=Infinity
 for(const s of stations){
  const post=posts[s.id]
  // Aiming at either a keeper or their station opens the same conversation.
  for(const target of [post,s]){
   const a=target.x-p.x,b=target.z-p.z,r=Math.hypot(a,b)
   const gap=target===post?r-.35:Math.hypot(Math.max(0,Math.abs(a)-s.w),Math.max(0,Math.abs(b)-s.d))
   const facing=(a*x+b*z)/r
   if(gap>1.58||facing<.5)continue
   const rank=gap+(1-facing)*3
   if(rank<score){best=s;score=rank}
  }
 }
 return best
}
