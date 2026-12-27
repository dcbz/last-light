import * as T from './three.js'
import {mesh,cyl,group,tex,std,V,PI} from './scene.js'
import {floorY} from './layout.js'
import {vary,plume} from './powder.js'

// Effects live in world space, including brass that has left the view model.
export function effects(scene,small,colliders,sound){
 const brass=std(0xdba457,.63,.32),dark=std(0x392616,.2,.6),red=std(0x94221a,.09,.55)
 const flare=new T.Vector4(0,0,0,0),plane=new T.PlaneGeometry(2,2)
 const clouds=Array.from({length:small?9:18},()=>plume(scene,plane,small,flare))
 const shells=Array.from({length:small?12:24},()=>{
  const g=group(scene)
  g.name='Spent case'
  const body=cyl(g,brass,0,0,0,.007,.0075,.037,12)
  cyl(g,brass,0,-.018,0,.008,.0085,.006)
  cyl(g,dark,0,.0187,0,.0059,.0059,.001)
  g.visible=false
  return {g,body,v:new V()}
 })
 const marks={}
 for(const name of ['wood','stone','iron']){
  marks[name]=new T.MeshBasicMaterial({map:tex('arm-'+name+'-hit.webp'),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 }
 const holes=Array.from({length:small?24:60},()=>{
  const o=mesh(scene,plane,marks.stone);o.visible=false;return o
 })
 const traces=Array.from({length:small?6:12},()=>{
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const o=mesh(scene,new T.CylinderGeometry(.0045,.0006,1,5),mat)
  o.visible=false
  return {o,start:new V(),delta:new V()}
 })
 const axis=new V(0,0,1),up=new V(0,1,0),last=new V()
 let index=0,shell=0,puff=0,trace=0
 function smoke(p,size,color,opacity){
  const a=clouds[puff++%clouds.length]
  a.o.position.copy(p);a.o.visible=true;a.size=size
  a.u.offset.value=vary(0,10);a.u.tint.value.setHex(color)
  a.u.age.value=0;a.u.opacity.value=opacity
  a.v.set(vary(-.18,.18),vary(.23,.52),vary(-.16,.16))
 }
 function bounce(a,dt){
  const p=a.g.position,v=a.v
  last.copy(p)
  v.y-=9.81*dt;p.addScaledVector(v,dt)
  let floor=floorY(p.x,p.z)
  for(const c of colliders){
   if(p.y>c.h||p.y<(c.low??c.base??0)||Math.abs(p.x-c.x)>c.w||Math.abs(p.z-c.z)>c.d)continue
   if(last.y>=c.h)floor=Math.max(floor,c.h)
   else{
    if(Math.abs(last.x-c.x)>c.w)v.x*=-.45
    else v.z*=-.45
    p.x=last.x;p.z=last.z
   }
  }
  a.g.rotation.x+=a.spin*dt;a.g.rotation.z+=dt*17
  if(p.y>floor+a.radius)return
  p.y=floor+a.radius
  if(!a.contacts)sound(a.body.material===red?'hull':'brass',p)
  v.y=Math.abs(v.y)*.31;v.x*=.62;v.z*=.62;a.spin*=.48
  a.g.rotation.x=PI*.5;a.g.rotation.z=0
  a.still=++a.contacts>=3||v.y<.38
 }
 return {
  smoke,flare,
  prepare(renderer){renderer.initTexture?.(tex('arm-mist.webp',false))},
  reset(){
   for(const a of shells)a.g.visible=false
   for(const m of holes)m.visible=false
   for(const a of [...clouds,...traces])a.o.visible=false
   flare.w=0
  },
  eject(p,q,id){
   const a=shells[shell++%shells.length],pump=id===2,drum=id===3
   a.age=a.contacts=0;a.still=false;a.spin=vary(13,32)
   a.g.visible=true;a.g.position.copy(p);a.g.rotation.set(0,vary(-PI,PI),1.1)
   a.radius=pump?.011:.008
   a.body.material=pump?red:brass
   a.g.scale.set(a.radius/.008,pump?1.54:id===0?1:.68,a.radius/.008)
   a.v.set(drum?vary(-.89,-.31):vary(1.04,1.61),drum?vary(-.3,.3):vary(.83,1.58),vary(.18,.55)).applyQuaternion(q)
  },
  mark(p,normal,surface){
   const m=holes[index++%holes.length],wood=surface==='wood',iron=surface==='iron'
   m.visible=true;m.material=marks[surface]
   m.position.copy(p).addScaledVector(normal,.003)
   m.quaternion.setFromUnitVectors(axis,normal);m.rotateZ(wood?vary(-.4,.4):vary(-PI,PI))
   const r=vary(.046,.073)*(iron?.69:1)
   m.scale.set(wood?r*.58:r,wood?r*1.54:r,1)
   smoke(m.position,iron?.21:.48,wood?0xbb8857:0xbaafa5,iron?.19:.58)
  },
  trail(p,end,bow){
   const a=traces[trace++%traces.length]
   a.start.copy(p);a.delta.subVectors(end,p)
   if(a.delta.lengthSq()<.025){a.o.visible=false;return}
   a.o.visible=true;a.life=bow?.114:.069;a.age=0
   a.o.quaternion.setFromUnitVectors(up,last.copy(a.delta).normalize())
   a.o.material.color.setRGB(...(bow?[1.3,1.1,.7]:[4.2,1.46,.26]))
  },
  update(dt){
   for(const a of traces)if(a.o.visible){
    const t=a.age/a.life
    a.o.visible=t<1
    if(t>=1)continue
    const front=Math.min(1,.56+1.87*t),back=Math.min(.999,t*1.18)
    a.o.scale.y=(front-back)*a.delta.length()
    a.o.position.copy(a.start).addScaledVector(a.delta,(front+back)*.5)
    a.o.material.opacity=.72*(1-t)**2;a.age+=dt
   }
   for(const a of shells)if(a.g.visible){
    a.age+=dt
    if(a.age>3)a.g.visible=false
    else if(!a.still)bounce(a,dt)
   }
   for(const a of clouds)if(a.o.visible){
    const age=a.u.age.value+=dt*1.28
    a.v.y+=.12*dt;a.o.position.addScaledVector(a.v,dt)
    a.o.scale.setScalar(a.size*(.19+age*.83))
    if(age>=1)a.o.visible=false
   }
  }
 }
}
