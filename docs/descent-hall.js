import * as T from './three.js'
import {group,compact,mesh,line,box,cyl,glow,pool,lit,std,PI} from './scene.js'
import {cistern} from './descent-flood.js'
import {masonry} from './stonework.js'
import {courtyards,parapet,rifleBlind} from './descent-outdoors.js'
import {sector,rooms,walls,cover,doors,throne,hidden} from './descent.js'

export const hues={boss:0xff3b21,entry:0xffd381,seal:0xff5930,gift:0xffc345,shop:0x50ffcf,secret:0xb678ff,guard:0xbacbff,pack:0x81b6dd}
export function catacombs(scene){
 const gates=doors.filter(d=>d.j===hidden||d.j===throne).map(d=>({
  kind:'wall',gate:d.j,x:d.x,z:d.z,w:d.across?2:.23,d:d.across?.23:2,h:5,
  routeBox:new T.Box3().setFromCenterAndSize(new T.Vector3(d.x,2.5,d.z),new T.Vector3(d.across?4:.46,5,d.across?.46:4))
 }))
 const kit=masonry(scene,walls,[...cover,...gates])
 const {solid,light,stone,slates,blocks,dark,brass,wood,flag}=kit
 scene.background=new T.Color(0x231b29)
 scene.fog=new T.FogExp2(0x352535,.035)
 scene.add(new T.HemisphereLight(0xd3dfff,0x87706b,1.65))
 let flood
 const yards=courtyards(scene,kit)
 const shell=group(scene),ember=lit(0xffb556),ivory=std(0xe1c891),wine=std(0x73172a),ink=std(0x201931)
 const ring=(g,m,x,y,z,r,w=.033)=>mesh(g,new T.TorusGeometry(r,w,5,48),m,x,y,z)
 for(const c of walls){
  if(parapet(shell,c,kit))continue
  solid(shell,stone,c.x,4,c.z,c.w*2,8,c.d*2)
  for(const [y,h] of [[.19,.38],[4.7,.3],[5.12,.14]])solid(shell,slates,c.x,y,c.z,c.w*2+.1,h,c.d*2+.1)
 }
 for(const d of doors){
  const g=group(shell,d.x,0,d.z)
  if(!d.across)g.rotation.y=PI/2
  solid(g,stone,0,6.35,0,4,3.3,.64)
  for(const s of [-1,1]){
   solid(g,blocks,2.24*s,1.54,0,.48,3.08,1.09)
   for(const y of [.25,2.95])solid(g,brass,2.24*s,y,0,.62,.18,1.21)
  }
  for(let j=-6;j<=6;j++){
   const a=j*.236
   solid(g,j%2?blocks:slates,Math.sin(a)*2.21,2.86+2.21*Math.cos(a),0,.53,.63,1.14).rotation.z=-a
  }
  if(d.j!==hidden)for(const sign of [-1,1]){
   const dest=rooms[sign*(d.across?rooms[d.j].z-rooms[d.i].z:rooms[d.j].x-rooms[d.i].x)>0?d.i:d.j]
   const mark=lit(hues[dest.kind])
   box(g,brass,0,4.66,.63*sign,.72,.72,.09).rotation.z=PI/4
   box(g,mark,0,4.66,.69*sign,.48,.48,.06).rotation.z=PI/4
   for(const s of [-1,1])box(g,mark,s*2.17,1.84,.58*sign,.047,1.95,.045)
  }
 }
 compact(shell)
 for(const r of rooms){
  const {i,x,z,type,kind}=r,g=group(scene,x,0,z),color=hues[kind],accent=lit(color)
  if(type===15){flood=cistern(scene,kit,r,g);continue}
  if(r.outside){yards.build(g,r);continue}
  solid(g,flag,0,-.19,0,16,.38,16)
  solid(g,slates,0,8.2,0,16,.4,16)
  // Radial vault ribs, a suspended lantern and a corresponding inlaid floor.
  for(const s of [-1,1])for(const t of [-1,1]){
   line(g,blocks,[s*7.58,3.4,t*7.58],[s*5.3,6.7,t*5.3],.28)
   line(g,blocks,[s*5.3,6.7,t*5.3],[0,7.9,0],.26)
   solid(g,blocks,7.35*s,2.42,7.35*t,.59,4.84,.59)
  }
  for(const radius of [3.74,3.88,4.15])ring(g,brass,0,.006,0,radius).rotation.x=PI/2
  for(let j=0;j<24;j++){
   const a=j*PI/12
   box(g,j%3?brass:accent,4*Math.sin(a),.012,4*Math.cos(a),.073,.022,j%3?.17:.43).rotation.y=a
  }
  if(type===8){
   // An astrolabe hung over the well.
   for(let k=0;k<5;k++){
    const hoop=ring(g,k%2?brass:accent,0,5.28,0,1.68+k*.14)
    hoop.rotation.set(k*.61,k*1.45,.32)
   }
   mesh(g,new T.IcosahedronGeometry(.38,1),accent,0,5.28,0)
  }
  const radius=kind==='boss'?3.3:type===8?2.64:1.64
  for(const y of [5.43,5.63])ring(g,brass,0,y,0,radius,.09).rotation.x=PI/2
  for(let j=0;j<16;j++){
   const a=j*PI/8,u=radius*Math.sin(a),v=radius*Math.cos(a)
   cyl(g,brass,u,5.63,v,.054,.095,.65,6)
   if(j%4===0)line(g,dark,[u,5.67,v],[0,8,0],.05)
   if(kind==='boss'||type===8)mesh(g,new T.OctahedronGeometry(.21),accent,u,5.22,v).scale.y=2.45
   else cyl(g,ember,u,6.03,v,.02,.068,.21,6)
  }
  for(const c of cover.filter(c=>c.i===i)){
   const u=c.x-x,v=c.z-z,w=c.w*2,d=c.d*2,h=c.h
   if(c.kind==='merchant')continue
   if(c.kind==='blind'){rifleBlind(g,c,r,kit);continue}
   if(type===6&&v<0){
    for(const s of [-1,1])for(let j=0;j<6;j++){
     const top=.14+(j%3)*.06
     cyl(g,j%3?accent:brass,u+s*(.65+j*.26),h+top/2,v,.052,.09,top,8)
     cyl(g,brass,u+s*(.65+j*.26),h+top,v,.034,.05,.095,8)
    }
    light(x-1.38,2.25,z-3.7,16,6,0xffc179)
   }
   if(h===8){
    solid(g,blocks,u,4,v,w,h,d)
    for(const y of [.25,.65,3.7,4.1,6.9])solid(g,y===.65||y===3.7?brass:slates,u,y,v,w+.18,.2,d+.18)
    for(const s of [-1,1])for(const t of [-1,1])cyl(g,slates,u+.55*s,2.13,v+.55*t,.14,.16,3,8)
   }else{
    const timber=[6,9,10].includes(type)
    solid(g,timber?wood:slates,u,h/2,v,w,h,d)
    solid(g,timber?dark:blocks,u,h-.11,v,w+.1,.21,d+.1)
    if(type===10&&h>3)for(let j=1;j<7;j++){
     solid(g,wood,u,j*.49,v,w+.12,.1,d)
     for(let k=0;k<21;k++)solid(g,[wine,ink,wood][(j+k)%3],u,j*.49+.22,v-2.72+k*.265,w+.04,.33,.23)
    }
    if(!timber&&h<1.5){
     box(g,brass,u,h+.025,v,w*.14,.045,d*.7)
     box(g,brass,u,h+.026,v-d*.15,w*.64,.045,d*.11)
    }
    if([3,14].includes(type)){
     for(let k=-2;k<=2;k++)box(g,ember,u+k*.2,h+.04,v,.085,.08,d*.66)
     light(x+u,h+.5,z+v,10,5,0xff5618)
    }
   }
  }
  for(const a of [0,PI/2,PI,-PI/2]){
   const face=group(g);face.rotation.y=a
   for(const s of [-1,1]){
    const cloth=type===4||type===8?ivory:kind==='seal'||type===9||kind==='boss'?wine:ink
    const u=s*5.1
    box(face,cloth,u,3.5,-7.57,1.98,4.7,.058)
    for(const edge of [-.87,.87])box(face,brass,u+edge,3.5,-7.51,.043,4.7,.04)
    ring(face,brass,u,3.95,-7.5,.56)
    box(face,brass,u,3.74,-7.48,.12,2.13,.07)
    box(face,brass,u,4.08,-7.48,.83,.12,.07)
    if(type===15||type===5){
     line(face,dark,[u,8,-5],[u,3.7,-5],.046)
     if(type===5)cyl(face,brass,u,3.7,-5,.26,.62,.86)
     else for(let k=0;k<7;k++)ring(face,dark,u,3.7-k*.26,-5,.16).rotation.y=k%2*PI/2
    }
   }
  }
  for(const s of [-1,1]){
   const u=s*4.2,v=s*6.83
   solid(g,blocks,u,.72,v,.62,1.44,.62)
   cyl(g,brass,u,1.52,v,.46,.22,.27)
   for(let j=-2;j<=2;j++){
    const h=.34+.23*Math.cos(j*3+type)
    cyl(g,ivory,u+j*.128,1.62+h/2,v,.052,.052,h)
    cyl(g,ember,u+j*.128,1.68+h,v,.005,.045,.14)
   }
   glow(scene,x+u,2,z+v,0xff9d32,2,2,.58)
   light(x+u,2.17,z+v,33,10,0xff9849)
  }
  if(i===throne){
   for(let j=-6;j<=6;j++)cyl(g,brass,j*.8,3,-7.18,.24,.24,4.1+Math.abs(j)*.46)
  }
  compact(g)
  light(x,4.42,z,kind==='boss'?97:76,13,color,true)
  pool(scene,x,z,10,10,color,.14)
 }
 return kit.build((x,z)=>rooms[sector(x,z)].outside?.91:.59,(t,eye)=>{
  flood(t,eye,scene.userData.consecrated)
  return yards.update(t,eye)
 })
}
