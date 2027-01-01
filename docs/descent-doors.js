import * as T from './three.js'
import {group,box,mesh,compact,lit,hardware,PI} from './scene.js'
import {rooms,doors,throne,hidden,sector} from './descent.js'

// Sight, shots, flasks and movement share the same mutable partition.
// Keep its reference when the portcullis retracts into the masonry.
export function barriers(){
 return doors.map((d,index)=>({
  kind:'portcullis',index,x:d.x,z:d.z,w:d.across?2:.15,d:d.across?.15:2,low:d.y,h:d.y+4.8,
  raised:true,routeBox:new T.Box3()
 }))
}
export function portcullises({scene,hero,colliders,reshape,sound},state){
 const iron=hardware(0x433d46),edge=hardware(0xab7141),ember=lit(0xff391c)
 const model=group(scene)
 for(let i=-5;i<=5;i++){
  const x=i*.36
  box(model,iron,x,2.57,0,.105,4.52,.13)
  mesh(model,new T.ConeGeometry(.144,.46,4),edge,x,.23,0).rotation.x=PI
  if(i%2===0)box(model,ember,x,1.59,0,.16,.16,.26).rotation.z=PI/4
 }
 for(const y of [.57,1.59,3.32])box(model,edge,0,y,0,4,.1,.19)
 box(model,iron,0,1.59,0,.72,.72,.24).rotation.z=PI/4
 box(model,ember,0,1.59,0,.53,.53,.28).rotation.z=PI/4
 box(model,iron,0,1.59,0,.34,.34,.3).rotation.z=PI/4
 compact(model);model.removeFromParent()
 const gates=colliders.filter(c=>c.kind==='portcullis').map(c=>{
  const d=doors[c.index],g=model.clone()
  scene.add(g);g.visible=false
  g.position.set(d.x,d.y+4.8,d.z)
  if(!d.across)g.rotation.y=PI/2
  return {c,g,d,ends:1<<d.i|1<<d.j}
 })
 const challenges=rooms.reduce((bits,r)=>r.task||r.kind==='boss'?bits|1<<r.i:bits,0)
 function sync(){
  const mask=state.visited&~state.cleared&challenges
  if(mask===state.locks)return
  state.locks=mask
  const changed=[]
  for(const {c,ends} of gates){
   c.locked=mask&ends
   if(c.raised===!c.locked)continue
   c.raised=!c.locked
   if(c.raised)c.routeBox.makeEmpty()
   else{
    c.routeBox.min.set(c.x-c.w,c.low,c.z-c.d)
    c.routeBox.max.set(c.x+c.w,c.h,c.z+c.d)
   }
   changed.push(c)
  }
  if(changed.length)reshape(null,[],changed)
 }
 function tick(dt){
  const here=sector(hero.x,hero.z)
  for(const {g,c,d} of gates){
   // A late partner can enter. The grate drops behind each hunter
   // independently, but the room can only be cleared by the host.
   const outside=!(c.locked>>here&1)
   const sealed=d.j===hidden&&!state.secret||d.j===throne&&state.count<3
   const shut=!sealed&&!c.raised&&!(outside&&Math.hypot(hero.x-d.x,hero.z-d.z)<3)
   const was=g.visible
   g.position.y=shut?Math.max(d.y,g.position.y-dt*11):Math.min(d.y+4.8,g.position.y+dt*7)
   g.visible=g.position.y<d.y+4.8
   if(was!==g.visible&&Math.hypot(hero.x-d.x,hero.z-d.z)<9)sound(shut?'thud':'bell',g.position)
  }
 }
 return {sync,tick}
}
