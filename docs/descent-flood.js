import {rifleBlind} from './descent-outdoors.js'
import * as T from './three.js'
import {group,mesh,box,line,cyl,lit,glow,compact,PI} from './scene.js'
import {waterSurface} from './floodwater.js'
import {depth,pads} from './descent-depth.js'
import {cover} from './descent.js'

// Split at each step edge. Merge adjacent spans at the same height so
// the central crossing and the pump foundations share a single top face.
function causeway(g,{solid,flag,slates}){
 function cuts(axis){
  const points=new Set([-8,8])
  for(const pad of pads)for(const sign of [-1,1])for(const extra of [0,.24]){
   const at=pad[axis]+sign*(pad[axis+2]+extra)
   if(Math.abs(at)<8)points.add(at)
  }
  return [...points].sort((a,b)=>a-b)
 }
 const xs=cuts(0),zs=cuts(1)
 for(let j=1;j<zs.length;j++){
  const z=(zs[j-1]+zs[j])/2
  for(let i=1;i<xs.length;){
   const left=xs[i-1],d=depth((left+xs[i])/2,z)
   while(i+1<xs.length&&depth((xs[i]+xs[i+1])/2,z)===d)i++
   const right=xs[i++]
   solid(g,d?slates:flag,(left+right)/2,-.24-d/2,z,right-left,.48-d,zs[j]-zs[j-1])
  }
 }
 for(const side of [-1,1]){
  solid(g,slates,side*7.86,-.2,0,.32,.39,16)
  solid(g,slates,0,-.2,side*7.86,16,.39,.32)
 }
}

function channel(scene,lamps,r){
 const level=r.y-.10
 const {water,tick}=waterSurface(scene,lamps,level,(x,z)=>r.y+(Math.max(Math.abs(x-r.x),Math.abs(z-r.z))<8?-depth(x-r.x,z-r.z):0))
 const geo=new T.PlaneGeometry(15.61,15.61,84,84),p=geo.attributes.position
 const basin=new T.BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=-p.getY(i)
  let gap=7.7-Math.max(Math.abs(x),Math.abs(z))
  for(const [u,v,w,d] of pads)gap=Math.min(gap,Math.max(Math.abs(x-u)-w,Math.abs(z-v)-d))
  const churn=Math.max(0,1-Math.hypot(Math.abs(x)-4.6,Math.abs(z)-7.38)*.68)
  basin.setXYZ(i,Math.max(0,depth(x,z)-.10),gap,churn)
 }
 geo.setAttribute('basin',basin)
 const sheet=mesh(scene,geo,water,r.x,level,r.z)
 sheet.rotation.x=-PI/2;sheet.renderOrder=-1
 return tick
}

export function cistern(scene,kit,r,g){
 const {solid,slates,blocks,wood,dark,brass,light,torch,lamps}=kit
 const wheels=[],lampsByWater=[],glass=lit(0x7bffff),wick=lit(0xffbf58)
 const ring=(parent,m,x,y,z,r,w)=>mesh(parent,new T.TorusGeometry(r,w,6,32),m,x,y,z)
 causeway(g,kit)
 solid(g,slates,0,8.18,0,16,.36,16)
 for(const c of cover)if(c.i===r.i){
  const x=c.x-r.x,z=c.z-r.z,w=c.w*2,d=c.d*2
  if(c.kind==='pier'){
   solid(g,blocks,x,4,z,w,8,d)
   for(const y of [.19,.65,3.92,4.16,6.71]){
    solid(g,y===.65||y===4.16?brass:slates,x,y,z,w+.16,.16,d+.16)
   }
   // Copper penstocks running along the two gallery walls.
   for(const side of [-1,1]){
    const a=x+.83*side
    cyl(g,dark,a,4,z,.18,.18,8)
    for(const y of [.32,.61,2.92,4.35,6.58])cyl(g,brass,a,y,z,.23,.23,.095)
   }
   const v=z-.8*Math.sign(z)
   box(g,dark,x,2,v,.43,.81,.32)
   cyl(g,brass,x,1.79,v-.22*Math.sign(z),.21,.097,.17,8)
   cyl(g,wick,x,1.88,v-.22*Math.sign(z),.135,.135,.021,8)
   torch(r.x+x,r.y+1.89,r.z+v-.22*Math.sign(z),.94)
   light(r.x+x,r.y+2,r.z+v-.55*Math.sign(z),21,8,0xff9b43)
  }else{
   if(c.kind==='blind'){rifleBlind(g,c,r,kit);continue}
   solid(g,wood,x,(c.h-.16)/2,z,w,c.h-.16,d)
   solid(g,dark,x,c.h-.09,z,w+.05,.18,d+.05)
   for(const s of [-1,1])solid(g,brass,x,c.h/2,z+s*(c.d-.15),w+.04,c.h-.02,.09)
  }
 }
 for(const s of [-1,1]){
  for(const a of [-.37,.37]){
   cyl(g,brass,4*s+a,6.07,0,.29,.29,15.68).rotation.x=PI/2
   for(const z of [-6,-3,0,3,6])cyl(g,dark,4*s+a,6.07,z,.35,.35,.17).rotation.x=PI/2
  }
  for(const z of [3*s,7.31*s])for(let k=-8;k<=8;k++){
   const angle=k*PI/17
   solid(g,k%2?blocks:slates,3.89*Math.sin(angle),3.72+3.89*Math.cos(angle),z,.731,.68,.62).rotation.z=-angle
  }
  solid(g,wood,0,5.37,s*3,8,.34,.49)
  for(const j of [-1,1]){
   line(g,wood,[j*1.89,5.27,s*3],[j*3.55,3.71,s*3],.14)
   const u=4.6*j,v=7.38*s
   // Counter-rotating paddle wheels set into the far wall.
   const wheel=group(scene,r.x+u,r.y+1.48,r.z+v)
   wheels.push({wheel,sign:j*s})
   for(const radius of [1.38,1.72])ring(wheel,brass,0,0,0,radius,.085)
   for(let k=0;k<12;k++){
    const spoke=group(wheel)
    spoke.rotation.z=k*PI/6
    box(spoke,wood,0,.86,0,.122,1.72,.18)
    box(spoke,dark,0,1.63,0,.14,.38,.46)
    box(spoke,brass,0,1.44,0,.17,.11,.51)
   }
   cyl(wheel,brass,0,0,0,.34,.34,.55,16).rotation.x=PI/2
   compact(wheel)
   // Lit spill grilles and bronze ribs on each side of the race.
   const grille=group(g,7.55*j,1.63,5.54*s)
   grille.rotation.y=-j*PI/2
   box(grille,dark,0,0,0,2.2,3.58,.13)
   for(let i=-4;i<=4;i++)box(grille,glass,.24*i,.08,.083,.071,2.88,.02)
   for(const y of [-1.08,0,1.08])box(grille,brass,0,y,.124,2.34,.134,.097)
   glow(scene,r.x+7.12*j,r.y+1.52,r.z+5.54*s,0x42cbff,3.4,4,.31)
   lampsByWater.push(light(r.x+5.48*j,r.y+1.46,r.z+5.79*s,31,9,0x59eaff,true))
  }
 }
 light(r.x,r.y+4.9,r.z,68,11,0xa6dcff,true)
 compact(g)
 const water=channel(scene,lamps,r)
 return (time,eye,holy=false)=>{
  for(const {wheel,sign} of wheels)wheel.rotation.z=sign*time*.41
  for(const l of lampsByWater)l.color=holy?0xffbc56:0x59eaff
  glass.color.setHex(holy?0xffe693:0x7bffff)
  water(time,eye,[],holy)
 }
}
