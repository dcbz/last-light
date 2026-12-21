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
const solids=[...stations,...piers,...shelves]
export function clear(x,z){
 return Math.abs(x)<5.65&&Math.abs(z)<6.35&&!solids.some(b=>{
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
 for(const s of stations){
  const a=s.x-p.x,b=s.z-p.z
  if(Math.hypot(Math.max(0,Math.abs(a)-s.w),Math.max(0,Math.abs(b)-s.d))>1.58)continue
  if(a*x+b*z>.5*Math.hypot(a,b))return s
 }
}
