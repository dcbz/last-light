import * as T from './three.js'
import {group,mesh,line,cyl,box,lit,compact,PI} from './scene.js'

// The reeded pipes and resonator are fixed architecture.
// Moving targets are batched separately so a solved puzzle can retract.
export function sanctum(g,r,{brass,blocks,slates,dark,wood,light,solid},gears){
 if(!r.suns&&!r.notes)return false
 const glow=lit(r.suns?0xffae40:0x79ffe3)
 const hoop=(p,m,r,y,w)=>mesh(p,new T.TorusGeometry(r,w,6,64),m,0,y,0)
 if(r.suns){
  // A suspended black sun with a toothed transit ring, driven from four
  // diagonal shafts. The open lower sightline links all four controls.
  const sun=group(g,0,5.53,0)
  mesh(sun,new T.SphereGeometry(1.36,36,24),dark)
  for(let i=0;i<3;i++){
   const gear=group(g.parent,r.x,r.y+5.53,r.z)
   gear.rotation.set(.45+i*.77,.32+i*.68,.7*i)
   const radius=1.47+i*.42
   hoop(gear,brass,radius,0,.084)
   hoop(gear,glow,radius+.095,0,.023)
   for(let j=0;j<36;j++){
    const a=j*PI/18
    box(gear,j%3?brass:glow,Math.sin(a)*radius,Math.cos(a)*radius,0,.087,j%3?.32:.59,.135).rotation.z=-a
   }
   compact(gear);gears.push(gear)
  }
  for(const s of [-1,1])for(const t of [-1,1]){
   line(g,brass,[s*5.7,7.93,t*5.7],[s*.84,6.22,t*.84],.091)
   const p=group(g,s*3.84,0,t*3.84)
   for(const a of [.85,1.03])hoop(p,brass,a,.731,.024).rotation.x=PI/2
   light(r.x+s*3.84,r.y+3.36,r.z+t*3.84,12,5,0xffab55,true)
  }
  hoop(g,brass,2.1,.014,.023).rotation.x=PI/2
 }else{
  // Two pipe cases flank the raised soloist's bench. Their casework
  // takes the exact footprint of the tall cover in the collision plan.
  for(const s of [-1,1]){
   const p=group(g,s*4.1,0,-2.8)
   for(const side of [-1,1]){
    for(let j=-4;j<=4;j++){
     const h=2.24+(4-Math.abs(j))*.32
     cyl(p,brass,j*.231,1.14+h/2,side*.62,.111,.112,h,12)
     box(p,dark,j*.231,1.47,side*.725,.125,.26,.045)
     cyl(p,glow,j*.231,1.17,side*.62,.113,.113,.05,10)
    }
    solid(p,wood,0,.56,side*.55,2.32,1.11,.36)
   }
   light(r.x+s*3.9,r.y+2.56,r.z-1.32,10,5,0x4bffd8,true)
  }
  // Suspended ribs bow over the south aisle in decreasing spans.
  for(let i=0;i<6;i++){
   const z=-1+i*1.27
   const p=group(g,0,3.41,z)
   for(const s of [-1,1]){
    const pts=[[s*7.55,-.35,0],[s*6.32,1.03,0],[s*4,2.48,0],[s*.15,3.2,0]]
    mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),16,.13,8,false),blocks)
   }
   cyl(p,brass,0,3.75,0,.09,.17,1.5)
   mesh(p,new T.OctahedronGeometry(.22),glow,0,2.91,0).scale.y=2
  }
  const face=group(g,0,6.19,-7.34)
  face.scale.setScalar(.79)
  for(const a of [1.51,1.78,1.88])hoop(face,a===1.78?glow:brass,a,0,.045)
  for(let j=0;j<14;j++){
   const spoke=group(face);spoke.rotation.z=j*PI/7
   cyl(spoke,slates,0,1.1,0,.095,.038,1.32)
   mesh(spoke,new T.OctahedronGeometry(.131),glow,0,1.46,0)
  }
 }
 return true
}
