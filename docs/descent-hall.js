import * as T from './three.js'
import {group,compact,mesh,line,box,cyl,glow,pool,lit,std,PI} from './scene.js'
import {sanctum} from './descent-sanctum.js'
import {crossings} from './descent-crossings.js'
import {barriers} from './descent-doors.js'
import {cistern} from './descent-flood.js'
import {interiors} from './descent-interiors.js'
import {fieldSize} from './illumination.js'
import {masonry} from './stonework.js'
import {courtyards,parapet,rifleBlind} from './descent-outdoors.js'
import {extent,terrain,floorY,tread,stairs,curbs,obstacles,sector,rooms,walls,cover,doors,throne,hidden} from './descent.js'

export const hues={boss:0xff3b21,entry:0xffd381,seal:0xff5930,gift:0xffc345,shop:0x50ffcf,secret:0xb678ff,guard:0xbacbff,pack:0x81b6dd}
const lightColors={3:0xff692c,4:0x88b7f2,5:0xff9964,7:0xba8fff,8:0x66ccff,9:0xff4f48,10:0xffcb81,14:0xff6928}
export function catacombs(scene){
 scene.userData.descentOrigin=new T.Vector2(-extent[0],-extent[1])
 const gates=doors.filter(d=>d.j===hidden||d.j===throne).map(d=>({
  kind:'wall',gate:d.j,x:d.x,z:d.z,w:d.across?2:.23,d:d.across?.23:2,low:d.y,h:5+d.y,
  routeBox:new T.Box3().setFromCenterAndSize(new T.Vector3(d.x,2.5+d.y,d.z),new T.Vector3(d.across?4:.46,5,d.across?.46:4))
 }))
 const kit=masonry(scene,walls,[...obstacles(),...gates,...curbs,...terrain,...barriers()])
 const {solid,light,torch,wick,stone,slates,blocks,dark,brass,wood,flag}=kit
 scene.background=new T.Color(0x231b29)
 scene.fog=new T.FogExp2(0x242334,.038)
 scene.add(new T.HemisphereLight(0xb3cbff,0x765b60,1.23))
 let flood
 const yards=courtyards(scene,kit)
 const shell=group(scene),ember=lit(0xffb556),ivory=std(0xe1c891),wine=std(0x73172a),ink=std(0x201931)
 const gears=[]
 const fittings=interiors(kit,{wine,ivory,ember})
 const ring=(g,m,x,y,z,r,w=.033)=>mesh(g,new T.TorusGeometry(r,w,5,48),m,x,y,z)
 for(const c of walls){
  if(parapet(shell,c,kit))continue
  solid(shell,stone,c.x,(c.low+c.h)/2,c.z,c.w*2,c.h-c.low,c.d*2)
  for(const [y,h] of [[.19,.38],[4.7,.3],[5.12,.14]])solid(shell,slates,c.x,c.low+y,c.z,c.w*2+.1,h,c.d*2+.1)
 }
 for(const c of stairs){
  // Stone risers with a projecting nosing and a narrow brass tread strip.
  solid(shell,slates,c.x,(c.h+c.low-.14)/2,c.z,c.w*2,c.h-c.low+.004,c.d*2)
  solid(shell,blocks,c.x,c.h-.034,c.z,c.w*2+.016,.068,c.d*2+.016)
  const edge=tread/2-.045
  box(shell,brass,c.x+c.dx*edge,c.h+.003,c.z+c.dz*edge,c.dx?.032:3.67,.008,c.dz?.032:3.67)
 }
 for(const c of curbs){
  solid(shell,stone,c.x,(c.h+c.low)/2,c.z,c.w*2,c.h-c.low,c.d*2)
  solid(shell,blocks,c.x,c.h+.02,c.z,c.w*2+.038,.10,c.d*2+.038)
 }
 for(const d of doors){
  const g=group(shell,d.x,d.y,d.z)
  if(!d.across)g.rotation.y=PI/2
  solid(g,stone,0,6.35,0,4,3.3,.64)
  if(d.low!==undefined){
   // Lamps bracket the lower landing. The rail drops with the treads.
   for(const s of [-1,1]){
    const x=d.x+d.dx*2.37+d.dz*s*1.96,z=d.z+d.dz*2.37+d.dx*s*1.96
    const post=group(shell,x,d.low,z)
    solid(post,blocks,0,.97,0,.36,1.94,.36)
    for(const y of [.23,1.78,1.96])box(post,brass,0,y,0,.42,.08,.42)
    cyl(post,dark,0,2.065,0,.205,.13,.155,8)
    cyl(post,ember,0,2.14,0,.148,.14,.026,8)
    torch(x,d.low+2.15,z,.89)
    // A short throw keeps the steps lit without bleaching the arch.
    light(x,d.low+2.42,z,5,4.6,0xff963f)
    line(shell,brass,[x,d.low+1.95,z],[x-2.31*d.dx,d.y+1.14,z-2.31*d.dz],.05)
   }
  }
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
 crossings(shell,kit)
 compact(shell)
 for(const r of rooms){
  const {i,x,z,type,kind}=r,g=group(scene,x,r.y,z),color=lightColors[type]??hues[kind],accent=lit(color)
  if(type===15){flood=cistern(scene,kit,r,g);continue}
  if(r.outside){yards.build(g,r);continue}
  solid(g,flag,0,-.19,0,16,.38,16)
  solid(g,slates,0,8.2,0,16,.4,16)
  const fitted=sanctum(g,r,kit,gears)||fittings.frame(g,r)
  if(!fitted){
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
  }
  // Mount the votives on the altar's footprint, out of the return lane.
  if(type===7){
   for(const side of [-1,1]){
    for(let j=0;j<14;j++){
     const height=.18+.74*(j/14)**2+.22*Math.sin(j*4)**2
     const u=side*(.42+j*.146),v=-4+.28*Math.cos(j*6.7)
     cyl(g,ivory,u,1.18+height/2,v,.061,.075,height,8)
     wick(g,u,1.18+height,v)
    }
    light(x+side*1.8,r.y+2.2,z-3.45,19,6,0xff982d)
   }
  }
  if(type===8&&!r.suns){
   // An astrolabe hung over the well.
   for(let k=0;k<5;k++){
    const hoop=ring(g,k%2?brass:accent,0,5.28,0,1.68+k*.14)
    hoop.rotation.set(k*.61,k*1.45,.32)
   }
   mesh(g,new T.IcosahedronGeometry(.38,1),accent,0,5.28,0)
  }
  if(!fitted){
   const radius=kind==='boss'?3.3:type===8?2.64:1.64
   for(const y of [5.43,5.63])ring(g,brass,0,y,0,radius,.09).rotation.x=PI/2
   for(let j=0;j<16;j++){
    const a=j*PI/8,u=radius*Math.sin(a),v=radius*Math.cos(a)
    cyl(g,brass,u,5.63,v,.054,.095,.65,6)
    if(j%4===0)line(g,dark,[u,5.67,v],[0,8,0],.05)
    if(kind==='boss'||type===8)mesh(g,new T.OctahedronGeometry(.21),accent,u,5.22,v).scale.y=2.45
    else wick(g,u,5.955,v)
   }
  }
  for(const c of cover.filter(c=>c.i===i)){
   const u=c.x-x,v=c.z-z,w=c.w*2,d=c.d*2,h=c.h
   if(c.kind==='merchant'||c.kind==='rail'||c.kind==='springer')continue
   if(c.kind==='blind'){rifleBlind(g,c,r,kit);continue}
   const lift=c.offset||0
   if(lift)solid(g,stone,u,lift/2-.03,v,w,lift+.06,d)
   const base=lift?group(g,0,lift,0):g
   if(h<8&&fittings.prop(base,r,u,v,w,d,h,lift))continue
   if(type===6&&d<2){
    for(const s of [-1,1])for(let j=0;j<6;j++){
     const top=.14+(j%3)*.06
     cyl(g,j%3?accent:brass,u+s*(.23+j*.21),h+top/2,v,.052,.09,top,8)
     cyl(g,brass,u+s*(.23+j*.21),h+top,v,.034,.05,.095,8)
    }
    light(x-1.38,r.y+2.25,z-3.7,16,6,0xffc179)
   }
   if(type===14&&h>3&&h<8){
    // A four-sided smelter, with an exhaust stack under the roof ribs.
    cyl(g,slates,0,5.8,0,.68,1.62,4.5,8)
    for(const a of [0,PI/2,PI,-PI/2]){
     const face=group(g);face.rotation.y=a
     box(face,ember,0,1.27,1.66,2.16,1.29,.034)
     for(let j=-4;j<=4;j++)box(face,dark,j*.25,1.27,1.7,.121,1.39,.091)
     for(const top of [.61,1.98,3.46])solid(face,blocks,0,top,1.7,3.36,.14,.23)
    }
   }
   if(h===8){
    solid(g,blocks,u,4,v,w,h,d)
    for(const y of [.25,.65,3.7,4.1,6.9])solid(g,y===.65||y===3.7?brass:slates,u,y,v,w+.18,.2,d+.18)
    for(const s of [-1,1])for(const t of [-1,1])cyl(g,slates,u+.55*s,2.13,v+.55*t,.14,.16,3,8)
   }else{
    const timber=[6,9,10].includes(type)
    solid(base,timber?wood:slates,u,(h-.2)/2,v,w,h-.2,d)
    solid(base,timber?dark:blocks,u,h-.105,v,w+.1,.21,d+.1)
    if(!timber&&h<1.5&&type!==14){
     box(base,brass,u,h+.025,v,w*.14,.045,d*.7)
     for(const side of [-1,1])box(base,brass,u+side*w*.195,h+.025,v-d*.15,w*.25,.045,d*.11)
    }
    if(type===14&&h<2){
     for(let k=-2;k<=2;k++)box(base,ember,u+k*.2,h+.04,v,.085,.08,d*.66)
     torch(x+u,r.y+lift+h+.07,z+v,1.36)
     light(x+u,r.y+lift+h+.5,z+v,10,5,0xff5618)
    }
   }
  }
  for(const a of [0,PI/2,PI,-PI/2]){
   const face=group(g);face.rotation.y=a
   for(const s of [-1,1]){
    const bay=s*5.1
    if((type!==9||a===0||a===PI)&&fittings.bay(face,type,bay))continue
    if(type===9||type===3||type===14){
     // Organ ranks in the choir. Kiln and forge share a flue system.
     const organ=type===9
     solid(face,organ?wood:slates,bay,3.75,-7.55,3.45,5.5,.17)
     for(let j=-4;j<=4;j++){
      const height=organ?2.5+.73*Math.abs(j):5.9
      const u=bay+j*.33
      cyl(face,organ?brass:dark,u,1.32+height/2,-7.32,.135,.135,height,8)
      if(organ)box(face,ink,u,1.91,-7.18,.16,.22,.024)
      else if(j%2===0)box(face,ember,u,1.86,-7.18,.064,.78,.025)
     }
     for(const h of [1.34,2.57,3.35])box(face,brass,bay,h,-7.12,3.36,.073,.084)
     continue
    }
    if(type===4&&!r.notes){
     // Stacked burial niches with pale stone lids and dark reveals.
     for(let j=0;j<4;j++){
      const h=1.02+j*1.36
      box(face,ink,bay,h,-7.6,3.44,1.24,.11)
      solid(face,slates,bay,h-.52,-7.39,3.52,.21,.56)
      solid(face,blocks,bay,h-.22,-7.41,2.98,.44,.39)
      for(const end of [-1,1])box(face,brass,bay+end*1.11,h-.2,-7.18,.083,.45,.076)
     }
     continue
    }
    if(type===8&&!r.suns){
     ring(face,brass,bay,3.89,-7.48,1.43,.062)
     for(let j=0;j<12;j++){
      const a=j*PI/6
      box(face,j%3?brass:accent,bay+1.2*Math.sin(a),3.89+1.2*Math.cos(a),-7.46,.083,j%3?.28:.66,.075).rotation.z=-a
     }
     continue
    }
    const cloth=kind==='seal'||kind==='boss'?wine:ink
    const u=s*5.1
    box(face,cloth,u,3.5,-7.57,1.98,4.7,.058)
    for(const edge of [-.87,.87])box(face,brass,u+edge,3.5,-7.51,.043,4.7,.04)
    ring(face,brass,u,3.95,-7.5,.56)
    box(face,brass,u,3.74,-7.48,.12,2.13,.07)
    box(face,brass,u,4.08,-7.48,.83,.12,.07)
   }
  }
  if(!fitted)for(const s of [-1,1]){
   const u=s*4.2,v=s*6.83
   solid(g,blocks,u,.72,v,.62,1.44,.62)
   cyl(g,brass,u,1.52,v,.46,.22,.27)
   for(let j=-2;j<=2;j++){
    const h=.34+.23*Math.cos(j*3+type)
    cyl(g,ivory,u+j*.128,1.62+h/2,v,.052,.052,h)
    wick(g,u+j*.128,1.62+h,v)
   }
   glow(scene,x+u,r.y+2,z+v,0xff9d32,2,2,.58)
   light(x+u,r.y+2.17,z+v,27,8,0xff9849)
  }
  // Reading lights and wall sconces leave the return route clear.
  if(fitted)for(const side of [-1,1]){
   const u=side*5.86,v=side*6.76
   const heat=type===4?0xaedbff:type===10?0xffc983:0xff9b47
   line(g,dark,[u,1.84,7.61*side],[u,2.13,v],.048)
   cyl(g,dark,u,2.15,v,.25,.085,.24,8)
   cyl(g,type===4?accent:ember,u,2.27,v,.184,.139,.034,8)
   ring(g,brass,u,2.43,v,.198,.014).rotation.x=PI/2
   for(let j=0;j<8;j++){
    const a=j*PI/4
    cyl(g,dark,u+.198*Math.cos(a),2.37,v+.198*Math.sin(a),.012,.016,.24,5)
   }
   torch(x+u,r.y+2.27,z+v,1.06,+(type===4))
   light(x+u,r.y+2.54,z+v-side*.37,21,8,heat,type===4).burning=true
  }
  if(i===throne){
   // A broken corona frames the dawn arch opposite the only entrance.
   const apse=group(g)
   apse.rotation.y=Math.atan2(-r.dx,-r.dz)
   for(const s of [-1,1])for(let j=0;j<6;j++){
    const h=6.94-j*.62
    cyl(apse,dark,s*(2.45+j*.65),h/2,-7.25,.26,.36,h,8)
    for(const y of [1,h-.38])cyl(apse,brass,s*(2.45+j*.65),y,-7.25,.32,.32,.13,8)
    mesh(apse,new T.OctahedronGeometry(.25),accent,s*(2.45+j*.65),h,-7.25).scale.y=2
   }
   for(const rad of [2.23,2.44,2.66])ring(apse,rad===2.44?accent:brass,0,4.46,-7.16,rad,.048)
   for(let k=-7;k<=7;k++){
    const a=k*.215
    line(apse,brass,[2.69*Math.sin(a),4.46+2.69*Math.cos(a),-7.16],
     [3.24*Math.sin(a),4.46+3.24*Math.cos(a),-7.16],k%2?.048:.084)
   }
   for(let j=0;j<14;j++){
    const a=j*PI/7
    mesh(g,new T.ConeGeometry(.31,1.63,5),brass,3.3*Math.sin(a),6.37,-3.3*Math.cos(a))
   }
   light(x+r.dx*6,4.9,z+r.dz*6,67,9,0xcf1d15,true)
  }
  compact(g)
  // Keep a cool key over the central fight, with colour from the room's
  // own windows, furnace or hanging votives. Let the bays fall into shade.
  const key=new T.Color(0xaecbff).lerp(new T.Color(r.suns?0xff9744:r.notes?0x55ffcf:color),type===3||type===14?.68:.36)
  light(x,r.y+4.42,z,kind==='boss'?86:53,11,key.getHex(),true)
  pool(scene,x,z,10,10,color,.14,r.y+.033)
 }
 scene.userData.groves=rooms.filter(r=>r.outside).map(r=>new T.Vector3(r.x,r.y,r.z))
 scene.userData.airMap=chamberAir(scene.userData.descentOrigin)
 return kit.build((x,z)=>{
  const r=rooms[sector(x,z)]
  const falloff=T.MathUtils.smoothstep(Math.hypot(x-r.x,z-r.z),3,10)
  return (r.outside?.74:r.type===15?.62:.5)-.24*falloff
 },(t,eye)=>{
  for(let j=0;j<gears.length;j++)gears[j].rotation.z=.7*j+t*(j===1?-.19:.28/(1+j))
  flood(t,eye,scene.userData.consecrated)
  return yards.update(t,eye)
 })
}

// Share the light field's origin and scale. R stores the actual walkable
// grade in decimetres (including submerged steps), GBA the three climates.
function chamberAir(origin){
 const size=fieldSize,data=new Uint8Array(size*size*4)
 for(const r of rooms){
  const x0=(r.x+origin.x-8)*4,z0=(r.z+origin.y-8)*4
  for(let j=z0;j<z0+64;j++)for(let i=x0;i<x0+64;i++){
   const k=(j*size+i)*4
   data[k]=Math.round((floorY((i+.5)/4-origin.x,(j+.5)/4-origin.y)+2)*10)
   if(r.outside)data[k+1]=255
   if(r.type===15)data[k+2]=255
   if(r.type===3||r.type===14)data[k+3]=255
  }
 }
 const map=new T.DataTexture(data,size,size)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
